import { afterEach, describe, expect, it, vi } from "vitest";
import { InvokeWebSearchCommand } from "@aws-sdk/client-bedrock-agentcore";
import { ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import { lookupAreaWithAgent } from "../areaLookupAgent";

const ENV_KEYS = [
  "SURVIVE72_OFFLINE_PRESETS_ONLY",
  "AMPLIFY_ENVIRONMENT_NAME",
  "AMPLIFY_DEPLOYMENT_ID",
  "AWS_EXECUTION_ENV",
  "AWS_LAMBDA_FUNCTION_NAME",
  "AWS_ACCESS_KEY_ID",
  "AWS_WEB_IDENTITY_TOKEN_FILE",
  "AWS_CONTAINER_CREDENTIALS_FULL_URI",
  "AWS_CONTAINER_CREDENTIALS_RELATIVE_URI",
  "AWS_PROFILE",
] as const;

const savedEnv = new Map<string, string | undefined>();
for (const key of ENV_KEYS) {
  savedEnv.set(key, process.env[key]);
}

afterEach(() => {
  for (const key of ENV_KEYS) {
    const val = savedEnv.get(key);
    if (val === undefined) delete process.env[key];
    else process.env[key] = val;
  }
  vi.restoreAllMocks();
});

describe("lookupAreaWithAgent", () => {
  it("returns preset immediately without calling AWS when credentials are absent", async () => {
    for (const key of ENV_KEYS) delete process.env[key];
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const bedrockSend = vi.fn();
    const agentCoreSend = vi.fn();

    const result = await lookupAreaWithAgent("182-0026", "JP", {
      bedrock: { send: bedrockSend },
      agentCore: { send: agentCoreSend },
    });

    expect(result.sourceMode).toBe("preset");
    expect(bedrockSend).not.toHaveBeenCalled();
    expect(agentCoreSend).not.toHaveBeenCalled();
    expect(infoSpy).toHaveBeenCalledTimes(1);
    expect(String(infoSpy.mock.calls[0]?.[0])).toContain("skipped live");
  });

  it("synthesizes JSON after 3 tool rounds, enforces maxTokens=1024, and strips hallucinated citation URLs", async () => {
    const bedrockCalls: ConverseCommand[] = [];
    const searchCalls: InvokeWebSearchCommand[] = [];
    let turn = 0;

    const bedrockSend = vi.fn(async (cmd: unknown) => {
      const c = cmd as ConverseCommand;
      bedrockCalls.push(c);
      turn++;
      if (turn <= 3) {
        return {
          stopReason: "tool_use",
          output: {
            message: {
              role: "assistant",
              content: [
                {
                  toolUse: {
                    toolUseId: `tool-${turn}`,
                    name: "web_search",
                    input: { searchQuery: `Chofu disaster info step ${turn}`, country: "JP" },
                  },
                },
              ],
            },
          },
        };
      }
      return {
        stopReason: "end_turn",
        output: {
          message: {
            role: "assistant",
            content: [
              {
                text: JSON.stringify({
                  areaLabelEn: "Chofu, Tokyo",
                  areaLabelJa: "東京都調布市",
                  meetingShelterEn: "Chofu First Elementary School",
                  meetingShelterJa: "調布市立第一小学校",
                  waterStationEn: "Chofu City Hall Water Station",
                  waterStationJa: "調布市役所 応急給水拠点",
                  winterLowC: 1,
                  walkMinutes: 11,
                  citationUrls: [
                    "https://www.city.chofu.lg.jp/bousai/shelter",
                    "https://hallucinated.example.invalid/fake",
                  ],
                }),
              },
            ],
          },
        },
      };
    });

    const agentCoreSend = vi.fn(async (cmd: unknown) => {
      searchCalls.push(cmd as InvokeWebSearchCommand);
      return {
        results: [
          {
            title: "Chofu Official Shelter Page",
            url: "https://www.city.chofu.lg.jp/bousai/shelter",
            text: "Designated evacuation shelter info.",
          },
        ],
      };
    });

    vi.spyOn(console, "info").mockImplementation(() => {});

    const res = await lookupAreaWithAgent("182-0026", "JP", {
      bedrock: { send: bedrockSend },
      agentCore: { send: agentCoreSend },
      forceLive: true,
    });

    expect(res.sourceMode).toBe("agentcore");
    expect(bedrockCalls).toHaveLength(4); // 3 tool rounds + 1 tool-free synthesis turn
    for (const [idx, call] of bedrockCalls.entries()) {
      expect(call.input.inferenceConfig?.maxTokens).toBe(1024);
      if (idx < 3) {
        expect(call.input.toolConfig?.tools?.length).toBeGreaterThan(0);
      } else {
        expect(call.input.toolConfig).toBeUndefined();
      }
    }
    expect(searchCalls).toHaveLength(3);
    expect(searchCalls[0].input.webSearchId).toBe("web-search.v1");
    expect(res.citations).toEqual([
      {
        title: "Chofu Official Shelter Page",
        url: "https://www.city.chofu.lg.jp/bousai/shelter",
      },
    ]);
    expect(res.citations.some((c) => c.url.includes("hallucinated"))).toBe(false);
  });

  it("caps InvokeWebSearch calls at 4 even when the model requests more", async () => {
    let searchCount = 0;
    let turn = 0;

    const bedrockSend = vi.fn(async () => {
      turn++;
      if (turn === 1) {
        return {
          stopReason: "tool_use",
          output: {
            message: {
              role: "assistant",
              content: Array.from({ length: 6 }, (_, i) => ({
                toolUse: {
                  toolUseId: `batch-${i}`,
                  name: "web_search",
                  input: { searchQuery: `Setagaya query ${i}`, country: "JP" },
                },
              })),
            },
          },
        };
      }
      return {
        stopReason: "end_turn",
        output: {
          message: {
            role: "assistant",
            content: [
              {
                text: JSON.stringify({
                  areaLabelEn: "Setagaya, Tokyo",
                  areaLabelJa: "東京都世田谷区",
                  meetingShelterEn: "Setagaya Elem. School",
                  meetingShelterJa: "世田谷小学校",
                  waterStationEn: "Setagaya Water Point",
                  waterStationJa: "世田谷給水拠点",
                  winterLowC: 2,
                  walkMinutes: 10,
                  citationUrls: ["https://www.city.setagaya.lg.jp/bousai"],
                }),
              },
            ],
          },
        },
      };
    });

    const agentCoreSend = vi.fn(async () => {
      searchCount++;
      return {
        results: [
          {
            title: "Setagaya Bousai",
            url: "https://www.city.setagaya.lg.jp/bousai",
            text: "Official shelter data.",
          },
        ],
      };
    });

    vi.spyOn(console, "info").mockImplementation(() => {});

    const res = await lookupAreaWithAgent("154-0001", "JP", {
      bedrock: { send: bedrockSend },
      agentCore: { send: agentCoreSend },
      forceLive: true,
    });

    expect(searchCount).toBe(4);
    expect(res.sourceMode).toBe("agentcore");
  });

  it("attempts live lookup when AMPLIFY_ENVIRONMENT_NAME is set even without AWS_ACCESS_KEY_ID", async () => {
    for (const key of ENV_KEYS) delete process.env[key];
    process.env.AMPLIFY_ENVIRONMENT_NAME = "preview";
    vi.spyOn(console, "info").mockImplementation(() => {});

    let turn = 0;
    const bedrockSend = vi.fn(async () => {
      turn++;
      if (turn === 1) {
        return {
          stopReason: "tool_use",
          output: {
            message: {
              role: "assistant",
              content: [
                {
                  toolUse: {
                    toolUseId: "amp-1",
                    name: "web_search",
                    input: { searchQuery: "154-0001 shelter", country: "JP" },
                  },
                },
              ],
            },
          },
        };
      }
      return {
        stopReason: "end_turn",
        output: {
          message: {
            role: "assistant",
            content: [
              {
                text: JSON.stringify({
                  areaLabelEn: "Setagaya, Tokyo",
                  areaLabelJa: "東京都世田谷区",
                  meetingShelterEn: "Setagaya Elem. School",
                  meetingShelterJa: "世田谷小学校",
                  waterStationEn: "Setagaya Water Point",
                  waterStationJa: "世田谷給水拠点",
                  winterLowC: 2,
                  walkMinutes: 10,
                  citationUrls: ["https://www.city.setagaya.lg.jp/bousai"],
                }),
              },
            ],
          },
        },
      };
    });

    const agentCoreSend = vi.fn(async () => ({
      results: [
        {
          title: "Setagaya Bousai",
          url: "https://www.city.setagaya.lg.jp/bousai",
          text: "Official shelter data.",
        },
      ],
    }));

    const res = await lookupAreaWithAgent("154-0001", "JP", {
      bedrock: { send: bedrockSend },
      agentCore: { send: agentCoreSend },
    });

    expect(bedrockSend).toHaveBeenCalled();
    expect(agentCoreSend).toHaveBeenCalledTimes(1);
    expect(res.sourceMode).toBe("agentcore");
  });

  it("strips thinking tags with braces and parses fenced JSON cleanly", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    let turn = 0;

    const bedrockSend = vi.fn(async () => {
      turn++;
      if (turn === 1) {
        return {
          stopReason: "tool_use",
          output: {
            message: {
              role: "assistant",
              content: [
                {
                  toolUse: {
                    toolUseId: "think-1",
                    name: "web_search",
                    input: { searchQuery: "154-0001 shelter", country: "JP" },
                  },
                },
              ],
            },
          },
        };
      }
      return {
        stopReason: "end_turn",
        output: {
          message: {
            role: "assistant",
            content: [
              {
                text:
                  "<thinking>considering {brace} and choosing Setagaya shelter</thinking>\n" +
                  "```json\n" +
                  JSON.stringify({
                    areaLabelEn: "Setagaya, Tokyo",
                    areaLabelJa: "東京都世田谷区",
                    meetingShelterEn: "Setagaya Elem. School",
                    meetingShelterJa: "世田谷小学校",
                    waterStationEn: "Setagaya Water Point",
                    waterStationJa: "世田谷給水拠点",
                    winterLowC: 2,
                    walkMinutes: 10,
                    citationUrls: ["https://www.city.setagaya.lg.jp/bousai"],
                  }) +
                  "\n```",
              },
            ],
          },
        },
      };
    });

    const agentCoreSend = vi.fn(async () => ({
      results: [
        {
          title: "Setagaya Bousai",
          url: "https://www.city.setagaya.lg.jp/bousai",
          text: "Official shelter data.",
        },
      ],
    }));

    const res = await lookupAreaWithAgent("154-0001", "JP", {
      bedrock: { send: bedrockSend },
      agentCore: { send: agentCoreSend },
      forceLive: true,
    });

    expect(res.sourceMode).toBe("agentcore");
    expect(res.areaLabel.ja).toBe("東京都世田谷区");
    expect(res.citations).toEqual([
      { title: "Setagaya Bousai", url: "https://www.city.setagaya.lg.jp/bousai" },
    ]);
  });

  it("falls back cleanly to preset when Bedrock throws AccessDeniedException", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const err = Object.assign(new Error("not authorized"), {
      name: "AccessDeniedException",
      $metadata: { httpStatusCode: 403 },
    });

    const res = await lookupAreaWithAgent("98109", "US", {
      bedrock: {
        send: vi.fn(async () => {
          throw err;
        }),
      },
      agentCore: { send: vi.fn() },
      forceLive: true,
    });

    expect(res.sourceMode).toBe("preset");
    expect(res.postalArea).toBe("98109");
    expect(warnSpy).toHaveBeenCalledTimes(1);
    const loggedJson = JSON.stringify(warnSpy.mock.calls[0]);
    expect(loggedJson).toContain("converse");
    expect(loggedJson).toContain("AccessDeniedException");
    expect(loggedJson).toContain("403");
    expect(loggedJson).not.toContain("98109");
  });
});
