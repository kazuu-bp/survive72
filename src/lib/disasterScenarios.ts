import type { ResolvedPostalArea } from "./postalResolver";
import type {
  AreaCountry,
  AreaLookupResult,
  CitationLink,
  DisasterScenarioId,
  GaugeKey,
  Gauges,
  RegionalTsunamiBand,
} from "./types";

export const DISASTER_SCENARIO_IDS = [
  "nankai_trough",
  "cascadia_csz",
  "san_andreas_shakeout",
  "new_madrid_nmsz",
] as const satisfies readonly DisasterScenarioId[];

export const JP_DISASTER_SCENARIO_IDS = [
  "nankai_trough",
] as const satisfies readonly DisasterScenarioId[];

export const US_DISASTER_SCENARIO_IDS = [
  "cascadia_csz",
  "san_andreas_shakeout",
  "new_madrid_nmsz",
] as const satisfies readonly DisasterScenarioId[];

export interface LocalizedText {
  en: string;
  ja: string;
}

export interface ScenarioStat {
  label: LocalizedText;
  value: LocalizedText;
}

export interface DisasterScenarioProfile {
  id: DisasterScenarioId;
  country: AreaCountry;
  shortLabel: LocalizedText;
  title: LocalizedText;
  authority: LocalizedText;
  magnitude: string;
  probabilityOrCycle: LocalizedText;
  selfSufficiencyBadge: LocalizedText;
  beyond72hGuidance: LocalizedText;
  hazardHighlight: LocalizedText;
  keyStats: ScenarioStat[];
  failureContextNote: Record<GaugeKey, LocalizedText>;
  officialCitations: CitationLink[];
}

export const DISASTER_SCENARIOS: Record<
  DisasterScenarioId,
  DisasterScenarioProfile
> = {
  nankai_trough: {
    id: "nankai_trough",
    country: "JP",
    shortLabel: {
      en: "Nankai Trough 2025",
      ja: "南海トラフ 2025",
    },
    title: {
      en: "Nankai Trough Megaquake (Cabinet Office 2025 Max-Class)",
      ja: "南海トラフ巨大地震（内閣府 2025年3月公表・最大想定）",
    },
    authority: {
      en: "Cabinet Office of Japan (Mar 31, 2025)",
      ja: "内閣府（2025年3月31日公表）",
    },
    magnitude: "M8–9",
    probabilityOrCycle: {
      en: "~80% within 30 yrs",
      ja: "30年以内 約80%",
    },
    selfSufficiencyBadge: {
      en: "3–7d+ (72h stay-put)",
      ja: "3日〜1週間+（帰宅困難72h）",
    },
    beyond72hGuidance: {
      en: "Official target: 3–7 days+ stock; 1-week pre-evacuation or alert if Temporary Info 'Megaquake Alert' fires.",
      ja: "公式目安：最低3日〜1週間分以上。臨時情報「巨大地震警戒」時は1週間の事前避難・警戒が必要。",
    },
    hazardHighlight: {
      en: "13 prefs face 10m+ tsunami (2–5m min on coasts); 60Hz power ~50%",
      ja: "13都県で10m+大津波（最短約2分）・西日本電力供給力5割前後",
    },
    keyStats: [
      {
        label: { en: "Deaths (Direct / Related)", ja: "死者（直接 / 関連死）" },
        value: {
          en: "Up to ~298k (~215k tsunami) / ~52k",
          ja: "最大約29.8万人（津波21.5万）/ 約5.2万人",
        },
      },
      {
        label: { en: "Evacuees (1 week)", ja: "避難者数（1週間後）" },
        value: {
          en: "~12.3M (~10% of population)",
          ja: "最大 約1,230万人（全人口の約1割）",
        },
      },
      {
        label: { en: "Lifeline Outages", ja: "ライフライン停止（最大）" },
        value: {
          en: "Water 36.9M / Sewer 35.7M / Power 29.5M",
          ja: "断水3,690万 / 下水3,570万 / 停電2,950万軒",
        },
      },
      {
        label: { en: "Buildings & Total Loss", ja: "全壊焼失・経済被害" },
        value: {
          en: "~2.35M bldgs / ~¥292.2T",
          ja: "約235万棟 / 総額 約292兆2,000億円",
        },
      },
    ],
    failureContextNote: {
      sanitation: {
        en: "Up to ~35.7M face sewer disruption in the 2025 Nankai estimate — portable toilets are essential.",
        ja: "2025年想定では最大約3,570万人が下水道使用困難。簡易トイレの備蓄が不可欠です。",
      },
      water: {
        en: "Up to ~36.9M lose running water across wide areas, delaying tanker relief past 72h.",
        ja: "最大約3,690万人が断水する広域被災のため、応急給水まで72時間超かかる恐れがあります。",
      },
      warmth: {
        en: "Up to ~29.5M lose power; West Japan (60Hz) holds ~50% supply for a week.",
        ja: "最大約2,950万軒が停電。西日本は1週間後も供給力5割前後に留まる想定です。",
      },
      power: {
        en: "Grid imbalance can trigger wide blackouts even outside quake zones; mobile traffic congests early.",
        ja: "未被災地域でも電力需給崩壊の恐れがあり、通信輻輳と停電が同時発生します。",
      },
    },
    officialCitations: [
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
  },
  cascadia_csz: {
    id: "cascadia_csz",
    country: "US",
    shortLabel: {
      en: "Cascadia M9",
      ja: "カスケード M9",
    },
    title: {
      en: "Cascadia Subduction Zone Earthquake & Tsunami (M8.7–9.2)",
      ja: "カスケード沈み込み帯地震・津波（M8.7〜9.2）",
    },
    authority: {
      en: "FEMA Region X / USGS",
      ja: "FEMA 第10地域 / USGS",
    },
    magnitude: "M8.7–9.2",
    probabilityOrCycle: {
      en: "Last 1700 AD (19+ / 10k yrs)",
      ja: "前回1700年（1万年に19回+）",
    },
    selfSufficiencyBadge: {
      en: "2 Weeks Ready (14d)",
      ja: "最低2週間（14日間）",
    },
    beyond72hGuidance: {
      en: "Scale beyond 72h to '2 Weeks Ready' (14 days): coastal bridges and Highway 101 cut external aid.",
      ja: "通常の72時間ではなく「最低2週間（14日間）自活（2 Weeks Ready）」が公式推奨です。",
    },
    hazardHighlight: {
      en: "Coastal tsunami in 15–30 min (15–30m+ high ground, 12–24h waves)",
      ja: "沿岸15〜30分で巨大津波（高台15〜30m+・12〜24時間反復襲来）",
    },
    keyStats: [
      {
        label: { en: "Estimated Casualties", ja: "想定死傷者" },
        value: {
          en: "13k–25k deaths / 27k+ injured",
          ja: "死者 約1.3〜2.5万人 / 負傷2.7万人+",
        },
      },
      {
        label: { en: "Coastal Tsunami", ja: "沿岸津波到達" },
        value: {
          en: "15–30 min (waves 12–24h)",
          ja: "15〜30分（12〜24時間継続）",
        },
      },
      {
        label: { en: "Self-Sufficiency Goal", ja: "公式自活目標" },
        value: {
          en: "2 Weeks Ready (14 days)",
          ja: "最低2週間（14日間）",
        },
      },
      {
        label: { en: "Long-Term Impact", ja: "長期影響" },
        value: {
          en: "Coastal subsidence; mos–yrs grid recovery",
          ja: "地盤沈降・数ヶ月〜年のインフラ復旧",
        },
      },
    ],
    failureContextNote: {
      sanitation: {
        en: "Severed roads and coastal isolation push sanitation self-reliance toward 14 days ('2 Weeks Ready').",
        ja: "道路寸断による孤立で外部支援が遅れ、最大14日間の衛生自活が求められます。",
      },
      water: {
        en: "Cascadia breaks major water mains across Seattle/Portland; coastal communities may wait 2 weeks.",
        ja: "シアトル・ポートランドの配管が損傷し、沿岸部では最大2週間自力確保が必要です。",
      },
      warmth: {
        en: "Months-long grid disruption and damp Pacific NW cold quickly drain uninsulated indoor heat.",
        ja: "長期停電と冷涼湿潤な気候により、断熱対策なしでは体温維持が急激に困難になります。",
      },
      power: {
        en: "FEMA Region X plans for multi-week regional grid paralysis before full Cascadia Rising relief scales.",
        ja: "主要都市のインフラ麻痺により、FEMA広域支援本格化まで電力復旧に時間がかかります。",
      },
    },
    officialCitations: [
      {
        title: "FEMA: Cascadia Subduction Zone Response Plan",
        titleJa: "FEMA：カスケード沈み込み帯対応計画",
        url: "https://mil.wa.gov/asset/68404ea51bc02/FEMA-Region-X-CSZ-Earthquake-and-Tsunami-Plan.pdf",
      },
      {
        title: "Ready.gov: Earthquakes",
        titleJa: "Ready.gov：地震への備え",
        url: "https://www.ready.gov/earthquakes",
      },
    ],
  },
  san_andreas_shakeout: {
    id: "san_andreas_shakeout",
    country: "US",
    shortLabel: {
      en: "San Andreas M7.8",
      ja: "サンアンドレアス M7.8",
    },
    title: {
      en: "San Andreas Fault — 'The Big One' (USGS ShakeOut M7.8)",
      ja: "サンアンドレアス断層地震（USGS ShakeOut M7.8）",
    },
    authority: {
      en: "USGS ShakeOut / FEMA",
      ja: "米国地質調査所（USGS）/ FEMA",
    },
    magnitude: "M7.8",
    probabilityOrCycle: {
      en: "High in SoCal / 30 yrs",
      ja: "南加州30年以内 発生確率高",
    },
    selfSufficiencyBadge: {
      en: "72h–1 wk+ (water & fire)",
      ja: "72時間〜1週間+（断水・火災）",
    },
    beyond72hGuidance: {
      en: "Stock 72h–1 wk+ of water & meds; gas/power recovery takes ~1 month after ruptured pipelines & fires.",
      ja: "断水・同時多発火災に備え72時間〜1週間分+を備蓄。ガス・電気復旧は約1ヶ月かかる想定。",
    },
    hazardHighlight: {
      en: "Up to 4.5m (15ft) slip · ruptured aqueducts & simultaneous fires",
      ja: "最大4.5mずれ・水道管破断と同時多発火災（津波なし）",
    },
    keyStats: [
      {
        label: { en: "Estimated Casualties", ja: "想定死傷者" },
        value: {
          en: "~1,800 deaths / ~50k injured",
          ja: "死者 約1,800人 / 負傷 約5万人",
        },
      },
      {
        label: { en: "Fault Slip & Fires", ja: "断層ずれ・火災" },
        value: {
          en: "4.5m slip; pipeline fires & hospitals hit",
          ja: "最大4.5mずれ・火災拡大・病院配管損傷",
        },
      },
      {
        label: { en: "Aftershocks (24h)", ja: "24時間内の余震" },
        value: {
          en: "M7.0–7.2 aftershocks & dam alerts",
          ja: "M7.0〜7.2余震・ダム損傷避難指示",
        },
      },
      {
        label: { en: "Economic Loss", ja: "経済損失" },
        value: {
          en: "~$213B (~1 mo gas/power; yrs debris)",
          ja: "約2,130億ドル（復旧1ヶ月〜数年）",
        },
      },
    ],
    failureContextNote: {
      sanitation: {
        en: "Broken aqueducts and sewer lines cut flushing across SoCal for days to weeks.",
        ja: "水道管・配管破断による長期断水で、水洗トイレ使用不可が続きます。",
      },
      water: {
        en: "The 4.5m fault slip severs major Southern California water pipelines — water runs out fast.",
        ja: "最大4.5mの断層ずれが水道管・幹線パイプラインを寸断し、深刻な長期断水を招きます。",
      },
      warmth: {
        en: "Even in milder SoCal winters, night outages and fire-related evacuations drain family resilience.",
        ja: "比較的温暖でも夜間停電や火災避難が重なると、子どもの体調維持が難しくなります。",
      },
      power: {
        en: "Severed power corridors and ~1-month utility restoration strain mobile devices and lighting.",
        ja: "送電線寸断と約1ヶ月規模の復旧見込みにより、長期の電源確保が必須です。",
      },
    },
    officialCitations: [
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
  },
  new_madrid_nmsz: {
    id: "new_madrid_nmsz",
    country: "US",
    shortLabel: {
      en: "New Madrid M7.7",
      ja: "ニューマドリッド M7.7",
    },
    title: {
      en: "New Madrid Seismic Zone (FEMA / MAE 8-State M7.7)",
      ja: "ニューマドリッド地震帯（FEMA 8州 M7.7シナリオ）",
    },
    authority: {
      en: "FEMA / MAE Center (8-State)",
      ja: "FEMA / イリノイ大学MAEセンター（8州）",
    },
    magnitude: "M7.7",
    probabilityOrCycle: {
      en: "Last 1811–1812 (3× M7+)",
      ja: "前回1811〜1812年（M7超3連発）",
    },
    selfSufficiencyBadge: {
      en: "72h–2 wks (infra outage)",
      ja: "72時間〜2週間（インフラ崩壊）",
    },
    beyond72hGuidance: {
      en: "Prepare 72h–2 weeks: ~3,500 damaged bridges & ~425k pipeline breaks isolate 8 states.",
      ja: "8州の橋梁3,500・パイプライン42.5万箇所が被災。72時間〜2週間の孤立自活が目安です。",
    },
    hazardHighlight: {
      en: "8-state shaking · 2.6M blackouts · 7.2M displaced at 72h",
      ja: "8州広域被災・72hで停電260万世帯＆避難720万人（津波なし）",
    },
    keyStats: [
      {
        label: { en: "Estimated Casualties", ja: "想定死傷者" },
        value: {
          en: "~86,000 across 140 counties",
          ja: "約86,000人（140郡で重要インフラ破壊）",
        },
      },
      {
        label: { en: "Infra Damage", ja: "インフラ被害" },
        value: {
          en: "~715k bldgs · ~3,500 bridges · ~130 hospitals",
          ja: "建物71.5万棟・橋3,500・病院130被災",
        },
      },
      {
        label: { en: "At 72 Hours", ja: "発災72時間後" },
        value: {
          en: "2.6M blackouts · 7.2M displaced (2M shelters)",
          ja: "停電260万世帯・避難720万（避難所200万）",
        },
      },
      {
        label: { en: "Economic Loss", ja: "直接経済損失" },
        value: {
          en: "~$300B direct (2×+ indirect)",
          ja: "直接 約3,000億ドル（間接は2倍超）",
        },
      },
    ],
    failureContextNote: {
      sanitation: {
        en: "~425k pipeline breaks and 2M people seeking shelter overwhelm public sanitation capacity.",
        ja: "パイプライン約42.5万箇所破損と避難所200万人需要で、衛生・トイレ維持が破綻しやすくなります。",
      },
      water: {
        en: "Damaged water/energy pipelines across 8 states delay resupply across the Mississippi corridor.",
        ja: "8州にまたがるパイプライン破損と交通寸断で、飲料水供給が大きく停滞します。",
      },
      warmth: {
        en: "2.6M households lose power across hard-rock midwestern states where winter lows dip near freezing.",
        ja: "260万世帯の停電と冬季の冷え込みが重なり、防寒なしでは体温・室温を維持できません。",
      },
      power: {
        en: "FEMA's 8-state scenario projects ~2.6M blackouts and severed east-west energy corridors.",
        ja: "8州規模の約260万世帯停電と東西エネルギー網寸断により長期停電が続きます。",
      },
    },
    officialCitations: [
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
  },
};

export interface InferredDisasterProfile {
  country: AreaCountry;
  scenarioId: DisasterScenarioId;
  tsunamiBand: RegionalTsunamiBand;
  tsunamiSummary: LocalizedText;
  tsunamiHeadline: LocalizedText;
}

const NANKAI_EXTREME_PREF_MAP: Record<
  string,
  { maxM: string; arrivalJa: string; arrivalEn: string; labelJa: string; labelEn: string }
> = {
  "39": {
    maxM: "34m",
    arrivalJa: "約3〜5分",
    arrivalEn: "~3–5 min",
    labelJa: "高知沿岸",
    labelEn: "Kochi coast",
  },
  "22": {
    maxM: "33m",
    arrivalJa: "最短約2分",
    arrivalEn: "~2 min",
    labelJa: "静岡沿岸",
    labelEn: "Shizuoka coast",
  },
  "24": {
    maxM: "27m",
    arrivalJa: "約4分",
    arrivalEn: "~4 min",
    labelJa: "三重沿岸",
    labelEn: "Mie coast",
  },
  "36": {
    maxM: "24m",
    arrivalJa: "約4〜7分",
    arrivalEn: "~4–7 min",
    labelJa: "徳島沿岸",
    labelEn: "Tokushima coast",
  },
  "30": {
    maxM: "20m",
    arrivalJa: "約2〜3分",
    arrivalEn: "~2–3 min",
    labelJa: "和歌山沿岸",
    labelEn: "Wakayama coast",
  },
};

const NANKAI_MAJOR_PREF_MAP: Record<
  string,
  { maxM: string; arrivalJa: string; arrivalEn: string; labelJa: string; labelEn: string }
> = {
  "23": {
    maxM: "22m",
    arrivalJa: "10〜20分（湾奥約1h）",
    arrivalEn: "10–20m (~1h bay)",
    labelJa: "愛知沿岸",
    labelEn: "Aichi coast",
  },
  "38": {
    maxM: "21m",
    arrivalJa: "約20〜30分",
    arrivalEn: "~20–30 min",
    labelJa: "愛媛沿岸",
    labelEn: "Ehime coast",
  },
  "45": {
    maxM: "17m",
    arrivalJa: "約14〜20分",
    arrivalEn: "~14–20 min",
    labelJa: "宮崎沿岸",
    labelEn: "Miyazaki coast",
  },
  "44": {
    maxM: "15m",
    arrivalJa: "約20分以内",
    arrivalEn: "within ~20 min",
    labelJa: "大分沿岸",
    labelEn: "Oita coast",
  },
  "12": {
    maxM: "10–15m",
    arrivalJa: "約10〜30分",
    arrivalEn: "~10–30 min",
    labelJa: "房総・千葉沿岸",
    labelEn: "Boso / Chiba coast",
  },
  "14": {
    maxM: "10–15m",
    arrivalJa: "約10〜30分",
    arrivalEn: "~10–30 min",
    labelJa: "相模湾・神奈川沿岸",
    labelEn: "Sagami / Kanagawa coast",
  },
  "46": {
    maxM: "10–15m",
    arrivalJa: "約10〜30分",
    arrivalEn: "~10–30 min",
    labelJa: "鹿児島・種子島沿岸",
    labelEn: "Kagoshima coast",
  },
};

function makeNankaiExtreme(entry: {
  maxM: string;
  arrivalJa: string;
  arrivalEn: string;
  labelJa: string;
  labelEn: string;
}): InferredDisasterProfile {
  return {
    country: "JP",
    scenarioId: "nankai_trough",
    tsunamiBand: "pacific_extreme",
    tsunamiSummary: {
      en: `${entry.labelEn}: max ${entry.maxM} (${entry.arrivalEn})`,
      ja: `${entry.labelJa}：最大${entry.maxM}（${entry.arrivalJa}）`,
    },
    tsunamiHeadline: {
      en: `${entry.labelEn} up to ${entry.maxM} (1st wave ${entry.arrivalEn})`,
      ja: `${entry.labelJa} 最大${entry.maxM}（第1波 ${entry.arrivalJa}）`,
    },
  };
}

function makeNankaiMajor(entry: {
  maxM: string;
  arrivalJa: string;
  arrivalEn: string;
  labelJa: string;
  labelEn: string;
}): InferredDisasterProfile {
  return {
    country: "JP",
    scenarioId: "nankai_trough",
    tsunamiBand: "pacific_major",
    tsunamiSummary: {
      en: `${entry.labelEn}: max ${entry.maxM} (${entry.arrivalEn})`,
      ja: `${entry.labelJa}：最大${entry.maxM}（${entry.arrivalJa}）`,
    },
    tsunamiHeadline: {
      en: `${entry.labelEn} up to ${entry.maxM} (${entry.arrivalEn})`,
      ja: `${entry.labelJa} 最大${entry.maxM}（${entry.arrivalJa}）`,
    },
  };
}

function makeOsakaSetoProfile(): InferredDisasterProfile {
  return {
    country: "JP",
    scenarioId: "nankai_trough",
    tsunamiBand: "bay_inland",
    tsunamiSummary: {
      en: "Osaka Bay / Seto: 3–10m (1–2h+)",
      ja: "大阪湾・瀬戸内：3〜10m（1〜2時間+）",
    },
    tsunamiHeadline: {
      en: "3–10m on Osaka Bay & Seto Inland coasts (1–2h+)",
      ja: "大阪湾・瀬戸内沿岸に3〜10m（到達1〜2時間+）",
    },
  };
}

function makeTokyoBayProfile(): InferredDisasterProfile {
  return {
    country: "JP",
    scenarioId: "nankai_trough",
    tsunamiBand: "bay_inland",
    tsunamiSummary: {
      en: "Tokyo Bay: 2–3m (1–2h+)",
      ja: "東京湾：2〜3m（1〜2時間+）",
    },
    tsunamiHeadline: {
      en: "2–3m in Tokyo Bay (1–2h+); 10m+ on outer coasts",
      ja: "東京湾2〜3m（1〜2時間+）・太平洋沿岸は10m超",
    },
  };
}

function makeDistantNationalProfile(): InferredDisasterProfile {
  return {
    country: "JP",
    scenarioId: "nankai_trough",
    tsunamiBand: "distant_national",
    tsunamiSummary: {
      en: "No direct Nankai tsunami · grid & supply shock",
      ja: "直接津波なし・全国電力＆物流影響",
    },
    tsunamiHeadline: {
      en: "10m+ tsunami alerts on 13 prefs; remote grid impact",
      ja: "13都県で10m+大津波警報・遠隔地も電力＆物流警戒",
    },
  };
}

function makeCascadiaProfile(): InferredDisasterProfile {
  return {
    country: "US",
    scenarioId: "cascadia_csz",
    tsunamiBand: "cascadia_coast",
    tsunamiSummary: {
      en: "Coastal tsunami 15–30 min · 2 Weeks Ready",
      ja: "沿岸津波15〜30分・最低2週間自活",
    },
    tsunamiHeadline: {
      en: "15–30 min coastal tsunami warning (15–30m+ high ground)",
      ja: "沿岸部15〜30分で津波到達（高台15〜30m+へ）",
    },
  };
}

function makeSanAndreasProfile(): InferredDisasterProfile {
  return {
    country: "US",
    scenarioId: "san_andreas_shakeout",
    tsunamiBand: "inland_fault",
    tsunamiSummary: {
      en: "4.5m slip · aqueduct break & fires",
      ja: "断層4.5mずれ・断水＆同時多発火災",
    },
    tsunamiHeadline: {
      en: "No tsunami — inland fault rupture & pipeline fires",
      ja: "津波なし（内陸断層型）・配管火災に警戒",
    },
  };
}

function makeNewMadridProfile(): InferredDisasterProfile {
  return {
    country: "US",
    scenarioId: "new_madrid_nmsz",
    tsunamiBand: "inland_fault",
    tsunamiSummary: {
      en: "8 states · 2.6M blackouts · 7.2M displaced",
      ja: "8州被災・停電260万世帯・避難720万人",
    },
    tsunamiHeadline: {
      en: "No tsunami — 8-state hard-rock shaking & bridge loss",
      ja: "津波なし（内陸型）・8州広域揺れ＆橋梁損壊",
    },
  };
}

function detectJpPrefectureCode(
  textLower: string,
  jpPostal: string,
  resolvedPostal?: ResolvedPostalArea | null,
): string | null {
  if (resolvedPostal?.country === "JP" && resolvedPostal.prefectureCode) {
    return resolvedPostal.prefectureCode.trim().padStart(2, "0");
  }

  if (textLower.includes("kochi") || textLower.includes("高知")) return "39";
  if (textLower.includes("shizuoka") || textLower.includes("静岡")) return "22";
  if (textLower.includes("mie") || textLower.includes("三重")) return "24";
  if (textLower.includes("tokushima") || textLower.includes("徳島")) return "36";
  if (textLower.includes("wakayama") || textLower.includes("和歌山")) return "30";
  if (textLower.includes("aichi") || textLower.includes("nagoya") || textLower.includes("愛知") || textLower.includes("名古屋")) return "23";
  if (textLower.includes("ehime") || textLower.includes("愛媛")) return "38";
  if (textLower.includes("miyazaki") || textLower.includes("宮崎")) return "45";
  if (textLower.includes("oita") || textLower.includes("大分")) return "44";
  if (textLower.includes("chiba") || textLower.includes("千葉")) return "12";
  if (textLower.includes("kanagawa") || textLower.includes("yokohama") || textLower.includes("神奈川") || textLower.includes("横浜")) return "14";
  if (textLower.includes("kagoshima") || textLower.includes("鹿児島")) return "46";
  if (
    textLower.includes("osaka") ||
    textLower.includes("大阪") ||
    textLower.includes("hyogo") ||
    textLower.includes("kobe") ||
    textLower.includes("兵庫") ||
    textLower.includes("神戸") ||
    textLower.includes("kagawa") ||
    textLower.includes("香川") ||
    textLower.includes("okayama") ||
    textLower.includes("岡山") ||
    textLower.includes("hiroshima") ||
    textLower.includes("広島") ||
    textLower.includes("yamaguchi") ||
    textLower.includes("山口")
  ) {
    return "27";
  }
  if (
    textLower.includes("sapporo") ||
    textLower.includes("hokkaido") ||
    textLower.includes("札幌") ||
    textLower.includes("北海道") ||
    textLower.includes("aomori") ||
    textLower.includes("青森") ||
    textLower.includes("iwate") ||
    textLower.includes("岩手") ||
    textLower.includes("miyagi") ||
    textLower.includes("sendai") ||
    textLower.includes("宮城") ||
    textLower.includes("仙台") ||
    textLower.includes("akita") ||
    textLower.includes("秋田") ||
    textLower.includes("yamagata") ||
    textLower.includes("山形") ||
    textLower.includes("fukushima") ||
    textLower.includes("福島") ||
    textLower.includes("niigata") ||
    textLower.includes("新潟") ||
    textLower.includes("toyama") ||
    textLower.includes("富山") ||
    textLower.includes("ishikawa") ||
    textLower.includes("石川") ||
    textLower.includes("fukui") ||
    textLower.includes("福井") ||
    textLower.includes("okinawa") ||
    textLower.includes("沖縄")
  ) {
    return "01";
  }
  if (textLower.includes("kyoto") || textLower.includes("京都")) return "26";
  if (textLower.includes("fukuoka") || textLower.includes("福岡")) return "40";
  if (textLower.includes("tokyo") || textLower.includes("chofu") || textLower.includes("東京") || textLower.includes("調布")) return "13";

  if (jpPostal) {
    const p3 = jpPostal.slice(0, 3);
    const p2 = jpPostal.slice(0, 2);
    const p1 = jpPostal.slice(0, 1);
    if (p3.startsWith("78")) return "39";
    if (p2 === "41" || p2 === "42" || p2 === "43") return "22";
    if (p2 === "51") return "24";
    if (p2 === "77") return "36";
    if (p2 === "64") return "30";
    if (Number(p2) >= 44 && Number(p2) <= 49) return "23";
    if (p2 === "79") return "38";
    if (p2 === "88") return "45";
    if (p2 === "87") return "44";
    if (p2 === "26" || p2 === "27" || p2 === "28" || p2 === "29") return "12";
    if (Number(p2) >= 21 && Number(p2) <= 25) return "14";
    if (p2 === "89") return "46";
    if (p2 >= "53" && p2 <= "59") return "27";
    if (p2 >= "65" && p2 <= "67") return "28";
    if (p2 === "76") return "37";
    if (p2 >= "70" && p2 <= "75") return "33";
    if (p1 === "0") return "01";
    if (p2 === "90") return "47";
    if (p2 >= "91" && p2 <= "99") return "04";
    if (p2 >= "10" && p2 <= "20") return "13";
  }

  return null;
}

export function inferAreaDisasterProfile(
  areaLike: {
    queryKey?: string;
    postalArea?: string;
    country?: AreaCountry;
    countryHint?: "JP" | "US" | "GLOBAL";
    areaLabel?: { en: string; ja: string };
  },
  resolvedPostal?: ResolvedPostalArea | null,
): InferredDisasterProfile {
  const combinedText = [
    areaLike.queryKey,
    areaLike.postalArea,
    areaLike.areaLabel?.en,
    areaLike.areaLabel?.ja,
    resolvedPostal?.prefectureJa,
    resolvedPostal?.municipalityJa,
    resolvedPostal?.prefectureEn,
    resolvedPostal?.municipalityEn,
  ]
    .filter(Boolean)
    .join(" ");
  const lower = combinedText.toLowerCase();

  const jpPostalMatch = combinedText.match(/\b(\d{3})-?(\d{4})\b/);
  const jpPostal = jpPostalMatch
    ? `${jpPostalMatch[1]}-${jpPostalMatch[2]}`
    : resolvedPostal?.country === "JP"
      ? resolvedPostal.postalCode
      : "";

  const usZipMatch = !jpPostal ? combinedText.match(/\b(\d{5})\b/) : null;
  const usZipNum = usZipMatch
    ? Number(usZipMatch[1])
    : resolvedPostal?.country === "US"
      ? Number(resolvedPostal.postalCode)
      : NaN;

  // 1. Japan resolved postal short-circuits before US keyword heuristics
  if (resolvedPostal?.country !== "JP") {
    if (resolvedPostal?.country === "US") {
      const st = (resolvedPostal.prefectureEn ?? "").toUpperCase();
      if (
        ["WA", "OR", "AK", "ID", "WASHINGTON", "OREGON"].includes(st) ||
        (st === "CA" &&
          Number.isFinite(usZipNum) &&
          ((usZipNum >= 95500 && usZipNum <= 95599) ||
            (usZipNum >= 96000 && usZipNum <= 96199)))
      ) {
        return makeCascadiaProfile();
      }
      if (["CA", "NV", "AZ", "CALIFORNIA"].includes(st)) {
        return makeSanAndreasProfile();
      }
      return makeNewMadridProfile();
    }

    // Check Washington, D.C. BEFORE Washington state
    if (
      /\bwashington,?\s*d\.?c\.?(?!\w)/.test(lower) ||
      /ワシントン\s*d\.?c/.test(lower)
    ) {
      return makeNewMadridProfile();
    }

    if (
      /\b(?:seattle|portland|tacoma|spokane|eugene|olympia|anchorage|cascadia|washington|oregon|alaska|idaho)\b/.test(
        lower,
      ) ||
      /,\s*(?:wa|or|ak|id)\b/.test(lower) ||
      lower.includes("シアトル") ||
      lower.includes("ポートランド") ||
      lower.includes("タコマ") ||
      lower.includes("アンカレッジ") ||
      lower.includes("カスケード") ||
      lower.includes("ワシントン州") ||
      lower.includes("オレゴン州") ||
      lower.includes("アラスカ")
    ) {
      return makeCascadiaProfile();
    }

    if (
      /\b(?:los angeles|san francisco|san diego|san jose|oakland|sacramento|fresno|las vegas|phoenix|california|nevada|arizona|san andreas|socal|bay area|la)\b/.test(
        lower,
      ) ||
      /,\s*(?:ca|nv|az)\b/.test(lower) ||
      lower.includes("ロサンゼルス") ||
      lower.includes("サンフランシスコ") ||
      lower.includes("サンディエゴ") ||
      lower.includes("サンノゼ") ||
      lower.includes("ラスベガス") ||
      lower.includes("カリフォルニア") ||
      lower.includes("サンアンドレアス")
    ) {
      return makeSanAndreasProfile();
    }

    if (
      /\b(?:memphis|st\.?\s*louis|little rock|nashville|new madrid|chicago|new york|nyc|boston|miami|houston|dallas|austin|atlanta|denver|philadelphia|detroit|minneapolis|new orleans|charleston|united states|usa|america)\b/.test(
        lower,
      ) ||
      /(?:^|[\s,(])u\.s\.a?\.?(?=$|[\s,)])/.test(lower) ||
      /,\s*(?:tn|mo|il|ar|ky|in|ms|al|ny|ma|fl|tx|ga|co|pa|oh|mi|mn|sc|nc|va|md|nj|ct|wi|ia|ks|ne|ok|ut|nm|hi|dc)\b/.test(
        lower,
      ) ||
      lower.includes("メンフィス") ||
      lower.includes("セントルイス") ||
      lower.includes("ニューマドリッド") ||
      lower.includes("ニューヨーク") ||
      lower.includes("シカゴ") ||
      lower.includes("ボストン") ||
      lower.includes("マイアミ") ||
      lower.includes("ヒューストン") ||
      lower.includes("ダラス") ||
      lower.includes("オースティン") ||
      lower.includes("アトランタ") ||
      lower.includes("デンバー") ||
      lower.includes("フィラデルフィア") ||
      lower.includes("米国") ||
      lower.includes("アメリカ")
    ) {
      return makeNewMadridProfile();
    }

    if (Number.isFinite(usZipNum) && !jpPostal) {
      if (
        (usZipNum >= 97000 && usZipNum <= 99499) ||
        (usZipNum >= 95500 && usZipNum <= 95599) ||
        (usZipNum >= 96000 && usZipNum <= 96199)
      ) {
        return makeCascadiaProfile();
      }
      if (
        (usZipNum >= 90000 && usZipNum <= 95499) ||
        (usZipNum >= 95600 && usZipNum <= 95999)
      ) {
        return makeSanAndreasProfile();
      }
      if (usZipNum >= 501 && usZipNum <= 89999) {
        return makeNewMadridProfile();
      }
    }

    if (
      (areaLike.country === "US" || areaLike.countryHint === "US") &&
      !jpPostal
    ) {
      return makeNewMadridProfile();
    }
  }

  // 2. Japan (Nankai Trough 2025 regional tsunami bands)
  // Check Tokyo Islands (Izu / Ogasawara: 100-0xxx, 100-1xxx, 100-2xxx)
  if (
    /^100-[012]/.test(jpPostal) ||
    lower.includes("伊豆大島") ||
    lower.includes("八丈") ||
    lower.includes("小笠原") ||
    lower.includes("ogasawara")
  ) {
    return makeNankaiExtreme({
      maxM: "31m",
      arrivalJa: "約10〜20分以内",
      arrivalEn: "~10–20 min",
      labelJa: "東京（伊豆・小笠原諸島）",
      labelEn: "Tokyo Islands",
    });
  }

  const prefCode = detectJpPrefectureCode(lower, jpPostal, resolvedPostal);
  if (prefCode) {
    if (prefCode in NANKAI_EXTREME_PREF_MAP) {
      return makeNankaiExtreme(NANKAI_EXTREME_PREF_MAP[prefCode]);
    }
    if (prefCode in NANKAI_MAJOR_PREF_MAP) {
      return makeNankaiMajor(NANKAI_MAJOR_PREF_MAP[prefCode]);
    }
    if (["27", "28", "33", "34", "35", "37"].includes(prefCode)) {
      return makeOsakaSetoProfile();
    }
    if (
      ["01", "02", "03", "04", "05", "06", "07", "15", "16", "17", "18", "47"].includes(
        prefCode,
      )
    ) {
      return makeDistantNationalProfile();
    }
    return makeTokyoBayProfile();
  }

  // Default fallback (Tokyo Bay / Chofu)
  return makeTokyoBayProfile();
}

export function getAreaCountry(
  areaLike: {
    country?: AreaCountry;
    defaultScenarioId?: DisasterScenarioId;
    queryKey?: string;
    postalArea?: string;
    areaLabel?: { en: string; ja: string };
  },
  resolvedPostal?: ResolvedPostalArea | null,
): AreaCountry {
  if (areaLike.country === "JP" || areaLike.country === "US") {
    return areaLike.country;
  }
  if (resolvedPostal?.country === "JP" || resolvedPostal?.country === "US") {
    return resolvedPostal.country;
  }
  if (
    areaLike.defaultScenarioId &&
    DISASTER_SCENARIO_IDS.includes(areaLike.defaultScenarioId)
  ) {
    return DISASTER_SCENARIOS[areaLike.defaultScenarioId].country;
  }
  return inferAreaDisasterProfile(areaLike, resolvedPostal).country;
}

export function getAllowedScenarioIdsForArea(
  areaLike: {
    country?: AreaCountry;
    defaultScenarioId?: DisasterScenarioId;
    queryKey?: string;
    postalArea?: string;
    areaLabel?: { en: string; ja: string };
  },
  resolvedPostal?: ResolvedPostalArea | null,
): readonly DisasterScenarioId[] {
  return getAreaCountry(areaLike, resolvedPostal) === "US"
    ? US_DISASTER_SCENARIO_IDS
    : JP_DISASTER_SCENARIO_IDS;
}

export function isScenarioAllowedForArea(
  areaLike: {
    country?: AreaCountry;
    defaultScenarioId?: DisasterScenarioId;
    queryKey?: string;
    postalArea?: string;
    areaLabel?: { en: string; ja: string };
  },
  scenarioId: DisasterScenarioId,
): boolean {
  return getAllowedScenarioIdsForArea(areaLike).includes(scenarioId);
}

export function getEffectiveScenarioId(
  area: AreaLookupResult,
  override?: DisasterScenarioId | null,
): DisasterScenarioId {
  const allowed = getAllowedScenarioIdsForArea(area);
  if (override && allowed.includes(override)) {
    return override;
  }
  if (area.defaultScenarioId && allowed.includes(area.defaultScenarioId)) {
    return area.defaultScenarioId;
  }
  return inferAreaDisasterProfile(area).scenarioId;
}

const SCENARIO_TURN_MODIFIERS: Record<
  DisasterScenarioId,
  Record<number, Partial<Gauges>>
> = {
  nankai_trough: {
    0: { power: -2 },
    1: { power: -2 },
    2: { sanitation: -4, water: -2 },
    3: { water: -2, sanitation: -2 },
    4: { power: -2 },
    5: { water: -1, power: -1 },
  },
  cascadia_csz: {
    0: { power: -3 },
    1: { power: -3, warmth: -2 },
    2: { water: -3, sanitation: -2 },
    3: { water: -4, power: -2 },
    4: { power: -3, warmth: -2 },
    5: { water: -3, power: -2 },
  },
  san_andreas_shakeout: {
    0: { water: -5 },
    1: { water: -4, power: -2 },
    2: { water: -5, sanitation: -4 },
    3: { water: -5 },
    4: { power: -3, water: -2 },
    5: { water: -4, sanitation: -2 },
  },
  new_madrid_nmsz: {
    0: { power: -3, warmth: -1 },
    1: { power: -3, warmth: -2 },
    2: { sanitation: -4, water: -3 },
    3: { water: -3, sanitation: -3 },
    4: { power: -4, warmth: -2 },
    5: { power: -2, water: -2 },
  },
};

export function getScenarioTurnModifier(
  scenarioId: DisasterScenarioId,
  turnIndex: number,
  area: AreaLookupResult,
): Partial<Gauges> {
  const base = SCENARIO_TURN_MODIFIERS[scenarioId]?.[turnIndex] ?? {};
  const result: Partial<Gauges> = { ...base };

  if (scenarioId === "nankai_trough") {
    const band =
      area.tsunamiBand ?? inferAreaDisasterProfile(area).tsunamiBand;
    if (band === "pacific_extreme" && (turnIndex === 0 || turnIndex === 1)) {
      result.power = (result.power ?? 0) - 1;
      result.warmth = (result.warmth ?? 0) - 1;
    }
  }

  return result;
}
