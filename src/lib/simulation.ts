import {
  getEffectiveScenarioId,
  getScenarioTurnModifier,
} from "./disasterScenarios";
import type {
  AreaLookupResult,
  ChoiceId,
  DeckCard,
  DeckCardId,
  DisasterScenarioId,
  FailureDiagnosis,
  GaugeKey,
  Gauges,
  ShelterLocation,
  SimulationResult,
  SimulationState,
  SimulationStepLog,
  SurvivalRank,
  TurnChoiceDefinition,
  TurnChoicePreview,
  TurnScenario,
} from "./types";

export const GAUGE_KEYS: GaugeKey[] = [
  "warmth",
  "water",
  "sanitation",
  "power",
];

export const DECK_CARDS: DeckCard[] = [
  {
    id: "water_12l",
    category: "water",
    starterDefault: true,
    recommended: true,
    quantityBadge: { en: "12 L", ja: "12L" },
    title: { en: "Drinking Water", ja: "飲料水" },
    shortEffect: { en: "Water drain -5 / turn", ja: "水消費 -5 / ターン" },
    impactTip: {
      en: "Prevents early dehydration and formula shortages while pipes are out.",
      ja: "断水時の飲料・ミルク不足を防ぎます。",
    },
    shoppingNote: { en: "Drinking water (12L+)", ja: "飲料水（12L以上）" },
  },
  {
    id: "diapers_starter",
    category: "sanitation",
    starterDefault: true,
    recommended: true,
    quantityBadge: { en: "10 pcs", ja: "10枚" },
    title: { en: "Starter Diapers", ja: "予備おむつ（少量）" },
    shortEffect: { en: "Sanitation drain -4 / turn", ja: "衛生消費 -4 / ターン" },
    impactTip: {
      en: "Covers initial 1yo diaper changes before resupply opens.",
      ja: "初動の1歳おむつ替えを支えます。",
    },
    shoppingNote: {
      en: "Extra diapers (25+ pcs) & wipes",
      ja: "予備おむつ（25枚以上）・おしりふき",
    },
  },
  {
    id: "powerbank_10k",
    category: "power",
    starterDefault: true,
    recommended: true,
    quantityBadge: { en: "10,000 mAh", ja: "10,000mAh" },
    title: { en: "Power Bank & Light", ja: "モバイルバッテリー" },
    shortEffect: { en: "Power drain -7 / turn", ja: "電力消費 -7 / ターン" },
    impactTip: {
      en: "Keeps phones and LED lights alive for quake alerts after blackout.",
      ja: "停電時の情報受信と夜間照明を維持します。",
    },
    shoppingNote: {
      en: "Power bank (10,000mAh+) & LED lantern",
      ja: "モバイルバッテリー・LEDランタン",
    },
  },
  {
    id: "portable_toilets",
    category: "sanitation",
    starterDefault: false,
    recommended: true,
    quantityBadge: { en: "40 pack", ja: "40回分" },
    title: { en: "Portable Toilets + Bags", ja: "簡易トイレ＋防臭袋" },
    shortEffect: { en: "Sanitation drain -17 / turn", ja: "衛生消費 -17 / ターン" },
    impactTip: {
      en: "Stops the Hour 36 sanitation collapse when flush toilets shut off.",
      ja: "断水36時間目のトイレ・衛生破綻を防ぎます。",
    },
    shoppingNote: {
      en: "Portable toilets (40 pack) + odor-seal bags",
      ja: "簡易トイレ（40回分）＋防臭袋",
    },
  },
  {
    id: "cassette_stove",
    category: "water",
    starterDefault: false,
    recommended: true,
    quantityBadge: { en: "6 canisters", ja: "ボンベ6本" },
    title: { en: "Cassette Stove + Gas", ja: "カセットコンロ＋ボンベ" },
    shortEffect: { en: "Warmth +4, Water +3", ja: "暖かさ+4 / 水・食料+3" },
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
    quantityBadge: { en: "Tent + Foil", ja: "1室テント+防寒" },
    title: { en: "1-Room Tent & Blankets", ja: "1室テント・防寒シート" },
    shortEffect: { en: "Night warmth loss -16", ja: "夜間の冷え -16 軽減" },
    impactTip: {
      en: "Retains body heat overnight to prevent winter hypothermia risk.",
      ja: "無暖房の真冬の夜でも低体温リスクを大幅に抑えます。",
    },
    shoppingNote: {
      en: "Foil blankets, sleeping bags & 1-room tent",
      ja: "アルミシート・寝袋・室内テント",
    },
  },
  {
    id: "kids_comfort",
    category: "comfort",
    starterDefault: false,
    recommended: true,
    quantityBadge: { en: "Snacks + Books", ja: "おやつ・絵本" },
    title: { en: "Toddler Comfort Kit", ja: "子どもの安心セット" },
    shortEffect: {
      en: "Calms kids; cuts night/power waste",
      ja: "夜泣き・不安を抑え電力・保温ロス軽減",
    },
    impactTip: {
      en: "Soothes crying & tremor anxiety so batteries, water, and warmth last.",
      ja: "夜泣き・余震の不安を鎮め、電力や保温の余計な消耗を防ぎます。",
    },
    shoppingNote: {
      en: "Toddler snacks, formula backup & picture books",
      ja: "子ども用おやつ・液体ミルク・絵本",
    },
  },
  {
    id: "neighbor_buddy",
    category: "community",
    starterDefault: false,
    recommended: true,
    quantityBadge: { en: "1 Household", ja: "近隣1世帯" },
    title: { en: "Neighbor Buddy Pact", ja: "近隣バディ協力合意" },
    shortEffect: { en: "Unlocks Turn 4 buddy run", ja: "ターン4の協力給水を解放" },
    impactTip: {
      en: "Splits heavy water runs so parents avoid cold exposure and exhaustion.",
      ja: "給水運搬を分担し、子連れ外出による冷えと消耗を防ぎます。",
    },
    shoppingNote: {
      en: "Pre-agreed neighbor buddy check-in & water run",
      ja: "近隣バディとの給水・見守り合意",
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
        requiredCard: "kids_comfort",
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
        requiredCard: "kids_comfort",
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

export function normalizeDeckIds(deckIds: DeckCardId[]): DeckCardId[] {
  const valid = new Set<DeckCardId>(DECK_CARDS.map((c) => c.id));
  return Array.from(new Set(deckIds.filter((id) => valid.has(id))));
}

export function computeBaseDrain(
  turnIndex: number,
  deckIds: DeckCardId[],
  area: AreaLookupResult,
  scenarioId?: DisasterScenarioId,
): Record<GaugeKey, number> {
  const has = (id: DeckCardId) => deckIds.includes(id);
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

  let warmth = isNight ? -30 : -7;
  if (has("thermal_kit")) warmth += isNight ? 16 : 2;
  if (has("cassette_stove")) warmth += isNight ? 4 : 1;
  if (has("kids_comfort")) warmth += isNight ? 3 : 1;
  if (isNight && isExtremeCold) warmth -= 4;
  if (isNight && isMildWinter) warmth += 4;

  let water = -15;
  if (has("water_12l")) water += 5;
  if (has("cassette_stove")) water += 3;
  if (has("kids_comfort")) water += 2;

  let sanitation = turnIndex === 2 ? -34 : -28;
  if (has("portable_toilets")) sanitation += 17;
  if (has("diapers_starter")) sanitation += 4;

  let power = -16;
  if (has("powerbank_10k")) power += 7;
  if (has("kids_comfort")) power += 2;

  warmth += modifier.warmth ?? 0;
  water += modifier.water ?? 0;
  sanitation += modifier.sanitation ?? 0;
  power += modifier.power ?? 0;

  return {
    warmth,
    water,
    sanitation,
    power,
  };
}

export function computeChoiceDelta(
  choice: TurnChoiceDefinition,
  area: AreaLookupResult,
): Partial<Gauges> {
  const delta: Partial<Gauges> = { ...choice.delta };
  if (choice.longWalkPenalty && area.walkMinutes >= 15) {
    for (const key of GAUGE_KEYS) {
      const add = choice.longWalkPenalty[key];
      if (typeof add === "number") {
        delta[key] = (delta[key] ?? 0) + add;
      }
    }
  }
  return delta;
}

export function createInitialState(
  deckIds: DeckCardId[],
  area: AreaLookupResult,
  scenarioId?: DisasterScenarioId,
): SimulationState {
  return {
    deckIds: normalizeDeckIds(deckIds),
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
    sanitation: ["portable_toilets", "neighbor_buddy", "thermal_kit", "cassette_stove"],
    warmth: ["thermal_kit", "cassette_stove", "kids_comfort", "portable_toilets"],
    water: ["water_12l", "cassette_stove", "neighbor_buddy", "portable_toilets"],
    power: ["powerbank_10k", "thermal_kit", "kids_comfort"],
  };

  const missing = priorityMap[failedGauge].filter((id) => !currentDeck.includes(id));
  if (missing.length > 0) return missing;

  return RECOMMENDED_DECK_IDS.filter((id) => !currentDeck.includes(id));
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
  deckIds: DeckCardId[],
): boolean {
  if (!choice.requiredCard) return true;
  return deckIds.includes(choice.requiredCard);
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

  const available = isChoiceAvailable(choice, state.deckIds);
  const effectiveDeckIds =
    available || !choice.requiredCard
      ? state.deckIds
      : normalizeDeckIds([...state.deckIds, choice.requiredCard]);

  const baseDrain = computeBaseDrain(
    state.turnIndex,
    effectiveDeckIds,
    state.area,
    state.scenarioId,
  );
  const choiceDelta = computeChoiceDelta(choice, state.area);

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
    throw new Error(`Invalid choice id "${choiceId}" for turn ${state.turnIndex}`);
  }
  if (!isChoiceAvailable(choice, state.deckIds)) {
    throw new Error(
      `Choice "${choiceId}" requires deck card "${choice.requiredCard}"`,
    );
  }

  const baseDrain = computeBaseDrain(
    state.turnIndex,
    state.deckIds,
    state.area,
    state.scenarioId,
  );
  const choiceDelta = computeChoiceDelta(choice, state.area);
  const nextLocation: ShelterLocation = choice.nextLocation ?? state.location;

  const rawAfter = {} as Record<GaugeKey, number>;
  const clampedAfter = {} as Gauges;
  for (const key of GAUGE_KEYS) {
    const raw =
      state.gauges[key] + baseDrain[key] + (choiceDelta[key] ?? 0);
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
      recommendedCards: getRecommendedCardsForFailure(failedGauge, state.deckIds),
    };
    return {
      ...state,
      location: nextLocation,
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
  deckIds: DeckCardId[],
  choices: ChoiceId[],
  area: AreaLookupResult,
  scenarioId?: DisasterScenarioId,
): SimulationResult {
  let state = createInitialState(deckIds, area, scenarioId);
  for (const choiceId of choices) {
    if (state.finished) break;
    state = applyTurnChoice(state, choiceId);
  }
  return stateToResult(state);
}

export function computeShoppingGap(
  starterDeckIds: DeckCardId[],
  winningDeckIds: DeckCardId[],
): DeckCard[] {
  const starterSet = new Set(starterDeckIds);
  const gapIds = winningDeckIds.filter((id) => !starterSet.has(id));
  const idsToShow = gapIds.length > 0 ? gapIds : RECOMMENDED_DECK_IDS.filter((id) => !starterSet.has(id));
  return idsToShow.map((id) => DECK_CARD_MAP[id]).filter(Boolean);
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
