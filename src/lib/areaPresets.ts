import { inferAreaDisasterProfile } from "./disasterScenarios";
import type { ResolvedPostalArea } from "./postalResolver";
import type { AreaLookupResult, CitationLink } from "./types";

export const DEFAULT_PRESET_KEY = "182-0026";

export const CHOFU_OFFICIAL_CITATIONS: CitationLink[] = [
  {
    title: "Chofu City — Earthquake Evacuation Shelters",
    titleJa: "調布市：震災時の避難所一覧",
    url: "https://www.city.chofu.lg.jp/020090/p013113.html",
  },
  {
    title: "Chofu City — Emergency Water Stations",
    titleJa: "調布市：災害時の飲料水の備蓄・供給（災害時給水ステーション）",
    url: "https://www.city.chofu.lg.jp/020090/p013116.html",
  },
  {
    title: "Chofu City — Flood Evacuation Shelters",
    titleJa: "調布市：風水害時の避難所一覧",
    url: "https://www.city.chofu.lg.jp/020090/p013107.html",
  },
  {
    title: "Chofu City — Disaster Prevention Map",
    titleJa: "調布市：調布市防災マップ",
    url: "https://www.city.chofu.lg.jp/020090/p013022.html",
  },
  {
    title: "Chofu City — Flood Hazard Map",
    titleJa: "調布市：洪水・内水ハザードマップ",
    url: "https://www.city.chofu.lg.jp/020090/p013021.html",
  },
  {
    title: "Tokyo Metropolitan Disaster Prevention Map",
    titleJa: "東京都防災マップ（東京都総務局総合防災部）",
    url: "https://map.bosai.metro.tokyo.lg.jp/",
  },
];

export const AREA_PRESETS: Record<string, AreaLookupResult> = {
  "182-0026": {
    queryKey: "182-0026",
    postalArea: "182-0026",
    country: "JP",
    areaLabel: {
      en: "Chofu, Tokyo (182-0026)",
      ja: "東京都 調布市（182-0026）",
    },
    meetingShelter: {
      en: "Chofu Daiichi Elem. School",
      ja: "調布市立第一小学校",
    },
    waterStation: {
      en: "Chofu Nishimachi Water Station",
      ja: "調布西町給水所（災害時給水ステーション）",
    },
    winterLowC: 1,
    walkMinutes: 12,
    heatLossRisk: "HIGH",
    sourceMode: "preset",
    citations: CHOFU_OFFICIAL_CITATIONS,
    defaultScenarioId: "nankai_trough",
    tsunamiBand: "bay_inland",
    tsunamiSummary: {
      en: "Tokyo Bay: 2–3m (1–2h+)",
      ja: "東京湾：2〜3m（1〜2時間+）",
    },
  },
  "530-0001": {
    queryKey: "530-0001",
    postalArea: "530-0001",
    country: "JP",
    areaLabel: {
      en: "Kita-ku, Osaka (530-0001)",
      ja: "大阪府 大阪市北区（530-0001）",
    },
    meetingShelter: {
      en: "Ogimachi Park Shelter Hub",
      ja: "扇町公園 一時避難場所",
    },
    waterStation: {
      en: "Ogimachi Emergency Water Station",
      ja: "扇町 応急給水拠点",
    },
    winterLowC: 2,
    walkMinutes: 10,
    heatLossRisk: "HIGH",
    sourceMode: "preset",
    citations: [
      {
        title: "Osaka City — Disaster Preparedness",
        titleJa: "大阪市 危機管理・防災情報",
        url: "https://www.city.osaka.lg.jp/kikikanrishitsu/",
      },
      {
        title: "JMA: Nankai Trough Earthquake Assumptions",
        titleJa: "気象庁：南海トラフ地震の想定",
        url: "https://www.jma.go.jp/jma/kishou/know/jishin/nteq/assumption.html",
      },
      {
        title: "Cabinet Office: Nankai Trough Temporary Info",
        titleJa: "内閣府：南海トラフ地震臨時情報",
        url: "https://www.bousai.go.jp/jishin/nankai/rinji/",
      },
    ],
    defaultScenarioId: "nankai_trough",
    tsunamiBand: "bay_inland",
    tsunamiSummary: {
      en: "Osaka Bay / Seto: 3–10m (1–2h+)",
      ja: "大阪湾・瀬戸内：3〜10m（1〜2時間+）",
    },
  },
  "420-0853": {
    queryKey: "420-0853",
    postalArea: "420-0853",
    country: "JP",
    areaLabel: {
      en: "Aoi-ku, Shizuoka (420-0853)",
      ja: "静岡県 静岡市葵区（420-0853）",
    },
    meetingShelter: {
      en: "Aoi Elem. School Designated Shelter",
      ja: "静岡市立葵小学校（指定避難所）",
    },
    waterStation: {
      en: "Sunpu Castle Park Emergency Water Point",
      ja: "駿府城公園 応急給水拠点",
    },
    winterLowC: 2,
    walkMinutes: 11,
    heatLossRisk: "HIGH",
    sourceMode: "preset",
    citations: [
      {
        title: "Shizuoka City — Disaster & Crisis Info",
        titleJa: "静岡市 防災・危機管理情報",
        url: "https://www.city.shizuoka.lg.jp/",
      },
      {
        title: "Shizuoka Prefecture — Emergency Info",
        titleJa: "静岡県 防災・緊急情報",
        url: "https://www.pref.shizuoka.jp/bosaikinkyu/index.html",
      },
      {
        title: "JMA: Nankai Trough Earthquake Assumptions",
        titleJa: "気象庁：南海トラフ地震の想定",
        url: "https://www.jma.go.jp/jma/kishou/know/jishin/nteq/assumption.html",
      },
    ],
    defaultScenarioId: "nankai_trough",
    tsunamiBand: "pacific_extreme",
    tsunamiSummary: {
      en: "Shizuoka coast: max 33m (~2 min)",
      ja: "静岡沿岸：最大33m（最短約2分）",
    },
  },
  "98109": {
    queryKey: "98109",
    postalArea: "98109",
    country: "US",
    areaLabel: {
      en: "Seattle, WA (98109)",
      ja: "米国 シアトル市（98109）",
    },
    meetingShelter: {
      en: "Queen Anne Community Center Hub",
      ja: "クイーンアン地域防災拠点",
    },
    waterStation: {
      en: "SPU Emergency Water Station",
      ja: "SPU 応急給水ポイント",
    },
    winterLowC: 2,
    walkMinutes: 16,
    heatLossRisk: "HIGH",
    sourceMode: "preset",
    citations: [
      {
        title: "Seattle Emergency Management — Hubs",
        titleJa: "シアトル市危機管理局（防災拠点）",
        url: "https://www.seattle.gov/emergency-management",
      },
      {
        title: "FEMA: Cascadia Subduction Zone Response Plan",
        titleJa: "FEMA：カスケード沈み込み帯対応計画",
        url: "https://mil.wa.gov/asset/68404ea51bc02/FEMA-Region-X-CSZ-Earthquake-and-Tsunami-Plan.pdf",
      },
    ],
    defaultScenarioId: "cascadia_csz",
    tsunamiBand: "cascadia_coast",
    tsunamiSummary: {
      en: "Coastal tsunami 15–30 min · 2 Weeks Ready",
      ja: "沿岸津波15〜30分・最低2週間自活",
    },
  },
  "90012": {
    queryKey: "90012",
    postalArea: "90012",
    country: "US",
    areaLabel: {
      en: "Los Angeles, CA (90012)",
      ja: "米国 ロサンゼルス市（90012）",
    },
    meetingShelter: {
      en: "LA City Recreation Shelter Hub",
      ja: "ロサンゼルス市 指定避難拠点",
    },
    waterStation: {
      en: "LADWP Emergency Water Point",
      ja: "LADWP 応急給水拠点",
    },
    winterLowC: 9,
    walkMinutes: 14,
    heatLossRisk: "MODERATE",
    sourceMode: "preset",
    citations: [
      {
        title: "LA Emergency Management Department",
        titleJa: "ロサンゼルス市危機管理局",
        url: "https://emergency.lacity.gov/",
      },
      {
        title: "USGS: The ShakeOut Earthquake Scenario",
        titleJa: "USGS：ShakeOut 地震シナリオ",
        url: "https://pubs.usgs.gov/publication/ofr20081150",
      },
      {
        title: "Ready.gov: Earthquakes",
        titleJa: "Ready.gov：地震への備え",
        url: "https://www.ready.gov/earthquakes",
      },
    ],
    defaultScenarioId: "san_andreas_shakeout",
    tsunamiBand: "inland_fault",
    tsunamiSummary: {
      en: "4.5m slip · aqueduct break & fires",
      ja: "断層4.5mずれ・断水＆同時多発火災",
    },
  },
  "38103": {
    queryKey: "38103",
    postalArea: "38103",
    country: "US",
    areaLabel: {
      en: "Memphis, TN (38103)",
      ja: "米国 メンフィス市（38103）",
    },
    meetingShelter: {
      en: "Shelby County Emergency Shelter Hub",
      ja: "シェルビー郡 指定避難拠点",
    },
    waterStation: {
      en: "MLGW Emergency Water Station",
      ja: "MLGW 応急給水拠点",
    },
    winterLowC: 1,
    walkMinutes: 15,
    heatLossRisk: "HIGH",
    sourceMode: "preset",
    citations: [
      {
        title: "Shelby County Emergency Preparedness",
        titleJa: "シェルビー郡 防災・危機管理情報",
        url: "https://www.staysafeshelby.us/",
      },
      {
        title: "FEMA: New Madrid Seismic Zone",
        titleJa: "FEMA：ニューマドリッド地震帯",
        url: "https://www.fema.gov/emergency-managers/risk-management/earthquake/new-madrid-seismic-zone",
      },
      {
        title: "Ready.gov: Earthquakes",
        titleJa: "Ready.gov：地震への備え",
        url: "https://www.ready.gov/earthquakes",
      },
    ],
    defaultScenarioId: "new_madrid_nmsz",
    tsunamiBand: "inland_fault",
    tsunamiSummary: {
      en: "8 states · 2.6M blackouts · 7.2M displaced",
      ja: "8州被災・停電260万世帯・避難720万人",
    },
  },
  "060-0001": {
    queryKey: "060-0001",
    postalArea: "060-0001",
    country: "JP",
    areaLabel: {
      en: "Chuo-ku, Sapporo (060-0001)",
      ja: "北海道 札幌市中央区（060-0001）",
    },
    meetingShelter: {
      en: "Odori Elementary School Shelter",
      ja: "札幌市立大通小学校（参考拠点）",
    },
    waterStation: {
      en: "Odori Park Emergency Water Point",
      ja: "大通公園 応急給水拠点",
    },
    winterLowC: -6,
    walkMinutes: 11,
    heatLossRisk: "EXTREME",
    sourceMode: "preset",
    citations: [
      {
        title: "Sapporo City — Disaster Prevention",
        titleJa: "札幌市 危機管理・防災情報",
        url: "https://www.city.sapporo.jp/kikikanri/",
      },
    ],
    defaultScenarioId: "nankai_trough",
    tsunamiBand: "distant_national",
    tsunamiSummary: {
      en: "No direct Nankai tsunami · grid & supply shock",
      ja: "直接津波なし・全国電力＆物流影響",
    },
  },
};

export const PRESET_QUICK_LIST = [
  { code: "182-0026", label: { en: "Chofu", ja: "調布" } },
  { code: "530-0001", label: { en: "Osaka", ja: "大阪" } },
  { code: "420-0853", label: { en: "Shizuoka", ja: "静岡" } },
  { code: "060-0001", label: { en: "Sapporo", ja: "札幌" } },
  { code: "98109", label: { en: "Seattle", ja: "シアトル" } },
  { code: "90012", label: { en: "LA", ja: "ロサンゼルス" } },
  { code: "38103", label: { en: "Memphis", ja: "メンフィス" } },
] as const;

function buildChofuJindaijiPreset(
  postalArea: string,
  variant: "north_east" | "south_moto",
): AreaLookupResult {
  const isNorthEast = variant === "north_east";
  return {
    queryKey: postalArea,
    postalArea,
    country: "JP",
    areaLabel: {
      en: isNorthEast
        ? `Jindaiji, Chofu, Tokyo (${postalArea})`
        : `Jindaiji, Chofu, Tokyo (${postalArea})`,
      ja: isNorthEast
        ? `東京都 調布市 深大寺周辺（${postalArea}）`
        : `東京都 調布市 深大寺周辺（${postalArea}）`,
    },
    meetingShelter: isNorthEast
      ? {
          en: "Kitanodai Elem. School",
          ja: "調布市立北ノ台小学校",
        }
      : {
          en: "Jindaiji Elem. School",
          ja: "調布市立深大寺小学校",
        },
    waterStation: {
      en: "Jindaiji Emergency Water Station",
      ja: "深大寺給水所（災害時給水ステーション）",
    },
    winterLowC: 1,
    walkMinutes: 10,
    heatLossRisk: "HIGH",
    sourceMode: "preset",
    citations: CHOFU_OFFICIAL_CITATIONS,
    defaultScenarioId: "nankai_trough",
    tsunamiBand: "bay_inland",
    tsunamiSummary: {
      en: "Tokyo Bay: 2–3m (1–2h+)",
      ja: "東京湾：2〜3m（1〜2時間+）",
    },
  };
}

export function resolvePresetArea(
  sanitizedQuery: string,
  resolvedPostal?: ResolvedPostalArea | null,
): AreaLookupResult {
  const normalized = sanitizedQuery.trim().toLowerCase();
  const compact = normalized.replace(/-/g, "");
  const postalMatch = normalized.match(/\b(\d{3})-?(\d{4})\b/);
  const matchedJpPostal = postalMatch ? `${postalMatch[1]}-${postalMatch[2]}` : "";

  if (
    !normalized ||
    normalized.includes("182-0026") ||
    compact.includes("1820026")
  ) {
    return { ...AREA_PRESETS["182-0026"] };
  }

  if (matchedJpPostal === "182-0011" || matchedJpPostal === "182-0012") {
    return buildChofuJindaijiPreset(matchedJpPostal, "north_east");
  }

  if (
    matchedJpPostal === "182-0013" ||
    matchedJpPostal === "182-0017" ||
    normalized.includes("深大寺") ||
    normalized.includes("jindaiji")
  ) {
    return buildChofuJindaijiPreset(matchedJpPostal || "182-0017", "south_moto");
  }

  if (matchedJpPostal.startsWith("182-00")) {
    const jaParts = [
      resolvedPostal?.prefectureJa ?? "東京都",
      resolvedPostal?.municipalityJa ?? "調布市",
      resolvedPostal?.townJa,
    ]
      .filter(Boolean)
      .join(" ");
    const enParts = [
      resolvedPostal?.townEn,
      resolvedPostal?.municipalityEn ?? "Chofu",
      resolvedPostal?.prefectureEn ?? "Tokyo",
    ]
      .filter(Boolean)
      .join(", ");
    return {
      ...AREA_PRESETS["182-0026"],
      queryKey: matchedJpPostal,
      postalArea: matchedJpPostal,
      areaLabel: {
        en: `${enParts} (${matchedJpPostal})`,
        ja: `${jaParts}（${matchedJpPostal}）`,
      },
      citations: CHOFU_OFFICIAL_CITATIONS,
    };
  }

  if (normalized.includes("chofu") || normalized.includes("調布")) {
    return { ...AREA_PRESETS["182-0026"] };
  }

  if (
    normalized.includes("530-0001") ||
    compact.includes("5300001") ||
    normalized.includes("osaka") ||
    normalized.includes("kita") ||
    normalized.includes("大阪")
  ) {
    return { ...AREA_PRESETS["530-0001"] };
  }

  if (
    normalized.includes("420-0853") ||
    compact.includes("4200853") ||
    normalized.includes("shizuoka") ||
    normalized.includes("静岡")
  ) {
    return { ...AREA_PRESETS["420-0853"] };
  }

  if (
    normalized.includes("98109") ||
    normalized.includes("seattle") ||
    normalized.includes("シアトル")
  ) {
    return { ...AREA_PRESETS["98109"] };
  }

  if (
    normalized.includes("90012") ||
    normalized.includes("los angeles") ||
    /\bla\b/.test(normalized) ||
    normalized.includes("ロサンゼルス")
  ) {
    return { ...AREA_PRESETS["90012"] };
  }

  if (
    normalized.includes("38103") ||
    normalized.includes("memphis") ||
    normalized.includes("メンフィス") ||
    normalized.includes("new madrid") ||
    normalized.includes("ニューマドリッド")
  ) {
    return { ...AREA_PRESETS["38103"] };
  }

  if (
    normalized.includes("060-0001") ||
    compact.includes("0600001") ||
    normalized.includes("sapporo") ||
    normalized.includes("札幌")
  ) {
    return { ...AREA_PRESETS["060-0001"] };
  }

  if (resolvedPostal) {
    const isJapan = resolvedPostal.country === "JP";
    const postalCode = resolvedPostal.postalCode;
    const jaArea = isJapan
      ? [
          resolvedPostal.prefectureJa,
          resolvedPostal.municipalityJa,
          resolvedPostal.townJa,
        ]
          .filter(Boolean)
          .join(" ")
      : [resolvedPostal.municipalityEn, resolvedPostal.prefectureEn]
          .filter(Boolean)
          .join(", ");
    const enArea = isJapan
      ? [
          resolvedPostal.townEn,
          resolvedPostal.municipalityEn,
          resolvedPostal.prefectureEn,
        ]
          .filter(Boolean)
          .join(", ") || jaArea
      : [resolvedPostal.municipalityEn, resolvedPostal.prefectureEn]
          .filter(Boolean)
          .join(", ");
    const shortJa = resolvedPostal.municipalityJa || jaArea || postalCode;
    const shortEn = resolvedPostal.municipalityEn || enArea || postalCode;
    const winterLowC = resolvedPostal.estimatedWinterLowC;
    const citations: CitationLink[] = [];
    if (resolvedPostal.prefectureBousai) {
      citations.push({
        title:
          resolvedPostal.prefectureBousai.titleEn ??
          resolvedPostal.prefectureBousai.title,
        titleJa: resolvedPostal.prefectureBousai.title,
        url: resolvedPostal.prefectureBousai.url,
      });
    }
    citations.push(
      isJapan
        ? {
            title: "Cabinet Office of Japan — Disaster Preparedness",
            titleJa: "内閣府 防災情報のページ",
            url: "https://www.bousai.go.jp/",
          }
        : {
            title: "Ready.gov — Emergency Preparedness",
            titleJa: "Ready.gov：防災・備蓄ガイド",
            url: "https://www.ready.gov/kit",
          },
    );

    const areaLabel = {
      en: `${enArea || postalCode} (${postalCode})`,
      ja: `${jaArea || postalCode}（${postalCode}）`,
    };
    const inferred = inferAreaDisasterProfile(
      { queryKey: postalCode, postalArea: postalCode, areaLabel },
      resolvedPostal,
    );

    return {
      queryKey: postalCode,
      postalArea: postalCode,
      country: inferred.country,
      areaLabel,
      meetingShelter: {
        en: `${shortEn} — Nearest Designated Shelter (coarse area lookup)`,
        ja: `${shortJa} 近隣の指定避難所（住所非送信の概算検索）`,
      },
      waterStation: {
        en: `${shortEn} — Emergency Water Station (coarse area lookup)`,
        ja: `${shortJa} 応急給水拠点（概算検索）`,
      },
      winterLowC,
      walkMinutes: 12,
      heatLossRisk: getHeatLossRisk(winterLowC),
      sourceMode: "preset",
      citations,
      defaultScenarioId: inferred.scenarioId,
      tsunamiBand: inferred.tsunamiBand,
      tsunamiSummary: inferred.tsunamiSummary,
    };
  }

  const display = sanitizedQuery.trim().slice(0, 40) || "Local Area";
  const areaLabel = {
    en: `${display} (offline estimate)`,
    ja: `${display}（オフライン推定）`,
  };
  const inferred = inferAreaDisasterProfile({
    queryKey: display,
    postalArea: display,
    areaLabel,
  });
  const isJapan = inferred.country === "JP";

  return {
    queryKey: display,
    postalArea: display,
    country: inferred.country,
    areaLabel,
    meetingShelter: {
      en: `${display} — Nearest Designated Shelter (coarse area lookup)`,
      ja: `${display} 近隣の指定避難所（住所非送信の概算検索）`,
    },
    waterStation: {
      en: `${display} — Emergency Water Station (coarse area lookup)`,
      ja: `${display} 応急給水拠点（概算検索）`,
    },
    winterLowC: 1,
    walkMinutes: 12,
    heatLossRisk: "HIGH",
    sourceMode: "preset",
    citations: isJapan
      ? [
          {
            title: "Cabinet Office of Japan — Disaster Preparedness",
            titleJa: "内閣府 防災情報のページ",
            url: "https://www.bousai.go.jp/",
          },
        ]
      : [
          {
            title: "Ready.gov — Emergency Preparedness",
            titleJa: "Ready.gov：防災・備蓄ガイド",
            url: "https://www.ready.gov/kit",
          },
        ],
    defaultScenarioId: inferred.scenarioId,
    tsunamiBand: inferred.tsunamiBand,
    tsunamiSummary: inferred.tsunamiSummary,
  };
}

export function getHeatLossRisk(
  winterLowC: number,
): "HIGH" | "EXTREME" | "MODERATE" {
  if (winterLowC <= -2) return "EXTREME";
  if (winterLowC <= 5) return "HIGH";
  return "MODERATE";
}
