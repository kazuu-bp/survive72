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
import { inferAreaDisasterProfile } from "./disasterScenarios";
import { sanitizeSearchQuery } from "./piiGuard";
import { resolvePostalCode, type ResolvedPostalArea } from "./postalResolver";
import type { AreaLookupResult, CitationLink } from "./types";

const MAX_TOOL_ROUNDS = 3;
const MAX_SEARCH_CALLS = 4;
const MAX_OUTPUT_TOKENS = 1024;
const MAX_QUERY_LEN = 200;
const MAX_RESULTS_PER_SEARCH = 8;
const MAX_EVIDENCE_ITEMS = 18;
const MAX_SYNTHESIS_EVIDENCE = 14;
const MAX_CITATIONS = 6;
const OFFICIAL_SCORE_THRESHOLD = 80;

const BARE_JP_POSTAL_RE = /^\d{3}-\d{4}$/;

const DISASTER_KEYWORD_RE =
  /(避難所|避難場所|給水ステーション|給水拠点|給水所|配水所|応急給水|防災マップ|ハザードマップ|防災|bousai|bosai|hinan|kyusui|waterworks|shelter|evacuation|emergency|hazard)/i;

const PRIMARY_FACILITY_RE =
  /(震災.*避難所|一次避難所|指定避難所|災害時給水ステーション|応急給水拠点)/;

const SPAM_OR_NON_OFFICIAL_HOST_RE =
  /(?:^|\.)(?:post\.japanpost\.jp|mapion\.co\.jp|navitime\.co\.jp|suumo\.jp|homes\.co\.jp|athome\.co\.jp|chintai\.net|chiebukuro\.yahoo\.co\.jp|wikipedia\.org|komei\.or\.jp|jcp\.or\.jp|jimin\.jp|x\.com|twitter\.com|facebook\.com|instagram\.com|youtube\.com|ameblo\.jp|note\.com)$/i;

const SPAM_OR_DIRECTORY_TEXT_RE = /(?:yubin|zipcode|zip-code|postal)/i;

const PLACEHOLDER_EXACT = new Set([
  "unknown",
  "n/a",
  "na",
  "none",
  "null",
  "tbd",
  "undefined",
  "不明",
  "該当なし",
  "情報なし",
  "見つかりません",
  "確認できません",
  "未定",
  "なし",
]);

const GENERIC_FACILITY_EXACT = new Set([
  "shelter",
  "evacuation shelter",
  "emergency shelter",
  "public shelter",
  "community shelter",
  "local shelter",
  "designated shelter",
  "designated evacuation shelter",
  "water station",
  "water point",
  "emergency water",
  "emergency water station",
  "emergency water point",
  "local water station",
  "distribution center",
  "シェルター",
  "避難所",
  "指定避難所",
  "一次避難所",
  "避難場所",
  "給水所",
  "給水拠点",
  "応急給水",
  "応急給水所",
  "応急給水拠点",
  "災害時給水ステーション",
  "配水所",
]);

export function isGenericFacilityLabel(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const normalized = value
    .replace(/（[^）]*）/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/[・\-–—/:,.;!?'"\s]+/g, " ")
    .trim()
    .toLowerCase();
  return GENERIC_FACILITY_EXACT.has(normalized);
}

export interface AreaLookupDeps {
  bedrock?: Pick<BedrockRuntimeClient, "send">;
  agentCore?: Pick<BedrockAgentCoreClient, "send">;
  resolvePostal?: typeof resolvePostalCode;
  forceLive?: boolean;
}

export interface SearchRelevanceContext {
  municipalityJa?: string;
  cityBaseJa?: string;
  municipalityEn?: string;
  townJa?: string;
  townRootJa?: string;
}

interface StoredEvidence {
  title: string;
  url: string;
  snippet: string;
  score: number;
  official: boolean;
}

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
      "Search official public disaster prevention pages, designated evacuation shelters, emergency water stations, hazard maps, and January average low temperatures for a municipality or district (avoid bare postal codes when searching Japanese municipal sites).",
    inputSchema: {
      json: {
        type: "object",
        properties: {
          searchQuery: {
            type: "string",
            description:
              "Coarse public search query in the local language (Japanese for Japan). Include NO street addresses or PII.",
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

export function isOfficialDomain(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
    return (
      /\.(?:lg|go)\.jp$/.test(host) ||
      /\.(?:gov|mil)(?:\.[a-z]{2})?$/.test(host) ||
      /(?:^|\.)(?:city|town|vill|pref|metro)\.[a-z0-9-]+\.jp$/.test(host) ||
      /(?:^|\.)bousai-hokkaido\.jp$/.test(host) ||
      /(?:^|\.)osaka-bousai\.net$/.test(host)
    );
  } catch {
    return false;
  }
}

export function scoreSearchResult(
  item: { url: string; title: string; text: string },
  context: SearchRelevanceContext,
): number {
  let score = 0;
  let host = "";
  let pathname = "";
  try {
    const parsed = new URL(item.url);
    host = parsed.hostname.toLowerCase().replace(/\.$/, "");
    pathname = parsed.pathname.toLowerCase();
  } catch {
    return -100;
  }

  const titleAndUrl = `${item.title} ${item.url}`;
  const fullText = `${item.title} ${item.url} ${item.text}`;
  const fullTextLower = fullText.toLowerCase();

  if (isOfficialDomain(item.url)) {
    score += 100;
  }

  if (DISASTER_KEYWORD_RE.test(titleAndUrl)) {
    score += 35;
  }

  if (PRIMARY_FACILITY_RE.test(`${item.title} ${item.url} ${item.text.slice(0, 600)}`)) {
    score += 20;
  }

  const municipalityTerms = [context.municipalityJa, context.cityBaseJa].filter(
    (t): t is string => Boolean(t),
  );
  if (
    municipalityTerms.some((term) => fullText.includes(term)) ||
    (context.municipalityEn &&
      fullTextLower.includes(context.municipalityEn.toLowerCase()))
  ) {
    score += 25;
  }

  const townTerms = [context.townJa, context.townRootJa].filter(
    (t): t is string => Boolean(t),
  );
  if (townTerms.some((term) => item.title.includes(term) || item.text.includes(term))) {
    score += 20;
  }

  if (
    SPAM_OR_NON_OFFICIAL_HOST_RE.test(host) ||
    SPAM_OR_DIRECTORY_TEXT_RE.test(`${host}${pathname}`)
  ) {
    score -= 90;
  }

  if (pathname.endsWith(".pdf")) {
    score -= 15;
  }

  return score;
}

export function extractFocusedSnippet(
  rawText: string,
  priorityTerms: string[],
  maxLen = 900,
): string {
  const text = rawText.replace(/\s+/g, " ").trim();
  if (!text) return "";
  if (text.length <= maxLen) return text;

  const introLen = Math.min(250, Math.floor(maxLen * 0.3));
  const windows: Array<{ start: number; end: number }> = [{ start: 0, end: introLen }];
  const lowerText = text.toLowerCase();
  const windowLen = Math.min(310, Math.floor((maxLen - introLen - 10) / 2));
  const preContext = Math.min(110, Math.floor(windowLen * 0.35));

  for (const term of priorityTerms) {
    if (windows.length >= 3) break;
    const cleaned = term.trim();
    if (!cleaned) continue;
    const lowerTerm = cleaned.toLowerCase();

    let searchFrom = 0;
    while (searchFrom < lowerText.length) {
      const idx = lowerText.indexOf(lowerTerm, searchFrom);
      if (idx === -1) break;

      const insideExisting = windows.some((w) => idx >= w.start && idx < w.end);
      if (!insideExisting) {
        let start = Math.max(0, idx - preContext);
        let end = Math.min(text.length, start + windowLen);
        if (end - start < windowLen) {
          start = Math.max(0, end - windowLen);
        }
        // Prevent overlap with existing windows so content stays distinct.
        for (const w of windows) {
          if (start < w.end && end > w.start) {
            if (idx >= w.end) {
              start = w.end;
              end = Math.min(text.length, start + windowLen);
            } else {
              end = w.start;
            }
          }
        }
        if (end - start >= 40) {
          windows.push({ start, end });
          break;
        }
      }
      searchFrom = idx + lowerTerm.length;
    }
  }

  windows.sort((a, b) => a.start - b.start);
  const joined = windows.map((w) => text.slice(w.start, w.end).trim()).join(" ... ");
  return joined.length <= maxLen ? joined : joined.slice(0, maxLen).trim();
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

function isPlaceholderText(value: unknown): boolean {
  if (typeof value !== "string") return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (PLACEHOLDER_EXACT.has(trimmed.toLowerCase())) return true;
  if (/^\d{3}-?\d{4}$/.test(trimmed) || /^\d{5}$/.test(trimmed)) return true;
  return false;
}

function sanitizeShortText(value: unknown, fallback: string, maxLen = 80): string {
  if (isPlaceholderText(value)) return fallback;
  const cleaned = (value as string).trim().slice(0, maxLen);
  return cleaned || fallback;
}

function sanitizeFacilityText(value: unknown, fallback: string, maxLen = 80): string {
  if (isPlaceholderText(value) || isGenericFacilityLabel(value)) return fallback;
  const cleaned = (value as string).trim().slice(0, maxLen);
  return cleaned || fallback;
}

function hostnameFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "") || "Official Source";
  } catch {
    return "Official Source";
  }
}

function normalizeCountryCode(
  rawCountry: unknown,
  countryHint: "JP" | "US" | "GLOBAL",
): string | undefined {
  if (typeof rawCountry === "string") {
    const code = rawCountry.trim().toUpperCase();
    const mapped = code === "UK" ? "GB" : code;
    if (/^[A-Z]{2}$/.test(mapped) && mapped !== "XK") {
      return mapped;
    }
  }
  if (countryHint === "JP" || countryHint === "US") {
    return countryHint;
  }
  return undefined;
}

function buildPriorityTerms(
  sanitizedArea: string,
  resolvedPostal: ResolvedPostalArea | null,
): string[] {
  const rawTerms = [
    resolvedPostal?.townJa,
    resolvedPostal?.townRootJa,
    "一次避難所",
    "指定避難所",
    "福祉避難所",
    "災害時給水ステーション",
    "給水所",
    "配水所",
    "応急給水",
    "避難所",
    resolvedPostal?.municipalityJa,
    resolvedPostal?.cityBaseJa,
    resolvedPostal?.municipalityEn,
    "evacuation shelter",
    "water station",
    !BARE_JP_POSTAL_RE.test(sanitizedArea) ? sanitizedArea : undefined,
  ];
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const term of rawTerms) {
    if (!term) continue;
    const key = term.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      terms.push(term);
    }
  }
  return terms;
}

function buildInitialUserPrompt(
  sanitizedArea: string,
  countryHint: "JP" | "US" | "GLOBAL",
  resolvedPostal: ResolvedPostalArea | null,
): string {
  const jsonSpec =
    `When ready, respond ONLY with a JSON object having keys: ` +
    `areaLabelEn, areaLabelJa, meetingShelterEn, meetingShelterJa, ` +
    `waterStationEn, waterStationJa, winterLowC (number), walkMinutes (integer 5-35), ` +
    `citationUrls (string[], up to ${MAX_CITATIONS} official source URLs returned by web_search).`;

  if (countryHint === "JP" && resolvedPostal?.municipalityJa) {
    const municipality = resolvedPostal.municipalityJa;
    const prefecture = resolvedPostal.prefectureJa ?? "";
    const district = resolvedPostal.townJa || resolvedPostal.townRootJa || "";
    const bousaiHint =
      resolvedPostal.prefectureBousai?.queryHint ||
      (prefecture ? `${prefecture} 防災マップ` : "防災マップ");
    const locationEn = [
      resolvedPostal.townEn,
      resolvedPostal.municipalityEn,
      resolvedPostal.prefectureEn,
    ]
      .filter(Boolean)
      .join(", ");

    const q1 = `${municipality} 震災 避難所一覧 ${district} 指定避難所`.replace(/\s+/g, " ").trim();
    const q2 = `${municipality} 災害時給水ステーション 応急給水拠点 ${district}`.replace(/\s+/g, " ").trim();
    const q3 = `${municipality} 防災マップ ハザードマップ ${bousaiHint}`.replace(/\s+/g, " ").trim();

    return (
      `Find official Japanese municipal and prefectural disaster-preparedness information for ` +
      `${prefecture} ${municipality} ${resolvedPostal.townJa ?? ""}`.trim() +
      ` (district root: ${resolvedPostal.townRootJa ?? municipality}, postal code: ${resolvedPostal.postalCode}` +
      `${locationEn ? `, English: ${locationEn}` : ""}). ` +
      `JMA January nighttime low baseline: ${resolvedPostal.estimatedWinterLowC}°C. ` +
      `IMPORTANT: Do NOT include the postal code (${resolvedPostal.postalCode}) in shelter, water, or map search queries — Japanese municipal sites list municipality and town names, not postal codes. ` +
      `Run these 3 web_search calls in parallel with country="JP":\n` +
      `1) "${q1}"\n` +
      `2) "${q2}"\n` +
      `3) "${q3}"\n` +
      `From the official results, choose: ` +
      `1) one real primary designated earthquake shelter (一次避難所 / 指定避難所) located in or closest to ${resolvedPostal.townJa || municipality} (inspect town names listed beside shelters), ` +
      `2) one real emergency water station (災害時給水ステーション / 応急給水拠点) closest to that district, and ` +
      `3) winterLowC (°C, using ${resolvedPostal.estimatedWinterLowC} if results do not specify climate). ` +
      `Never return placeholders (不明, N/A, Unknown) or street/lot numbers. ` +
      `Include up to ${MAX_CITATIONS} official citationUrls prioritizing earthquake shelters, emergency water station, flood shelters, municipal disaster/hazard maps, and prefectural disaster map. ` +
      jsonSpec
    );
  }

  if (countryHint === "JP") {
    if (BARE_JP_POSTAL_RE.test(sanitizedArea)) {
      return (
        `Find official Japanese disaster-preparedness information for Japanese postal code "${sanitizedArea}". ` +
        `Round 1: call web_search (country="JP") with "${sanitizedArea} 郵便番号 市区町村 町域" to determine the prefecture, municipality, and town name. ` +
        `Round 2: do NOT put "${sanitizedArea}" into disaster queries; instead search in Japanese using ONLY the discovered municipality and town name for: ` +
        `1) "<municipality> 震災 避難所一覧 <town> 指定避難所", ` +
        `2) "<municipality> 災害時給水ステーション 応急給水拠点 <town>", and ` +
        `3) "<municipality> 防災マップ ハザードマップ <prefecture> 防災マップ". ` +
        `Choose one real designated earthquake shelter and one real emergency water station, never include street addresses or placeholders (不明, N/A, Unknown). ` +
        jsonSpec
      );
    }

    return (
      `Find official Japanese disaster-preparedness information for municipality/area "${sanitizedArea}". ` +
      `Run up to 3 parallel web_search calls in Japanese with country="JP":\n` +
      `1) "${sanitizedArea} 震災 避難所一覧 指定避難所"\n` +
      `2) "${sanitizedArea} 災害時給水ステーション 応急給水拠点"\n` +
      `3) "${sanitizedArea} 防災マップ ハザードマップ"\n` +
      `Choose one real designated earthquake shelter, one real emergency water station, and typical January nighttime low temperature (°C). ` +
      `Never include street addresses or placeholders (不明, N/A, Unknown). ` +
      jsonSpec
    );
  }

  const usContext =
    resolvedPostal?.country === "US" && resolvedPostal.municipalityEn
      ? `${resolvedPostal.municipalityEn}${resolvedPostal.prefectureEn ? `, ${resolvedPostal.prefectureEn}` : ""} (${resolvedPostal.postalCode})`
      : sanitizedArea;

  return (
    `Find official disaster-preparedness information for coarse area "${usContext}" ` +
    `(country hint: ${countryHint}). Use 2-3 parallel web_search calls targeting official .gov or municipal pages to identify: ` +
    `1) municipality name, 2) one SPECIFIC NAMED public evacuation shelter, school, community center, or emergency hub (e.g., Seattle Emergency Communication Hub / Community Center), ` +
    `3) one SPECIFIC NAMED municipal water utility or emergency water distribution site, and 4) typical January nighttime low temperature (°C). ` +
    `Never return generic labels like "Shelter", "Water Station", "シェルター", or "給水所", and never include street addresses, personal info, or placeholders (Unknown, N/A). ` +
    jsonSpec
  );
}

function normalizeUrlForLookup(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

function mergeEvidence(
  evidenceMap: Map<string, StoredEvidence>,
  citationMap: Map<string, StoredEvidence>,
  entry: StoredEvidence,
): void {
  const existingCite = citationMap.get(entry.url);
  if (!existingCite || entry.score > existingCite.score || entry.snippet.length > existingCite.snippet.length) {
    citationMap.set(entry.url, {
      title: entry.title,
      url: entry.url,
      snippet: existingCite && existingCite.snippet.length > entry.snippet.length ? existingCite.snippet : entry.snippet,
      score: Math.max(existingCite?.score ?? -Infinity, entry.score),
      official: entry.official || Boolean(existingCite?.official),
    });
  }

  const existing = evidenceMap.get(entry.url);
  if (existing) {
    evidenceMap.set(entry.url, {
      title: entry.title,
      url: entry.url,
      snippet: entry.snippet.length > existing.snippet.length ? entry.snippet : existing.snippet,
      score: Math.max(existing.score, entry.score),
      official: entry.official || existing.official,
    });
    return;
  }

  if (evidenceMap.size < MAX_EVIDENCE_ITEMS) {
    evidenceMap.set(entry.url, entry);
    return;
  }

  // Replace the lowest-scored entry when a higher-scoring result arrives.
  let lowestUrl = "";
  let lowestScore = Infinity;
  for (const [k, v] of evidenceMap.entries()) {
    if (v.score < lowestScore) {
      lowestScore = v.score;
      lowestUrl = k;
    }
  }
  if (lowestUrl && entry.score > lowestScore) {
    evidenceMap.delete(lowestUrl);
    evidenceMap.set(entry.url, entry);
  }
}

/**
 * Runs a lightweight in-app Bedrock Converse tool-use loop (Nova Lite, maxTokens 1024,
 * max 3 tool rounds / max 4 InvokeWebSearch calls, plus 1 tool-free synthesis turn)
 * enriched by deterministic postal-code resolution and official-domain ranking.
 * Falls back cleanly to deterministic offline presets when AWS credentials are unavailable.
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

  const postalResolverFn = deps?.resolvePostal ?? resolvePostalCode;
  const resolvedPostal = await postalResolverFn(sanitizedArea, countryHint).catch(
    () => null,
  );

  const relevanceContext: SearchRelevanceContext = {
    municipalityJa: resolvedPostal?.municipalityJa,
    cityBaseJa: resolvedPostal?.cityBaseJa,
    municipalityEn: resolvedPostal?.municipalityEn,
    townJa: resolvedPostal?.townJa,
    townRootJa: resolvedPostal?.townRootJa,
  };
  const priorityTerms = buildPriorityTerms(sanitizedArea, resolvedPostal);

  const citationMap = new Map<string, StoredEvidence>();
  const evidenceMap = new Map<string, StoredEvidence>();
  let searchCallCount = 0;
  let rescueTriggered = false;

  const messages: Message[] = [
    {
      role: "user",
      content: [
        {
          text: buildInitialUserPrompt(sanitizedArea, countryHint, resolvedPostal),
        },
      ],
    },
  ];

  const ingestResults = (
    results: Array<{ title?: string; url?: string; text?: string }>,
  ): Array<{ title: string; url: string; snippet: string }> => {
    const scored = results
      .map((item) => {
        const url = typeof item.url === "string" ? item.url.trim() : "";
        const rawText = typeof item.text === "string" ? item.text : "";
        const title = sanitizeShortText(
          item.title,
          url ? hostnameFromUrl(url) : "Official Source",
          120,
        );
        const official = isOfficialDomain(url);
        const score = scoreSearchResult({ url, title, text: rawText }, relevanceContext);
        return { url, title, rawText, official, score };
      })
      .sort((a, b) => b.score - a.score);

    const compactForModel: Array<{ title: string; url: string; snippet: string }> = [];
    for (const [idx, item] of scored.entries()) {
      const snippet = extractFocusedSnippet(
        item.rawText,
        priorityTerms,
        idx < 3 ? 850 : 550,
      );
      if (item.url && /^https?:\/\//i.test(item.url)) {
        mergeEvidence(evidenceMap, citationMap, {
          title: item.title,
          url: item.url,
          snippet,
          score: item.score,
          official: item.official,
        });
      }
      if (idx < 6) {
        compactForModel.push({ title: item.title, url: item.url, snippet });
      }
    }
    return compactForModel;
  };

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
              text:
                "You are a concise disaster-shelter lookup assistant. Always call web_search for official municipal and prefectural sources (in Japanese for Japan, without bare postal codes in shelter/water queries) and reply with clean JSON only once grounded.",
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
        { abortSignal: AbortSignal.timeout(10_000) },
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
      const exhaustedResults = new Map<string, { toolResult: { toolUseId: string; content: Array<{ text: string }> } }>();
      const reservedCalls: Array<{
        toolUseId: string;
        safeQuery: string;
        country?: string;
      }> = [];

      for (const block of toolUses) {
        const toolUse = block.toolUse;
        if (!toolUse?.toolUseId || toolUse.name !== "web_search") continue;

        if (searchCallCount >= MAX_SEARCH_CALLS) {
          exhaustedResults.set(toolUse.toolUseId, {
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
        const safeQuery =
          sanitizeSearchQuery(rawQuery, MAX_QUERY_LEN) ||
          resolvedPostal?.municipalityJa ||
          sanitizedArea;
        const country = normalizeCountryCode(rawInput.country, countryHint);

        searchCallCount++;
        reservedCalls.push({
          toolUseId: toolUse.toolUseId,
          safeQuery,
          country,
        });
      }

      if (reservedCalls.length === 0 && exhaustedResults.size === 0) break;

      const executedMap = new Map<
        string,
        { compactResults?: Array<{ title: string; url: string; snippet: string }>; failed?: boolean }
      >();

      if (reservedCalls.length > 0) {
        phase = "web_search";
        const settled = await Promise.all(
          reservedCalls.map(async (call) => {
            try {
              const searchResp = await agentCore.send(
                new InvokeWebSearchCommand({
                  webSearchId: "web-search.v1",
                  searchQuery: call.safeQuery,
                  maxResults: MAX_RESULTS_PER_SEARCH,
                  ...(call.country ? { userLocation: { country: call.country } } : {}),
                }),
                { abortSignal: AbortSignal.timeout(10_000) },
              );
              return { call, ok: true as const, results: searchResp.results ?? [] };
            } catch (error) {
              return { call, ok: false as const, error };
            }
          }),
        );

        const anySucceeded = settled.some((entry) => entry.ok);
        const firstFailure = settled.find((entry) => !entry.ok);
        if (!anySucceeded && citationMap.size === 0 && firstFailure && !firstFailure.ok) {
          throw firstFailure.error;
        }

        for (const entry of settled) {
          if (entry.ok) {
            executedMap.set(entry.call.toolUseId, {
              compactResults: ingestResults(entry.results),
            });
          } else {
            const errName =
              entry.error instanceof Error && entry.error.name
                ? entry.error.name
                : "UnknownError";
            console.warn("[area-lookup] partial web_search error:", {
              errorName: errName,
              region,
              searchCalls: searchCallCount,
            });
            executedMap.set(entry.call.toolUseId, { failed: true });
          }
        }
      }

      const stopInstruction = isLastToolRound || searchCallCount >= MAX_SEARCH_CALLS;
      const toolResultBlocks = [];
      for (const block of toolUses) {
        const toolUseId = block.toolUse?.toolUseId;
        if (!toolUseId || block.toolUse?.name !== "web_search") continue;
        const exhausted = exhaustedResults.get(toolUseId);
        if (exhausted) {
          toolResultBlocks.push(exhausted);
          continue;
        }
        const executed = executedMap.get(toolUseId);
        if (!executed) continue;
        const payload = executed.failed
          ? { results: [], error: "search_failed" }
          : stopInstruction
            ? {
                results: executed.compactResults ?? [],
                instruction:
                  "Search phase complete. Output ONLY the final JSON object now without calling web_search again.",
              }
            : { results: executed.compactResults ?? [] };
        toolResultBlocks.push({
          toolResult: {
            toolUseId,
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

    // Official-source rescue fallback if no official municipal/prefectural hit was returned
    const hasOfficialHit = Array.from(citationMap.values()).some(
      (c) => c.official && c.score >= OFFICIAL_SCORE_THRESHOLD,
    );
    if (!hasOfficialHit && searchCallCount < MAX_SEARCH_CALLS && countryHint === "JP") {
      const targetMunicipality =
        resolvedPostal?.municipalityJa ||
        (!BARE_JP_POSTAL_RE.test(sanitizedArea) ? sanitizedArea : "");
      if (targetMunicipality) {
        const district = resolvedPostal?.townRootJa || resolvedPostal?.townJa || "";
        const bousaiHint =
          resolvedPostal?.prefectureBousai?.queryHint ||
          (resolvedPostal?.prefectureJa
            ? `${resolvedPostal.prefectureJa} 防災マップ`
            : "防災マップ");
        const rescueCandidates = [
          `${targetMunicipality} 震災 避難所一覧 ${district} 指定避難所`,
          `${targetMunicipality} 災害時給水ステーション 応急給水拠点 ${bousaiHint}`,
        ]
          .map((q) => sanitizeSearchQuery(q, MAX_QUERY_LEN))
          .filter(Boolean)
          .slice(0, Math.min(2, MAX_SEARCH_CALLS - searchCallCount));

        if (rescueCandidates.length > 0) {
          phase = "web_search";
          rescueTriggered = true;
          searchCallCount += rescueCandidates.length;
          const rescueSettled = await Promise.all(
            rescueCandidates.map(async (q) => {
              try {
                const resp = await agentCore.send(
                  new InvokeWebSearchCommand({
                    webSearchId: "web-search.v1",
                    searchQuery: q,
                    maxResults: MAX_RESULTS_PER_SEARCH,
                    userLocation: { country: "JP" },
                  }),
                  { abortSignal: AbortSignal.timeout(10_000) },
                );
                return { ok: true as const, results: resp.results ?? [] };
              } catch (error) {
                return { ok: false as const, error };
              }
            }),
          );
          for (const entry of rescueSettled) {
            if (entry.ok) {
              ingestResults(entry.results);
            } else {
              const errName =
                entry.error instanceof Error && entry.error.name
                  ? entry.error.name
                  : "UnknownError";
              console.warn("[area-lookup] rescue web_search error:", {
                errorName: errName,
                region,
                searchCalls: searchCallCount,
              });
            }
          }
        }
      }
    }

    let parsed = extractJsonObject(finalText);
    const needsSynthesis =
      !parsed ||
      rescueTriggered ||
      isPlaceholderText(parsed.meetingShelterJa) ||
      isPlaceholderText(parsed.waterStationJa) ||
      isGenericFacilityLabel(parsed.meetingShelterJa) ||
      isGenericFacilityLabel(parsed.waterStationJa) ||
      isGenericFacilityLabel(parsed.meetingShelterEn) ||
      isGenericFacilityLabel(parsed.waterStationEn);

    if (needsSynthesis && evidenceMap.size > 0) {
      // Run a fresh tool-free synthesis turn so Nova Lite grounds cleanly on ranked evidence.
      phase = "synthesize";
      const sortedEvidence = Array.from(evidenceMap.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_SYNTHESIS_EVIDENCE)
        .map(({ title, url, snippet, official }) => ({
          title,
          url,
          snippet,
          official,
        }));

      const resolvedNote = resolvedPostal
        ? `Resolved postal area: ${JSON.stringify({
            postalCode: resolvedPostal.postalCode,
            prefectureJa: resolvedPostal.prefectureJa,
            municipalityJa: resolvedPostal.municipalityJa,
            townJa: resolvedPostal.townJa,
            townRootJa: resolvedPostal.townRootJa,
            prefectureEn: resolvedPostal.prefectureEn,
            municipalityEn: resolvedPostal.municipalityEn,
            townEn: resolvedPostal.townEn,
            jmaJanuaryLowC: resolvedPostal.estimatedWinterLowC,
          })}\n`
        : "";

      const synthResponse = await bedrock.send(
        new ConverseCommand({
          modelId,
          system: [
            {
              text: "You output ONLY a single valid JSON object grounded strictly in the provided evidence. Prioritize official (.lg.jp / .go.jp / .gov) municipal pages. Do not output thinking tags, markdown commentary, placeholders (不明, N/A, Unknown), generic facility words (Shelter, Water Station, シェルター, 給水所), or extra prose.",
            },
          ],
          messages: [
            {
              role: "user",
              content: [
                {
                  text:
                    `Synthesize disaster-preparedness data for coarse area "${sanitizedArea}" (country hint: ${countryHint}) ` +
                    `using ONLY the ranked evidence JSON below. Never include street addresses, personal info, or placeholders.\n` +
                    resolvedNote +
                    `Return ONLY a JSON object with keys: ` +
                    `areaLabelEn, areaLabelJa, meetingShelterEn, meetingShelterJa, ` +
                    `waterStationEn, waterStationJa, winterLowC (number), walkMinutes (integer 5-35), ` +
                    `citationUrls (string[], up to ${MAX_CITATIONS} URLs chosen ONLY from url values present in the evidence, preferring official municipal/prefectural pages).\n\n` +
                    `Evidence:\n${JSON.stringify(sortedEvidence)}`,
                },
              ],
            },
          ],
          inferenceConfig: {
            maxTokens: MAX_OUTPUT_TOKENS,
            temperature: 0,
          },
        }),
        { abortSignal: AbortSignal.timeout(10_000) },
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
        postalResolved: Boolean(resolvedPostal),
        rescueTriggered,
      });
      return resolvePresetArea(sanitizedArea, resolvedPostal);
    }

    // Match citation URLs verbatim against InvokeWebSearch results (Acceptable Use compliant)
    const normalizedLookup = new Map<string, StoredEvidence>();
    for (const entry of citationMap.values()) {
      normalizedLookup.set(normalizeUrlForLookup(entry.url), entry);
    }

    const validatedEntries: StoredEvidence[] = [];
    const seenUrls = new Set<string>();
    for (const url of parsed.citationUrls ?? []) {
      if (typeof url !== "string") continue;
      const hit =
        citationMap.get(url) ?? normalizedLookup.get(normalizeUrlForLookup(url));
      if (hit && !seenUrls.has(hit.url)) {
        seenUrls.add(hit.url);
        validatedEntries.push(hit);
      }
    }

    // Supplement with remaining official municipal/prefectural hits up to MAX_CITATIONS
    const rankedAll = Array.from(citationMap.values()).sort(
      (a, b) => b.score - a.score,
    );
    for (const candidate of rankedAll) {
      if (validatedEntries.length >= MAX_CITATIONS) break;
      if (
        candidate.official &&
        candidate.score >= OFFICIAL_SCORE_THRESHOLD &&
        !seenUrls.has(candidate.url)
      ) {
        seenUrls.add(candidate.url);
        validatedEntries.push(candidate);
      }
    }

    if (validatedEntries.length === 0) {
      for (const candidate of rankedAll.slice(0, 4)) {
        if (!seenUrls.has(candidate.url)) {
          seenUrls.add(candidate.url);
          validatedEntries.push(candidate);
        }
      }
    }

    const citations: CitationLink[] = validatedEntries
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_CITATIONS)
      .map(({ title, url }) => ({ title, url }));

    const fallback = resolvePresetArea(sanitizedArea, resolvedPostal);
    const winterLowC = clampNumber(
      parsed.winterLowC,
      -25,
      20,
      resolvedPostal?.estimatedWinterLowC ?? fallback.winterLowC,
    );
    const walkMinutes = clampNumber(parsed.walkMinutes, 3, 60, fallback.walkMinutes);
    const officialHits = rankedAll.filter(
      (c) => c.official && c.score >= OFFICIAL_SCORE_THRESHOLD,
    ).length;

    console.info("[area-lookup] agentcore live ok:", {
      region,
      modelId,
      searchCalls: searchCallCount,
      citations: citations.length,
      postalResolved: Boolean(resolvedPostal),
      officialHits,
      rescueTriggered,
    });

    const areaLabelEn = sanitizeShortText(parsed.areaLabelEn, fallback.areaLabel.en);
    const areaLabelJa = sanitizeShortText(parsed.areaLabelJa, fallback.areaLabel.ja);
    const postalArea = resolvedPostal?.postalCode ?? sanitizedArea;
    const inferredProfile = inferAreaDisasterProfile(
      {
        queryKey: sanitizedArea,
        postalArea,
        areaLabel: { en: areaLabelEn, ja: areaLabelJa },
        countryHint,
      },
      resolvedPostal,
    );

    const meetingShelter = {
      en: sanitizeFacilityText(parsed.meetingShelterEn, fallback.meetingShelter.en),
      ja: sanitizeFacilityText(parsed.meetingShelterJa, fallback.meetingShelter.ja),
    };
    const waterStation = {
      en: sanitizeFacilityText(parsed.waterStationEn, fallback.waterStation.en),
      ja: sanitizeFacilityText(parsed.waterStationJa, fallback.waterStation.ja),
    };
    const shelterUnconfirmed =
      fallback.isEstimate === true &&
      meetingShelter.en === fallback.meetingShelter.en &&
      meetingShelter.ja === fallback.meetingShelter.ja;

    return {
      queryKey: sanitizedArea,
      postalArea,
      country: inferredProfile.country,
      areaLabel: {
        en: areaLabelEn,
        ja: areaLabelJa,
      },
      meetingShelter,
      waterStation,
      winterLowC,
      walkMinutes,
      heatLossRisk: getHeatLossRisk(winterLowC),
      sourceMode: "agentcore",
      citations,
      defaultScenarioId: inferredProfile.scenarioId,
      tsunamiBand: inferredProfile.tsunamiBand,
      tsunamiSummary: inferredProfile.tsunamiSummary,
      ...(shelterUnconfirmed ? { isEstimate: true } : {}),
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
      postalResolved: Boolean(resolvedPostal),
      rescueTriggered,
    });
    return resolvePresetArea(sanitizedArea, resolvedPostal);
  }
}
