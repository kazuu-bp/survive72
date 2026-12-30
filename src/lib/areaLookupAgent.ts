import {
  BedrockAgentCoreClient,
  InvokeWebSearchCommand,
} from "@aws-sdk/client-bedrock-agentcore";
import {
  BedrockRuntimeClient,
  ConverseCommand,
  type Message,
  type Tool,
} from "@aws-sdk/client-bedrock-runtime";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { getHeatLossRisk, resolvePresetArea } from "./areaPresets";
import { sanitizeAreaInput } from "./piiGuard";
import type { AreaLookupResult, CitationLink } from "./types";

const MAX_TOOL_ROUNDS = 3;
const MAX_SEARCH_CALLS = 4;
const MAX_OUTPUT_TOKENS = 1024;
const MAX_QUERY_LEN = 200;

export interface AreaLookupDeps {
  bedrock?: Pick<BedrockRuntimeClient, "send">;
  agentCore?: Pick<BedrockAgentCoreClient, "send">;
  forceLive?: boolean;
}

function hasAwsRuntimeOrCredentials(): boolean {
  if (process.env.SURVIVE72_OFFLINE_PRESETS_ONLY === "true") {
    return false;
  }
  return Boolean(
    process.env.AMPLIFY_ENVIRONMENT_NAME ||
      process.env.AMPLIFY_DEPLOYMENT_ID ||
      process.env.AWS_EXECUTION_ENV ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.AWS_ACCESS_KEY_ID ||
      process.env.AWS_WEB_IDENTITY_TOKEN_FILE ||
      process.env.AWS_CONTAINER_CREDENTIALS_FULL_URI ||
      process.env.AWS_CONTAINER_CREDENTIALS_RELATIVE_URI ||
      process.env.AWS_PROFILE,
  );
}

function getRegion(): string {
  return process.env.BEDROCK_REGION || process.env.AWS_REGION || "ap-northeast-1";
}

function getModelId(region: string): string {
  if (process.env.BEDROCK_MODEL_ID) return process.env.BEDROCK_MODEL_ID;
  if (process.env.AI_MODEL_ID) return process.env.AI_MODEL_ID;
  return region.startsWith("us-")
    ? "us.amazon.nova-lite-v1:0"
    : "apac.amazon.nova-lite-v1:0";
}

const WEB_SEARCH_TOOL: Tool = {
  toolSpec: {
    name: "web_search",
    description:
      "Search official public disaster prevention pages, designated evacuation shelters, emergency water stations, and January average low temperatures for a coarse area or postal code.",
    inputSchema: {
      json: {
        type: "object",
        properties: {
          searchQuery: {
            type: "string",
            description: "Coarse public search query with NO street addresses or PII.",
          },
          country: {
            type: "string",
            description: "Optional ISO 3166-1 alpha-2 country code such as JP or US.",
          },
        },
        required: ["searchQuery"],
      },
    },
  },
};

interface StructuredAreaResponse {
  areaLabelEn?: string;
  areaLabelJa?: string;
  meetingShelterEn?: string;
  meetingShelterJa?: string;
  waterStationEn?: string;
  waterStationJa?: string;
  winterLowC?: number;
  walkMinutes?: number;
  citationUrls?: string[];
}

function extractJsonObject(text: string): StructuredAreaResponse | null {
  const withoutThinking = text.replace(/<thinking>[\s\S]*?<\/thinking>/gi, "").trim();
  const fencedMatch = withoutThinking.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : withoutThinking;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as StructuredAreaResponse;
  } catch {
    return null;
  }
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function sanitizeShortText(value: unknown, fallback: string, maxLen = 80): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value.trim().slice(0, maxLen);
  return cleaned || fallback;
}

/**
 * Runs a lightweight in-app Bedrock Converse tool-use loop (Nova Lite, maxTokens 1024,
 * max 3 tool rounds / max 4 InvokeWebSearch calls, plus 1 synthesis turn) without
 * AgentCore Runtime overhead. Falls back cleanly to deterministic offline presets
 * when AWS credentials are unavailable.
 */
export async function lookupAreaWithAgent(
  sanitizedArea: string,
  countryHint: "JP" | "US" | "GLOBAL",
  deps?: AreaLookupDeps,
): Promise<AreaLookupResult> {
  if (!deps?.forceLive && !hasAwsRuntimeOrCredentials()) {
    console.info("[area-lookup] skipped live (offline mode)", {
      offlineFlag: process.env.SURVIVE72_OFFLINE_PRESETS_ONLY === "true",
    });
    return resolvePresetArea(sanitizedArea);
  }

  const region = getRegion();
  const modelId = getModelId(region);

  const credentials = fromNodeProviderChain();
  const bedrock =
    deps?.bedrock ??
    new BedrockRuntimeClient({
      region,
      credentials,
      maxAttempts: 3,
      retryMode: "adaptive",
    });
  const agentCore =
    deps?.agentCore ??
    new BedrockAgentCoreClient({
      region,
      credentials,
      maxAttempts: 3,
      retryMode: "adaptive",
    });

  const citationMap = new Map<string, CitationLink>();
  const collectedEvidence: Array<{ title: string; url: string; snippet: string }> = [];
  let searchCallCount = 0;

  const messages: Message[] = [
    {
      role: "user",
      content: [
        {
          text:
            `Find official disaster-preparedness information for coarse area "${sanitizedArea}" ` +
            `(country hint: ${countryHint}). Use at most 2-3 focused web_search calls (parallel calls allowed) to identify: ` +
            `1) municipality name, 2) one designated public evacuation shelter, ` +
            `3) one emergency water station, and 4) typical January nighttime low temperature (°C). ` +
            `Never include street addresses or personal info. ` +
            `When ready, respond ONLY with a JSON object having keys: ` +
            `areaLabelEn, areaLabelJa, meetingShelterEn, meetingShelterJa, ` +
            `waterStationEn, waterStationJa, winterLowC (number), walkMinutes (integer 5-35), citationUrls (string[]).`,
        },
      ],
    },
  ];

  let phase: "converse" | "web_search" | "synthesize" = "converse";
  let lastStopReason = "none";

  try {
    let finalText = "";

    for (let iter = 0; iter < MAX_TOOL_ROUNDS; iter++) {
      phase = "converse";
      const response = await bedrock.send(
        new ConverseCommand({
          modelId,
          system: [
            {
              text: "You are a concise disaster-shelter lookup assistant. Always call web_search for real municipal sources and reply with clean JSON only once grounded.",
            },
          ],
          messages,
          inferenceConfig: {
            maxTokens: MAX_OUTPUT_TOKENS,
            temperature: 0.1,
          },
          toolConfig: {
            tools: [WEB_SEARCH_TOOL],
          },
        }),
      );

      lastStopReason = response.stopReason ?? "none";
      const assistantMessage = response.output?.message;
      if (!assistantMessage) break;

      messages.push(assistantMessage);

      if (response.stopReason !== "tool_use") {
        finalText =
          assistantMessage.content
            ?.map((block) => block.text ?? "")
            .join("\n") ?? "";
        break;
      }

      const toolUses =
        assistantMessage.content?.filter((block) => block.toolUse) ?? [];
      if (toolUses.length === 0) break;

      const isLastToolRound = iter === MAX_TOOL_ROUNDS - 1;
      const toolResultBlocks = [];
      for (const block of toolUses) {
        const toolUse = block.toolUse;
        if (!toolUse?.toolUseId || toolUse.name !== "web_search") continue;

        if (searchCallCount >= MAX_SEARCH_CALLS) {
          toolResultBlocks.push({
            toolResult: {
              toolUseId: toolUse.toolUseId,
              content: [
                {
                  text: "Search budget exhausted. Output ONLY the final JSON object now without calling web_search again.",
                },
              ],
            },
          });
          continue;
        }

        const rawInput = (toolUse.input ?? {}) as Record<string, unknown>;
        const rawQuery =
          typeof rawInput.searchQuery === "string"
            ? rawInput.searchQuery.slice(0, MAX_QUERY_LEN)
            : "";
        const queryCheck = sanitizeAreaInput(rawQuery);
        const safeQuery = queryCheck.sanitized || sanitizedArea;
        const country =
          typeof rawInput.country === "string" &&
          /^[A-Z]{2}$/i.test(rawInput.country.trim())
            ? rawInput.country.trim().toUpperCase()
            : countryHint === "JP" || countryHint === "US"
              ? countryHint
              : undefined;

        searchCallCount++;
        phase = "web_search";
        const searchResp = await agentCore.send(
          new InvokeWebSearchCommand({
            webSearchId: "web-search.v1",
            searchQuery: safeQuery,
            maxResults: 5,
            ...(country ? { userLocation: { country } } : {}),
          }),
        );

        const compactResults = (searchResp.results ?? []).map((item) => {
          const url = typeof item.url === "string" ? item.url : "";
          const title = sanitizeShortText(item.title, url || "Official Source", 120);
          // Pass only a short transient snippet to Nova Lite; raw extracts are never stored or returned.
          const snippet =
            typeof item.text === "string" ? item.text.slice(0, 380) : "";
          if (url && /^https?:\/\//i.test(url) && !citationMap.has(url)) {
            citationMap.set(url, { title, url });
            if (collectedEvidence.length < 12) {
              collectedEvidence.push({ title, url, snippet });
            }
          }
          return { title, url, snippet };
        });

        const payload = isLastToolRound || searchCallCount >= MAX_SEARCH_CALLS
          ? {
              results: compactResults,
              instruction:
                "Search phase complete. Output ONLY the final JSON object now without calling web_search again.",
            }
          : { results: compactResults };

        toolResultBlocks.push({
          toolResult: {
            toolUseId: toolUse.toolUseId,
            content: [{ text: JSON.stringify(payload) }],
          },
        });
      }

      if (toolResultBlocks.length === 0) break;
      messages.push({
        role: "user",
        content: toolResultBlocks,
      });

      if (searchCallCount >= MAX_SEARCH_CALLS) {
        break;
      }
    }

    let parsed = extractJsonObject(finalText);
    if (!parsed && citationMap.size > 0) {
      // Run a fresh tool-free synthesis turn so Nova Lite cannot emit another tool_use.
      phase = "synthesize";
      const synthResponse = await bedrock.send(
        new ConverseCommand({
          modelId,
          system: [
            {
              text: "You output ONLY a single valid JSON object grounded strictly in the provided evidence. Do not output thinking tags, markdown commentary, or extra prose.",
            },
          ],
          messages: [
            {
              role: "user",
              content: [
                {
                  text:
                    `Synthesize disaster-preparedness data for coarse area "${sanitizedArea}" (country hint: ${countryHint}) ` +
                    `using ONLY the evidence JSON below. Never include street addresses or personal info. ` +
                    `Return ONLY a JSON object with keys: ` +
                    `areaLabelEn, areaLabelJa, meetingShelterEn, meetingShelterJa, ` +
                    `waterStationEn, waterStationJa, winterLowC (number), walkMinutes (integer 5-35), ` +
                    `citationUrls (string[] chosen ONLY from url values present in the evidence).\n\n` +
                    `Evidence:\n${JSON.stringify(collectedEvidence)}`,
                },
              ],
            },
          ],
          inferenceConfig: {
            maxTokens: MAX_OUTPUT_TOKENS,
            temperature: 0,
          },
        }),
      );
      lastStopReason = synthResponse.stopReason ?? "none";
      finalText =
        synthResponse.output?.message?.content
          ?.map((block) => block.text ?? "")
          .join("\n") ?? "";
      parsed = extractJsonObject(finalText);
    }

    if (!parsed || citationMap.size === 0) {
      console.warn("[area-lookup] preset fallback:", {
        reason: !parsed ? "missing_json" : "zero_citations",
        lastStopReason,
        textLength: finalText.length,
        region,
        modelId,
        searchCalls: searchCallCount,
      });
      return resolvePresetArea(sanitizedArea);
    }

    // Keep only citation URLs actually returned by InvokeWebSearch (Acceptable Use compliant)
    const validatedCitations: CitationLink[] = [];
    for (const url of parsed.citationUrls ?? []) {
      const hit = citationMap.get(url);
      if (hit && !validatedCitations.some((c) => c.url === hit.url)) {
        validatedCitations.push(hit);
      }
    }
    if (validatedCitations.length === 0) {
      validatedCitations.push(...Array.from(citationMap.values()).slice(0, 3));
    }

    const fallback = resolvePresetArea(sanitizedArea);
    const winterLowC = clampNumber(parsed.winterLowC, -25, 20, fallback.winterLowC);
    const walkMinutes = clampNumber(parsed.walkMinutes, 3, 60, fallback.walkMinutes);

    const citations = validatedCitations.slice(0, 4);
    console.info("[area-lookup] agentcore live ok:", {
      region,
      modelId,
      searchCalls: searchCallCount,
      citations: citations.length,
    });

    return {
      queryKey: sanitizedArea,
      postalArea: sanitizedArea,
      areaLabel: {
        en: sanitizeShortText(parsed.areaLabelEn, fallback.areaLabel.en),
        ja: sanitizeShortText(parsed.areaLabelJa, fallback.areaLabel.ja),
      },
      meetingShelter: {
        en: sanitizeShortText(parsed.meetingShelterEn, fallback.meetingShelter.en),
        ja: sanitizeShortText(parsed.meetingShelterJa, fallback.meetingShelter.ja),
      },
      waterStation: {
        en: sanitizeShortText(parsed.waterStationEn, fallback.waterStation.en),
        ja: sanitizeShortText(parsed.waterStationJa, fallback.waterStation.ja),
      },
      winterLowC,
      walkMinutes,
      heatLossRisk: getHeatLossRisk(winterLowC),
      sourceMode: "agentcore",
      citations,
    };
  } catch (err) {
    const errorName =
      err instanceof Error && err.name ? err.name : "UnknownError";
    const meta =
      typeof err === "object" && err !== null && "$metadata" in err
        ? (err as { $metadata?: { httpStatusCode?: unknown } }).$metadata
        : undefined;
    const httpStatusCode =
      typeof meta?.httpStatusCode === "number" ? meta.httpStatusCode : undefined;
    console.warn("[area-lookup] preset fallback:", {
      reason: "aws_error",
      phase,
      errorName,
      httpStatusCode,
      region,
      modelId,
      searchCalls: searchCallCount,
    });
    return resolvePresetArea(sanitizedArea);
  }
}
