export type Locale = "en" | "ja";

export type GaugeKey = "warmth" | "water" | "sanitation" | "power";

export type Gauges = Record<GaugeKey, number>;

export type DeckCardId =
  | "water_12l"
  | "diapers_starter"
  | "powerbank_10k"
  | "portable_toilets"
  | "cassette_stove"
  | "thermal_kit"
  | "neighbor_buddy";

export type DeckCardCategory =
  | "water"
  | "sanitation"
  | "power"
  | "warmth"
  | "community";

export interface DeckCard {
  id: DeckCardId;
  category: DeckCardCategory;
  starterDefault: boolean;
  recommended: boolean;
  quantityBadge: {
    en: string;
    ja: string;
  };
  title: {
    en: string;
    ja: string;
  };
  shortEffect: {
    en: string;
    ja: string;
  };
  impactTip: {
    en: string;
    ja: string;
  };
  shoppingNote: {
    en: string;
    ja: string;
  };
}

export interface CitationLink {
  title: string;
  titleEn?: string;
  titleJa?: string;
  url: string;
}

export type AreaCountry = "JP" | "US";

export type DisasterScenarioId =
  | "nankai_trough"
  | "cascadia_csz"
  | "san_andreas_shakeout"
  | "new_madrid_nmsz";

export type RegionalTsunamiBand =
  | "pacific_extreme"
  | "pacific_major"
  | "bay_inland"
  | "distant_national"
  | "cascadia_coast"
  | "inland_fault";

export interface AreaLookupResult {
  queryKey: string;
  postalArea: string;
  country?: AreaCountry;
  areaLabel: {
    en: string;
    ja: string;
  };
  meetingShelter: {
    en: string;
    ja: string;
  };
  waterStation: {
    en: string;
    ja: string;
  };
  winterLowC: number;
  walkMinutes: number;
  heatLossRisk: "HIGH" | "EXTREME" | "MODERATE";
  sourceMode: "preset" | "agentcore";
  citations: CitationLink[];
  defaultScenarioId?: DisasterScenarioId;
  tsunamiBand?: RegionalTsunamiBand;
  tsunamiSummary?: {
    en: string;
    ja: string;
  };
  /**
   * True when concrete shelter / water-station names could not be confirmed
   * (generic fallback). The UI must not present these as real facilities and
   * asks the user to pick a preset area instead.
   */
  isEstimate?: boolean;
}

export type ChoiceId = "A" | "B" | "C";

export type ShelterLocation = "home" | "shelter";

export type WaterGuessPerPersonPerDay = 1 | 2 | 3;

export type BatteryCapacityLevel = 0 | 1 | 2;

export type WarmthKitLevel = 0 | 1 | 2 | 3;

export type NeighborHelpLevel = 0 | 1 | 2 | 3;

export interface HouseholdProfile {
  adults: number;
  children: number;
  hasInfant: boolean;
  hasMeds: boolean;
  hasCar: boolean;
}

export interface HouseholdStock {
  waterLiters: number;
  foodMeals: number;
  toiletUses: number;
  diapers: number;
  batteryCap: BatteryCapacityLevel;
  hasLight: boolean;
  gasCans: number;
  warmthLevel: WarmthKitLevel;
  neighborLevel: NeighborHelpLevel;
}

export interface StockTargets {
  people: number;
  infantActive: boolean;
  toiletUsers: number;
  waterL: number;
  foodMeals: number;
  toilets: number;
  diapers: number;
  batteryCap: BatteryCapacityLevel;
  hasLight: boolean;
  gasCans: number;
  warmthLevel: WarmthKitLevel;
  neighborLevel: NeighborHelpLevel;
}

export type StockDeficitId =
  | "water"
  | "foodMeals"
  | "toilets"
  | "diapers"
  | "power"
  | "gasCans"
  | "warmthLevel"
  | "neighborLevel";

export interface StockDeficitItem {
  id: StockDeficitId;
  kind: "item" | "action";
  title: { en: string; ja: string };
  current: { en: string; ja: string };
  target: { en: string; ja: string };
  plusText: { en: string; ja: string };
}

export type SupplementalItemId =
  | "water_bag"
  | "hygiene_pack"
  | "kairo"
  | "radio"
  | "cash";

export type SupplementalChecklistState = Record<SupplementalItemId, boolean>;

export interface TurnChoiceDefinition {
  id: ChoiceId;
  requiredCard?: DeckCardId;
  requiredStock?: {
    key: "gasCans" | "warmthLevel" | "toiletUses" | "neighborLevel";
    min: number;
  };
  labelKey: string;
  delta: Partial<Gauges>;
  /** Extra delta applied when walkMinutes >= 15 (e.g. walking to shelter/water station). */
  longWalkPenalty?: Partial<Gauges>;
  /** Extra delta applied when player lacks an optional booster card. */
  fallbackWithoutCard?: {
    card: DeckCardId;
    extraDelta: Partial<Gauges>;
  };
  /** Optional location transition applied after choosing this action. */
  nextLocation?: ShelterLocation;
  summaryTagKey: string;
}

export interface TurnScenario {
  index: number;
  startHour: number;
  endHour: number;
  isNight: boolean;
  titleKey: string;
  phaseKey: string;
  promptKey: string;
  choices: TurnChoiceDefinition[];
}

export interface SimulationStepLog {
  turnIndex: number;
  hourReached: number;
  choiceId: ChoiceId;
  choiceLabelKey: string;
  location: ShelterLocation;
  baseDrain: Partial<Gauges>;
  choiceDelta: Partial<Gauges>;
  gaugesAfter: Gauges;
}

export interface FailureDiagnosis {
  failedHour: number;
  failedGauge: GaugeKey;
  failedGauges?: GaugeKey[];
  rootCauseKey: string;
  recommendedCards: DeckCardId[];
  recommendedDeficits: StockDeficitId[];
}

export interface TurnChoicePreview {
  choiceId: ChoiceId;
  available: boolean;
  baseDrain: Record<GaugeKey, number>;
  choiceDelta: Partial<Gauges>;
  rawDelta: Record<GaugeKey, number>;
  netDelta: Record<GaugeKey, number>;
  gaugesAfter: Gauges;
  willFail: boolean;
  failedGauges: GaugeKey[];
  primaryFailedGauge: GaugeKey | null;
}

export type SurvivalRank = "S" | "A" | "B";

export interface SimulationState {
  deckIds: DeckCardId[];
  profile: HouseholdProfile;
  stock: HouseholdStock;
  remWaterLiters: number;
  remToiletUses: number;
  area: AreaLookupResult;
  scenarioId: DisasterScenarioId;
  location: ShelterLocation;
  turnIndex: number;
  hour: number;
  gauges: Gauges;
  steps: SimulationStepLog[];
  finished: boolean;
  survived: boolean;
  rank: SurvivalRank | null;
  failure: FailureDiagnosis | null;
}

export interface SimulationResult {
  deckIds: DeckCardId[];
  profile: HouseholdProfile;
  stock: HouseholdStock;
  remWaterLiters: number;
  remToiletUses: number;
  areaLabel: string;
  scenarioId: DisasterScenarioId;
  finalLocation: ShelterLocation;
  survived: boolean;
  rank: SurvivalRank | null;
  failedHour: number | null;
  failedGauge: GaugeKey | null;
  finalGauges: Gauges;
  failure: FailureDiagnosis | null;
  steps: SimulationStepLog[];
  completedAt: string;
}

export type BuddyRoleId =
  | "water_and_checkin"
  | "shelter_meetup"
  | "child_and_senior_watch"
  | "supply_sharing"
  | "info_relay";

export type PlanSyncStatus = "idle" | "loading" | "saving" | "saved" | "error";

export interface HouseholdPlanRecord {
  id: number;
  owner_id: string;
  area_label: string;
  postal_area: string;
  meeting_shelter: string;
  shelter_source_url: string;
  shelter_source_title: string;
  water_station: string;
  winter_low_c: number;
  walk_minutes: number;
  starter_deck_ids: DeckCardId[];
  winning_deck_ids: DeckCardId[];
  shared_checklist: string[];
  best_rank: SurvivalRank;
  private_notes: string;
  buddy_role: string;
  buddy_role_id: BuddyRoleId;
  water_guess: WaterGuessPerPersonPerDay;
  household_profile: Partial<HouseholdProfile>;
  household_stock: Partial<HouseholdStock>;
  scenario_id: DisasterScenarioId;
  area_snapshot: Partial<AreaLookupResult>;
  deficit_checked: Partial<Record<StockDeficitId, boolean>>;
  supplemental_checked: Partial<SupplementalChecklistState>;
  share_token: string;
  is_share_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface BuddyPlanPublic {
  area_label: string;
  meeting_shelter: string;
  shelter_source_url: string;
  shelter_source_title: string;
  water_station: string;
  winter_low_c: number;
  walk_minutes: number;
  buddy_role: string;
  shared_checklist: string[];
  updated_at: string;
}
