"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AREA_PRESETS, DEFAULT_PRESET_KEY } from "@/lib/areaPresets";
import {
  getBackendClient,
  isBackendConfigured,
  resetBackendClient,
} from "@/lib/backendClient";
import {
  DISASTER_SCENARIO_IDS,
  getEffectiveScenarioId,
  isScenarioAllowedForArea,
} from "@/lib/disasterScenarios";
import { DICT, type Dictionary } from "@/lib/i18n";
import {
  DEFAULT_BUDDY_ROLE_ID,
  buildHouseholdPlanPayload,
  computePlanSyncFingerprint,
  hasUnsavedPlanChanges,
  isValidBuddyRoleId,
  restorePlanStateFromRecord,
  type HouseholdPlanWritePayload,
  type SyncablePlanState,
} from "@/lib/planSync";
import {
  DEFAULT_HOUSEHOLD_PROFILE,
  DEFAULT_HOUSEHOLD_STOCK,
  DEFAULT_SUPPLEMENTAL_CHECKED,
  DEFAULT_WATER_GUESS,
  RECOMMENDED_DECK_IDS,
  applyDeficitFix,
  deriveDeckIdsFromStock,
  normalizeDeckIds,
  normalizeHouseholdProfile,
  normalizeHouseholdStock,
} from "@/lib/simulation";
import type {
  AreaLookupResult,
  BuddyRoleId,
  DeckCardId,
  DisasterScenarioId,
  HouseholdPlanRecord,
  HouseholdProfile,
  HouseholdStock,
  Locale,
  PlanSyncStatus,
  SimulationResult,
  StockDeficitId,
  SupplementalChecklistState,
  SupplementalItemId,
  SurvivalRank,
  WaterGuessPerPersonPerDay,
} from "@/lib/types";

export interface AuthUserSummary {
  id: string;
  email: string;
  name?: string;
}

interface PersistedSessionState {
  hasStarted: boolean;
  waterGuess: WaterGuessPerPersonPerDay;
  profile: HouseholdProfile;
  stock: HouseholdStock;
  deficitChecked: Partial<Record<StockDeficitId, boolean>>;
  supplementalChecked: SupplementalChecklistState;
  buddyRoleId?: BuddyRoleId;
  area: AreaLookupResult;
  scenarioId?: DisasterScenarioId;
  starterDeckIds: DeckCardId[];
  initialFailedRun: SimulationResult | null;
  winningRun: SimulationResult | null;
  lastRun: SimulationResult | null;
  guestSessionId: string;
}

interface PendingWriteJob {
  userId: string;
  payload: HouseholdPlanWritePayload;
  explicitShareEnabled?: boolean;
  resolvers: Array<(record: HouseholdPlanRecord | null) => void>;
}

const SESSION_KEY = "survive72_session_v3";
const LANG_KEY = "survive72_lang_v1";
const AUTO_SYNC_DEBOUNCE_MS = 800;

function isValidScenarioId(val: unknown): val is DisasterScenarioId {
  return (
    typeof val === "string" &&
    (DISASTER_SCENARIO_IDS as readonly string[]).includes(val)
  );
}

function isValidWaterGuess(val: unknown): val is WaterGuessPerPersonPerDay {
  return val === 1 || val === 2 || val === 3;
}

function createGuestSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `guest_${crypto.randomUUID().replace(/-/g, "")}`;
  }
  return `guest_${Date.now()}_${Math.random().toString(36).slice(2, 14)}`;
}

export interface DeleteAccountResult {
  ok: boolean;
  errorCode?: string;
  retryAfter?: number;
}

interface Survive72ContextValue {
  lang: Locale;
  setLang: (lang: Locale) => void;
  toggleLang: () => void;
  t: Dictionary;
  hasStarted: boolean;
  setHasStarted: (val: boolean) => void;
  waterGuess: WaterGuessPerPersonPerDay;
  setWaterGuess: (val: WaterGuessPerPersonPerDay) => void;
  profile: HouseholdProfile;
  updateProfile: (patch: Partial<HouseholdProfile>) => void;
  stock: HouseholdStock;
  updateStock: (patch: Partial<HouseholdStock>) => void;
  resetStock: () => void;
  applyStockFix: (id: StockDeficitId) => void;
  deficitChecked: Partial<Record<StockDeficitId, boolean>>;
  toggleDeficitChecked: (id: StockDeficitId) => void;
  supplementalChecked: SupplementalChecklistState;
  toggleSupplemental: (id: SupplementalItemId) => void;
  buddyRoleId: BuddyRoleId;
  setBuddyRoleId: (id: BuddyRoleId) => void;
  area: AreaLookupResult;
  setArea: (area: AreaLookupResult) => void;
  scenarioId: DisasterScenarioId;
  setScenarioId: (scenarioId: DisasterScenarioId) => void;
  starterDeckIds: DeckCardId[];
  currentDeckIds: DeckCardId[];
  initialFailedRun: SimulationResult | null;
  winningRun: SimulationResult | null;
  lastRun: SimulationResult | null;
  cloudBestRank: SurvivalRank | null;
  cloudWinningDeckIds: DeckCardId[];
  recordRunResult: (result: SimulationResult) => void;
  savedPlan: HouseholdPlanRecord | null;
  syncStatus: PlanSyncStatus;
  syncError: string | null;
  hasUnsavedChanges: boolean;
  savePlanNow: (options?: {
    enableShare?: boolean;
  }) => Promise<HouseholdPlanRecord | null>;
  guestSessionId: string;
  user: AuthUserSummary | null;
  authLoading: boolean;
  backendAvailable: boolean;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: (password: string) => Promise<DeleteAccountResult>;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  accountModalOpen: boolean;
  openAccountModal: () => void;
  closeAccountModal: () => void;
  accountDeletedNotice: boolean;
  dismissAccountDeletedNotice: () => void;
}

const Survive72Context = createContext<Survive72ContextValue | null>(null);

export function Survive72Provider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Locale>("en");
  const [hasStarted, setHasStartedState] = useState<boolean>(false);
  const [waterGuess, setWaterGuessState] =
    useState<WaterGuessPerPersonPerDay>(DEFAULT_WATER_GUESS);
  const [profile, setProfileState] = useState<HouseholdProfile>(
    DEFAULT_HOUSEHOLD_PROFILE,
  );
  const [stock, setStockState] = useState<HouseholdStock>(
    DEFAULT_HOUSEHOLD_STOCK,
  );
  const [deficitChecked, setDeficitCheckedState] = useState<
    Partial<Record<StockDeficitId, boolean>>
  >({});
  const [supplementalChecked, setSupplementalCheckedState] =
    useState<SupplementalChecklistState>(DEFAULT_SUPPLEMENTAL_CHECKED);
  const [buddyRoleId, setBuddyRoleIdState] = useState<BuddyRoleId>(
    DEFAULT_BUDDY_ROLE_ID,
  );
  const [area, setAreaState] = useState<AreaLookupResult>(
    AREA_PRESETS[DEFAULT_PRESET_KEY],
  );
  const [scenarioId, setScenarioIdState] = useState<DisasterScenarioId>(() =>
    getEffectiveScenarioId(AREA_PRESETS[DEFAULT_PRESET_KEY]),
  );
  const [starterDeckIds, setStarterDeckIds] = useState<DeckCardId[]>(() =>
    deriveDeckIdsFromStock(DEFAULT_HOUSEHOLD_PROFILE, DEFAULT_HOUSEHOLD_STOCK),
  );
  const [initialFailedRun, setInitialFailedRun] =
    useState<SimulationResult | null>(null);
  const [winningRun, setWinningRun] = useState<SimulationResult | null>(null);
  const [lastRun, setLastRun] = useState<SimulationResult | null>(null);
  const [cloudBestRank, setCloudBestRank] = useState<SurvivalRank | null>(null);
  const [cloudWinningDeckIds, setCloudWinningDeckIds] = useState<DeckCardId[]>(
    [],
  );
  const [savedPlan, setSavedPlan] = useState<HouseholdPlanRecord | null>(null);
  const [lastSyncedFingerprint, setLastSyncedFingerprint] = useState<
    string | null
  >(null);
  const [syncStatus, setSyncStatus] = useState<PlanSyncStatus>("idle");
  const [syncError, setSyncError] = useState<string | null>(null);
  const [guestSessionId, setGuestSessionId] = useState<string>(
    "guest_init_session_0000",
  );
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [accountModalOpen, setAccountModalOpen] = useState<boolean>(false);
  const [accountDeletedNotice, setAccountDeletedNotice] =
    useState<boolean>(false);
  const [hydrated, setHydrated] = useState<boolean>(false);

  const backendAvailable = isBackendConfigured();

  // Refs for race-free serial cloud sync (updated in effects, never during render)
  const loadedUserIdRef = useRef<string | null>(null);
  const cloudHydratedRef = useRef<boolean>(false);
  const savedPlanRef = useRef<HouseholdPlanRecord | null>(null);
  const lastSyncedFingerprintRef = useRef<string | null>(null);
  const activeUserIdRef = useRef<string | null>(null);
  const writeInFlightRef = useRef<boolean>(false);
  const queuedWriteRef = useRef<PendingWriteJob | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestPlanInputRef = useRef<SyncablePlanState | null>(null);
  const deletingAccountRef = useRef<boolean>(false);

  // Hydrate persisted language & session state asynchronously on mount
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const savedLang = window.localStorage.getItem(LANG_KEY);
        if (savedLang === "en" || savedLang === "ja") {
          setLangState(savedLang);
        }

        const raw = window.sessionStorage.getItem(SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedSessionState>;
          const isStaleEstimate =
            parsed.area?.isEstimate === true ||
            Boolean(parsed.area?.areaLabel?.en?.includes("offline estimate")) ||
            Boolean(parsed.area?.areaLabel?.ja?.includes("オフライン推定"));
          const hydratedArea =
            parsed.area?.areaLabel?.en && !isStaleEstimate
              ? parsed.area
              : AREA_PRESETS[DEFAULT_PRESET_KEY];
          if (parsed.area?.areaLabel?.en && !isStaleEstimate) {
            setAreaState(parsed.area);
          }
          setScenarioIdState(
            getEffectiveScenarioId(
              hydratedArea,
              isValidScenarioId(parsed.scenarioId)
                ? parsed.scenarioId
                : undefined,
            ),
          );
          if (typeof parsed.hasStarted === "boolean") {
            setHasStartedState(parsed.hasStarted);
          }
          if (isValidWaterGuess(parsed.waterGuess)) {
            setWaterGuessState(parsed.waterGuess);
          }
          if (parsed.profile) {
            setProfileState(normalizeHouseholdProfile(parsed.profile));
          }
          if (parsed.stock) {
            setStockState(normalizeHouseholdStock(parsed.stock));
          }
          if (parsed.deficitChecked && typeof parsed.deficitChecked === "object") {
            setDeficitCheckedState({ ...parsed.deficitChecked });
          }
          if (parsed.supplementalChecked) {
            setSupplementalCheckedState({
              ...DEFAULT_SUPPLEMENTAL_CHECKED,
              ...parsed.supplementalChecked,
            });
          }
          if (isValidBuddyRoleId(parsed.buddyRoleId)) {
            setBuddyRoleIdState(parsed.buddyRoleId);
          }
          if (Array.isArray(parsed.starterDeckIds)) {
            setStarterDeckIds(normalizeDeckIds(parsed.starterDeckIds));
          }
          if (parsed.initialFailedRun)
            setInitialFailedRun(parsed.initialFailedRun);
          if (parsed.winningRun) setWinningRun(parsed.winningRun);
          if (parsed.lastRun) setLastRun(parsed.lastRun);
          setGuestSessionId(parsed.guestSessionId || createGuestSessionId());
        } else {
          setGuestSessionId(createGuestSessionId());
        }
      } catch {
        setGuestSessionId(createGuestSessionId());
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const effectiveScenarioId = useMemo(
    () => getEffectiveScenarioId(area, scenarioId),
    [area, scenarioId],
  );

  const currentDeckIds = useMemo(
    () => deriveDeckIdsFromStock(profile, stock),
    [profile, stock],
  );

  const effectiveWinningDeckIds = useMemo(
    () =>
      normalizeDeckIds(
        winningRun?.deckIds ??
          (cloudWinningDeckIds.length > 0
            ? cloudWinningDeckIds
            : RECOMMENDED_DECK_IDS),
      ),
    [winningRun, cloudWinningDeckIds],
  );

  const effectiveBestRank: SurvivalRank =
    winningRun?.rank ?? cloudBestRank ?? "S";

  const currentPlanInput = useMemo<SyncablePlanState>(
    () => ({
      lang,
      area,
      scenarioId: effectiveScenarioId,
      waterGuess,
      profile,
      stock,
      deficitChecked,
      supplementalChecked,
      starterDeckIds,
      winningDeckIds: effectiveWinningDeckIds,
      bestRank: effectiveBestRank,
      buddyRoleId,
      isShareEnabled: savedPlan?.is_share_enabled ?? false,
    }),
    [
      lang,
      area,
      effectiveScenarioId,
      waterGuess,
      profile,
      stock,
      deficitChecked,
      supplementalChecked,
      starterDeckIds,
      effectiveWinningDeckIds,
      effectiveBestRank,
      buddyRoleId,
      savedPlan?.is_share_enabled,
    ],
  );

  const currentPlanFingerprint = useMemo(
    () => computePlanSyncFingerprint(buildHouseholdPlanPayload(currentPlanInput)),
    [currentPlanInput],
  );

  const hasUnsavedChanges = useMemo(
    () =>
      hasUnsavedPlanChanges({
        isSignedIn: Boolean(user),
        syncStatus,
        hasSavedPlan: Boolean(savedPlan),
        currentFingerprint: currentPlanFingerprint,
        lastSyncedFingerprint,
      }),
    [user, syncStatus, savedPlan, currentPlanFingerprint, lastSyncedFingerprint],
  );

  // Sync latest refs in effects (safe under react-hooks/refs)
  useEffect(() => {
    activeUserIdRef.current = user?.id ?? null;
  }, [user?.id]);

  useEffect(() => {
    latestPlanInputRef.current = currentPlanInput;
  }, [currentPlanInput]);

  // Sync language preference to <html lang> and localStorage
  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang, hydrated]);

  // Persist simulation/area state in sessionStorage (zero server PII)
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedSessionState = {
        hasStarted,
        waterGuess,
        profile,
        stock,
        deficitChecked,
        supplementalChecked,
        buddyRoleId,
        area,
        scenarioId: effectiveScenarioId,
        starterDeckIds,
        initialFailedRun,
        winningRun,
        lastRun,
        guestSessionId,
      };
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [
    hasStarted,
    waterGuess,
    profile,
    stock,
    deficitChecked,
    supplementalChecked,
    buddyRoleId,
    area,
    effectiveScenarioId,
    starterDeckIds,
    initialFailedRun,
    winningRun,
    lastRun,
    guestSessionId,
    hydrated,
  ]);

  // Cancel timers on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      if (queuedWriteRef.current) {
        const pending = queuedWriteRef.current;
        queuedWriteRef.current = null;
        for (const resolve of pending.resolvers) resolve(null);
      }
    };
  }, []);

  // Serial write queue using a while loop (no recursive useCallback)
  const flushQueuedWrites = useCallback(async () => {
    if (writeInFlightRef.current) return;
    writeInFlightRef.current = true;
    try {
      while (queuedWriteRef.current) {
        const job = queuedWriteRef.current;
        queuedWriteRef.current = null;

        if (activeUserIdRef.current !== job.userId || deletingAccountRef.current) {
          for (const resolve of job.resolvers) resolve(null);
          continue;
        }
        const client = getBackendClient();
        if (!client) {
          for (const resolve of job.resolvers) resolve(null);
          continue;
        }

        const effectiveShareEnabled =
          typeof job.explicitShareEnabled === "boolean"
            ? job.explicitShareEnabled
            : savedPlanRef.current?.is_share_enabled ??
              job.payload.is_share_enabled;

        const payloadToWrite: HouseholdPlanWritePayload = {
          ...job.payload,
          is_share_enabled: effectiveShareEnabled,
          updated_at: new Date().toISOString(),
        };
        const effectiveFingerprint = computePlanSyncFingerprint(payloadToWrite);

        setSyncStatus("saving");
        setSyncError(null);

        try {
          const existingId = savedPlanRef.current?.id;
          const res = existingId
            ? await client
                .from("household_plans")
                .update(payloadToWrite)
                .eq("id", existingId)
                .select()
                .single()
            : await client
                .from("household_plans")
                .insert(payloadToWrite)
                .select()
                .single();

          if (
            activeUserIdRef.current !== job.userId ||
            deletingAccountRef.current
          ) {
            for (const resolve of job.resolvers) resolve(null);
            continue;
          }

          if (res.error || !res.data) {
            setSyncStatus("error");
            setSyncError(res.error?.message ?? "Sync failed");
            for (const resolve of job.resolvers) resolve(null);
            continue;
          }

          const updated = res.data as HouseholdPlanRecord;
          savedPlanRef.current = updated;
          lastSyncedFingerprintRef.current = effectiveFingerprint;
          setSavedPlan(updated);
          setLastSyncedFingerprint(effectiveFingerprint);
          if (!queuedWriteRef.current) {
            setSyncStatus("saved");
          }
          for (const resolve of job.resolvers) resolve(updated);
        } catch (err) {
          if (activeUserIdRef.current === job.userId) {
            setSyncStatus("error");
            setSyncError(err instanceof Error ? err.message : "Sync failed");
          }
          for (const resolve of job.resolvers) resolve(null);
        }
      }
    } finally {
      writeInFlightRef.current = false;
    }
  }, []);

  const enqueueWrite = useCallback(
    (
      userId: string,
      payload: HouseholdPlanWritePayload,
      explicitShareEnabled?: boolean,
    ): Promise<HouseholdPlanRecord | null> => {
      return new Promise((resolve) => {
        const prev = queuedWriteRef.current;
        if (prev && prev.userId === userId) {
          queuedWriteRef.current = {
            userId,
            payload,
            explicitShareEnabled:
              typeof explicitShareEnabled === "boolean"
                ? explicitShareEnabled
                : prev.explicitShareEnabled,
            resolvers: [...prev.resolvers, resolve],
          };
        } else {
          if (prev) {
            for (const r of prev.resolvers) r(null);
          }
          queuedWriteRef.current = {
            userId,
            payload,
            explicitShareEnabled,
            resolvers: [resolve],
          };
        }
        void flushQueuedWrites();
      });
    },
    [flushQueuedWrites],
  );

  // Load latest cloud plan once per login (auto-restore existing row, or auto-insert initial row for new account)
  useEffect(() => {
    if (!hydrated) return;

    if (!user?.id) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      if (queuedWriteRef.current) {
        const pending = queuedWriteRef.current;
        queuedWriteRef.current = null;
        for (const resolve of pending.resolvers) resolve(null);
      }
      loadedUserIdRef.current = null;
      cloudHydratedRef.current = false;
      savedPlanRef.current = null;
      lastSyncedFingerprintRef.current = null;

      let cancelled = false;
      Promise.resolve().then(() => {
        if (cancelled) return;
        setSavedPlan(null);
        setLastSyncedFingerprint(null);
        setSyncStatus("idle");
        setSyncError(null);
        setCloudBestRank(null);
        setCloudWinningDeckIds([]);
        setAccountModalOpen(false);
      });
      return () => {
        cancelled = true;
      };
    }

    const userId = user.id;
    if (loadedUserIdRef.current === userId) return;

    const client = getBackendClient();
    if (!client) return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    loadedUserIdRef.current = userId;
    cloudHydratedRef.current = false;
    savedPlanRef.current = null;
    lastSyncedFingerprintRef.current = null;
    let cancelled = false;
    let completed = false;

    async function loadOrInitializeCloudPlan() {
      setSyncStatus("loading");
      setSyncError(null);
      setLastSyncedFingerprint(null);
      try {
        const { data, error } = await client!
          .from("household_plans")
          .select("*")
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (cancelled || activeUserIdRef.current !== userId) return;

        if (error) {
          // Keep cloudHydratedRef false so auto-save never overwrites unreadable cloud data
          completed = true;
          cloudHydratedRef.current = false;
          setSyncStatus("error");
          setSyncError(error.message ?? "Load failed");
          return;
        }

        if (data) {
          const record = data as HouseholdPlanRecord;
          const restored = restorePlanStateFromRecord(record);
          const restoredWinningDeckIds =
            restored.winningDeckIds.length > 0
              ? restored.winningDeckIds
              : RECOMMENDED_DECK_IDS;
          const activeLang = latestPlanInputRef.current?.lang ?? "en";
          const baselinePayload = buildHouseholdPlanPayload({
            lang: activeLang,
            area: restored.area,
            scenarioId: restored.scenarioId,
            waterGuess: restored.waterGuess,
            profile: restored.profile,
            stock: restored.stock,
            deficitChecked: restored.deficitChecked,
            supplementalChecked: restored.supplementalChecked,
            starterDeckIds: restored.starterDeckIds,
            winningDeckIds: restoredWinningDeckIds,
            bestRank: restored.bestRank,
            buddyRoleId: restored.buddyRoleId,
            isShareEnabled: Boolean(record.is_share_enabled),
          });
          const baselineFingerprint =
            computePlanSyncFingerprint(baselinePayload);

          savedPlanRef.current = record;
          lastSyncedFingerprintRef.current = baselineFingerprint;
          cloudHydratedRef.current = true;
          completed = true;

          setSavedPlan(record);
          setLastSyncedFingerprint(baselineFingerprint);
          setAreaState(restored.area);
          setScenarioIdState(restored.scenarioId);
          setWaterGuessState(restored.waterGuess);
          setProfileState(restored.profile);
          setStockState(restored.stock);
          setDeficitCheckedState(restored.deficitChecked);
          setSupplementalCheckedState(restored.supplementalChecked);
          setBuddyRoleIdState(restored.buddyRoleId);
          setStarterDeckIds(restored.starterDeckIds);
          setCloudWinningDeckIds(restored.winningDeckIds);
          setCloudBestRank(restored.bestRank);
          setWinningRun(null);
          setSyncStatus("saved");
          return;
        }

        // Brand-new account: create initial row from current browser state
        cloudHydratedRef.current = true;
        completed = true;
        const snapshotInput = latestPlanInputRef.current;
        if (!snapshotInput) {
          setSyncStatus("idle");
          return;
        }
        const initialPayload = buildHouseholdPlanPayload({
          ...snapshotInput,
          isShareEnabled: false,
        });
        await enqueueWrite(userId, initialPayload, false);
      } catch (err) {
        if (cancelled || activeUserIdRef.current !== userId) return;
        completed = true;
        cloudHydratedRef.current = false;
        setSyncStatus("error");
        setSyncError(err instanceof Error ? err.message : "Load failed");
      }
    }

    void loadOrInitializeCloudPlan();

    return () => {
      cancelled = true;
      if (!completed && loadedUserIdRef.current === userId) {
        loadedUserIdRef.current = null;
      }
    };
  }, [hydrated, user?.id, enqueueWrite]);

  // 800ms debounced auto-save when structured state changes after initial cloud load
  useEffect(() => {
    if (!hydrated || !user?.id) return;
    if (!cloudHydratedRef.current) return;
    if (deletingAccountRef.current) return;

    const payload = buildHouseholdPlanPayload({
      ...currentPlanInput,
      isShareEnabled:
        savedPlanRef.current?.is_share_enabled ??
        currentPlanInput.isShareEnabled,
    });
    const fingerprint = computePlanSyncFingerprint(payload);
    if (fingerprint === lastSyncedFingerprintRef.current) return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    const targetUserId = user.id;
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      if (activeUserIdRef.current !== targetUserId) return;
      if (!cloudHydratedRef.current) return;
      if (deletingAccountRef.current) return;
      void enqueueWrite(targetUserId, payload);
    }, AUTO_SYNC_DEBOUNCE_MS);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [hydrated, user?.id, currentPlanInput, enqueueWrite]);

  const savePlanNow = useCallback(
    async (options?: {
      enableShare?: boolean;
    }): Promise<HouseholdPlanRecord | null> => {
      const currentUserId = activeUserIdRef.current;
      if (!currentUserId) return null;

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }

      const client = getBackendClient();
      if (!client) return null;

      // If initial load failed, double-check whether a row exists before writing
      if (!cloudHydratedRef.current) {
        setSyncStatus("loading");
        setSyncError(null);
        try {
          const { data, error } = await client
            .from("household_plans")
            .select("*")
            .order("updated_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (error) {
            setSyncStatus("error");
            setSyncError(error.message ?? "Load failed");
            return null;
          }
          if (data) {
            const existing = data as HouseholdPlanRecord;
            savedPlanRef.current = existing;
            setSavedPlan(existing);
          }
          cloudHydratedRef.current = true;
        } catch (err) {
          setSyncStatus("error");
          setSyncError(err instanceof Error ? err.message : "Load failed");
          return null;
        }
      }

      const input = latestPlanInputRef.current;
      if (!input) return null;

      const nextShareEnabled =
        typeof options?.enableShare === "boolean"
          ? options.enableShare
          : savedPlanRef.current?.is_share_enabled ?? input.isShareEnabled;

      const payload = buildHouseholdPlanPayload({
        ...input,
        isShareEnabled: nextShareEnabled,
      });
      if (
        typeof options?.enableShare !== "boolean" &&
        savedPlanRef.current &&
        lastSyncedFingerprintRef.current === computePlanSyncFingerprint(payload)
      ) {
        setSyncStatus("saved");
        setSyncError(null);
        return savedPlanRef.current;
      }
      return enqueueWrite(currentUserId, payload, options?.enableShare);
    },
    [enqueueWrite],
  );

  const refreshSession = useCallback(async () => {
    const client = getBackendClient();
    if (!client) {
      setUser(null);
      setAuthLoading(false);
      return;
    }
    try {
      const { data } = await client.auth.getSession();
      const sessionUser = data?.session?.user;
      if (sessionUser?.id) {
        setAccountDeletedNotice(false);
        setUser({
          id: String(sessionUser.id),
          email: String(sessionUser.email ?? ""),
          name: sessionUser.name ? String(sessionUser.name) : undefined,
        });
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function initSession() {
      const client = getBackendClient();
      if (!client) {
        if (!cancelled) {
          setUser(null);
          setAuthLoading(false);
        }
        return;
      }
      try {
        const { data } = await client.auth.getSession();
        if (cancelled) return;
        const sessionUser = data?.session?.user;
        if (sessionUser?.id) {
          setUser({
            id: String(sessionUser.id),
            email: String(sessionUser.email ?? ""),
            name: sessionUser.name ? String(sessionUser.name) : undefined,
          });
        } else {
          setUser(null);
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    }
    void initSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const setLang = useCallback((next: Locale) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === "en" ? "ja" : "en"));
  }, []);

  const setHasStarted = useCallback((val: boolean) => {
    setHasStartedState(val);
  }, []);

  const setWaterGuess = useCallback((val: WaterGuessPerPersonPerDay) => {
    setWaterGuessState(val);
  }, []);

  const updateProfile = useCallback((patch: Partial<HouseholdProfile>) => {
    setProfileState((prev) => normalizeHouseholdProfile({ ...prev, ...patch }));
  }, []);

  const updateStock = useCallback((patch: Partial<HouseholdStock>) => {
    setStockState((prev) => normalizeHouseholdStock({ ...prev, ...patch }));
    const keysToClear: StockDeficitId[] = [];
    if ("waterLiters" in patch) keysToClear.push("water");
    if ("foodMeals" in patch) keysToClear.push("foodMeals");
    if ("toiletUses" in patch) keysToClear.push("toilets");
    if ("diapers" in patch) keysToClear.push("diapers");
    if ("batteryCap" in patch || "hasLight" in patch) keysToClear.push("power");
    if ("gasCans" in patch) keysToClear.push("gasCans");
    if ("warmthLevel" in patch) keysToClear.push("warmthLevel");
    if ("neighborLevel" in patch) keysToClear.push("neighborLevel");
    if (keysToClear.length > 0) {
      setDeficitCheckedState((prev) => {
        const hasAny = keysToClear.some((k) => prev[k]);
        if (!hasAny) return prev;
        const next = { ...prev };
        for (const k of keysToClear) {
          delete next[k];
        }
        return next;
      });
    }
  }, []);

  const resetStock = useCallback(() => {
    setWaterGuessState(DEFAULT_WATER_GUESS);
    setStockState(DEFAULT_HOUSEHOLD_STOCK);
    setDeficitCheckedState({});
  }, []);

  const applyStockFix = useCallback(
    (id: StockDeficitId) => {
      setStockState((prev) => applyDeficitFix(profile, prev, id));
    },
    [profile],
  );

  const toggleDeficitChecked = useCallback((id: StockDeficitId) => {
    setDeficitCheckedState((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  const toggleSupplemental = useCallback((id: SupplementalItemId) => {
    setSupplementalCheckedState((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  const setBuddyRoleId = useCallback((id: BuddyRoleId) => {
    setBuddyRoleIdState(
      isValidBuddyRoleId(id) ? id : DEFAULT_BUDDY_ROLE_ID,
    );
  }, []);

  const setArea = useCallback(
    (next: AreaLookupResult) => {
      setAreaState(next);
      setScenarioIdState((prev) =>
        next.queryKey === area.queryKey && isScenarioAllowedForArea(next, prev)
          ? prev
          : getEffectiveScenarioId(next),
      );
    },
    [area.queryKey],
  );

  const setScenarioId = useCallback(
    (next: DisasterScenarioId) => {
      if (isScenarioAllowedForArea(area, next)) {
        setScenarioIdState(next);
      }
    },
    [area],
  );

  const recordRunResult = useCallback((result: SimulationResult) => {
    setLastRun(result);
    if (!result.survived) {
      setInitialFailedRun((prev) => prev ?? result);
    } else {
      setWinningRun(result);
      if (result.rank) setCloudBestRank(result.rank);
      setCloudWinningDeckIds(normalizeDeckIds(result.deckIds));
    }
  }, []);

  const signOut = useCallback(async () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (queuedWriteRef.current) {
      const pending = queuedWriteRef.current;
      queuedWriteRef.current = null;
      for (const resolve of pending.resolvers) resolve(null);
    }
    const client = getBackendClient();
    if (client) {
      await client.auth.signOut().catch(() => {});
    }
    loadedUserIdRef.current = null;
    cloudHydratedRef.current = false;
    savedPlanRef.current = null;
    lastSyncedFingerprintRef.current = null;
    setSavedPlan(null);
    setLastSyncedFingerprint(null);
    setSyncStatus("idle");
    setSyncError(null);
    setCloudBestRank(null);
    setCloudWinningDeckIds([]);
    setAccountModalOpen(false);
    setUser(null);
  }, []);

  const deleteAccount = useCallback(
    async (password: string): Promise<DeleteAccountResult> => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      if (queuedWriteRef.current) {
        const pending = queuedWriteRef.current;
        queuedWriteRef.current = null;
        for (const resolve of pending.resolvers) resolve(null);
      }

      deletingAccountRef.current = true;
      let res: Response;
      try {
        res = await fetch("/api/account/delete", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ password }),
        });
      } catch {
        deletingAccountRef.current = false;
        return { ok: false, errorCode: "UNREACHABLE" };
      }

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          code?: unknown;
          retryAfter?: unknown;
        };
        deletingAccountRef.current = false;
        return {
          ok: false,
          errorCode:
            typeof body.code === "string" ? body.code : "DELETE_FAILED",
          retryAfter:
            typeof body.retryAfter === "number" ? body.retryAfter : undefined,
        };
      }

      const client = getBackendClient();
      if (client) {
        await client.auth.signOut().catch(() => {});
      }
      resetBackendClient();

      loadedUserIdRef.current = null;
      cloudHydratedRef.current = false;
      savedPlanRef.current = null;
      lastSyncedFingerprintRef.current = null;
      activeUserIdRef.current = null;

      try {
        window.sessionStorage.removeItem(SESSION_KEY);
      } catch {
        // ignore storage errors
      }

      const defaultArea = AREA_PRESETS[DEFAULT_PRESET_KEY];
      setSavedPlan(null);
      setLastSyncedFingerprint(null);
      setSyncStatus("idle");
      setSyncError(null);
      setCloudBestRank(null);
      setCloudWinningDeckIds([]);
      setUser(null);

      setWaterGuessState(DEFAULT_WATER_GUESS);
      setProfileState(DEFAULT_HOUSEHOLD_PROFILE);
      setStockState(DEFAULT_HOUSEHOLD_STOCK);
      setDeficitCheckedState({});
      setSupplementalCheckedState(DEFAULT_SUPPLEMENTAL_CHECKED);
      setBuddyRoleIdState(DEFAULT_BUDDY_ROLE_ID);
      setAreaState(defaultArea);
      setScenarioIdState(getEffectiveScenarioId(defaultArea));
      setStarterDeckIds(
        deriveDeckIdsFromStock(
          DEFAULT_HOUSEHOLD_PROFILE,
          DEFAULT_HOUSEHOLD_STOCK,
        ),
      );
      setInitialFailedRun(null);
      setWinningRun(null);
      setLastRun(null);
      setGuestSessionId(createGuestSessionId());

      setAccountModalOpen(false);
      setAccountDeletedNotice(true);
      deletingAccountRef.current = false;
      return { ok: true };
    },
    [],
  );

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);
  const openAccountModal = useCallback(() => setAccountModalOpen(true), []);
  const closeAccountModal = useCallback(() => setAccountModalOpen(false), []);
  const dismissAccountDeletedNotice = useCallback(
    () => setAccountDeletedNotice(false),
    [],
  );

  const value = useMemo<Survive72ContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t: DICT[lang],
      hasStarted,
      setHasStarted,
      waterGuess,
      setWaterGuess,
      profile,
      updateProfile,
      stock,
      updateStock,
      resetStock,
      applyStockFix,
      deficitChecked,
      toggleDeficitChecked,
      supplementalChecked,
      toggleSupplemental,
      buddyRoleId,
      setBuddyRoleId,
      area,
      setArea,
      scenarioId: effectiveScenarioId,
      setScenarioId,
      starterDeckIds,
      currentDeckIds,
      initialFailedRun,
      winningRun,
      lastRun,
      cloudBestRank,
      cloudWinningDeckIds,
      recordRunResult,
      savedPlan,
      syncStatus,
      syncError,
      hasUnsavedChanges,
      savePlanNow,
      guestSessionId,
      user,
      authLoading,
      backendAvailable,
      refreshSession,
      signOut,
      deleteAccount,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      accountModalOpen,
      openAccountModal,
      closeAccountModal,
      accountDeletedNotice,
      dismissAccountDeletedNotice,
    }),
    [
      lang,
      setLang,
      toggleLang,
      hasStarted,
      setHasStarted,
      waterGuess,
      setWaterGuess,
      profile,
      updateProfile,
      stock,
      updateStock,
      resetStock,
      applyStockFix,
      deficitChecked,
      toggleDeficitChecked,
      supplementalChecked,
      toggleSupplemental,
      buddyRoleId,
      setBuddyRoleId,
      area,
      setArea,
      effectiveScenarioId,
      setScenarioId,
      starterDeckIds,
      currentDeckIds,
      initialFailedRun,
      winningRun,
      lastRun,
      cloudBestRank,
      cloudWinningDeckIds,
      recordRunResult,
      savedPlan,
      syncStatus,
      syncError,
      hasUnsavedChanges,
      savePlanNow,
      guestSessionId,
      user,
      authLoading,
      backendAvailable,
      refreshSession,
      signOut,
      deleteAccount,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      accountModalOpen,
      openAccountModal,
      closeAccountModal,
      accountDeletedNotice,
      dismissAccountDeletedNotice,
    ],
  );

  return (
    <Survive72Context.Provider value={value}>
      {children}
    </Survive72Context.Provider>
  );
}

export function useSurvive72(): Survive72ContextValue {
  const ctx = useContext(Survive72Context);
  if (!ctx) {
    throw new Error("useSurvive72 must be used inside Survive72Provider");
  }
  return ctx;
}
