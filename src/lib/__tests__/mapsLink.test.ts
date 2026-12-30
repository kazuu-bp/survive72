import { describe, expect, it } from "vitest";
import { buildGoogleMapsSearchUrl } from "../mapsLink";

function extractQuery(url: string | null): string | null {
  if (!url) return null;
  const parsed = new URL(url);
  expect(parsed.origin).toBe("https://www.google.com");
  expect(parsed.pathname).toBe("/maps/search/");
  expect(parsed.searchParams.get("api")).toBe("1");
  return parsed.searchParams.get("query");
}

describe("buildGoogleMapsSearchUrl", () => {
  it("builds a clean query for Chofu shelter and strips postal code and 周辺", () => {
    const url = buildGoogleMapsSearchUrl(
      "調布市立北ノ台小学校",
      "東京都 調布市 深大寺周辺（182-0011）",
    );
    expect(extractQuery(url)).toBe("調布市立北ノ台小学校 東京都 調布市 深大寺");
  });

  it("strips parenthetical annotations from Chofu water station", () => {
    const url = buildGoogleMapsSearchUrl(
      "深大寺給水所（災害時給水ステーション）",
      "東京都 調布市 深大寺周辺（182-0011）",
    );
    expect(extractQuery(url)).toBe("深大寺給水所 東京都 調布市 深大寺");
  });

  it("builds a clean query for US/EN preset without ZIP code", () => {
    const url = buildGoogleMapsSearchUrl(
      "Queen Anne Community Center Hub",
      "Seattle, WA (98109)",
    );
    expect(extractQuery(url)).toBe("Queen Anne Community Center Hub Seattle, WA");
  });

  it("cleans generic offline fallback labels without duplicating municipality", () => {
    const shelterUrl = buildGoogleMapsSearchUrl(
      "世田谷区 近隣小学校（指定避難所目安）",
      "世田谷区（オフライン推定）",
    );
    expect(extractQuery(shelterUrl)).toBe("世田谷区 指定避難所");

    const waterUrl = buildGoogleMapsSearchUrl(
      "世田谷区 応急給水拠点目安",
      "世田谷区（オフライン推定）",
    );
    expect(extractQuery(waterUrl)).toBe("世田谷区 給水拠点");
  });

  it("strips accidental lot/street numbers and returns null on empty names", () => {
    const url = buildGoogleMapsSearchUrl("北ノ台小学校 2-41-1", "調布市");
    expect(extractQuery(url)).toBe("北ノ台小学校 調布市");

    expect(buildGoogleMapsSearchUrl("")).toBeNull();
    expect(buildGoogleMapsSearchUrl("   ")).toBeNull();
    expect(buildGoogleMapsSearchUrl("（注記のみ）")).toBeNull();
  });
});
