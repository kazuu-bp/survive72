import {
  getEffectiveScenarioId,
  getScenarioTurnModifier,
} from "./disasterScenarios";
import type {
  AreaLookupResult,
  BatteryCapacityLevel,
  ChoiceId,
  DeckCard,
  DeckCardId,
  DisasterScenarioId,
  FailureDiagnosis,
  GaugeKey,
  Gauges,
  HouseholdProfile,
  HouseholdStock,
  Locale,
  NeighborHelpLevel,
  ShelterLocation,
  SimulationResult,
  SimulationState,
  SimulationStepLog,
  StockDeficitId,
  StockDeficitItem,
  StockTargets,
  SupplementalChecklistState,
  SupplementalItemId,
  SurvivalRank,
  TurnChoiceDefinition,
  TurnChoicePreview,
  TurnScenario,
  WarmthKitLevel,
  WaterGuessPerPersonPerDay,
} from "./types";

export const GAUGE_KEYS: GaugeKey[] = [
  "warmth",
  "water",
  "sanitation",
  "power",
];

export const DEFAULT_WATER_GUESS: WaterGuessPerPersonPerDay = 1;

export const DEFAULT_HOUSEHOLD_PROFILE: HouseholdProfile = {
  adults: 2,
  children: 2,
  hasInfant: true,
  hasMeds: true,
  hasCar: true,
};

export const DEFAULT_HOUSEHOLD_STOCK: HouseholdStock = {
  waterLiters: 12,
  foodMeals: 0,
  toiletUses: 0,
  diapers: 10,
  batteryCap: 1,
  hasLight: false,
  gasCans: 0,
  warmthLevel: 0,
  neighborLevel: 0,
};

export const DEFAULT_SUPPLEMENTAL_CHECKED: SupplementalChecklistState = {
  water_bag: false,
  hygiene_pack: false,
  kairo: false,
  radio: false,
  cash: false,
};

export const SUPPLEMENTAL_ITEMS: Array<{
  id: SupplementalItemId;
  title: { en: string; ja: string };
  desc: { en: string; ja: string };
}> = [
  {
    id: "water_bag",
    title: {
      en: "Collapsible water jug / carry bag (5–10L)",
      ja: "給水タンク / 折りたたみ給水袋（5〜10L）",
    },
    desc: {
      en: "Needed to haul drinking water from emergency stations",
      ja: "給水所から水を運ぶために必要",
    },
  },
  {
    id: "hygiene_pack",
    title: {
      en: "Hygiene & disposable supplies (wipes, sanitizer, wrap, paper plates, trash bags, sanitary items)",
      ja: "衛生消耗品（体拭きシート・消毒液・ラップ・紙皿/割箸・ゴミ袋・生理用品）",
    },
    desc: {
      en: "Dish covers and infection control during water shutoffs",
      ja: "断水時の食器カバーや感染予防",
    },
  },
  {
    id: "kairo",
    title: {
      en: "Disposable hand/body warmers (adhesive type)",
      ja: "使い捨てカイロ（貼るタイプ中心）",
    },
    desc: {
      en: "Extra warmth during winter blackout nights",
      ja: "真冬停電下での防寒補助",
    },
  },
  {
    id: "radio",
    title: {
      en: "Portable radio + spare batteries",
      ja: "携帯ラジオ＋予備乾電池",
    },
    desc: {
      en: "Receive municipal alerts when cell networks and power fail",
      ja: "通信障害・停電時の自治体情報取得",
    },
  },
  {
    id: "cash",
    title: {
      en: "Cash (coins & small bills)",
      ja: "現金（小銭・千円札）",
    },
    desc: {
      en: "Card terminals and ATMs stop working during blackouts",
      ja: "停電時はキャッシュレス決済・ATMが利用不可",
    },
  },
];

export const DECK_CARDS: DeckCard[] = [
  {
    id: "water_12l",
    category: "water",
    starterDefault: true,
    recommended: true,
    quantityBadge: { en: "3L/person/day", ja: "1人1日3L" },
    title: { en: "Drinking Water", ja: "飲料水" },
    shortEffect: { en: "Prevents dehydration", ja: "断水時の水分確保" },
    impactTip: {
      en: "Prevents early dehydration and formula shortages while pipes are out.",
      ja: "断水時の飲料・ミルク不足を防ぎます。",
    },
    shoppingNote: { en: "Drinking water (3L/person/day)", ja: "飲料水（1人1日3L）" },
  },
  {
    id: "diapers_starter",
    category: "sanitation",
    starterDefault: true,
    recommended: true,
    quantityBadge: { en: "25+ pcs", ja: "25枚以上" },
    title: { en: "Diapers", ja: "おむつ（普段のストック含む）" },
    shortEffect: { en: "Sanitation buffer", ja: "衛生低下を防止" },
    impactTip: {
      en: "Covers infant diaper changes before resupply opens.",
      ja: "支援開始前のおむつ替えを支えます。",
    },
    shoppingNote: {
      en: "Diapers (keep 25+ pcs on hand)",
      ja: "おむつ（常時25枚以上キープ）",
    },
  },
  {
    id: "powerbank_10k",
    category: "power",
    starterDefault: true,
    recommended: true,
    quantityBadge: { en: "Battery + Light", ja: "容量＋明かり" },
    title: { en: "Power Bank & Light", ja: "モバイルバッテリー・明かり" },
    shortEffect: { en: "Alerts & night light", ja: "情報受信と夜間照明" },
    impactTip: {
      en: "Keeps phones and LED lights alive for quake alerts after blackout.",
      ja: "停電時の情報受信と夜間照明を維持します。",
    },
    shoppingNote: {
      en: "Power bank & LED lantern",
      ja: "モバイルバッテリー・LEDランタン",
    },
  },
  {
    id: "portable_toilets",
    category: "sanitation",
    starterDefault: false,
    recommended: true,
    quantityBadge: { en: "5 uses/person/day", ja: "1人1日5回" },
    title: { en: "Portable Toilets + Bags", ja: "簡易トイレ＋防臭袋" },
    shortEffect: { en: "Sanitation defense", ja: "トイレ停止時の衛生維持" },
    impactTip: {
      en: "Stops the Hour 36 sanitation collapse when flush toilets shut off.",
      ja: "断水36時間目のトイレ・衛生破綻を防ぎます。",
    },
    shoppingNote: {
      en: "Portable toilets + odor-seal bags",
      ja: "簡易トイレ＋防臭袋",
    },
  },
  {
    id: "cassette_stove",
    category: "water",
    starterDefault: false,
    recommended: true,
    quantityBadge: { en: "6 canisters", ja: "ボンベ6本" },
    title: { en: "Cassette Stove + Gas", ja: "カセットコンロ・ボンベ" },
    shortEffect: { en: "Warm meals & water", ja: "温かい食事と湯沸かし" },
    impactTip: {
      en: "Unlocks hot meals & formula under blackout, curbing cold and food drain.",
      ja: "停電下でも温かい食事・ミルクが作れ、低体温リスクを軽減します。",
    },
    shoppingNote: {
      en: "Cassette stove & 6 gas canisters",
      ja: "カセットコンロ＋ガスボンベ6本",
    },
  },
  {
    id: "thermal_kit",
    category: "warmth",
    starterDefault: false,
    recommended: true,
    quantityBadge: { en: "Tent + Foil", ja: "室内テント+一式" },
    title: { en: "Indoor Tent & Warmth Kit", ja: "真冬の防寒具" },
    shortEffect: { en: "Night heat retention", ja: "夜間の冷えを軽減" },
    impactTip: {
      en: "Retains body heat overnight to prevent winter hypothermia risk.",
      ja: "無暖房の真冬の夜でも低体温リスクを大幅に抑えます。",
    },
    shoppingNote: {
      en: "Indoor tent, foil sheets, sleeping bags & warmers",
      ja: "室内テント・アルミ防寒シート・寝袋・カイロ",
    },
  },
  {
    id: "neighbor_buddy",
    category: "community",
    starterDefault: false,
    recommended: true,
    quantityBadge: { en: "1 Household", ja: "近隣1世帯" },
    title: { en: "Neighbor Mutual Aid", ja: "ご近所との助け合い" },
    shortEffect: {
      en: "Unlocks cooperative actions",
      ja: "協力給水・安否確認を解放",
    },
    impactTip: {
      en: "Splits heavy water runs so families avoid cold exposure and exhaustion.",
      ja: "給水運搬や見守りを分担し、冷えと消耗を防ぎます。",
    },
    shoppingNote: {
      en: "Pre-agreed neighbor check-in & water run",
      ja: "ご近所との給水・安否確認の約束",
    },
  },
];

export const DECK_CARD_MAP: Record<DeckCardId, DeckCard> = Object.fromEntries(
  DECK_CARDS.map((card) => [card.id, card]),
) as Record<DeckCardId, DeckCard>;

export const STARTER_DECK_IDS: DeckCardId[] = DECK_CARDS.filter(
  (c) => c.starterDefault,
).map((c) => c.id);

export const RECOMMENDED_DECK_IDS: DeckCardId[] = DECK_CARDS.filter(
  (c) => c.recommended,
).map((c) => c.id);

export const TURN_SCENARIOS: TurnScenario[] = [
  {
    index: 0,
    startHour: 0,
    endHour: 12,
    isNight: false,
    phaseKey: "play.phase.0",
    titleKey: "play.turn.0.title",
    promptKey: "play.turn.0.prompt",
    choices: [
      {
        id: "A",
        requiredCard: "cassette_stove",
        requiredStock: { key: "gasCans", min: 1 },
        labelKey: "play.turn.0.choiceA",
        delta: { water: 5, warmth: 4, power: 2 },
        summaryTagKey: "play.turn.0.tagA",
      },
      {
        id: "B",
        labelKey: "play.turn.0.choiceB",
        delta: { water: -6, warmth: -4 },
        summaryTagKey: "play.turn.0.tagB",
      },
      {
        id: "C",
        labelKey: "play.turn.0.choiceC",
        delta: { power: -14, warmth: 2, water: -2 },
        summaryTagKey: "play.turn.0.tagC",
      },
    ],
  },
  {
    index: 1,
    startHour: 12,
    endHour: 24,
    isNight: true,
    phaseKey: "play.phase.1",
    titleKey: "play.turn.1.title",
    promptKey: "play.turn.1.prompt",
    choices: [
      {
        id: "A",
        requiredCard: "thermal_kit",
        requiredStock: { key: "warmthLevel", min: 2 },
        labelKey: "play.turn.1.choiceA",
        delta: { warmth: 7 },
        summaryTagKey: "play.turn.1.tagA",
      },
      {
        id: "B",
        labelKey: "play.turn.1.choiceB",
        delta: { warmth: -10 },
        summaryTagKey: "play.turn.1.tagB",
      },
      {
        id: "C",
        labelKey: "play.turn.1.choiceC",
        delta: { warmth: -18, power: -4 },
        longWalkPenalty: { warmth: -6, power: -2 },
        nextLocation: "shelter",
        summaryTagKey: "play.turn.1.tagC",
      },
    ],
  },
  {
    index: 2,
    startHour: 24,
    endHour: 36,
    isNight: false,
    phaseKey: "play.phase.2",
    titleKey: "play.turn.2.title",
    promptKey: "play.turn.2.prompt",
    choices: [
      {
        id: "A",
        requiredCard: "portable_toilets",
        requiredStock: { key: "toiletUses", min: 10 },
        labelKey: "play.turn.2.choiceA",
        delta: { sanitation: 14 },
        summaryTagKey: "play.turn.2.tagA",
      },
      {
        id: "B",
        labelKey: "play.turn.2.choiceB",
        delta: { sanitation: -20 },
        summaryTagKey: "play.turn.2.tagB",
      },
      {
        id: "C",
        labelKey: "play.turn.2.choiceC",
        delta: { sanitation: 12, warmth: -18 },
        longWalkPenalty: { warmth: -5 },
        nextLocation: "shelter",
        summaryTagKey: "play.turn.2.tagC",
      },
    ],
  },
  {
    index: 3,
    startHour: 36,
    endHour: 48,
    isNight: false,
    phaseKey: "play.phase.3",
    titleKey: "play.turn.3.title",
    promptKey: "play.turn.3.prompt",
    choices: [
      {
        id: "A",
        requiredCard: "neighbor_buddy",
        requiredStock: { key: "neighborLevel", min: 3 },
        labelKey: "play.turn.3.choiceA",
        delta: { water: 12, sanitation: 8 },
        summaryTagKey: "play.turn.3.tagA",
      },
      {
        id: "B",
        labelKey: "play.turn.3.choiceB",
        delta: { water: 4, warmth: -16, power: -4 },
        longWalkPenalty: { warmth: -6, water: -2 },
        summaryTagKey: "play.turn.3.tagB",
      },
      {
        id: "C",
        labelKey: "play.turn.3.choiceC",
        delta: { water: -22, sanitation: -4 },
        summaryTagKey: "play.turn.3.tagC",
      },
    ],
  },
  {
    index: 4,
    startHour: 48,
    endHour: 60,
    isNight: true,
    phaseKey: "play.phase.4",
    titleKey: "play.turn.4.title",
    promptKey: "play.turn.4.prompt",
    choices: [
      {
        id: "A",
        requiredCard: "thermal_kit",
        requiredStock: { key: "warmthLevel", min: 2 },
        labelKey: "play.turn.4.choiceA",
        delta: { power: 16, warmth: 6 },
        summaryTagKey: "play.turn.4.tagA",
      },
      {
        id: "B",
        labelKey: "play.turn.4.choiceB",
        delta: { warmth: 10, power: 2, sanitation: -10 },
        summaryTagKey: "play.turn.4.tagB",
      },
      {
        id: "C",
        labelKey: "play.turn.4.choiceC",
        delta: { power: 4, warmth: -14 },
        summaryTagKey: "play.turn.4.tagC",
      },
    ],
  },
  {
    index: 5,
    startHour: 60,
    endHour: 72,
    isNight: false,
    phaseKey: "play.phase.5",
    titleKey: "play.turn.5.title",
    promptKey: "play.turn.5.prompt",
    choices: [
      {
        id: "A",
        requiredCard: "neighbor_buddy",
        requiredStock: { key: "neighborLevel", min: 3 },
        labelKey: "play.turn.5.choiceA",
        delta: { warmth: 4, power: 4, sanitation: 4 },
        summaryTagKey: "play.turn.5.tagA",
      },
      {
        id: "B",
        labelKey: "play.turn.5.choiceB",
        delta: { warmth: -6, power: -6 },
        summaryTagKey: "play.turn.5.tagB",
      },
      {
        id: "C",
        labelKey: "play.turn.5.choiceC",
        delta: { warmth: -14, sanitation: -8, power: -4 },
        longWalkPenalty: { warmth: -6 },
        nextLocation: "shelter",
        summaryTagKey: "play.turn.5.tagC",
      },
    ],
  },
];

export const SHELTER_TURN_SCENARIOS: Partial<Record<number, TurnScenario>> = {
  2: {
    index: 2,
    startHour: 24,
    endHour: 36,
    isNight: false,
    phaseKey: "play.phase.2",
    titleKey: "play.shelterTurn.2.title",
    promptKey: "play.shelterTurn.2.prompt",
    choices: [
      {
        id: "A",
        requiredCard: "portable_toilets",
        requiredStock: { key: "toiletUses", min: 10 },
        labelKey: "play.shelterTurn.2.choiceA",
        delta: { sanitation: 14, power: 2 },
        summaryTagKey: "play.shelterTurn.2.tagA",
      },
      {
        id: "B",
        labelKey: "play.shelterTurn.2.choiceB",
        delta: { sanitation: -18, warmth: -6 },
        summaryTagKey: "play.shelterTurn.2.tagB",
      },
      {
        id: "C",
        labelKey: "play.shelterTurn.2.choiceC",
        delta: { sanitation: 6, warmth: -16 },
        longWalkPenalty: { warmth: -6 },
        nextLocation: "home",
        summaryTagKey: "play.shelterTurn.2.tagC",
      },
    ],
  },
  3: {
    index: 3,
    startHour: 36,
    endHour: 48,
    isNight: false,
    phaseKey: "play.phase.3",
    titleKey: "play.shelterTurn.3.title",
    promptKey: "play.shelterTurn.3.prompt",
    choices: [
      {
        id: "A",
        requiredCard: "neighbor_buddy",
        requiredStock: { key: "neighborLevel", min: 3 },
        labelKey: "play.shelterTurn.3.choiceA",
        delta: { water: 10, sanitation: 6 },
        summaryTagKey: "play.shelterTurn.3.tagA",
      },
      {
        id: "B",
        labelKey: "play.shelterTurn.3.choiceB",
        delta: { water: 2, warmth: -12, power: -4 },
        summaryTagKey: "play.shelterTurn.3.tagB",
      },
      {
        id: "C",
        labelKey: "play.shelterTurn.3.choiceC",
        delta: { water: -20, sanitation: -4 },
        summaryTagKey: "play.shelterTurn.3.tagC",
      },
    ],
  },
  4: {
    index: 4,
    startHour: 48,
    endHour: 60,
    isNight: true,
    phaseKey: "play.phase.4",
    titleKey: "play.shelterTurn.4.title",
    promptKey: "play.shelterTurn.4.prompt",
    choices: [
      {
        id: "A",
        requiredCard: "thermal_kit",
        requiredStock: { key: "warmthLevel", min: 2 },
        labelKey: "play.shelterTurn.4.choiceA",
        delta: { power: 12, warmth: 4 },
        summaryTagKey: "play.shelterTurn.4.tagA",
      },
      {
        id: "B",
        labelKey: "play.shelterTurn.4.choiceB",
        delta: { power: 6, warmth: -10, sanitation: -6 },
        summaryTagKey: "play.shelterTurn.4.tagB",
      },
      {
        id: "C",
        labelKey: "play.shelterTurn.4.choiceC",
        delta: { power: 2, warmth: -18 },
        summaryTagKey: "play.shelterTurn.4.tagC",
      },
    ],
  },
  5: {
    index: 5,
    startHour: 60,
    endHour: 72,
    isNight: false,
    phaseKey: "play.phase.5",
    titleKey: "play.shelterTurn.5.title",
    promptKey: "play.shelterTurn.5.prompt",
    choices: [
      {
        id: "A",
        requiredCard: "neighbor_buddy",
        requiredStock: { key: "neighborLevel", min: 3 },
        labelKey: "play.shelterTurn.5.choiceA",
        delta: { warmth: 2, power: 4, sanitation: 2 },
        summaryTagKey: "play.shelterTurn.5.tagA",
      },
      {
        id: "B",
        labelKey: "play.shelterTurn.5.choiceB",
        delta: { warmth: -6, sanitation: -6, power: -4 },
        summaryTagKey: "play.shelterTurn.5.tagB",
      },
      {
        id: "C",
        labelKey: "play.shelterTurn.5.choiceC",
        delta: { warmth: -10, sanitation: -4 },
        longWalkPenalty: { warmth: -6 },
        nextLocation: "home",
        summaryTagKey: "play.shelterTurn.5.tagC",
      },
    ],
  },
};

function clampGauge(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function clampInt(value: number | undefined, fallback: number, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function normalizeDeckIds(deckIds: DeckCardId[]): DeckCardId[] {
  const valid = new Set<DeckCardId>(DECK_CARDS.map((c) => c.id));
  return Array.from(new Set(deckIds.filter((id) => valid.has(id))));
}

export function normalizeHouseholdProfile(
  input?: Partial<HouseholdProfile>,
): HouseholdProfile {
  const adults = clampInt(input?.adults, DEFAULT_HOUSEHOLD_PROFILE.adults, 1, 4);
  const children = clampInt(
    input?.children,
    DEFAULT_HOUSEHOLD_PROFILE.children,
    0,
    4,
  );
  const hasInfant =
    children === 0
      ? false
      : typeof input?.hasInfant === "boolean"
        ? input.hasInfant
        : DEFAULT_HOUSEHOLD_PROFILE.hasInfant;
  return {
    adults,
    children,
    hasInfant,
    hasMeds:
      typeof input?.hasMeds === "boolean"
        ? input.hasMeds
        : DEFAULT_HOUSEHOLD_PROFILE.hasMeds,
    hasCar:
      typeof input?.hasCar === "boolean"
        ? input.hasCar
        : DEFAULT_HOUSEHOLD_PROFILE.hasCar,
  };
}

export function normalizeHouseholdStock(
  input?: Partial<HouseholdStock>,
): HouseholdStock {
  return {
    waterLiters: clampInt(
      input?.waterLiters,
      DEFAULT_HOUSEHOLD_STOCK.waterLiters,
      0,
      96,
    ),
    foodMeals: clampInt(
      input?.foodMeals,
      DEFAULT_HOUSEHOLD_STOCK.foodMeals,
      0,
      96,
    ),
    toiletUses: clampInt(
      input?.toiletUses,
      DEFAULT_HOUSEHOLD_STOCK.toiletUses,
      0,
      150,
    ),
    diapers: clampInt(
      input?.diapers,
      DEFAULT_HOUSEHOLD_STOCK.diapers,
      0,
      100,
    ),
    batteryCap: clampInt(
      input?.batteryCap,
      DEFAULT_HOUSEHOLD_STOCK.batteryCap,
      0,
      2,
    ) as BatteryCapacityLevel,
    hasLight:
      typeof input?.hasLight === "boolean"
        ? input.hasLight
        : DEFAULT_HOUSEHOLD_STOCK.hasLight,
    gasCans: clampInt(input?.gasCans, DEFAULT_HOUSEHOLD_STOCK.gasCans, 0, 12),
    warmthLevel: clampInt(
      input?.warmthLevel,
      DEFAULT_HOUSEHOLD_STOCK.warmthLevel,
      0,
      3,
    ) as WarmthKitLevel,
    neighborLevel: clampInt(
      input?.neighborLevel,
      DEFAULT_HOUSEHOLD_STOCK.neighborLevel,
      0,
      3,
    ) as NeighborHelpLevel,
  };
}

export function getStockTargets(profile: HouseholdProfile): StockTargets {
  const normalized = normalizeHouseholdProfile(profile);
  const people = normalized.adults + normalized.children;
  const infantActive = normalized.hasInfant && normalized.children > 0;
  const waterL = people * 9; // 1 person 3L/day * 3 days
  const foodMeals = people * 9; // 1 person 3 meals/day * 3 days
  const toiletUsers = Math.max(1, people - (infantActive ? 1 : 0));
  const toilets = Math.ceil((toiletUsers * 15) / 5) * 5 + 5;
  const diapers = infantActive ? 25 : 0;
  const batteryCap: BatteryCapacityLevel = normalized.adults >= 2 ? 2 : 1;

  return {
    people,
    infantActive,
    toiletUsers,
    waterL,
    foodMeals,
    toilets,
    diapers,
    batteryCap,
    hasLight: true,
    gasCans: 6,
    warmthLevel: 3,
    neighborLevel: 3,
  };
}

export function getFullRecommendedStock(
  profile: HouseholdProfile,
): HouseholdStock {
  const t = getStockTargets(profile);
  return {
    waterLiters: t.waterL,
    foodMeals: t.foodMeals,
    toiletUses: t.toilets,
    diapers: t.diapers,
    batteryCap: t.batteryCap,
    hasLight: t.hasLight,
    gasCans: t.gasCans,
    warmthLevel: t.warmthLevel,
    neighborLevel: t.neighborLevel,
  };
}

export function applyDeficitFix(
  profile: HouseholdProfile,
  stock: HouseholdStock,
  id: StockDeficitId,
): HouseholdStock {
  const t = getStockTargets(profile);
  const next = { ...stock };
  switch (id) {
    case "water":
      next.waterLiters = Math.max(next.waterLiters, t.waterL);
      break;
    case "foodMeals":
      next.foodMeals = Math.max(next.foodMeals, t.foodMeals);
      break;
    case "toilets":
      next.toiletUses = Math.max(next.toiletUses, t.toilets);
      break;
    case "diapers":
      next.diapers = Math.max(next.diapers, t.diapers);
      break;
    case "power":
      next.batteryCap = Math.max(
        next.batteryCap,
        t.batteryCap,
      ) as BatteryCapacityLevel;
      next.hasLight = true;
      break;
    case "gasCans":
      next.gasCans = Math.max(next.gasCans, t.gasCans);
      break;
    case "warmthLevel":
      next.warmthLevel = Math.max(
        next.warmthLevel,
        t.warmthLevel,
      ) as WarmthKitLevel;
      break;
    case "neighborLevel":
      next.neighborLevel = Math.max(
        next.neighborLevel,
        t.neighborLevel,
      ) as NeighborHelpLevel;
      break;
  }
  return next;
}

export function deriveDeckIdsFromStock(
  profile: HouseholdProfile,
  stock: HouseholdStock,
): DeckCardId[] {
  const t = getStockTargets(profile);
  const ids: DeckCardId[] = [];
  if (stock.waterLiters > 0) ids.push("water_12l");
  if (t.infantActive && stock.diapers > 0) ids.push("diapers_starter");
  if (stock.batteryCap > 0 || stock.hasLight) ids.push("powerbank_10k");
  if (stock.toiletUses >= t.toilets) ids.push("portable_toilets");
  if (stock.gasCans >= 1) ids.push("cassette_stove");
  if (stock.warmthLevel >= 2) ids.push("thermal_kit");
  if (stock.neighborLevel >= 3) ids.push("neighbor_buddy");
  return ids;
}

export function computeStockDeficits(
  profile: HouseholdProfile,
  stock: HouseholdStock,
): StockDeficitItem[] {
  const p = normalizeHouseholdProfile(profile);
  const s = normalizeHouseholdStock(stock);
  const t = getStockTargets(p);
  const list: StockDeficitItem[] = [];

  if (s.waterLiters < t.waterL) {
    const diff = t.waterL - s.waterLiters;
    const bottles = Math.ceil(diff / 2);
    list.push({
      id: "water",
      kind: "item",
      title: { en: "Drinking Water", ja: "飲料水" },
      current: { en: `${s.waterLiters}L`, ja: `${s.waterLiters}L` },
      target: {
        en: `${t.waterL}L (3L/day × ${t.people} × 3 days)`,
        ja: `${t.waterL}L（1人1日3L × ${t.people}人 × 3日）`,
      },
      plusText: {
        en: `Add ${diff}L (${bottles} × 2L bottles)`,
        ja: `プラス ${diff}L（2Lペットボトル ${bottles}本）`,
      },
    });
  }

  if (s.foodMeals < t.foodMeals) {
    const diffMeals = t.foodMeals - s.foodMeals;
    const extrasJa: string[] = [];
    const extrasEn: string[] = [];
    if (t.infantActive) {
      extrasJa.push("液体ミルク・離乳食");
      extrasEn.push("liquid formula & baby food");
    }
    if (p.hasMeds) {
      extrasJa.push("常備薬・お薬手帳コピー");
      extrasEn.push("daily meds & medication record copy");
    }
    list.push({
      id: "foodMeals",
      kind: "item",
      title: {
        en:
          "Emergency Food" +
          (extrasEn.length ? ` (incl. ${extrasEn.join(", ")})` : ""),
        ja:
          "非常食" + (extrasJa.length ? `（${extrasJa.join("・")}含む）` : ""),
      },
      current: { en: `${s.foodMeals} meals`, ja: `${s.foodMeals}食分` },
      target: {
        en: `${t.foodMeals} meals (9 meals × ${t.people})`,
        ja: `${t.foodMeals}食分（1人9食 × ${t.people}人）`,
      },
      plusText: {
        en:
          `Add ${diffMeals} meals` +
          (extrasEn.length ? ` + ${extrasEn.join(" + ")}` : ""),
        ja:
          `プラス ${diffMeals}食分` +
          (extrasJa.length ? ` ＋ ${extrasJa.join("・")}` : ""),
      },
    });
  }

  if (s.toiletUses < t.toilets) {
    const diff = t.toilets - s.toiletUses;
    list.push({
      id: "toilets",
      kind: "item",
      title: {
        en: "Portable Toilets + Odor Bags",
        ja: "簡易トイレ＋防臭袋",
      },
      current: {
        en: s.toiletUses === 0 ? "None" : `${s.toiletUses} uses`,
        ja: s.toiletUses === 0 ? "なし" : `${s.toiletUses}回分`,
      },
      target: {
        en: `${t.toilets} uses (5/day × 3 days + buffer)`,
        ja: `${t.toilets}回分（1人1日5回×3日＋余裕）`,
      },
      plusText: {
        en: `Add ${diff} uses + odor-seal bags`,
        ja: `プラス ${diff}回分 ＋ 防臭袋`,
      },
    });
  }

  if (t.infantActive && s.diapers < t.diapers) {
    const diff = t.diapers - s.diapers;
    list.push({
      id: "diapers",
      kind: "item",
      title: {
        en: "Diapers (incl. everyday stock)",
        ja: "おむつ（普段のストック含む）",
      },
      current: { en: `${s.diapers} pcs`, ja: `${s.diapers}枚` },
      target: {
        en: "Keep 25+ pcs on hand",
        ja: "常時 25枚以上キープ",
      },
      plusText: {
        en: `Add ${diff}+ pcs (keep everyday stock topped up)`,
        ja: `プラス ${diff}枚以上（普段のストックを切らさないよう補充）`,
      },
    });
  }

  if (s.batteryCap < t.batteryCap || !s.hasLight) {
    const capLabelsJa = ["なし", "1万mAh", "2万mAh以上"];
    const capLabelsEn = ["None", "10,000mAh", "20,000mAh+"];
    const curPartsJa: string[] = [];
    const curPartsEn: string[] = [];
    if (s.batteryCap > 0) {
      curPartsJa.push(capLabelsJa[s.batteryCap]);
      curPartsEn.push(capLabelsEn[s.batteryCap]);
    }
    if (s.hasLight) {
      curPartsJa.push("明かりあり");
      curPartsEn.push("Light ready");
    }

    const plusPartsJa: string[] = [];
    const plusPartsEn: string[] = [];
    if (s.batteryCap < t.batteryCap) {
      if (s.batteryCap === 0) {
        plusPartsJa.push(
          t.batteryCap === 2
            ? "モバイルバッテリー（20,000mAh+）"
            : "モバイルバッテリー（10,000mAh+）",
        );
        plusPartsEn.push(
          t.batteryCap === 2
            ? "Power bank (20,000mAh+)"
            : "Power bank (10,000mAh+)",
        );
      } else {
        plusPartsJa.push("バッテリー容量追加（＋10,000mAh以上）");
        plusPartsEn.push("Extra battery capacity (+10,000mAh+)");
      }
    }
    if (!s.hasLight) {
      plusPartsJa.push("LEDランタン・懐中電灯");
      plusPartsEn.push("LED lantern / flashlight");
    }

    list.push({
      id: "power",
      kind: "item",
      title: {
        en: "Power Bank & Light",
        ja: "モバイルバッテリー・明かり",
      },
      current: {
        en: curPartsEn.length > 0 ? curPartsEn.join(" + ") : "None",
        ja: curPartsJa.length > 0 ? curPartsJa.join(" ＋ ") : "なし",
      },
      target: {
        en: `${t.batteryCap === 2 ? "20,000mAh+" : "10,000mAh+"} + LED lantern`,
        ja: `${t.batteryCap === 2 ? "20,000mAh以上" : "10,000mAh以上"} ＋ LEDランタン`,
      },
      plusText: {
        en: `Add ${plusPartsEn.join(" + ")}`,
        ja: `プラス ${plusPartsJa.join(" ＋ ")}`,
      },
    });
  }

  if (s.gasCans < t.gasCans) {
    const diff = t.gasCans - s.gasCans;
    list.push({
      id: "gasCans",
      kind: "item",
      title: {
        en: "Cassette Stove & Gas Canisters",
        ja: "カセットコンロ・ガスボンベ",
      },
      current: {
        en: s.gasCans === 0 ? "None" : `Stove + ${s.gasCans}`,
        ja: s.gasCans === 0 ? "なし" : `コンロ＋${s.gasCans}本`,
      },
      target: {
        en: "Stove + 6 gas canisters",
        ja: "カセットコンロ＋ボンベ6本",
      },
      plusText: {
        en:
          s.gasCans === 0
            ? "Cassette stove + 6 gas canisters"
            : `Add ${diff} gas canisters`,
        ja:
          s.gasCans === 0
            ? "カセットコンロ本体 ＋ ボンベ6本"
            : `プラス ガスボンベ ${diff}本`,
      },
    });
  }

  if (s.warmthLevel < t.warmthLevel) {
    const labelsJa = [
      "毛布のみ",
      "毛布＋カイロ",
      "毛布＋アルミシート",
      "室内テント＋防寒一式",
    ];
    const labelsEn = [
      "Blankets only",
      "Blankets + warmers",
      "Blankets + foil sheets",
      "Indoor tent + full warmth kit",
    ];
    const plusMapJa: Record<0 | 1 | 2, string> = {
      0: "アルミ防寒シート・寝袋・室内テント・使い捨てカイロ",
      1: "アルミ防寒シート・寝袋・室内テント",
      2: "寝袋・室内テント・使い捨てカイロ",
    };
    const plusMapEn: Record<0 | 1 | 2, string> = {
      0: "foil thermal sheets, sleeping bags, indoor tent & warmers",
      1: "foil thermal sheets, sleeping bags & indoor tent",
      2: "sleeping bags, indoor tent & warmers",
    };
    const lvl = s.warmthLevel as 0 | 1 | 2;
    list.push({
      id: "warmthLevel",
      kind: "item",
      title: { en: "Winter Warmth Gear", ja: "真冬の防寒具" },
      current: { en: labelsEn[s.warmthLevel], ja: labelsJa[s.warmthLevel] },
      target: {
        en: "Indoor tent + foil sheets, sleeping bags & warmers",
        ja: "室内テント＋防寒シート・寝袋・カイロ",
      },
      plusText: {
        en: `Add ${plusMapEn[lvl]}`,
        ja: `プラス ${plusMapJa[lvl]}`,
      },
    });
  }

  if (s.neighborLevel < t.neighborLevel) {
    const labelsJa = [
      "特になし",
      "顔見知り程度",
      "連絡先を交換済み",
      "給水・安否の約束あり",
    ];
    const labelsEn = [
      "None",
      "Acquaintance",
      "Contact exchanged",
      "Mutual-aid pact",
    ];
    list.push({
      id: "neighborLevel",
      kind: "action",
      title: { en: "Neighbor Mutual Aid", ja: "ご近所との助け合い" },
      current: { en: labelsEn[s.neighborLevel], ja: labelsJa[s.neighborLevel] },
      target: {
        en: "Check-in & water-run agreement with 1 nearby household",
        ja: "近隣1世帯と給水・安否確認の約束",
      },
      plusText: {
        en: "Discuss safety check-ins and water-run help with 1 nearby household",
        ja: "近隣1世帯と「災害時の安否確認・給水協力」を事前に話しておく",
      },
    });
  }

  return list;
}

export function getFridgeCardChecklist(
  profile: HouseholdProfile,
  stock: HouseholdStock,
  lang: Locale,
): Array<{ id: StockDeficitId; ok: boolean; text: string }> {
  const p = normalizeHouseholdProfile(profile);
  const s = normalizeHouseholdStock(stock);
  const t = getStockTargets(p);

  const items: Array<{ id: StockDeficitId; ok: boolean; text: string }> = [
    {
      id: "water",
      ok: s.waterLiters >= t.waterL,
      text:
        lang === "ja"
          ? `飲料水（${t.waterL}L以上）`
          : `Drinking water (${t.waterL}L+)`,
    },
    {
      id: "foodMeals",
      ok: s.foodMeals >= t.foodMeals,
      text:
        lang === "ja"
          ? `非常食 ${t.foodMeals}食分` +
            (t.infantActive ? "・液体ミルク/離乳食" : "") +
            (p.hasMeds ? "・常備薬/お薬手帳" : "")
          : `Emergency food (${t.foodMeals} meals)` +
            (t.infantActive ? " · formula/baby food" : "") +
            (p.hasMeds ? " · meds/record copy" : ""),
    },
    {
      id: "toilets",
      ok: s.toiletUses >= t.toilets,
      text:
        lang === "ja"
          ? `簡易トイレ（${t.toilets}回分）＋防臭袋`
          : `Portable toilets (${t.toilets} uses) + odor bags`,
    },
  ];

  if (t.infantActive) {
    items.push({
      id: "diapers",
      ok: s.diapers >= t.diapers,
      text:
        lang === "ja"
          ? "おむつ（常時25枚以上キープ）"
          : "Diapers (keep 25+ pcs on hand)",
    });
  }

  items.push(
    {
      id: "power",
      ok: s.batteryCap >= t.batteryCap && s.hasLight,
      text:
        lang === "ja"
          ? `モバイルバッテリー（${t.batteryCap === 2 ? "20,000mAh+" : "10,000mAh+"}）・LEDランタン`
          : `Power bank (${t.batteryCap === 2 ? "20,000mAh+" : "10,000mAh+"}) + LED lantern`,
    },
    {
      id: "gasCans",
      ok: s.gasCans >= t.gasCans,
      text:
        lang === "ja"
          ? "カセットコンロ＋ガスボンベ6本"
          : "Cassette stove + 6 gas canisters",
    },
    {
      id: "warmthLevel",
      ok: s.warmthLevel >= t.warmthLevel,
      text:
        lang === "ja"
          ? "室内テント・アルミ防寒シート・寝袋・カイロ"
          : "Indoor tent, foil sheets, sleeping bags & warmers",
    },
    {
      id: "neighborLevel",
      ok: s.neighborLevel >= t.neighborLevel,
      text:
        lang === "ja"
          ? "ご近所との給水・安否確認の約束"
          : "Neighbor water-run & check-in agreement",
    },
  );

  return items;
}

export function getTurnWaterUse(profile: HouseholdProfile): number {
  const p = normalizeHouseholdProfile(profile);
  const people = p.adults + p.children;
  return Math.round(people * 1.5 * 10) / 10;
}

export function getTurnToiletUse(
  turnIndex: number,
  profile: HouseholdProfile,
): number {
  const t = getStockTargets(profile);
  const weights = [2, 3, 3, 3, 2, 2];
  return (weights[turnIndex] ?? 2) * t.toiletUsers;
}

export function computeBaseDrain(
  turnIndex: number,
  profile: HouseholdProfile,
  stock: HouseholdStock,
  area: AreaLookupResult,
  scenarioId?: DisasterScenarioId,
  remWaterLiters?: number,
  remToiletUses?: number,
): Record<GaugeKey, number> {
  const p = normalizeHouseholdProfile(profile);
  const s = normalizeHouseholdStock(stock);
  const t = getStockTargets(p);
  const scenario = TURN_SCENARIOS[turnIndex];
  const isNight = scenario?.isNight ?? false;
  const isExtremeCold = area.winterLowC <= 0;
  const isMildWinter = area.winterLowC >= 8;
  const effectiveScenarioId = getEffectiveScenarioId(area, scenarioId);
  const modifier = getScenarioTurnModifier(
    effectiveScenarioId,
    turnIndex,
    area,
  );

  const curWater = remWaterLiters ?? s.waterLiters;
  const curToilet = remToiletUses ?? s.toiletUses;
  const turnToiletUse = getTurnToiletUse(turnIndex, p);

  // Warmth
  let warmth = isNight ? -30 : -7;
  const warmthMitigationNight = [0, 5, 11, 16][s.warmthLevel] ?? 0;
  const warmthMitigationDay = [0, 1, 2, 2][s.warmthLevel] ?? 0;
  warmth += isNight ? warmthMitigationNight : warmthMitigationDay;
  if (s.gasCans >= 6) {
    warmth += isNight ? 4 : 1;
  } else if (s.gasCans >= 3 && turnIndex <= 3) {
    warmth += isNight ? 4 : 1;
  } else if (s.gasCans >= 1 && turnIndex <= 1) {
    warmth += isNight ? 3 : 1;
  }
  if (isNight && isExtremeCold) warmth -= 4;
  if (isNight && isMildWinter) warmth += 4;

  // Water & Food
  let water = -18;
  if (curWater <= 0) {
    water -= 18;
  } else {
    water += Math.round(Math.min(1, s.waterLiters / Math.max(1, t.waterL)) * 6);
  }
  water += Math.round(
    Math.min(1, s.foodMeals / Math.max(1, t.foodMeals)) * 5,
  );
  if (s.gasCans >= 6) {
    water += 3;
  } else if (s.gasCans >= 3 && turnIndex <= 3) {
    water += 2;
  } else if (s.gasCans >= 1 && turnIndex <= 1) {
    water += 1;
  }

  // Sanitation
  let sanitation = turnIndex === 2 ? -34 : -28;
  if (s.toiletUses > 0 && curToilet >= turnToiletUse) {
    sanitation += 17;
  } else if (s.toiletUses > 0 && curToilet > 0) {
    sanitation += 8;
  }
  if (!t.infantActive) {
    sanitation += 4;
  } else if (s.diapers >= 25) {
    sanitation += 4;
  } else if (s.diapers >= 10) {
    sanitation += 0;
  } else {
    sanitation -= 6;
  }

  // Power (battery capacity strongly affects Day 2-3 charging/info turns)
  let power = turnIndex <= 1 ? -8 : -16;
  if (turnIndex <= 1) {
    power += s.batteryCap >= t.batteryCap ? 4 : s.batteryCap === 1 ? 2 : -2;
  } else {
    power += s.batteryCap >= t.batteryCap ? 10 : s.batteryCap === 1 ? 3 : -6;
  }

  warmth += modifier.warmth ?? 0;
  water += modifier.water ?? 0;
  sanitation += modifier.sanitation ?? 0;
  power += modifier.power ?? 0;

  return { warmth, water, sanitation, power };
}

export function computeChoiceDelta(
  choice: TurnChoiceDefinition,
  turnIndex: number,
  profile: HouseholdProfile,
  stock: HouseholdStock,
  area: AreaLookupResult,
  remWaterLiters: number,
  location: ShelterLocation = "home",
): Partial<Gauges> {
  const p = normalizeHouseholdProfile(profile);
  const s = normalizeHouseholdStock(stock);
  const delta: Partial<Gauges> = { ...choice.delta };

  // Car-free adjustment on home Turn 4
  if (!p.hasCar && turnIndex === 4 && location === "home") {
    if (choice.id === "A") {
      delta.power = 8;
      delta.warmth = 6;
    } else if (choice.id === "B") {
      delta.warmth = -4;
      delta.power = -6;
      delta.sanitation = -4;
    }
  }

  // Turn 0 Choice A cannot create water out of thin air when waterLiters === 0
  if (turnIndex === 0 && choice.id === "A" && remWaterLiters <= 0) {
    delta.water = 0;
  }

  if (choice.longWalkPenalty && area.walkMinutes >= 15) {
    for (const key of GAUGE_KEYS) {
      const add = choice.longWalkPenalty[key];
      if (typeof add === "number") {
        delta[key] = (delta[key] ?? 0) + add;
      }
    }
  }

  // Lighting branch on Night 1 (Turn 1) and Last Night (Turn 4)
  if ((turnIndex === 1 || turnIndex === 4) && !s.hasLight) {
    const lightPenalty = turnIndex === 1 ? -14 : -16;
    delta.power = (delta.power ?? 0) + lightPenalty;
  }

  return delta;
}

export function createInitialState(
  profile: HouseholdProfile,
  stock: HouseholdStock,
  area: AreaLookupResult,
  scenarioId?: DisasterScenarioId,
): SimulationState {
  const p = normalizeHouseholdProfile(profile);
  const s = normalizeHouseholdStock(stock);
  return {
    deckIds: deriveDeckIdsFromStock(p, s),
    profile: p,
    stock: s,
    remWaterLiters: s.waterLiters,
    remToiletUses: s.toiletUses,
    area,
    scenarioId: getEffectiveScenarioId(area, scenarioId),
    location: "home",
    turnIndex: 0,
    hour: 0,
    gauges: {
      warmth: 100,
      water: 100,
      sanitation: 100,
      power: 100,
    },
    steps: [],
    finished: false,
    survived: false,
    rank: null,
    failure: null,
  };
}

export function getTurnScenario(
  turnIndex: number,
  location: ShelterLocation = "home",
): TurnScenario | null {
  if (location === "shelter") {
    const shelterScenario = SHELTER_TURN_SCENARIOS[turnIndex];
    if (shelterScenario) return shelterScenario;
  }
  return TURN_SCENARIOS[turnIndex] ?? null;
}

export function getRecommendedCardsForFailure(
  failedGauge: GaugeKey,
  currentDeck: DeckCardId[],
): DeckCardId[] {
  const priorityMap: Record<GaugeKey, DeckCardId[]> = {
    sanitation: [
      "portable_toilets",
      "neighbor_buddy",
      "thermal_kit",
      "cassette_stove",
    ],
    warmth: ["thermal_kit", "cassette_stove", "portable_toilets"],
    water: [
      "water_12l",
      "cassette_stove",
      "neighbor_buddy",
      "portable_toilets",
    ],
    power: ["powerbank_10k", "thermal_kit", "cassette_stove"],
  };

  const missing = priorityMap[failedGauge].filter(
    (id) => !currentDeck.includes(id),
  );
  if (missing.length > 0) return missing;

  return RECOMMENDED_DECK_IDS.filter((id) => !currentDeck.includes(id));
}

export function getRecommendedDeficitsForFailure(
  failedGauge: GaugeKey,
  profile: HouseholdProfile,
  stock: HouseholdStock,
): StockDeficitId[] {
  const deficits = computeStockDeficits(profile, stock).map((d) => d.id);
  const priorityMap: Record<GaugeKey, StockDeficitId[]> = {
    sanitation: ["toilets", "diapers", "neighborLevel", "warmthLevel"],
    warmth: ["warmthLevel", "gasCans", "toilets"],
    water: ["water", "foodMeals", "gasCans", "neighborLevel"],
    power: ["power", "warmthLevel", "gasCans"],
  };

  const prioritized = priorityMap[failedGauge].filter((id) =>
    deficits.includes(id),
  );
  const rest = deficits.filter((id) => !prioritized.includes(id));
  return [...prioritized, ...rest];
}

function calculateRank(gauges: Gauges): SurvivalRank {
  const minVal = Math.min(...GAUGE_KEYS.map((k) => gauges[k]));
  if (minVal >= 50) return "S";
  if (minVal >= 25) return "A";
  return "B";
}

function pickFailedGauge(rawGauges: Record<GaugeKey, number>): GaugeKey {
  let worstKey: GaugeKey = "sanitation";
  let worstValue = Infinity;
  for (const key of GAUGE_KEYS) {
    if (rawGauges[key] <= 0 && rawGauges[key] < worstValue) {
      worstValue = rawGauges[key];
      worstKey = key;
    }
  }
  return worstKey;
}

export function isChoiceAvailable(
  choice: TurnChoiceDefinition,
  stock: HouseholdStock,
): boolean {
  if (!choice.requiredStock) return true;
  return stock[choice.requiredStock.key] >= choice.requiredStock.min;
}

function getEffectiveStockForPreview(
  profile: HouseholdProfile,
  stock: HouseholdStock,
  choice: TurnChoiceDefinition,
): HouseholdStock {
  if (!choice.requiredStock) return stock;
  const t = getStockTargets(profile);
  const next = { ...stock };
  switch (choice.requiredStock.key) {
    case "gasCans":
      next.gasCans = Math.max(next.gasCans, t.gasCans);
      break;
    case "warmthLevel":
      next.warmthLevel = Math.max(
        next.warmthLevel,
        t.warmthLevel,
      ) as WarmthKitLevel;
      break;
    case "toiletUses":
      next.toiletUses = Math.max(next.toiletUses, t.toilets);
      break;
    case "neighborLevel":
      next.neighborLevel = Math.max(
        next.neighborLevel,
        t.neighborLevel,
      ) as NeighborHelpLevel;
      break;
  }
  return next;
}

export function previewTurnChoice(
  state: SimulationState,
  choiceId: ChoiceId,
): TurnChoicePreview | null {
  if (state.finished) return null;
  const scenario = getTurnScenario(state.turnIndex, state.location);
  if (!scenario) return null;

  const choice = scenario.choices.find((c) => c.id === choiceId);
  if (!choice) return null;

  const available = isChoiceAvailable(choice, state.stock);
  const effectiveStock = available
    ? state.stock
    : getEffectiveStockForPreview(state.profile, state.stock, choice);
  const effectiveRemToilet =
    !available && choice.requiredStock?.key === "toiletUses"
      ? Math.max(state.remToiletUses, getTurnToiletUse(state.turnIndex, state.profile))
      : state.remToiletUses;

  const baseDrain = computeBaseDrain(
    state.turnIndex,
    state.profile,
    effectiveStock,
    state.area,
    state.scenarioId,
    state.remWaterLiters,
    effectiveRemToilet,
  );
  const choiceDelta = computeChoiceDelta(
    choice,
    state.turnIndex,
    state.profile,
    effectiveStock,
    state.area,
    state.remWaterLiters,
    state.location,
  );

  const rawDelta = {} as Record<GaugeKey, number>;
  const rawAfter = {} as Record<GaugeKey, number>;
  const gaugesAfter = {} as Gauges;
  const netDelta = {} as Record<GaugeKey, number>;

  for (const key of GAUGE_KEYS) {
    rawDelta[key] = baseDrain[key] + (choiceDelta[key] ?? 0);
    rawAfter[key] = state.gauges[key] + rawDelta[key];
    gaugesAfter[key] = clampGauge(rawAfter[key]);
    netDelta[key] = gaugesAfter[key] - state.gauges[key];
  }

  const failedGauges = GAUGE_KEYS.filter((k) => rawAfter[k] <= 0);
  const willFail = failedGauges.length > 0;
  const primaryFailedGauge = willFail ? pickFailedGauge(rawAfter) : null;

  return {
    choiceId,
    available,
    baseDrain,
    choiceDelta,
    rawDelta,
    netDelta,
    gaugesAfter,
    willFail,
    failedGauges,
    primaryFailedGauge,
  };
}

export function applyTurnChoice(
  state: SimulationState,
  choiceId: ChoiceId,
): SimulationState {
  if (state.finished) return state;
  const scenario = getTurnScenario(state.turnIndex, state.location);
  if (!scenario) return state;

  const choice = scenario.choices.find((c) => c.id === choiceId);
  if (!choice) {
    throw new Error(
      `Invalid choice id "${choiceId}" for turn ${state.turnIndex}`,
    );
  }
  if (!isChoiceAvailable(choice, state.stock)) {
    throw new Error(
      `Choice "${choiceId}" requires stock "${choice.requiredStock?.key}" >= ${choice.requiredStock?.min}`,
    );
  }

  const baseDrain = computeBaseDrain(
    state.turnIndex,
    state.profile,
    state.stock,
    state.area,
    state.scenarioId,
    state.remWaterLiters,
    state.remToiletUses,
  );
  const choiceDelta = computeChoiceDelta(
    choice,
    state.turnIndex,
    state.profile,
    state.stock,
    state.area,
    state.remWaterLiters,
    state.location,
  );
  const nextLocation: ShelterLocation = choice.nextLocation ?? state.location;

  const people = state.profile.adults + state.profile.children;
  const waterUsed = getTurnWaterUse(state.profile);
  const waterGain =
    state.turnIndex === 3
      ? choice.id === "A"
        ? people * 2
        : choice.id === "B"
          ? people
          : 0
      : 0;
  const nextRemWaterLiters = Math.max(
    0,
    Math.round((state.remWaterLiters - waterUsed + waterGain) * 10) / 10,
  );
  const toiletUsed = getTurnToiletUse(state.turnIndex, state.profile);
  const nextRemToiletUses = Math.max(0, state.remToiletUses - toiletUsed);

  const rawAfter = {} as Record<GaugeKey, number>;
  const clampedAfter = {} as Gauges;
  for (const key of GAUGE_KEYS) {
    const raw = state.gauges[key] + baseDrain[key] + (choiceDelta[key] ?? 0);
    rawAfter[key] = raw;
    clampedAfter[key] = clampGauge(raw);
  }

  const step: SimulationStepLog = {
    turnIndex: state.turnIndex,
    hourReached: scenario.endHour,
    choiceId,
    choiceLabelKey: choice.labelKey,
    location: nextLocation,
    baseDrain,
    choiceDelta,
    gaugesAfter: clampedAfter,
  };

  const failedGauges = GAUGE_KEYS.filter((k) => rawAfter[k] <= 0);
  if (failedGauges.length > 0) {
    const failedGauge = pickFailedGauge(rawAfter);
    const failure: FailureDiagnosis = {
      failedHour: scenario.endHour,
      failedGauge,
      failedGauges,
      rootCauseKey: `diagnosis.cause.${failedGauge}`,
      recommendedCards: getRecommendedCardsForFailure(
        failedGauge,
        state.deckIds,
      ),
      recommendedDeficits: getRecommendedDeficitsForFailure(
        failedGauge,
        state.profile,
        state.stock,
      ),
    };
    return {
      ...state,
      location: nextLocation,
      remWaterLiters: nextRemWaterLiters,
      remToiletUses: nextRemToiletUses,
      turnIndex: state.turnIndex + 1,
      hour: scenario.endHour,
      gauges: clampedAfter,
      steps: [...state.steps, step],
      finished: true,
      survived: false,
      rank: null,
      failure,
    };
  }

  const nextTurnIndex = state.turnIndex + 1;
  const reached72 = nextTurnIndex >= TURN_SCENARIOS.length;

  return {
    ...state,
    location: nextLocation,
    remWaterLiters: nextRemWaterLiters,
    remToiletUses: nextRemToiletUses,
    turnIndex: nextTurnIndex,
    hour: scenario.endHour,
    gauges: clampedAfter,
    steps: [...state.steps, step],
    finished: reached72,
    survived: reached72,
    rank: reached72 ? calculateRank(clampedAfter) : null,
    failure: null,
  };
}

export function stateToResult(state: SimulationState): SimulationResult {
  return {
    deckIds: [...state.deckIds],
    profile: { ...state.profile },
    stock: { ...state.stock },
    remWaterLiters: state.remWaterLiters,
    remToiletUses: state.remToiletUses,
    areaLabel: state.area.areaLabel.en,
    scenarioId: state.scenarioId,
    finalLocation: state.location,
    survived: state.survived,
    rank: state.rank,
    failedHour: state.failure?.failedHour ?? null,
    failedGauge: state.failure?.failedGauge ?? null,
    finalGauges: { ...state.gauges },
    failure: state.failure ? { ...state.failure } : null,
    steps: state.steps.map((s) => ({ ...s })),
    completedAt: new Date().toISOString(),
  };
}

export function runFullSimulation(
  profile: HouseholdProfile,
  stock: HouseholdStock,
  choices: ChoiceId[],
  area: AreaLookupResult,
  scenarioId?: DisasterScenarioId,
): SimulationResult {
  let state = createInitialState(profile, stock, area, scenarioId);
  for (const choiceId of choices) {
    if (state.finished) break;
    state = applyTurnChoice(state, choiceId);
  }
  return stateToResult(state);
}

export function formatDeltaSummary(
  delta: Partial<Gauges>,
  labels: Record<GaugeKey, string>,
): string[] {
  const items: string[] = [];
  for (const key of GAUGE_KEYS) {
    const val = delta[key];
    if (typeof val === "number" && val !== 0) {
      items.push(`${labels[key]} ${val > 0 ? `+${val}` : val}`);
    }
  }
  return items;
}
