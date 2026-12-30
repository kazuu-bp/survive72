import type { AreaLookupResult } from "./types";

export const DEFAULT_PRESET_KEY = "182-0026";

export const AREA_PRESETS: Record<string, AreaLookupResult> = {
  "182-0026": {
    queryKey: "182-0026",
    postalArea: "182-0026",
    areaLabel: {
      en: "Chofu, Tokyo (182-0026)",
      ja: "東京都 調布市（182-0026）",
    },
    meetingShelter: {
      en: "Chofu Daiichi Elem. School",
      ja: "調布市立第一小学校",
    },
    waterStation: {
      en: "Chofu City Hall Water Point",
      ja: "調布市役所 応急給水拠点",
    },
    winterLowC: 1,
    walkMinutes: 12,
    heatLossRisk: "HIGH",
    sourceMode: "preset",
    citations: [
      {
        title: "Chofu City — Evacuation Shelters",
        url: "https://www.city.chofu.lg.jp/",
      },
      {
        title: "Tokyo Metropolitan Disaster Prevention",
        url: "https://www.bousai.metro.tokyo.lg.jp/",
      },
    ],
  },
  "530-0001": {
    queryKey: "530-0001",
    postalArea: "530-0001",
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
        url: "https://www.city.osaka.lg.jp/kikikanrishitsu/",
      },
    ],
  },
  "98109": {
    queryKey: "98109",
    postalArea: "98109",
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
        url: "https://www.seattle.gov/emergency-management",
      },
    ],
  },
  "060-0001": {
    queryKey: "060-0001",
    postalArea: "060-0001",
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
        url: "https://www.city.sapporo.jp/kikikanri/",
      },
    ],
  },
};

export const PRESET_QUICK_LIST = [
  { code: "182-0026", label: { en: "Chofu", ja: "調布" } },
  { code: "530-0001", label: { en: "Osaka", ja: "大阪" } },
  { code: "98109", label: { en: "Seattle", ja: "シアトル" } },
  { code: "060-0001", label: { en: "Sapporo", ja: "札幌" } },
] as const;

export function resolvePresetArea(sanitizedQuery: string): AreaLookupResult {
  const normalized = sanitizedQuery.trim().toLowerCase();

  if (
    !normalized ||
    normalized.includes("182-0026") ||
    normalized.includes("1820026") ||
    normalized.includes("chofu") ||
    normalized.includes("調布")
  ) {
    return { ...AREA_PRESETS["182-0026"] };
  }

  if (
    normalized.includes("530-0001") ||
    normalized.includes("5300001") ||
    normalized.includes("osaka") ||
    normalized.includes("kita") ||
    normalized.includes("大阪")
  ) {
    return { ...AREA_PRESETS["530-0001"] };
  }

  if (
    normalized.includes("98109") ||
    normalized.includes("seattle") ||
    normalized.includes("シアトル")
  ) {
    return { ...AREA_PRESETS["98109"] };
  }

  if (
    normalized.includes("060-0001") ||
    normalized.includes("0600001") ||
    normalized.includes("sapporo") ||
    normalized.includes("札幌")
  ) {
    return { ...AREA_PRESETS["060-0001"] };
  }

  const display = sanitizedQuery.trim().slice(0, 40) || "Local Area";
  const isJapan = /[\u3040-\u30ff\u4e00-\u9faf]/.test(display) || /^\d{3}-\d{4}/.test(display);

  return {
    queryKey: display,
    postalArea: display,
    areaLabel: {
      en: `${display} (offline estimate)`,
      ja: `${display}（オフライン推定）`,
    },
    meetingShelter: {
      en: `${display} Elementary School Shelter`,
      ja: `${display} 近隣小学校（指定避難所目安）`,
    },
    waterStation: {
      en: `${display} Civic Water Station`,
      ja: `${display} 応急給水拠点目安`,
    },
    winterLowC: 1,
    walkMinutes: 12,
    heatLossRisk: "HIGH",
    sourceMode: "preset",
    citations: isJapan
      ? [
          {
            title: "Cabinet Office of Japan — Disaster Preparedness",
            url: "https://www.bousai.go.jp/",
          },
        ]
      : [
          {
            title: "Ready.gov — Emergency Preparedness",
            url: "https://www.ready.gov/kit",
          },
        ],
  };
}

export function getHeatLossRisk(winterLowC: number): "HIGH" | "EXTREME" | "MODERATE" {
  if (winterLowC <= -2) return "EXTREME";
  if (winterLowC <= 5) return "HIGH";
  return "MODERATE";
}
