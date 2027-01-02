import { AREA_PRESETS, DEFAULT_PRESET_KEY } from "./areaPresets";
import {
  DISASTER_SCENARIO_IDS,
  getEffectiveScenarioId,
} from "./disasterScenarios";
import { getCitationLabel } from "./i18n";
import { sanitizeAreaInput } from "./piiGuard";
import {
  DEFAULT_SUPPLEMENTAL_CHECKED,
  DEFAULT_WATER_GUESS,
  getFridgeCardChecklist,
  normalizeDeckIds,
  normalizeHouseholdProfile,
  normalizeHouseholdStock,
} from "./simulation";
import type {
  AreaCountry,
  AreaLookupResult,
  BuddyRoleId,
  CitationLink,
  DeckCardId,
  DisasterScenarioId,
  HouseholdPlanRecord,
  HouseholdProfile,
  HouseholdStock,
  Locale,
  PlanSyncStatus,
  RegionalTsunamiBand,
  StockDeficitId,
  SupplementalChecklistState,
  SupplementalItemId,
  SurvivalRank,
  WaterGuessPerPersonPerDay,
} from "./types";

export const DEFAULT_BUDDY_ROLE_ID: BuddyRoleId = "water_and_checkin";

export interface BuddyRolePreset {
  id: BuddyRoleId;
  label: Record<Locale, string>;
}

export const BUDDY_ROLE_PRESETS: readonly BuddyRolePreset[] = [
  {
    id: "water_and_checkin",
    label: {
      en: "Water-station run & safety check-in",
      ja: "給水拠点の往復・安否確認",
    },
  },
  {
    id: "shelter_meetup",
    label: {
      en: "Evacuation & shelter check-in together",
      ja: "避難所への同行・集合確認",
    },
  },
  {
    id: "child_and_senior_watch",
    label: {
      en: "Watch over children or elderly during errands",
      ja: "給水・確認時の子ども・高齢者の見守り",
    },
  },
  {
    id: "supply_sharing",
    label: {
      en: "Share spare water, batteries & warmth gear",
      ja: "予備の水・電池・防寒具の融通",
    },
  },
  {
    id: "info_relay",
    label: {
      en: "Share official municipal & relief updates",
      ja: "自治体・支援物資の公式情報共有",
    },
  },
] as const;

const BUDDY_ROLE_MAP: Record<BuddyRoleId, BuddyRolePreset> = Object.fromEntries(
  BUDDY_ROLE_PRESETS.map((preset) => [preset.id, preset]),
) as Record<BuddyRoleId, BuddyRolePreset>;

const VALID_DEFICIT_IDS: readonly StockDeficitId[] = [
  "water",
  "foodMeals",
  "toilets",
  "diapers",
  "power",
  "gasCans",
  "warmthLevel",
  "neighborLevel",
];

const VALID_SUPPLEMENTAL_IDS: readonly SupplementalItemId[] = [
  "water_bag",
  "hygiene_pack",
  "kairo",
  "radio",
  "cash",
];

const VALID_TSUNAMI_BANDS: readonly RegionalTsunamiBand[] = [
  "pacific_extreme",
  "pacific_major",
  "bay_inland",
  "distant_national",
  "cascadia_coast",
  "inland_fault",
];

const VALID_HEAT_LOSS_RISKS: readonly AreaLookupResult["heatLossRisk"][] = [
  "HIGH",
  "EXTREME",
  "MODERATE",
];

const VALID_RANKS: readonly SurvivalRank[] = ["S", "A", "B"];

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function clampInt(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function cleanLabel(value: unknown, maxLen = 120): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLen).trim();
}

function isValidScenarioId(val: unknown): val is DisasterScenarioId {
  return (
    typeof val === "string" &&
    (DISASTER_SCENARIO_IDS as readonly string[]).includes(val)
  );
}

function isValidRank(val: unknown): val is SurvivalRank {
  return (
    typeof val === "string" && (VALID_RANKS as readonly string[]).includes(val)
  );
}

export function isValidBuddyRoleId(val: unknown): val is BuddyRoleId {
  return typeof val === "string" && val in BUDDY_ROLE_MAP;
}

export function resolveBuddyRoleId(
  roleId: unknown,
  legacyRoleText?: unknown,
): BuddyRoleId {
  if (isValidBuddyRoleId(roleId)) {
    return roleId;
  }
  if (typeof legacyRoleText === "string") {
    const normalized = cleanLabel(legacyRoleText).toLowerCase();
    if (normalized) {
      const matched = BUDDY_ROLE_PRESETS.find(
        (preset) =>
          preset.label.en.toLowerCase() === normalized ||
          preset.label.ja.toLowerCase() === normalized,
      );
      if (matched) return matched.id;
    }
  }
  return DEFAULT_BUDDY_ROLE_ID;
}

export function getBuddyRoleLabel(roleId: BuddyRoleId, lang: Locale): string {
  const safeId = isValidBuddyRoleId(roleId) ? roleId : DEFAULT_BUDDY_ROLE_ID;
  return BUDDY_ROLE_MAP[safeId].label[lang];
}

export function localizeBuddyRoleDisplay(
  buddyRoleText: string,
  lang: Locale,
): string {
  const cleaned = cleanLabel(buddyRoleText);
  if (!cleaned) return getBuddyRoleLabel(DEFAULT_BUDDY_ROLE_ID, lang);
  const lower = cleaned.toLowerCase();
  const matched = BUDDY_ROLE_PRESETS.find(
    (preset) =>
      preset.label.en.toLowerCase() === lower ||
      preset.label.ja.toLowerCase() === lower,
  );
  if (matched) return matched.label[lang];
  return cleaned;
}

export function sanitizeHttpUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }
    parsed.username = "";
    parsed.password = "";
    const out = parsed.toString();
    return out.length <= 512 ? out : "";
  } catch {
    return "";
  }
}

export function sanitizeDeficitChecked(
  input: unknown,
): Partial<Record<StockDeficitId, boolean>> {
  const out: Partial<Record<StockDeficitId, boolean>> = {};
  if (!isRecord(input)) return out;
  for (const id of VALID_DEFICIT_IDS) {
    if (input[id] === true) {
      out[id] = true;
    }
  }
  return out;
}

export function sanitizeSupplementalChecked(
  input: unknown,
): SupplementalChecklistState {
  const out: SupplementalChecklistState = { ...DEFAULT_SUPPLEMENTAL_CHECKED };
  if (!isRecord(input)) return out;
  for (const id of VALID_SUPPLEMENTAL_IDS) {
    if (typeof input[id] === "boolean") {
      out[id] = input[id];
    }
  }
  return out;
}

export function sanitizeWaterGuess(input: unknown): WaterGuessPerPersonPerDay {
  if (input === 1 || input === 2 || input === 3) {
    return input;
  }
  return DEFAULT_WATER_GUESS;
}

function sanitizeCitations(input: unknown): CitationLink[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: CitationLink[] = [];
  for (const entry of input) {
    if (out.length >= 6) break;
    if (!isRecord(entry)) continue;
    const url = sanitizeHttpUrl(entry.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const title = cleanLabel(entry.title, 160);
    const titleEn = cleanLabel(entry.titleEn, 160);
    const titleJa = cleanLabel(entry.titleJa, 160);
    const cite: CitationLink = {
      title: title || titleEn || titleJa || url,
      url,
    };
    if (titleEn) cite.titleEn = titleEn;
    if (titleJa) cite.titleJa = titleJa;
    out.push(cite);
  }
  return out;
}

function sanitizeLocalizedPair(
  input: unknown,
  fallback: { en: string; ja: string },
): { en: string; ja: string } {
  if (!isRecord(input)) return { ...fallback };
  const en = cleanLabel(input.en, 120);
  const ja = cleanLabel(input.ja, 120);
  return {
    en: en || ja || fallback.en,
    ja: ja || en || fallback.ja,
  };
}

export function sanitizeAreaSnapshot(input: unknown): AreaLookupResult {
  const fallback = AREA_PRESETS[DEFAULT_PRESET_KEY];
  if (!isRecord(input)) return fallback;
  if (input.isEstimate === true) return fallback;

  const rawPostal = typeof input.postalArea === "string" ? input.postalArea : "";
  const rawQuery = typeof input.queryKey === "string" ? input.queryKey : rawPostal;
  const postalArea = sanitizeAreaInput(rawPostal).sanitized;
  const queryKey = sanitizeAreaInput(rawQuery).sanitized || postalArea;

  const hasLabelObject =
    isRecord(input.areaLabel) &&
    (Boolean(cleanLabel(input.areaLabel.en)) ||
      Boolean(cleanLabel(input.areaLabel.ja)));
  const hasShelterObject =
    isRecord(input.meetingShelter) &&
    (Boolean(cleanLabel(input.meetingShelter.en)) ||
      Boolean(cleanLabel(input.meetingShelter.ja)));

  if (!hasLabelObject || !hasShelterObject) {
    if (postalArea && AREA_PRESETS[postalArea]) {
      return AREA_PRESETS[postalArea];
    }
    return fallback;
  }

  const areaLabel = sanitizeLocalizedPair(input.areaLabel, fallback.areaLabel);
  if (
    areaLabel.en.includes("offline estimate") ||
    areaLabel.ja.includes("オフライン推定")
  ) {
    return fallback;
  }

  const meetingShelter = sanitizeLocalizedPair(
    input.meetingShelter,
    fallback.meetingShelter,
  );
  const waterStation = sanitizeLocalizedPair(
    input.waterStation,
    fallback.waterStation,
  );
  const winterLowC = clampInt(input.winterLowC, fallback.winterLowC, -40, 45);
  const walkMinutes = clampInt(input.walkMinutes, fallback.walkMinutes, 1, 120);
  const heatLossRisk =
    typeof input.heatLossRisk === "string" &&
    (VALID_HEAT_LOSS_RISKS as readonly string[]).includes(input.heatLossRisk)
      ? (input.heatLossRisk as AreaLookupResult["heatLossRisk"])
      : winterLowC <= 0
        ? "EXTREME"
        : winterLowC <= 5
          ? "HIGH"
          : "MODERATE";
  const sourceMode: AreaLookupResult["sourceMode"] =
    input.sourceMode === "agentcore" ? "agentcore" : "preset";
  const citations = sanitizeCitations(input.citations);

  const sanitized: AreaLookupResult = {
    queryKey: queryKey || fallback.queryKey,
    postalArea,
    areaLabel,
    meetingShelter,
    waterStation,
    winterLowC,
    walkMinutes,
    heatLossRisk,
    sourceMode,
    citations,
  };

  if (input.country === "JP" || input.country === "US") {
    sanitized.country = input.country as AreaCountry;
  }
  if (isValidScenarioId(input.defaultScenarioId)) {
    sanitized.defaultScenarioId = input.defaultScenarioId;
  }
  if (
    typeof input.tsunamiBand === "string" &&
    (VALID_TSUNAMI_BANDS as readonly string[]).includes(input.tsunamiBand)
  ) {
    sanitized.tsunamiBand = input.tsunamiBand as RegionalTsunamiBand;
  }
  if (isRecord(input.tsunamiSummary)) {
    const en = cleanLabel(input.tsunamiSummary.en, 120);
    const ja = cleanLabel(input.tsunamiSummary.ja, 120);
    if (en || ja) {
      sanitized.tsunamiSummary = { en: en || ja, ja: ja || en };
    }
  }

  return sanitized;
}

export interface SyncablePlanState {
  lang: Locale;
  area: AreaLookupResult;
  scenarioId: DisasterScenarioId;
  waterGuess: WaterGuessPerPersonPerDay;
  profile: HouseholdProfile;
  stock: HouseholdStock;
  deficitChecked: Partial<Record<StockDeficitId, boolean>>;
  supplementalChecked: SupplementalChecklistState;
  starterDeckIds: DeckCardId[];
  winningDeckIds: DeckCardId[];
  bestRank: SurvivalRank;
  buddyRoleId: BuddyRoleId;
  isShareEnabled: boolean;
}

export interface HouseholdPlanWritePayload {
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
  private_notes: "";
  buddy_role: string;
  buddy_role_id: BuddyRoleId;
  water_guess: WaterGuessPerPersonPerDay;
  household_profile: HouseholdProfile;
  household_stock: HouseholdStock;
  scenario_id: DisasterScenarioId;
  area_snapshot: AreaLookupResult;
  deficit_checked: Partial<Record<StockDeficitId, boolean>>;
  supplemental_checked: SupplementalChecklistState;
  is_share_enabled: boolean;
  updated_at: string;
}

export function buildHouseholdPlanPayload(
  input: SyncablePlanState,
): HouseholdPlanWritePayload {
  const safeArea = sanitizeAreaSnapshot(input.area);
  const safeProfile = normalizeHouseholdProfile(input.profile);
  const safeStock = normalizeHouseholdStock(input.stock);
  const safeWaterGuess = sanitizeWaterGuess(input.waterGuess);
  const safeDeficitChecked = sanitizeDeficitChecked(input.deficitChecked);
  const safeSupplementalChecked = sanitizeSupplementalChecked(
    input.supplementalChecked,
  );
  const safeScenarioId = getEffectiveScenarioId(
    safeArea,
    isValidScenarioId(input.scenarioId) ? input.scenarioId : undefined,
  );
  const safeBuddyRoleId = isValidBuddyRoleId(input.buddyRoleId)
    ? input.buddyRoleId
    : DEFAULT_BUDDY_ROLE_ID;
  const safeRank: SurvivalRank = isValidRank(input.bestRank)
    ? input.bestRank
    : "S";
  const primaryCitation = safeArea.citations[0];
  const sharedChecklist = getFridgeCardChecklist(
    safeProfile,
    safeStock,
    input.lang,
  ).map((item) => item.text);

  return {
    area_label: safeArea.areaLabel[input.lang],
    postal_area: safeArea.postalArea,
    meeting_shelter: safeArea.meetingShelter[input.lang],
    shelter_source_url: primaryCitation
      ? sanitizeHttpUrl(primaryCitation.url)
      : "",
    shelter_source_title: primaryCitation
      ? cleanLabel(getCitationLabel(primaryCitation, input.lang), 160)
      : "",
    water_station: safeArea.waterStation[input.lang],
    winter_low_c: safeArea.winterLowC,
    walk_minutes: safeArea.walkMinutes,
    starter_deck_ids: normalizeDeckIds(
      Array.isArray(input.starterDeckIds) ? input.starterDeckIds : [],
    ),
    winning_deck_ids: normalizeDeckIds(
      Array.isArray(input.winningDeckIds) ? input.winningDeckIds : [],
    ),
    shared_checklist: sharedChecklist,
    best_rank: safeRank,
    // Structurally Zero-PII: free-text private_notes is always empty on write.
    private_notes: "",
    buddy_role: getBuddyRoleLabel(safeBuddyRoleId, input.lang),
    buddy_role_id: safeBuddyRoleId,
    water_guess: safeWaterGuess,
    household_profile: safeProfile,
    household_stock: safeStock,
    scenario_id: safeScenarioId,
    area_snapshot: safeArea,
    deficit_checked: safeDeficitChecked,
    supplemental_checked: safeSupplementalChecked,
    is_share_enabled: Boolean(input.isShareEnabled),
    updated_at: new Date().toISOString(),
  };
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (isRecord(value)) {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      if (value[key] !== undefined) {
        sorted[key] = canonicalize(value[key]);
      }
    }
    return sorted;
  }
  return value;
}

export function computePlanSyncFingerprint(
  payload: HouseholdPlanWritePayload,
): string {
  const { updated_at: _omitUpdatedAt, ...comparable } = payload;
  void _omitUpdatedAt;
  return JSON.stringify(canonicalize(comparable));
}

export function hasUnsavedPlanChanges(params: {
  isSignedIn: boolean;
  syncStatus: PlanSyncStatus;
  hasSavedPlan: boolean;
  currentFingerprint: string;
  lastSyncedFingerprint: string | null;
}): boolean {
  if (!params.isSignedIn) return false;
  if (params.syncStatus === "loading") return false;
  if (params.syncStatus === "error") return true;
  if (!params.hasSavedPlan || params.lastSyncedFingerprint === null) {
    return true;
  }
  return params.currentFingerprint !== params.lastSyncedFingerprint;
}

export interface RestoredPlanState {
  waterGuess: WaterGuessPerPersonPerDay;
  profile: HouseholdProfile;
  stock: HouseholdStock;
  area: AreaLookupResult;
  scenarioId: DisasterScenarioId;
  deficitChecked: Partial<Record<StockDeficitId, boolean>>;
  supplementalChecked: SupplementalChecklistState;
  buddyRoleId: BuddyRoleId;
  starterDeckIds: DeckCardId[];
  winningDeckIds: DeckCardId[];
  bestRank: SurvivalRank;
}

function buildLegacyAreaFallback(record: HouseholdPlanRecord): AreaLookupResult {
  const postalArea = sanitizeAreaInput(record.postal_area ?? "").sanitized;
  if (postalArea && AREA_PRESETS[postalArea]) {
    return AREA_PRESETS[postalArea];
  }
  const areaLabel = cleanLabel(record.area_label, 120);
  const meetingShelter = cleanLabel(record.meeting_shelter, 120);
  if (!areaLabel || !meetingShelter) {
    return AREA_PRESETS[DEFAULT_PRESET_KEY];
  }
  const waterStation = cleanLabel(record.water_station, 120) || meetingShelter;
  const winterLowC = clampInt(record.winter_low_c, 1, -40, 45);
  const walkMinutes = clampInt(record.walk_minutes, 12, 1, 120);
  const sourceUrl = sanitizeHttpUrl(record.shelter_source_url);
  const sourceTitle = cleanLabel(record.shelter_source_title, 160);
  const citations: CitationLink[] = sourceUrl
    ? [{ title: sourceTitle || sourceUrl, url: sourceUrl }]
    : [];

  return {
    queryKey: postalArea || areaLabel,
    postalArea,
    areaLabel: { en: areaLabel, ja: areaLabel },
    meetingShelter: { en: meetingShelter, ja: meetingShelter },
    waterStation: { en: waterStation, ja: waterStation },
    winterLowC,
    walkMinutes,
    heatLossRisk:
      winterLowC <= 0 ? "EXTREME" : winterLowC <= 5 ? "HIGH" : "MODERATE",
    sourceMode: "preset",
    citations,
  };
}

export function restorePlanStateFromRecord(
  record: HouseholdPlanRecord,
): RestoredPlanState {
  const hasSnapshot =
    isRecord(record.area_snapshot) && Object.keys(record.area_snapshot).length > 0;
  const area = hasSnapshot
    ? sanitizeAreaSnapshot(record.area_snapshot)
    : buildLegacyAreaFallback(record);

  const profile = normalizeHouseholdProfile(
    isRecord(record.household_profile)
      ? (record.household_profile as Partial<HouseholdProfile>)
      : undefined,
  );
  const stock = normalizeHouseholdStock(
    isRecord(record.household_stock)
      ? (record.household_stock as Partial<HouseholdStock>)
      : undefined,
  );
  const scenarioId = getEffectiveScenarioId(
    area,
    isValidScenarioId(record.scenario_id) ? record.scenario_id : undefined,
  );

  return {
    waterGuess: sanitizeWaterGuess(record.water_guess),
    profile,
    stock,
    area,
    scenarioId,
    deficitChecked: sanitizeDeficitChecked(record.deficit_checked),
    supplementalChecked: sanitizeSupplementalChecked(record.supplemental_checked),
    buddyRoleId: resolveBuddyRoleId(record.buddy_role_id, record.buddy_role),
    starterDeckIds: normalizeDeckIds(
      Array.isArray(record.starter_deck_ids) ? record.starter_deck_ids : [],
    ),
    winningDeckIds: normalizeDeckIds(
      Array.isArray(record.winning_deck_ids) ? record.winning_deck_ids : [],
    ),
    bestRank: isValidRank(record.best_rank) ? record.best_rank : "S",
  };
}
