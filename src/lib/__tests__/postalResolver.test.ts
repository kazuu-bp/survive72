import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanJapanTownName,
  deriveTownRootJa,
  estimateJapanWinterLowC,
  extractCityBaseJa,
  resetPostalCacheForTest,
  resolvePostalCode,
} from "../postalResolver";

beforeEach(() => {
  resetPostalCacheForTest();
});

describe("postalResolver helpers", () => {
  it("cleans parenthetical town notes and 以下に掲載がない場合", () => {
    expect(cleanJapanTownName("以下に掲載がない場合")).toBe("");
    expect(cleanJapanTownName("深大寺北町（その他）")).toBe("深大寺北町");
    expect(cleanJapanTownName("小島町(1-3丁目)")).toBe("小島町");
  });

  it("derives root district names for JP town variants", () => {
    expect(deriveTownRootJa("深大寺北町")).toBe("深大寺");
    expect(deriveTownRootJa("深大寺東町")).toBe("深大寺");
    expect(deriveTownRootJa("深大寺南町")).toBe("深大寺");
    expect(deriveTownRootJa("深大寺元町")).toBe("深大寺");
    expect(deriveTownRootJa("東つつじケ丘")).toBe("つつじケ丘");
    expect(deriveTownRootJa("上石原")).toBe("石原");
    expect(deriveTownRootJa("町")).toBe("町");
  });

  it("extracts base city name from designated city wards", () => {
    expect(extractCityBaseJa("横浜市港北区")).toBe("横浜市");
    expect(extractCityBaseJa("大阪市北区")).toBe("大阪市");
    expect(extractCityBaseJa("調布市")).toBeUndefined();
    expect(extractCityBaseJa("世田谷区")).toBeUndefined();
  });

  it("returns JMA January low temperature baselines across Japan", () => {
    expect(estimateJapanWinterLowC("01")).toBe(-6);
    expect(estimateJapanWinterLowC("13")).toBe(1);
    expect(estimateJapanWinterLowC("27")).toBe(2);
    expect(estimateJapanWinterLowC("47")).toBe(15);
    expect(estimateJapanWinterLowC("東京都")).toBe(1);
    expect(estimateJapanWinterLowC("北海道")).toBe(-6);
    expect(estimateJapanWinterLowC("99")).toBe(1);
  });
});

describe("resolvePostalCode", () => {
  it("resolves 182-0011 via primary jp-postal-code-api with Tokyo bousai portal", async () => {
    const fetchMock = vi.fn<typeof fetch>(async (url) => {
      expect(String(url)).toBe(
        "https://jp-postal-code-api.ttskch.com/api/v1/1820011.json",
      );
      return new Response(
        JSON.stringify({
          postalCode: "1820011",
          addresses: [
            {
              prefectureCode: "13",
              ja: {
                prefecture: "東京都",
                address1: "調布市",
                address2: "深大寺北町",
              },
              en: {
                prefecture: "Tokyo",
                address1: "Chofu-shi",
                address2: "Jindaijikitamachi ",
              },
            },
          ],
        }),
        { status: 200 },
      );
    });

    const res = await resolvePostalCode("182-0011", "JP", {
      fetchImpl: fetchMock,
      bypassCache: true,
    });

    expect(res).toEqual({
      postalCode: "182-0011",
      country: "JP",
      prefectureCode: "13",
      prefectureJa: "東京都",
      municipalityJa: "調布市",
      cityBaseJa: undefined,
      townJa: "深大寺北町",
      townRootJa: "深大寺",
      prefectureEn: "Tokyo",
      municipalityEn: "Chofu",
      townEn: "Jindaijikitamachi",
      estimatedWinterLowC: 1,
      prefectureBousai: {
        title: "東京都防災マップ（東京都総務局総合防災部）",
        titleEn: "Tokyo Metropolitan Disaster Prevention Map",
        url: "https://map.bosai.metro.tokyo.lg.jp/",
        queryHint: "東京都防災マップ",
      },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to zipcloud when primary jp-postal-code-api returns 500 or throws", async () => {
    const calls: string[] = [];
    const fetchMock = vi.fn<typeof fetch>(async (url) => {
      const target = String(url);
      calls.push(target);
      if (target.includes("ttskch")) {
        return new Response("server error", { status: 500 });
      }
      return new Response(
        JSON.stringify({
          status: 200,
          results: [
            {
              prefcode: "13",
              address1: "東京都",
              address2: "調布市",
              address3: "深大寺北町",
            },
          ],
        }),
        { status: 200 },
      );
    });

    const res = await resolvePostalCode("182-0011", "JP", {
      fetchImpl: fetchMock,
      bypassCache: true,
    });

    expect(calls).toHaveLength(2);
    expect(calls[1]).toBe("https://zipcloud.ibsnet.co.jp/api/search?zipcode=1820011");
    expect(res?.municipalityJa).toBe("調布市");
    expect(res?.townJa).toBe("深大寺北町");
    expect(res?.townRootJa).toBe("深大寺");

    const fetchThrow = vi.fn<typeof fetch>(async (url) => {
      if (String(url).includes("ttskch")) {
        throw new Error("network error");
      }
      return new Response(
        JSON.stringify({
          status: 200,
          results: [
            {
              prefcode: "14",
              address1: "神奈川県",
              address2: "横浜市港北区",
              address3: "以下に掲載がない場合",
            },
          ],
        }),
        { status: 200 },
      );
    });

    const res2 = await resolvePostalCode("222-0033", "JP", {
      fetchImpl: fetchThrow,
      bypassCache: true,
    });
    expect(res2?.municipalityJa).toBe("横浜市港北区");
    expect(res2?.cityBaseJa).toBe("横浜市");
    expect(res2?.townJa).toBeUndefined();
    expect(res2?.townRootJa).toBeUndefined();
    expect(res2?.estimatedWinterLowC).toBe(2);
  });

  it("resolves US 5-digit ZIP codes via Zippopotam", async () => {
    const fetchMock = vi.fn<typeof fetch>(async (url) => {
      expect(String(url)).toBe("https://api.zippopotam.us/us/98109");
      return new Response(
        JSON.stringify({
          places: [
            {
              "place name": "Seattle",
              state: "Washington",
              "state abbreviation": "WA",
            },
          ],
        }),
        { status: 200 },
      );
    });

    const res = await resolvePostalCode("98109", "US", {
      fetchImpl: fetchMock,
      bypassCache: true,
    });
    expect(res).toEqual({
      postalCode: "98109",
      country: "US",
      municipalityEn: "Seattle",
      prefectureEn: "WA",
      estimatedWinterLowC: 2,
    });
  });

  it("returns null on non-postal inputs or when both JP providers fail", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response("err", { status: 500 }));
    expect(
      await resolvePostalCode("調布市", "JP", { fetchImpl: fetchMock, bypassCache: true }),
    ).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();

    expect(
      await resolvePostalCode("182-0011", "JP", { fetchImpl: fetchMock, bypassCache: true }),
    ).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
