import { GAUGE_KEYS } from "./simulation";
import type { DisasterScenarioId, Gauges, ShelterLocation } from "./types";

export type TimelineCategory =
  | "tsunami"
  | "quake"
  | "infra"
  | "weather"
  | "home"
  | "shelter"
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

export const AUTO_ADVANCE_BEAT_MS = 1500;

export const TIMELINE_BEATS_BY_SCENARIO: Record<
  DisasterScenarioId,
  Record<number, TimelineBeat[]>
> = {
  nankai_trough: {
    0: [
      {
        turnIndex: 0,
        hour: 1,
        category: "infra",
        headline: {
          en: "Max Shindo 7 shaking; up to 29.5M lose power, rail halted",
          ja: "最大震度7・最大2,950万軒停電＆主要鉄道が全線停止",
        },
      },
      {
        turnIndex: 0,
        hour: 2,
        category: "tsunami",
        headline: {
          en: "Tsunami warning: {tsunamiWave} (13 prefs face 10m+)",
          ja: "津波警報：{tsunamiWave}（13都県で10m+想定）",
        },
      },
      {
        turnIndex: 0,
        hour: 4,
        category: "infra",
        headline: {
          en: "Up to 36.9M lose water; mobile lines severely congested",
          ja: "最大3,690万人断水・携帯回線が輻輳し通話困難",
        },
      },
      {
        turnIndex: 0,
        hour: 6,
        category: "tsunami",
        headline: {
          en: "Outer coasts hit by tsunami in 2–5 min; surges repeat 12–24h",
          ja: "太平洋沿岸は最短2〜5分で第1波・津波は12〜24時間反復",
        },
      },
      {
        turnIndex: 0,
        hour: 8,
        category: "quake",
        headline: {
          en: "Strong aftershock; Temporary Info 'Megaquake Alert' watch",
          ja: "強い余震・臨時情報「巨大地震警戒」1週間警戒態勢",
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
          en: "12h elapsed — 72h stay-put principle; freezing night begins",
          ja: "12時間経過・一斉帰宅抑制（72h待機）・真冬の深夜へ",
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
          en: "Delayed tsunami waves continue reaching bays & inland seas",
          ja: "湾奥・瀬戸内海にも時間差津波が継続襲来・警報維持",
        },
      },
      {
        turnIndex: 1,
        hour: 18,
        category: "quake",
        headline: {
          en: "Pre-dawn aftershock; damaged buildings face collapse risk",
          ja: "未明に余震・先発揺れで損傷した建物の倒壊リスク上昇",
        },
      },
      {
        turnIndex: 1,
        hour: 20,
        category: "infra",
        headline: {
          en: "West Japan (60Hz) power supply holds near 50% of peak",
          ja: "西日本（60Hz）の電力供給力がピーク需要の5割前後に低下",
        },
      },
      {
        turnIndex: 1,
        hour: 22,
        category: "infra",
        headline: {
          en: "2.35M bldgs estimated damaged; stores sell out rapidly",
          ja: "全壊焼失最大235万棟規模・近隣店舗の水と食料が完売",
        },
      },
      {
        turnIndex: 1,
        hour: 24,
        category: "home",
        headline: {
          en: "24h elapsed — up to 35.7M face sewer disruption",
          ja: "24時間経過・最大3,570万人の下水道使用困難が深刻化",
        },
      },
    ],
    2: [
      {
        turnIndex: 2,
        hour: 26,
        category: "home",
        headline: {
          en: "Sewer shutoffs persist; home flush toilets unusable",
          ja: "下水道停止が継続・家庭内の水洗トイレ使用不可",
        },
      },
      {
        turnIndex: 2,
        hour: 28,
        category: "tsunami",
        headline: {
          en: "Tsunami inundation expands (~30% wider in 2025 model)",
          ja: "津波浸水エリアが広域化（2025年想定で30cm+約3割増）",
        },
      },
      {
        turnIndex: 2,
        hour: 30,
        category: "infra",
        headline: {
          en: "Evacuation hubs overwhelmed; severe toilet shortages",
          ja: "各地の避難所で仮設トイレ不足・衛生悪化が深刻",
        },
      },
      {
        turnIndex: 2,
        hour: 32,
        category: "quake",
        headline: {
          en: "Aftershock hits; liquefaction slows national logistics",
          ja: "余震発生・沿岸液状化と道路寸断で支援物資が停滞",
        },
      },
      {
        turnIndex: 2,
        hour: 34,
        category: "home",
        headline: {
          en: "Diaper usage spikes; related-death risk rises (est. 52k)",
          ja: "1歳のおむつ消費急増・災害関連死（最大5.2万）警戒",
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
          en: "Tsunami advisories slowly lift; never return to shore early",
          ja: "一部津波注意報が解除開始・解除前の海岸接近は厳禁",
        },
      },
      {
        turnIndex: 3,
        hour: 42,
        category: "infra",
        headline: {
          en: "Pacific manufacturing belt stalled (¥292.2T loss scale)",
          ja: "太平洋沿岸の製造・物流網が停滞（経済被害最大292.2兆円）",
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
          en: "48h elapsed — Night 2 begins with grid still constrained",
          ja: "48時間経過・電力制約と電池低下のまま2日目の夜へ",
        },
      },
    ],
    4: [
      {
        turnIndex: 4,
        hour: 50,
        category: "home",
        headline: {
          en: "Phones at 20%; power needed for afterquake alerts",
          ja: "スマホ残量20%・臨時情報と防災無線の受信が生命線",
        },
      },
      {
        turnIndex: 4,
        hour: 52,
        category: "weather",
        headline: {
          en: "Icy roads slow ambulances & wide-area relief trucks",
          ja: "路面凍結で救急搬送と広域支援車両の到着に遅れ",
        },
      },
      {
        turnIndex: 4,
        hour: 54,
        category: "relief",
        headline: {
          en: "Key arterial corridors cleared for emergency convoys",
          ja: "主要幹線の一部が緊急輸送ルート向けに開通",
        },
      },
      {
        turnIndex: 4,
        hour: 56,
        category: "quake",
        headline: {
          en: "Late-night tremor; half-rupture follow-on quake watch",
          ja: "深夜の余震・時間差後発地震への警戒継続・CO中毒注意",
        },
      },
      {
        turnIndex: 4,
        hour: 58,
        category: "infra",
        headline: {
          en: "Intact grids recover via power-sharing; Shikoku stays tight",
          ja: "健全地域は電力融通で復旧開始・四国等は長期制約見込み",
        },
      },
      {
        turnIndex: 4,
        hour: 60,
        category: "relief",
        headline: {
          en: "60h elapsed — 12h left to pass 72h stay-put milestone",
          ja: "60時間経過・72時間待機ラインまで残り12時間",
        },
      },
    ],
    5: [
      {
        turnIndex: 5,
        hour: 62,
        category: "relief",
        headline: {
          en: "Evacuees climb toward 12.3M peak (~10% of Japan)",
          ja: "避難者が最大1,230万人規模（国民の約1割）へ拡大",
        },
      },
      {
        turnIndex: 5,
        hour: 64,
        category: "home",
        headline: {
          en: "4yo grows restless after 2+ days; calm care is critical",
          ja: "長引く避難生活で4歳がぐずる・心のケアが鍵",
        },
      },
      {
        turnIndex: 5,
        hour: 66,
        category: "infra",
        headline: {
          en: "Mobile towers restore partially via generator trucks",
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
          en: "Phased power returns; breaker checks prevent electrical fire",
          ja: "一部エリアで順次通電・通電火災防止のためブレーカー確認",
        },
      },
      {
        turnIndex: 5,
        hour: 72,
        category: "relief",
        headline: {
          en: "72h cleared — scale kit for 1-week alert & prolonged outages",
          ja: "72時間完遂・1週間警戒＆長期停止へ備蓄拡張を推奨",
        },
      },
    ],
  },

  cascadia_csz: {
    0: [
      {
        turnIndex: 0,
        hour: 1,
        category: "quake",
        headline: {
          en: "M8.7–9.2 shaking lasts minutes; Drop, Cover & Hold On",
          ja: "M8.7〜9.2の激しい揺れが数分間継続（姿勢を低く頭を守る）",
        },
      },
      {
        turnIndex: 0,
        hour: 2,
        category: "tsunami",
        headline: {
          en: "Coastal tsunami strikes in 15–30 min; climb 15–30m+ on foot",
          ja: "沿岸に15〜30分で巨大津波到達・徒歩で海抜15〜30m+へ",
        },
      },
      {
        turnIndex: 0,
        hour: 4,
        category: "infra",
        headline: {
          en: "Seattle & Portland power, water & comms severely disrupted",
          ja: "シアトル・ポートランドで停電・断水・通信麻痺が拡大",
        },
      },
      {
        turnIndex: 0,
        hour: 6,
        category: "tsunami",
        headline: {
          en: "Repeated tsunami waves surge every hour (12–24h duration)",
          ja: "津波が12〜24時間繰り返し襲来・海岸帰還は厳禁",
        },
      },
      {
        turnIndex: 0,
        hour: 8,
        category: "infra",
        headline: {
          en: "Highway 101 & coastal bridges severed; towns isolated",
          ja: "国道101号や沿岸橋梁が寸断され、沿岸集落が孤立",
        },
      },
      {
        turnIndex: 0,
        hour: 10,
        category: "weather",
        headline: {
          en: "Damp coastal cold deepens; outside falls toward {temp}°C",
          ja: "冷涼湿潤な冷え込みが強まり外気は{temp}℃へ低下",
        },
      },
      {
        turnIndex: 0,
        hour: 12,
        category: "home",
        headline: {
          en: "12h elapsed — '2 Weeks Ready' marathon begins at home",
          ja: "12時間経過・「2 Weeks Ready（14日自活）」の長期戦へ",
        },
      },
    ],
    1: [
      {
        turnIndex: 1,
        hour: 14,
        category: "weather",
        headline: {
          en: "Unheated house chills rapidly; 1yo wakes crying",
          ja: "無暖房の室内が急冷・1歳が寒さで目を覚ます",
        },
      },
      {
        turnIndex: 1,
        hour: 16,
        category: "tsunami",
        headline: {
          en: "Overnight tsunami surges continue along WA/OR/N.CA coast",
          ja: "WA・OR・北CA沿岸で津波の反復襲来が深夜も継続",
        },
      },
      {
        turnIndex: 1,
        hour: 18,
        category: "quake",
        headline: {
          en: "Major aftershock rattles weakened bridges & hillside homes",
          ja: "強い余震で損傷橋梁や斜面住宅の危険が増大",
        },
      },
      {
        turnIndex: 1,
        hour: 20,
        category: "infra",
        headline: {
          en: "No ETA for regional grid restoration; ports damaged",
          ja: "広域送電網の復旧目処立たず・港湾施設も被害甚大",
        },
      },
      {
        turnIndex: 1,
        hour: 22,
        category: "infra",
        headline: {
          en: "Coastal subsidence floods low roads & utility vaults",
          ja: "地盤沈降により沿岸道路や地下設備が長期浸水",
        },
      },
      {
        turnIndex: 1,
        hour: 24,
        category: "home",
        headline: {
          en: "24h elapsed — 13k–25k deaths estimated across CSZ",
          ja: "24時間経過・死者1.3〜2.5万人規模の甚大な被害が判明",
        },
      },
    ],
    2: [
      {
        turnIndex: 2,
        hour: 26,
        category: "home",
        headline: {
          en: "Broken water & sewer mains make flush toilets unusable",
          ja: "上下水道破断により家庭の水洗トイレが使用不可",
        },
      },
      {
        turnIndex: 2,
        hour: 28,
        category: "infra",
        headline: {
          en: "27,000+ injured strain hospitals lacking piped water",
          ja: "負傷者2.7万人超が断水で機能低下した病院に集中",
        },
      },
      {
        turnIndex: 2,
        hour: 30,
        category: "tsunami",
        headline: {
          en: "Tsunami debris blocks coastal roads & airstrip access",
          ja: "津波ガレキが沿岸道路や救援飛行場への経路を遮断",
        },
      },
      {
        turnIndex: 2,
        hour: 32,
        category: "quake",
        headline: {
          en: "Liquefaction damages fuel tanks & port warehouses",
          ja: "液状化で燃料タンク・港湾倉庫の損壊が拡大",
        },
      },
      {
        turnIndex: 2,
        hour: 34,
        category: "home",
        headline: {
          en: "Diaper & sanitation reserves tighten for isolated families",
          ja: "孤立世帯でおむつと衛生資材の残量が逼迫",
        },
      },
      {
        turnIndex: 2,
        hour: 36,
        category: "relief",
        headline: {
          en: "36h elapsed — local water hub opens at {water}",
          ja: "36時間経過・{water}で地域応急給水が開設",
        },
      },
    ],
    3: [
      {
        turnIndex: 3,
        hour: 38,
        category: "relief",
        headline: {
          en: "Long lines at {water}; bring sturdy containers on foot",
          ja: "{water}に長蛇の列・徒歩運搬には容器と分担が必須",
        },
      },
      {
        turnIndex: 3,
        hour: 40,
        category: "tsunami",
        headline: {
          en: "12–24h tsunami cycle eases; inspect low zones with caution",
          ja: "12〜24時間の津波反復が緩和・低地の浸水残存に警戒",
        },
      },
      {
        turnIndex: 3,
        hour: 42,
        category: "infra",
        headline: {
          en: "Fuel supply severed; external aid must arrive by air/sea",
          ja: "陸上燃料網が寸断・外部支援は空路・海路頼みに",
        },
      },
      {
        turnIndex: 3,
        hour: 44,
        category: "home",
        headline: {
          en: "Family fatigue builds with 11+ days left in 2-week goal",
          ja: "2週間自活目標まで残り11日+・運搬疲労が蓄積",
        },
      },
      {
        turnIndex: 3,
        hour: 46,
        category: "weather",
        headline: {
          en: "Another chilly {temp}°C damp night settles over Pacific NW",
          ja: "太平洋岸北西部で再び{temp}℃前後の冷え込み",
        },
      },
      {
        turnIndex: 3,
        hour: 48,
        category: "home",
        headline: {
          en: "48h elapsed — battery conservation critical for alerts",
          ja: "48時間経過・防災情報受信のため電池温存が必須",
        },
      },
    ],
    4: [
      {
        turnIndex: 4,
        hour: 50,
        category: "home",
        headline: {
          en: "Phones at 20%; no grid power expected for weeks on coast",
          ja: "スマホ残量20%・沿岸部では数週間〜数ヶ月の停電見込み",
        },
      },
      {
        turnIndex: 4,
        hour: 52,
        category: "weather",
        headline: {
          en: "Cold rain & slick roads slow neighborhood check-ins",
          ja: "冷たい雨と路面悪化で近隣の見守り活動が遅滞",
        },
      },
      {
        turnIndex: 4,
        hour: 54,
        category: "relief",
        headline: {
          en: "FEMA Cascadia Rising air/sea staging hubs activate",
          ja: "FEMA広域支援（Cascadia Rising訓練ベース）が集結開始",
        },
      },
      {
        turnIndex: 4,
        hour: 56,
        category: "quake",
        headline: {
          en: "Aftershock hits; avoid heaters indoors without ventilation",
          ja: "余震発生・無換気での暖房使用やCO中毒に厳重注意",
        },
      },
      {
        turnIndex: 4,
        hour: 58,
        category: "infra",
        headline: {
          en: "Priority generators keep key hospitals online",
          ja: "非常用発電機で中核病院を優先稼働",
        },
      },
      {
        turnIndex: 4,
        hour: 60,
        category: "relief",
        headline: {
          en: "60h elapsed — first national aid convoys staged inland",
          ja: "60時間経過・内陸部で全米規模の救援隊が待機",
        },
      },
    ],
    5: [
      {
        turnIndex: 5,
        hour: 62,
        category: "relief",
        headline: {
          en: "Neighborhood hubs coordinate water, warmth & buddy checks",
          ja: "地域防災拠点が給水・防寒・ご近所との安否確認を調整",
        },
      },
      {
        turnIndex: 5,
        hour: 64,
        category: "home",
        headline: {
          en: "4yo needs reassurance; isolation stretches toward Week 2",
          ja: "孤立長期化で4歳が不安増大・安心できる声かけが鍵",
        },
      },
      {
        turnIndex: 5,
        hour: 66,
        category: "infra",
        headline: {
          en: "Emergency radio & satellite nodes bridge severed comms",
          ja: "防災ラジオと衛星通信で寸断地域の連絡を代替",
        },
      },
      {
        turnIndex: 5,
        hour: 68,
        category: "relief",
        headline: {
          en: "Initial relief cache reaches {shelter} via staging hub",
          ja: "{shelter}へ初期救援物資の搬入が開始",
        },
      },
      {
        turnIndex: 5,
        hour: 70,
        category: "infra",
        headline: {
          en: "Grid engineers warn of months-to-years coastal restoration",
          ja: "沿岸のエネルギー・物流復旧は数ヶ月〜年単位の見通し",
        },
      },
      {
        turnIndex: 5,
        hour: 72,
        category: "relief",
        headline: {
          en: "72h reached — keep going toward '2 Weeks Ready' (14 days)",
          ja: "72時間通過・次は「2週間（14日間）自活」への拡張を",
        },
      },
    ],
  },

  san_andreas_shakeout: {
    0: [
      {
        turnIndex: 0,
        hour: 1,
        category: "quake",
        headline: {
          en: "M7.8 ShakeOut: fault slips up to 4.5m (15ft) across SoCal",
          ja: "M7.8発災：南加州で断層が最大4.5m（15ft）ずれ路面寸断",
        },
      },
      {
        turnIndex: 0,
        hour: 2,
        category: "infra",
        headline: {
          en: "Fuel pipeline explosions spark simultaneous urban fires",
          ja: "燃料パイプライン破断により各地で爆発・同時多発火災",
        },
      },
      {
        turnIndex: 0,
        hour: 4,
        category: "infra",
        headline: {
          en: "Major aqueducts ruptured; long-term water shutoff begins",
          ja: "主要水道管・導水路が破断し、長期断水が確定",
        },
      },
      {
        turnIndex: 0,
        hour: 6,
        category: "infra",
        headline: {
          en: "Hospitals intact structurally but disabled by broken pipes",
          ja: "倒壊免れた病院も配管破損等で多数が機能停止",
        },
      },
      {
        turnIndex: 0,
        hour: 8,
        category: "quake",
        headline: {
          en: "M7.0–7.2 aftershock rattles SoCal; dam inspection alerts",
          ja: "M7.0〜7.2級の巨大余震発生・ダム損傷避難指示が発令",
        },
      },
      {
        turnIndex: 0,
        hour: 10,
        category: "weather",
        headline: {
          en: "Smoke & night air cool toward {temp}°C; shut gas valves",
          ja: "煙と夜気で{temp}℃へ低下・ガス元栓閉鎖と火災警戒",
        },
      },
      {
        turnIndex: 0,
        hour: 12,
        category: "home",
        headline: {
          en: "12h elapsed — stay put 72h–1 wk+; avoid damaged roads",
          ja: "12時間経過・72時間〜1週間+の在宅待機と節水が必須",
        },
      },
    ],
    1: [
      {
        turnIndex: 1,
        hour: 14,
        category: "infra",
        headline: {
          en: "Power & gas remain shut; fire glow visible across basin",
          ja: "停電・ガス停止が継続・盆地各地で火災の煙と光",
        },
      },
      {
        turnIndex: 1,
        hour: 16,
        category: "quake",
        headline: {
          en: "Another sharp aftershock shakes apartments & 1yo wakes",
          ja: "余震が相次ぎ室内が大きく揺れ1歳が目を覚ます",
        },
      },
      {
        turnIndex: 1,
        hour: 18,
        category: "infra",
        headline: {
          en: "Fire hydrants dry from broken mains; crews stretched thin",
          ja: "断水で消火栓が使用困難・消防力が限界に接近",
        },
      },
      {
        turnIndex: 1,
        hour: 20,
        category: "home",
        headline: {
          en: "Dawn breaks to hazy sky; no running water in sinks",
          ja: "夜明けも煙霧が残る・蛇口から水は出ず備蓄消費続く",
        },
      },
      {
        turnIndex: 1,
        hour: 22,
        category: "infra",
        headline: {
          en: "Rail & highway bridges closed; ~50k injured region-wide",
          ja: "道路・鉄道網が寸断・広域で負傷者約5万人規模に",
        },
      },
      {
        turnIndex: 1,
        hour: 24,
        category: "home",
        headline: {
          en: "24h elapsed — water & fire readiness decide survival",
          ja: "24時間経過・断水と同時多発火災への備えが明暗を分ける",
        },
      },
    ],
    2: [
      {
        turnIndex: 2,
        hour: 26,
        category: "home",
        headline: {
          en: "Dry pipes leave flush toilets unusable across SoCal",
          ja: "水道管破断により広域で水洗トイレが使用不可",
        },
      },
      {
        turnIndex: 2,
        hour: 28,
        category: "infra",
        headline: {
          en: "Uncontrolled fires drive largest share of casualties (~1,800)",
          ja: "延焼火災と倒壊による被害拡大（死者約1,800人想定）",
        },
      },
      {
        turnIndex: 2,
        hour: 30,
        category: "infra",
        headline: {
          en: "Stores emptied of bottled water; verify rumors via radio",
          ja: "店頭の水が完売・略奪の噂など社会的混乱が拡大",
        },
      },
      {
        turnIndex: 2,
        hour: 32,
        category: "quake",
        headline: {
          en: "Aftershock hits damaged pipelines & unreinforced masonry",
          ja: "余震で損傷配管と旧耐震建物の被害がさらに進行",
        },
      },
      {
        turnIndex: 2,
        hour: 34,
        category: "home",
        headline: {
          en: "Diaper & clean-water rations dip fast with two young kids",
          ja: "乳幼児2人のためおむつ・飲料水の残量が急速に減少",
        },
      },
      {
        turnIndex: 2,
        hour: 36,
        category: "relief",
        headline: {
          en: "36h elapsed — water distribution announced at {water}",
          ja: "36時間経過・{water}で応急給水拠点を開設予定",
        },
      },
    ],
    3: [
      {
        turnIndex: 3,
        hour: 38,
        category: "relief",
        headline: {
          en: "Water tankers arrive at {water}; protect kids from smoke",
          ja: "{water}へ給水車到着・煙やガラス片に注意し給水",
        },
      },
      {
        turnIndex: 3,
        hour: 40,
        category: "infra",
        headline: {
          en: "Dam safety alerts continue; stay on official channels",
          ja: "ダム点検・避難情報が継続・公式情報のみを確認",
        },
      },
      {
        turnIndex: 3,
        hour: 42,
        category: "infra",
        headline: {
          en: "Gas stations out of power; regional fuel tightly rationed",
          ja: "停電で給油所が停止・燃料供給が大幅に制限",
        },
      },
      {
        turnIndex: 3,
        hour: 44,
        category: "home",
        headline: {
          en: "Water haul fatigue peaks; ration drinking vs hygiene water",
          ja: "給水運搬の疲労が蓄積・飲料と生活用水の配分が鍵",
        },
      },
      {
        turnIndex: 3,
        hour: 46,
        category: "weather",
        headline: {
          en: "Night settles toward {temp}°C; keep flashlights off flames",
          ja: "外気は{temp}℃前後・裸火を避けLED照明で火災予防",
        },
      },
      {
        turnIndex: 3,
        hour: 48,
        category: "home",
        headline: {
          en: "48h elapsed — fire watch & rumor fatigue hit Night 2",
          ja: "48時間経過・余震と混乱情報のストレスがピークへ",
        },
      },
    ],
    4: [
      {
        turnIndex: 4,
        hour: 50,
        category: "home",
        headline: {
          en: "Phones at 20%; critical for evacuation & fire alerts",
          ja: "スマホ残量20%・火災・余震警報の受信に電力が必須",
        },
      },
      {
        turnIndex: 4,
        hour: 52,
        category: "infra",
        headline: {
          en: "Fires still contained slowly; air quality remains poor",
          ja: "消火活動が難航し大気汚染が継続・子どもの体調配慮",
        },
      },
      {
        turnIndex: 4,
        hour: 54,
        category: "relief",
        headline: {
          en: "Mutual-aid water trucks push past severed corridors",
          ja: "広域応援の給水車が寸断道路を迂回し順次到着",
        },
      },
      {
        turnIndex: 4,
        hour: 56,
        category: "quake",
        headline: {
          en: "Aftershock unsettles 4yo; social rumors spread online",
          ja: "余震に4歳が怯える・デマに惑わされず安心を確保",
        },
      },
      {
        turnIndex: 4,
        hour: 58,
        category: "infra",
        headline: {
          en: "Utility crews target ~1 month for gas & power recovery",
          ja: "ガス・電気の大半復旧は約1ヶ月規模の見通し",
        },
      },
      {
        turnIndex: 4,
        hour: 60,
        category: "relief",
        headline: {
          en: "60h elapsed — 12h left until 72h FEMA baseline",
          ja: "60時間経過・FEMA基本目安の72時間まで残り12時間",
        },
      },
    ],
    5: [
      {
        turnIndex: 5,
        hour: 62,
        category: "relief",
        headline: {
          en: "Regional shelters expand for uninhabitable apartments",
          ja: "居住不能住宅の増加を受け一時避難所を順次拡充",
        },
      },
      {
        turnIndex: 5,
        hour: 64,
        category: "home",
        headline: {
          en: "4yo grows restless after 2+ days of smoke & sirens",
          ja: "サイレンと煙が続き4歳が疲労・心のケアが重要",
        },
      },
      {
        turnIndex: 5,
        hour: 66,
        category: "infra",
        headline: {
          en: "Millions of tons of debris complicate truck deliveries",
          ja: "数百万トンの瓦礫処理が長期化し物流遅延が続く",
        },
      },
      {
        turnIndex: 5,
        hour: 68,
        category: "relief",
        headline: {
          en: "Water, diapers & meds arrive at {shelter}",
          ja: "{shelter}へ飲料水・おむつ・医薬品の配給が開始",
        },
      },
      {
        turnIndex: 5,
        hour: 70,
        category: "infra",
        headline: {
          en: "Economic toll projected near $213B; local recovery begins",
          ja: "経済損失は約2,130億ドル規模・復旧フェーズへ移行",
        },
      },
      {
        turnIndex: 5,
        hour: 72,
        category: "relief",
        headline: {
          en: "72h cleared — maintain 1-week water & fire readiness",
          ja: "72時間完遂・断水・火災に備え1週間分以上の維持を",
        },
      },
    ],
  },

  new_madrid_nmsz: {
    0: [
      {
        turnIndex: 0,
        hour: 1,
        category: "quake",
        headline: {
          en: "M7.7 quake propagates across hard bedrock in 8 states",
          ja: "M7.7発災：古い硬い岩盤により8州に激しい揺れが伝播",
        },
      },
      {
        turnIndex: 0,
        hour: 2,
        category: "infra",
        headline: {
          en: "140 counties hit; ~715k buildings & ~3,500 bridges damaged",
          ja: "140郡で重要インフラ損壊・建物71.5万棟＆橋3,500被災",
        },
      },
      {
        turnIndex: 0,
        hour: 4,
        category: "infra",
        headline: {
          en: "~425k pipelines damaged; gas, water & energy lines cut",
          ja: "パイプライン約42.5万箇所が被害・水とエネルギー寸断",
        },
      },
      {
        turnIndex: 0,
        hour: 6,
        category: "infra",
        headline: {
          en: "~130 hospitals hit; Memphis & St. Louis traffic paralyzed",
          ja: "病院約130箇所が被災・メンフィス／セントルイス交通麻痺",
        },
      },
      {
        turnIndex: 0,
        hour: 8,
        category: "quake",
        headline: {
          en: "Major aftershock; historic 1811–12 saw 3× M7+ tremors",
          ja: "強い余震（1811〜12年はM7超が3連発した地震帯）",
        },
      },
      {
        turnIndex: 0,
        hour: 10,
        category: "weather",
        headline: {
          en: "Winter cold settles across valley toward {temp}°C",
          ja: "ミシシッピ川流域で冷え込みが強まり外気は{temp}℃へ",
        },
      },
      {
        turnIndex: 0,
        hour: 12,
        category: "home",
        headline: {
          en: "12h elapsed — brace for 72h–2 wk infra isolation",
          ja: "12時間経過・72時間〜2週間のインフラ孤立に備え待機",
        },
      },
    ],
    1: [
      {
        turnIndex: 1,
        hour: 14,
        category: "weather",
        headline: {
          en: "Powerless homes chill fast; 1yo wakes from cold",
          ja: "停電した住宅が急冷・1歳が寒さで目を覚ます",
        },
      },
      {
        turnIndex: 1,
        hour: 16,
        category: "infra",
        headline: {
          en: "Grid instability spreads across Mississippi River corridor",
          ja: "ミシシッピ川流域の広域で停電が連鎖拡大",
        },
      },
      {
        turnIndex: 1,
        hour: 18,
        category: "quake",
        headline: {
          en: "Aftershock cracks unreinforced older buildings",
          ja: "耐震基準の緩い古い建物で余震による損壊が進行",
        },
      },
      {
        turnIndex: 1,
        hour: 20,
        category: "infra",
        headline: {
          en: "River barge navigation & east-west highways severed",
          ja: "ミシシッピ川の水運と東西高速道路網が寸断",
        },
      },
      {
        turnIndex: 1,
        hour: 22,
        category: "infra",
        headline: {
          en: "Blackouts climb toward 2.6M households across 8 states",
          ja: "8州で停電が最大260万世帯規模へ拡大",
        },
      },
      {
        turnIndex: 1,
        hour: 24,
        category: "home",
        headline: {
          en: "24h elapsed — water mains broken, flush toilets halted",
          ja: "24時間経過・配管破断で水洗トイレ使用不可が継続",
        },
      },
    ],
    2: [
      {
        turnIndex: 2,
        hour: 26,
        category: "home",
        headline: {
          en: "Broken water/sewer pipes stall household sanitation",
          ja: "水道・排水管破損により家庭内の衛生維持が限界へ",
        },
      },
      {
        turnIndex: 2,
        hour: 28,
        category: "infra",
        headline: {
          en: "Displaced count surges toward 7.2M across 8 states",
          ja: "8州の避難状態人口が最大720万人規模へ急増",
        },
      },
      {
        turnIndex: 2,
        hour: 30,
        category: "infra",
        headline: {
          en: "2M need temporary shelters; portable toilets scarce",
          ja: "200万人が一時避難所を必要としトイレ不足が深刻化",
        },
      },
      {
        turnIndex: 2,
        hour: 32,
        category: "quake",
        headline: {
          en: "Sand boils & liquefaction stall rural bridge detours",
          ja: "液状化と橋梁損壊で迂回ルートも物流停滞",
        },
      },
      {
        turnIndex: 2,
        hour: 34,
        category: "home",
        headline: {
          en: "Diapers & clean wipes run low across isolated families",
          ja: "孤立家庭で1歳のおむつ・衛生用品が逼迫",
        },
      },
      {
        turnIndex: 2,
        hour: 36,
        category: "relief",
        headline: {
          en: "36h elapsed — emergency water opens at {water}",
          ja: "36時間経過・{water}で応急給水を開始",
        },
      },
    ],
    3: [
      {
        turnIndex: 3,
        hour: 38,
        category: "relief",
        headline: {
          en: "Water queues stretch outside {water}; pace kids carefully",
          ja: "{water}に給水の列・乳幼児連れは負担大",
        },
      },
      {
        turnIndex: 3,
        hour: 40,
        category: "infra",
        headline: {
          en: "FEMA plans 42,000 SAR responders (1,500 teams) deployment",
          ja: "捜索救助隊42,000人（1,500チーム）の投入が必要試算",
        },
      },
      {
        turnIndex: 3,
        hour: 42,
        category: "infra",
        headline: {
          en: "Energy pipelines offline; nationwide fuel shock widens",
          ja: "パイプライン停止で全米のエネルギー・燃料供給に打撃",
        },
      },
      {
        turnIndex: 3,
        hour: 44,
        category: "home",
        headline: {
          en: "Water haul fatigue builds; reinforce room warmth early",
          ja: "給水運搬の疲労が蓄積・日没前に防寒対策を徹底",
        },
      },
      {
        turnIndex: 3,
        hour: 46,
        category: "weather",
        headline: {
          en: "Freezing {temp}°C draft chills powerless houses",
          ja: "無暖房の室内へ{temp}℃の冷気が流入",
        },
      },
      {
        turnIndex: 3,
        hour: 48,
        category: "home",
        headline: {
          en: "48h elapsed — Night 2 begins amid ~86k casualty scale",
          ja: "48時間経過・死傷者約8.6万人規模の中、2日目の夜へ",
        },
      },
    ],
    4: [
      {
        turnIndex: 4,
        hour: 50,
        category: "home",
        headline: {
          en: "Phones at 20%; grid recovery lags across 2.6M outages",
          ja: "スマホ残量20%・260万世帯停電で充電確保が困難",
        },
      },
      {
        turnIndex: 4,
        hour: 52,
        category: "weather",
        headline: {
          en: "Cold conditions slow emergency transport over damaged bridges",
          ja: "低温と橋梁損壊により緊急搬送が大幅に遅延",
        },
      },
      {
        turnIndex: 4,
        hour: 54,
        category: "relief",
        headline: {
          en: "Temporary crossings open slowly for priority medical aid",
          ja: "医療物資向けに一部緊急輸送路が仮開通",
        },
      },
      {
        turnIndex: 4,
        hour: 56,
        category: "quake",
        headline: {
          en: "Aftershock hits overnight; avoid unvented heaters (CO risk)",
          ja: "深夜の余震・無換気暖房によるCO中毒に警戒",
        },
      },
      {
        turnIndex: 4,
        hour: 58,
        category: "infra",
        headline: {
          en: "Hospitals run on backup fuel; grid repair faces weeks",
          ja: "病院は非常発電に依存・送電復旧は長期化の見込み",
        },
      },
      {
        turnIndex: 4,
        hour: 60,
        category: "relief",
        headline: {
          en: "60h elapsed — 12h left to clear 72h initial surge",
          ja: "60時間経過・初動72時間ラインまで残り12時間",
        },
      },
    ],
    5: [
      {
        turnIndex: 5,
        hour: 62,
        category: "relief",
        headline: {
          en: "Multi-state convoys route supplies around river bottlenecks",
          ja: "河川寸断を迂回する広域救援輸送が順次本格化",
        },
      },
      {
        turnIndex: 5,
        hour: 64,
        category: "home",
        headline: {
          en: "4yo grows anxious after 2+ dark nights; calm routines help",
          ja: "暗く寒い夜が続き4歳が不安・いつもの遊びで安心確保",
        },
      },
      {
        turnIndex: 5,
        hour: 66,
        category: "infra",
        headline: {
          en: "Generators restore key emergency cell towers gradually",
          ja: "非常電源で主要地域の通信基地局が順次回復",
        },
      },
      {
        turnIndex: 5,
        hour: 68,
        category: "relief",
        headline: {
          en: "Aid supplies (water, diapers, blankets) reach {shelter}",
          ja: "{shelter}へ水・おむつ・毛布などの救援物資が到着開始",
        },
      },
      {
        turnIndex: 5,
        hour: 70,
        category: "infra",
        headline: {
          en: "Direct loss hits ~$300B; indirect impact could exceed 2×",
          ja: "直接損失約3,000億ドル・間接影響は2倍超の懸念",
        },
      },
      {
        turnIndex: 5,
        hour: 72,
        category: "relief",
        headline: {
          en: "72h reached — prepare supplies for up to 2 weeks offline",
          ja: "72時間通過・孤立長期化に備え最大2週間分へ拡張推奨",
        },
      },
    ],
  },
};

export const TIMELINE_BEATS_BY_TURN: Record<number, TimelineBeat[]> =
  TIMELINE_BEATS_BY_SCENARIO.nankai_trough;

export const SHELTER_TIMELINE_OVERRIDES: Record<
  DisasterScenarioId,
  Partial<
    Record<
      number,
      Partial<Record<number, Pick<TimelineBeat, "category" | "headline">>>
    >
  >
> = {
  nankai_trough: {
    1: {
      14: {
        category: "weather",
        headline: {
          en: "Cold walk to {shelter}; icy gym floor wakes 1yo crying",
          ja: "{shelter}への避難移動と体育館の底冷えで1歳が夜泣き",
        },
      },
      24: {
        category: "shelter",
        headline: {
          en: "24h elapsed at {shelter} — 35.7M sewer outage strains toilets",
          ja: "24時間経過（{shelter}）・最大3,570万人の下水停止でトイレ逼迫",
        },
      },
    },
    2: {
      26: {
        category: "shelter",
        headline: {
          en: "Sewer shutoffs persist; long queues at {shelter} portable toilets",
          ja: "下水道停止が継続・{shelter}の仮設トイレに長蛇の列",
        },
      },
      34: {
        category: "shelter",
        headline: {
          en: "Diapers run low in crowded {shelter}; hygiene fatigue grows",
          ja: "混雑する{shelter}で1歳のおむつ不足・衛生悪化が深刻化",
        },
      },
    },
    3: {
      44: {
        category: "shelter",
        headline: {
          en: "Queue & shelter fatigue build at {shelter}; dusk approaches",
          ja: "{shelter}での待機と給水列の疲労が蓄積・夕暮れ前に防寒準備",
        },
      },
      46: {
        category: "weather",
        headline: {
          en: "Cold surge hits; {shelter} gym floor drops toward {temp}°C",
          ja: "強い寒気流入・今夜も{shelter}の体育館は{temp}℃級の底冷え",
        },
      },
      48: {
        category: "shelter",
        headline: {
          en: "48h elapsed — Night 2 at {shelter} with charging outlets full",
          ja: "48時間経過・電源満員のまま{shelter}で2日目の夜へ",
        },
      },
    },
    4: {
      50: {
        category: "shelter",
        headline: {
          en: "Phones at 20%; {shelter} outlets full — conserve for alerts",
          ja: "スマホ残量20%・{shelter}の電源は満員、情報受信に温存必須",
        },
      },
      56: {
        category: "quake",
        headline: {
          en: "Late-night tremor shakes {shelter} gym; follow-on quake watch",
          ja: "深夜の余震で{shelter}の体育館が大きく揺れる・後発地震に警戒",
        },
      },
    },
    5: {
      64: {
        category: "shelter",
        headline: {
          en: "Day 3 in crowded {shelter} wears down 4yo; calm care is critical",
          ja: "発災3日目の混雑する{shelter}で4歳が疲弊・心のケアが鍵",
        },
      },
      68: {
        category: "relief",
        headline: {
          en: "Aid supplies (water, blankets, diapers) arrive at {shelter}",
          ja: "{shelter}へ救援物資（水・毛布・おむつ）が到着・配布準備",
        },
      },
      70: {
        category: "infra",
        headline: {
          en: "Phased power returns; check home breakers before returning home",
          ja: "一部エリアで順次通電・帰宅前に自宅のブレーカー確認を徹底",
        },
      },
    },
  },
  cascadia_csz: {
    1: {
      14: {
        category: "weather",
        headline: {
          en: "Damp cold walk to {shelter}; chilly gym floor wakes 1yo",
          ja: "冷涼湿潤な{shelter}への移動と体育館の冷えで1歳が目を覚ます",
        },
      },
      24: {
        category: "shelter",
        headline: {
          en: "24h elapsed at {shelter} — 13k–25k deaths estimated across CSZ",
          ja: "24時間経過（{shelter}）・死者1.3〜2.5万人規模の被害が判明",
        },
      },
    },
    2: {
      26: {
        category: "shelter",
        headline: {
          en: "Broken water & sewer mains overwhelm {shelter} portable toilets",
          ja: "上下水道破断により{shelter}の仮設トイレが混雑・逼迫",
        },
      },
      34: {
        category: "shelter",
        headline: {
          en: "Diaper & hygiene supplies tighten inside crowded {shelter}",
          ja: "混雑する{shelter}内でおむつと衛生資材の残量が逼迫",
        },
      },
    },
    3: {
      44: {
        category: "shelter",
        headline: {
          en: "Shelter & queue fatigue build with 11+ days left in 2-week goal",
          ja: "2週間自活目標まで残り11日+・{shelter}の列と混雑で疲労蓄積",
        },
      },
      46: {
        category: "weather",
        headline: {
          en: "Damp {temp}°C night chills {shelter} gym floor across Pacific NW",
          ja: "太平洋岸北西部で再び{temp}℃前後・{shelter}の床冷えが進行",
        },
      },
      48: {
        category: "shelter",
        headline: {
          en: "48h elapsed — {shelter} outlets full; conserve phone battery",
          ja: "48時間経過・{shelter}の電源は満員、電池温存が生命線",
        },
      },
    },
    4: {
      50: {
        category: "shelter",
        headline: {
          en: "Phones at 20% at {shelter}; no grid power for weeks on coast",
          ja: "スマホ残量20%（{shelter}）・沿岸部は数週間〜数ヶ月の停電見込み",
        },
      },
      56: {
        category: "quake",
        headline: {
          en: "Aftershock shakes {shelter} gym; keep shelter walkways clear",
          ja: "余震で{shelter}の体育館が揺れる・避難通路の確保を確認",
        },
      },
    },
    5: {
      64: {
        category: "shelter",
        headline: {
          en: "Day 3 in crowded {shelter} strains 4yo; calm reassurance is key",
          ja: "発災3日目の混雑する{shelter}で4歳が不安増大・安心の声かけが鍵",
        },
      },
    },
  },
  san_andreas_shakeout: {
    1: {
      16: {
        category: "quake",
        headline: {
          en: "Walk to {shelter} under smoky sky; aftershock rattles gym, wakes 1yo",
          ja: "煙霧の中{shelter}へ移動・余震で体育館が揺れ1歳が目を覚ます",
        },
      },
      20: {
        category: "shelter",
        headline: {
          en: "Hazy dawn at {shelter}; water rations remain strictly limited",
          ja: "{shelter}で煙霧の朝・配給水の制限が続き備蓄消費が進行",
        },
      },
      24: {
        category: "shelter",
        headline: {
          en: "24h elapsed at {shelter} — water & smoke care decide survival",
          ja: "24時間経過（{shelter}）・水確保と煙対策が明暗を分ける",
        },
      },
    },
    2: {
      26: {
        category: "shelter",
        headline: {
          en: "Dry pipes overwhelm {shelter} portable toilets & wash stations",
          ja: "水道管破断で{shelter}の仮設トイレ・手洗い設備が逼迫",
        },
      },
      34: {
        category: "shelter",
        headline: {
          en: "Diaper & water rations dip fast with two kids at crowded {shelter}",
          ja: "混雑する{shelter}で乳幼児2人のおむつ・配給水が急速に減少",
        },
      },
    },
    3: {
      44: {
        category: "shelter",
        headline: {
          en: "Ration-line fatigue peaks at {shelter}; pace drinking vs hygiene",
          ja: "{shelter}の配給列で疲労蓄積・飲料と衛生用水の配分が鍵",
        },
      },
      46: {
        category: "weather",
        headline: {
          en: "Night chills {shelter} toward {temp}°C; share LED light, no flames",
          ja: "外気は{temp}℃前後・{shelter}では裸火を避けLED照明を使用",
        },
      },
      48: {
        category: "shelter",
        headline: {
          en: "48h elapsed — Night 2 at {shelter} amid smoke & rumor fatigue",
          ja: "48時間経過・煙とデマの不安の中、{shelter}で2日目の夜へ",
        },
      },
    },
    4: {
      50: {
        category: "shelter",
        headline: {
          en: "Phones at 20%; {shelter} outlets packed during fire & quake alerts",
          ja: "スマホ残量20%・火災や余震警報の受信中、{shelter}の電源は満員",
        },
      },
    },
    5: {
      64: {
        category: "shelter",
        headline: {
          en: "Day 3 in crowded {shelter} amid sirens & smoke wears down 4yo",
          ja: "サイレンと煙が続く{shelter}3日目・4歳が疲労し心のケアが重要",
        },
      },
    },
  },
  new_madrid_nmsz: {
    1: {
      14: {
        category: "weather",
        headline: {
          en: "Freezing walk to {shelter}; icy gym floor wakes 1yo from cold",
          ja: "氷点下級の{shelter}への移動と冷たい体育館の床で1歳が目を覚ます",
        },
      },
      24: {
        category: "shelter",
        headline: {
          en: "24h elapsed at {shelter} — broken mains overwhelm toilets",
          ja: "24時間経過（{shelter}）・配管破断で避難所のトイレが逼迫",
        },
      },
    },
    2: {
      26: {
        category: "shelter",
        headline: {
          en: "Broken water/sewer pipes strain {shelter} toilets & diaper area",
          ja: "水道・排水管破損で{shelter}のトイレとおむつ替え環境が限界へ",
        },
      },
      34: {
        category: "shelter",
        headline: {
          en: "Diapers & clean wipes run low inside crowded {shelter}",
          ja: "混雑する{shelter}で1歳のおむつ・衛生用品が逼迫",
        },
      },
    },
    3: {
      44: {
        category: "shelter",
        headline: {
          en: "Ration-line fatigue builds at {shelter}; insulate floor space early",
          ja: "{shelter}の配給列で疲労蓄積・日没前に床の断熱対策を徹底",
        },
      },
      46: {
        category: "weather",
        headline: {
          en: "Freezing {temp}°C draft chills {shelter} gym floor overnight",
          ja: "{temp}℃のすきま風が{shelter}の体育館の床を急速に冷やす",
        },
      },
      48: {
        category: "shelter",
        headline: {
          en: "48h elapsed — Night 2 at {shelter} amid ~86k casualty scale",
          ja: "48時間経過・死傷者約8.6万人規模の中、{shelter}で2日目の夜へ",
        },
      },
    },
    4: {
      50: {
        category: "shelter",
        headline: {
          en: "Phones at 20%; {shelter} outlets full across 2.6M outages",
          ja: "スマホ残量20%・260万世帯停電で{shelter}の充電確保が困難",
        },
      },
      56: {
        category: "quake",
        headline: {
          en: "Overnight aftershock rattles {shelter}; soothe startled toddlers",
          ja: "深夜の余震で{shelter}が揺れる・驚いた乳幼児の安全確認とケア",
        },
      },
    },
    5: {
      64: {
        category: "shelter",
        headline: {
          en: "Day 3 in crowded {shelter} wears down 4yo; quiet routines help",
          ja: "発災3日目の{shelter}で4歳が不安・いつもの遊びで安心確保",
        },
      },
    },
  },
};

export function getTurnTimelineBeats(
  turnIndex: number,
  scenarioId: DisasterScenarioId = "nankai_trough",
  location: ShelterLocation = "home",
): TimelineBeat[] {
  const baseBeats = TIMELINE_BEATS_BY_SCENARIO[scenarioId]?.[turnIndex] ?? [];
  if (location !== "shelter") {
    return baseBeats;
  }
  const overrides = SHELTER_TIMELINE_OVERRIDES[scenarioId]?.[turnIndex];
  return baseBeats.map((beat) => {
    const override = overrides?.[beat.hour];
    if (override) {
      return {
        ...beat,
        category: override.category,
        headline: override.headline,
      };
    }
    if (beat.category === "home") {
      return {
        ...beat,
        category: "shelter",
      };
    }
    return beat;
  });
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
    const rounded = Math.max(0, Math.min(100, Math.round(raw)));
    result[key] =
      clamped < 1 && start[key] > 0 && end[key] === 0
        ? Math.max(1, rounded)
        : rounded;
  }
  return result;
}
