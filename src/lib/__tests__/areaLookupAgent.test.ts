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

  it("uses resolved JP postal info, preserves Katakana ー, runs concurrent searches, and ranks up to 6 official URLs", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const bedrockPrompts: string[] = [];
    const searchInputs: Array<{ query?: string; maxResults?: number }> = [];
    let inFlight = 0;
    let maxInFlight = 0;
    let turn = 0;

    const bedrockSend = vi.fn(async (cmd: unknown) => {
      const c = cmd as ConverseCommand;
      const userText = c.input.messages?.[0]?.content?.[0]?.text ?? "";
      bedrockPrompts.push(userText);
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
                    toolUseId: "jp-1",
                    name: "web_search",
                    input: { searchQuery: "調布市 震災 避難所一覧 深大寺北町", country: "JP" },
                  },
                },
                {
                  toolUse: {
                    toolUseId: "jp-2",
                    name: "web_search",
                    input: {
                      searchQuery: "調布市 災害時給水ステーション ハザードマップ",
                      country: "JP",
                    },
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
                  areaLabelEn: "Jindaiji, Chofu, Tokyo",
                  areaLabelJa: "東京都調布市深大寺北町",
                  meetingShelterEn: "Kitanodai Elem. School",
                  meetingShelterJa: "調布市立北ノ台小学校",
                  waterStationEn: "Jindaiji Water Station",
                  waterStationJa: "深大寺給水所",
                  winterLowC: 1,
                  walkMinutes: 8,
                  citationUrls: [
                    "https://www.city.chofu.lg.jp/020090/p013113.html",
                    "https://www.city.chofu.lg.jp/020090/p013116.html",
                  ],
                }),
              },
            ],
          },
        },
      };
    });

    const agentCoreSend = vi.fn(async (cmd: unknown) => {
      const c = cmd as InvokeWebSearchCommand;
      searchInputs.push({
        query: c.input.searchQuery,
        maxResults: c.input.maxResults,
      });
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 15));
      inFlight--;

      if (c.input.searchQuery?.includes("避難所一覧")) {
        return {
          results: [
            {
              title: "調布市郵便番号一覧",
              url: "https://post.japanpost.jp/cgi-zip/zipcode.php",
              text: "182-0011 調布市 深大寺北町",
            },
            {
              title: "震災時の避難所一覧 - 調布市",
              url: "https://www.city.chofu.lg.jp/020090/p013113.html",
              text: "一次避難所 北ノ台小学校(深大寺北町2-41-1)",
            },
            {
              title: "風水害時の避難所一覧 - 調布市",
              url: "https://www.city.chofu.lg.jp/020090/p013107.html",
              text: "一次避難所 北ノ台小学校",
            },
            {
              title: "調布市議会議員ブログ",
              url: "https://www.komei.or.jp/km/chofu-example/",
              text: "調布市 防災について",
            },
          ],
        };
      }

      return {
        results: [
          {
            title: "災害時の飲料水の備蓄・供給(災害時給水ステーション) - 調布市",
            url: "https://www.city.chofu.lg.jp/020090/p013116.html",
            text: "深大寺給水所 深大寺南町5-56-1",
          },
          {
            title: "調布市防災マップ - 調布市",
            url: "https://www.city.chofu.lg.jp/020090/p013022.html",
            text: "調布市防災マップ",
          },
          {
            title: "調布市洪水・内水ハザードマップ - 調布市",
            url: "https://www.city.chofu.lg.jp/020090/p013021.html",
            text: "洪水・内水ハザードマップ",
          },
          {
            title: "東京都防災マップ",
            url: "https://map.bosai.metro.tokyo.lg.jp/",
            text: "東京都内の避難所・給水拠点",
          },
        ],
      };
    });

    const res = await lookupAreaWithAgent("182-0011", "JP", {
      bedrock: { send: bedrockSend },
      agentCore: { send: agentCoreSend },
      resolvePostal: async () => ({
        postalCode: "182-0011",
        country: "JP",
        prefectureCode: "13",
        prefectureJa: "東京都",
        municipalityJa: "調布市",
        townJa: "深大寺北町",
        townRootJa: "深大寺",
        prefectureEn: "Tokyo",
        municipalityEn: "Chofu",
        townEn: "Jindaijikitamachi",
        estimatedWinterLowC: 1,
        prefectureBousai: {
          title: "東京都防災マップ（東京都総務局総合防災部）",
          url: "https://map.bosai.metro.tokyo.lg.jp/",
          queryHint: "東京都防災マップ",
        },
      }),
      forceLive: true,
    });

    expect(bedrockPrompts[0]).toContain("調布市");
    expect(bedrockPrompts[0]).toContain("深大寺北町");
    expect(bedrockPrompts[0]).toContain("深大寺");
    expect(bedrockPrompts[0]).toContain("Do NOT include the postal code");

    expect(maxInFlight).toBe(2);
    expect(searchInputs.every((s) => s.maxResults === 8)).toBe(true);
    expect(searchInputs[1]?.query).toContain("災害時給水ステーション");
    expect(searchInputs[1]?.query).toContain("ハザードマップ");
    expect(searchInputs[1]?.query).not.toContain("ステ-ション");

    expect(res.sourceMode).toBe("agentcore");
    expect(res.postalArea).toBe("182-0011");
    expect(res.citations).toHaveLength(6);
    expect(res.citations.some((c) => c.url.includes("japanpost"))).toBe(false);
    expect(res.citations.some((c) => c.url.includes("komei.or.jp"))).toBe(false);
    expect(res.citations.some((c) => c.url.includes("p013113.html"))).toBe(true);
    expect(res.citations.some((c) => c.url.includes("p013116.html"))).toBe(true);
    expect(res.citations.some((c) => c.url.includes("map.bosai.metro.tokyo.lg.jp"))).toBe(
      true,
    );
  });

  it("extracts focused snippet windows past char offset 1000", async () => {
    const { extractFocusedSnippet } = await import("../areaLookupAgent");
    const longText =
      "前置きメニュー情報。".repeat(120) +
      " 一次避難所 北ノ台小学校(外部リンク)(深大寺北町2-41-1) " +
      "中間の補足文章。".repeat(60) +
      " 深大寺給水所 深大寺南町5-56-1 確保水量注意 ";

    expect(longText.indexOf("北ノ台小学校")).toBeGreaterThan(1000);
    const snippet = extractFocusedSnippet(longText, [
      "深大寺北町",
      "深大寺",
      "給水所",
      "一次避難所",
    ]);
    expect(snippet.length).toBeLessThanOrEqual(900);
    expect(snippet).toContain("北ノ台小学校(外部リンク)(深大寺北町2-41-1)");
    expect(snippet).toContain("深大寺給水所");
  });

  it("triggers rescue search when initial hits are non-official spam and grounds synthesis in rescued .lg.jp results", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const searchQueries: string[] = [];
    let converseTurn = 0;

    const bedrockSend = vi.fn(async () => {
      converseTurn++;
      if (converseTurn === 1) {
        return {
          stopReason: "tool_use",
          output: {
            message: {
              role: "assistant",
              content: [
                {
                  toolUse: {
                    toolUseId: "spam-1",
                    name: "web_search",
                    input: { searchQuery: "182-0011 shelter", country: "JP" },
                  },
                },
              ],
            },
          },
        };
      }
      if (converseTurn === 2) {
        return {
          stopReason: "end_turn",
          output: {
            message: {
              role: "assistant",
              content: [
                {
                  text: JSON.stringify({
                    areaLabelEn: "Chofu",
                    areaLabelJa: "東京都調布市",
                    meetingShelterEn: "Unknown",
                    meetingShelterJa: "不明",
                    waterStationEn: "N/A",
                    waterStationJa: "不明",
                    winterLowC: 1,
                    walkMinutes: 10,
                    citationUrls: ["https://zipcode.example.com/182-0011"],
                  }),
                },
              ],
            },
          },
        };
      }
      // Synthesis turn after rescue search
      return {
        stopReason: "end_turn",
        output: {
          message: {
            role: "assistant",
            content: [
              {
                text: JSON.stringify({
                  areaLabelEn: "Jindaiji, Chofu, Tokyo",
                  areaLabelJa: "東京都調布市深大寺北町",
                  meetingShelterEn: "Kitanodai Elem. School",
                  meetingShelterJa: "調布市立北ノ台小学校",
                  waterStationEn: "Jindaiji Water Station",
                  waterStationJa: "深大寺給水所",
                  winterLowC: 1,
                  walkMinutes: 9,
                  citationUrls: [
                    "https://www.city.chofu.lg.jp/020090/p013113.html",
                    "https://www.city.chofu.lg.jp/020090/p013116.html",
                  ],
                }),
              },
            ],
          },
        },
      };
    });

    const agentCoreSend = vi.fn(async (cmd: unknown) => {
      const q = (cmd as InvokeWebSearchCommand).input.searchQuery ?? "";
      searchQueries.push(q);
      if (searchQueries.length === 1) {
        return {
          results: [
            {
              title: "Postal directory",
              url: "https://zipcode.example.com/182-0011",
              text: "182-0011",
            },
          ],
        };
      }
      if (q.includes("避難所一覧")) {
        return {
          results: [
            {
              title: "震災時の避難所一覧 - 調布市",
              url: "https://www.city.chofu.lg.jp/020090/p013113.html",
              text: "北ノ台小学校(深大寺北町2-41-1)",
            },
          ],
        };
      }
      return {
        results: [
          {
            title: "災害時給水ステーション - 調布市",
            url: "https://www.city.chofu.lg.jp/020090/p013116.html",
            text: "深大寺給水所",
          },
        ],
      };
    });

    const res = await lookupAreaWithAgent("182-0011", "JP", {
      bedrock: { send: bedrockSend },
      agentCore: { send: agentCoreSend },
      resolvePostal: async () => ({
        postalCode: "182-0011",
        country: "JP",
        prefectureCode: "13",
        prefectureJa: "東京都",
        municipalityJa: "調布市",
        townJa: "深大寺北町",
        townRootJa: "深大寺",
        estimatedWinterLowC: 1,
        prefectureBousai: {
          title: "東京都防災マップ（東京都総務局総合防災部）",
          url: "https://map.bosai.metro.tokyo.lg.jp/",
          queryHint: "東京都防災マップ",
        },
      }),
      forceLive: true,
    });

    expect(searchQueries.length).toBeLessThanOrEqual(4);
    expect(searchQueries.length).toBe(3); // 1 spam + 2 rescue
    expect(converseTurn).toBe(3); // initial tool_use + bad JSON + tool-free synthesis
    expect(res.sourceMode).toBe("agentcore");
    expect(res.meetingShelter.ja).toBe("調布市立北ノ台小学校");
    expect(res.waterStation.ja).toBe("深大寺給水所");
    expect(res.citations[0]?.url).toContain("city.chofu.lg.jp");
  });

  it("rejects placeholder model outputs (不明 / N/A) and falls back safely", async () => {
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
                    toolUseId: "p-1",
                    name: "web_search",
                    input: { searchQuery: "調布市 震災 避難所一覧", country: "JP" },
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
                  areaLabelEn: "Chofu",
                  areaLabelJa: "東京都調布市",
                  meetingShelterEn: "N/A",
                  meetingShelterJa: "不明",
                  waterStationEn: "Unknown",
                  waterStationJa: "該当なし",
                  winterLowC: 1,
                  walkMinutes: 10,
                  citationUrls: ["https://www.city.chofu.lg.jp/020090/p013113.html"],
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
          title: "震災時の避難所一覧 - 調布市",
          url: "https://www.city.chofu.lg.jp/020090/p013113.html",
          text: "北ノ台小学校(深大寺北町2-41-1)",
        },
      ],
    }));

    const res = await lookupAreaWithAgent("182-0011", "JP", {
      bedrock: { send: bedrockSend },
      agentCore: { send: agentCoreSend },
      forceLive: true,
    });

    expect(turn).toBe(3); // triggered synthesis retry due to placeholder fields
    expect(res.meetingShelter.ja).toBe("調布市立北ノ台小学校");
    expect(res.meetingShelter.en).toBe("Kitanodai Elem. School");
    expect(res.waterStation.ja).toBe("深大寺給水所（災害時給水ステーション）");
    expect(res.waterStation.en).toBe("Jindaiji Emergency Water Station");
    expect(res.meetingShelter.ja).not.toBe("不明");
    expect(res.waterStation.en).not.toBe("Unknown");
  });

  it("returns curated Jindaiji and central Chofu official presets when offline", async () => {
    const { CHOFU_OFFICIAL_CITATIONS, resolvePresetArea } = await import("../areaPresets");
    const jindaiji = resolvePresetArea("182-0011");
    expect(jindaiji.meetingShelter.ja).toBe("調布市立北ノ台小学校");
    expect(jindaiji.waterStation.ja).toContain("深大寺給水所");
    expect(jindaiji.citations).toEqual(CHOFU_OFFICIAL_CITATIONS);
    expect(jindaiji.citations).toHaveLength(6);

    const central = resolvePresetArea("182-0026");
    expect(central.meetingShelter.en).toBe("Chofu Daiichi Elem. School");
    expect(central.citations).toEqual(CHOFU_OFFICIAL_CITATIONS);
    expect(central.citations).toHaveLength(6);
  });

  it("rejects bare generic facility labels (Shelter / シェルター / 給水所) and falls back to named facilities", async () => {
    const { isGenericFacilityLabel } = await import("../areaLookupAgent");
    expect(isGenericFacilityLabel("Shelter")).toBe(true);
    expect(isGenericFacilityLabel("water station")).toBe(true);
    expect(isGenericFacilityLabel("シェルター")).toBe(true);
    expect(isGenericFacilityLabel("給水所")).toBe(true);
    expect(isGenericFacilityLabel("Queen Anne Community Center Hub")).toBe(false);
    expect(isGenericFacilityLabel("調布市立第一小学校")).toBe(false);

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
                    toolUseId: "us-1",
                    name: "web_search",
                    input: { searchQuery: "Seattle WA emergency shelter hub", country: "US" },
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
                  areaLabelEn: "Seattle, WA (98109)",
                  areaLabelJa: "米国 シアトル市（98109）",
                  meetingShelterEn: "Shelter",
                  meetingShelterJa: "シェルター",
                  waterStationEn: "Water Station",
                  waterStationJa: "給水所",
                  winterLowC: 2,
                  walkMinutes: 16,
                  citationUrls: ["https://www.seattle.gov/emergency-management"],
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
          title: "Seattle Emergency Management",
          url: "https://www.seattle.gov/emergency-management",
          text: "Seattle Emergency Communication Hubs.",
        },
      ],
    }));

    const res = await lookupAreaWithAgent("98109", "US", {
      bedrock: { send: bedrockSend },
      agentCore: { send: agentCoreSend },
      forceLive: true,
    });

    expect(turn).toBe(3); // generic facility output triggers synthesis retry
    expect(res.meetingShelter.en).toBe("Queen Anne Community Center Hub");
    expect(res.meetingShelter.ja).toBe("クイーンアン地域防災拠点");
    expect(res.waterStation.en).toBe("SPU Emergency Water Station");
    expect(res.waterStation.ja).toBe("SPU 応急給水ポイント");
  });

  it("marks unknown offline queries as estimates without offline-estimate wording", async () => {
    const { resolvePresetArea } = await import("../areaPresets");
    for (const query of ["Yokohama", "999-9999"]) {
      const area = resolvePresetArea(query);
      expect(area.isEstimate).toBe(true);
      const combined = [
        area.areaLabel.en,
        area.areaLabel.ja,
        area.meetingShelter.en,
        area.meetingShelter.ja,
        area.waterStation.en,
        area.waterStation.ja,
      ].join(" ");
      expect(combined).not.toMatch(/offline estimate|coarse area lookup/i);
      expect(combined).not.toContain("オフライン推定");
      expect(combined).not.toContain("概算検索");
    }
  });

  it("marks live lookup results as estimates when shelter stays unconfirmed on an unknown area", async () => {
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
                    toolUseId: "unk-1",
                    name: "web_search",
                    input: { searchQuery: "999-9999 指定避難所", country: "JP" },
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
                  areaLabelEn: "Unknown Area",
                  areaLabelJa: "不明エリア",
                  meetingShelterEn: "Shelter",
                  meetingShelterJa: "不明",
                  waterStationEn: "Water Station",
                  waterStationJa: "不明",
                  winterLowC: 1,
                  walkMinutes: 12,
                  citationUrls: ["https://www.bousai.go.jp/"],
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
          title: "内閣府 防災情報のページ",
          url: "https://www.bousai.go.jp/",
          text: "防災情報ポータル。",
        },
      ],
    }));

    const res = await lookupAreaWithAgent("999-9999", "JP", {
      bedrock: { send: bedrockSend },
      agentCore: { send: agentCoreSend },
      forceLive: true,
    });

    expect(res.sourceMode).toBe("agentcore");
    expect(res.isEstimate).toBe(true);
  });
});
