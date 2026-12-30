import { GAUGE_KEYS } from "./simulation";
import type { Gauges } from "./types";

export type TimelineCategory =
  | "tsunami"
  | "quake"
  | "infra"
  | "weather"
  | "home"
  | "relief";

export interface TimelineBeat {
  turnIndex: number;
  hour: number;
  category: TimelineCategory;
  headline: {
    en: string;
    ja: string;
  };
}

export const TIMELINE_BEATS_BY_TURN: Record<number, TimelineBeat[]> = {
  0: [
    {
      turnIndex: 0,
      hour: 1,
      category: "infra",
      headline: {
        en: "Wide blackout; metro rail lines halted",
        ja: "広域停電・主要鉄道が全線運転見合わせ",
      },
    },
    {
      turnIndex: 0,
      hour: 2,
      category: "tsunami",
      headline: {
        en: "Tsunami warning: up to 3m on Sagami & Boso coasts",
        ja: "太平洋沿岸（相模湾・房総）に最大3mの津波警報",
      },
    },
    {
      turnIndex: 0,
      hour: 4,
      category: "infra",
      headline: {
        en: "Water shutoff confirmed; mobile lines congested",
        ja: "断水を確認・携帯回線が輻輳し通話困難",
      },
    },
    {
      turnIndex: 0,
      hour: 6,
      category: "tsunami",
      headline: {
        en: "1.8m tsunami observed on Izu coast; warning active",
        ja: "伊豆・静岡沿岸で1.8mの津波を観測（警報継続）",
      },
    },
    {
      turnIndex: 0,
      hour: 8,
      category: "quake",
      headline: {
        en: "M5+ aftershock; 4yo frightened in the dark",
        ja: "震度5弱の余震・暗い室内で4歳が怯える",
      },
    },
    {
      turnIndex: 0,
      hour: 10,
      category: "weather",
      headline: {
        en: "Sharp night chill; outside drops toward {temp}°C",
        ja: "放射冷却で急冷・外気は{temp}℃へ低下",
      },
    },
    {
      turnIndex: 0,
      hour: 12,
      category: "home",
      headline: {
        en: "12h elapsed — freezing night sets in",
        ja: "12時間経過・真冬の深夜へ",
      },
    },
  ],
  1: [
    {
      turnIndex: 1,
      hour: 14,
      category: "weather",
      headline: {
        en: "Floors turn icy; 1yo wakes crying from cold",
        ja: "戸建ての床が急冷・1歳が寒さで夜泣き",
      },
    },
    {
      turnIndex: 1,
      hour: 16,
      category: "tsunami",
      headline: {
        en: "1.2m second tsunami wave hits coast; evacuations hold",
        ja: "東北・房総沿岸で津波第2波1.2m観測・沿岸部避難継続",
      },
    },
    {
      turnIndex: 1,
      hour: 18,
      category: "quake",
      headline: {
        en: "Pre-dawn tremor; landslides close regional expressways",
        ja: "未明に余震・隣県で土砂崩れと高速道通行止め",
      },
    },
    {
      turnIndex: 1,
      hour: 20,
      category: "infra",
      headline: {
        en: "Dawn breaks; no ETA for power or water recovery",
        ja: "朝になっても停電・断水は復旧見通し立たず",
      },
    },
    {
      turnIndex: 1,
      hour: 22,
      category: "infra",
      headline: {
        en: "Nearby stores sell out of water and food",
        ja: "近隣コンビニ・スーパーの飲料と食料が完売",
      },
    },
    {
      turnIndex: 1,
      hour: 24,
      category: "home",
      headline: {
        en: "24h elapsed — toilet & hygiene crunch begins",
        ja: "24時間経過・水洗トイレと衛生が限界へ",
      },
    },
  ],
  2: [
    {
      turnIndex: 2,
      hour: 26,
      category: "home",
      headline: {
        en: "Sewer restrictions continue; flush toilets unusable",
        ja: "下水・排水制限が継続・家庭内トイレ使用不可",
      },
    },
    {
      turnIndex: 2,
      hour: 28,
      category: "tsunami",
      headline: {
        en: "Tsunami-flooded ports; refinery fire containment ongoing",
        ja: "津波で沿岸港湾が浸水・製油所火災の消火活動続く",
      },
    },
    {
      turnIndex: 2,
      hour: 30,
      category: "infra",
      headline: {
        en: "Regional shelters report severe portable toilet shortages",
        ja: "各地の避難所で仮設トイレ不足・行列が発生",
      },
    },
    {
      turnIndex: 2,
      hour: 32,
      category: "quake",
      headline: {
        en: "Aftershock hits; road liquefaction stalls deliveries",
        ja: "震度4の余震・幹線道路の液状化で物流停滞",
      },
    },
    {
      turnIndex: 2,
      hour: 34,
      category: "home",
      headline: {
        en: "Diaper usage spikes; hygiene becomes critical",
        ja: "1歳のおむつ消費が急増・衛生維持が正念場",
      },
    },
    {
      turnIndex: 2,
      hour: 36,
      category: "relief",
      headline: {
        en: "36h elapsed — emergency water announced at {water}",
        ja: "36時間経過・{water}で応急給水開始の案内",
      },
    },
  ],
  3: [
    {
      turnIndex: 3,
      hour: 38,
      category: "relief",
      headline: {
        en: "Water tanker arrives at {water}; long queues form",
        ja: "{water}に応急給水車が到着・早くも長い列",
      },
    },
    {
      turnIndex: 3,
      hour: 40,
      category: "tsunami",
      headline: {
        en: "All Pacific coast tsunami advisories lifted",
        ja: "太平洋沿岸の津波注意報をすべて解除",
      },
    },
    {
      turnIndex: 3,
      hour: 42,
      category: "infra",
      headline: {
        en: "Long gas-station lines; regional fuel tightens",
        ja: "ガソリンスタンドに給油待ちの車列・燃料不足",
      },
    },
    {
      turnIndex: 3,
      hour: 44,
      category: "home",
      headline: {
        en: "Fatigue builds after water haul; dusk approaches",
        ja: "給水運搬の疲労が蓄積・夕暮れ前に防寒準備",
      },
    },
    {
      turnIndex: 3,
      hour: 46,
      category: "weather",
      headline: {
        en: "Cold surge hits; another {temp}°C night ahead",
        ja: "強い寒気流入・今夜も{temp}℃の厳しい冷え込み",
      },
    },
    {
      turnIndex: 3,
      hour: 48,
      category: "home",
      headline: {
        en: "48h elapsed — Night 2 begins with low batteries",
        ja: "48時間経過・2日目の夜とバッテリー低下",
      },
    },
  ],
  4: [
    {
      turnIndex: 4,
      hour: 50,
      category: "home",
      headline: {
        en: "Phones at 20%; power needed for alerts",
        ja: "スマホ残量20%・防災情報の受信に電力確保が必要",
      },
    },
    {
      turnIndex: 4,
      hour: 52,
      category: "weather",
      headline: {
        en: "Icy roads across region delay emergency ambulances",
        ja: "北日本〜太平洋側で路面凍結・救急搬送に遅れ",
      },
    },
    {
      turnIndex: 4,
      hour: 54,
      category: "relief",
      headline: {
        en: "Key arterial routes cleared for emergency vehicles",
        ja: "主要幹線の一部が緊急車両向けに開通",
      },
    },
    {
      turnIndex: 4,
      hour: 56,
      category: "quake",
      headline: {
        en: "Late-night tremor; carbon monoxide & heater alerts",
        ja: "深夜の余震・暖房器具の転倒・CO中毒に注意",
      },
    },
    {
      turnIndex: 4,
      hour: 58,
      category: "infra",
      headline: {
        en: "Partial substation recovery; hospitals get priority power",
        ja: "一部変電所が仮復旧・病院優先で送電再開",
      },
    },
    {
      turnIndex: 4,
      hour: 60,
      category: "relief",
      headline: {
        en: "60h elapsed — 12 hours left until relief arrives",
        ja: "60時間経過・支援物資到着まで残り12時間",
      },
    },
  ],
  5: [
    {
      turnIndex: 5,
      hour: 62,
      category: "relief",
      headline: {
        en: "National relief convoys & water tankers deployed",
        ja: "全国から広域緊急援助隊・給水車が増派",
      },
    },
    {
      turnIndex: 5,
      hour: 64,
      category: "home",
      headline: {
        en: "4yo grows restless after 2+ days; calm care needed",
        ja: "長引く避難生活で4歳がぐずる・心のケアが鍵",
      },
    },
    {
      turnIndex: 5,
      hour: 66,
      category: "infra",
      headline: {
        en: "Mobile towers recover via generator trucks",
        ja: "主要地域の携帯基地局が移動電源車で順次復旧",
      },
    },
    {
      turnIndex: 5,
      hour: 68,
      category: "relief",
      headline: {
        en: "Aid supplies (water, blankets, diapers) reach {shelter}",
        ja: "{shelter}へ救援物資（水・毛布・おむつ）が搬入開始",
      },
    },
    {
      turnIndex: 5,
      hour: 70,
      category: "infra",
      headline: {
        en: "Phased power restoration starts; breaker safety alerts",
        ja: "一部エリアで順次通電・通電火災に注意呼びかけ",
      },
    },
    {
      turnIndex: 5,
      hour: 72,
      category: "relief",
      headline: {
        en: "72h reached — relief stabilizes; family survived",
        ja: "72時間経過・支援体制が安定し在宅避難を完遂",
      },
    },
  ],
};

export function getTurnTimelineBeats(turnIndex: number): TimelineBeat[] {
  return TIMELINE_BEATS_BY_TURN[turnIndex] ?? [];
}

export function interpolateGauges(
  start: Gauges,
  end: Gauges,
  progress: number,
): Gauges {
  const clamped = Math.max(0, Math.min(1, progress));
  const result = {} as Gauges;
  for (const key of GAUGE_KEYS) {
    const raw = start[key] + (end[key] - start[key]) * clamped;
    result[key] = Math.max(0, Math.min(100, Math.round(raw)));
  }
  return result;
}
