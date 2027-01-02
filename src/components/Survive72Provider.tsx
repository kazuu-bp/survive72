"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AREA_PRESETS, DEFAULT_PRESET_KEY } from "@/lib/areaPresets";
import { getBackendClient, isBackendConfigured } from "@/lib/backendClient";
import {
  DISASTER_SCENARIO_IDS,
  getEffectiveScenarioId,
  isScenarioAllowedForArea,
} from "@/lib/disasterScenarios";
import { DICT, type Dictionary } from "@/lib/i18n";
import {
  DEFAULT_HOUSEHOLD_PROFILE,
  DEFAULT_HOUSEHOLD_STOCK,
  DEFAULT_SUPPLEMENTAL_CHECKED,
  DEFAULT_WATER_GUESS,
  applyDeficitFix,
  deriveDeckIdsFromStock,
  normalizeDeckIds,
  normalizeHouseholdProfile,
  normalizeHouseholdStock,
} from "@/lib/simulation";
import type {
  AreaLookupResult,
  DeckCardId,
  DisasterScenarioId,
  HouseholdProfile,
  HouseholdStock,
  Locale,
  SimulationResult,
  StockDeficitId,
  SupplementalChecklistState,
  SupplementalItemId,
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
  area: AreaLookupResult;
  scenarioId?: DisasterScenarioId;
  starterDeckIds: DeckCardId[];
  initialFailedRun: SimulationResult | null;
  winningRun: SimulationResult | null;
  lastRun: SimulationResult | null;
  guestSessionId: string;
}

const SESSION_KEY = "survive72_session_v3";
const LANG_KEY = "survive72_lang_v1";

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
  area: AreaLookupResult;
  setArea: (area: AreaLookupResult) => void;
  scenarioId: DisasterScenarioId;
  setScenarioId: (scenarioId: DisasterScenarioId) => void;
  starterDeckIds: DeckCardId[];
  currentDeckIds: DeckCardId[];
  initialFailedRun: SimulationResult | null;
  winningRun: SimulationResult | null;
  lastRun: SimulationResult | null;
  recordRunResult: (result: SimulationResult) => void;
  guestSessionId: string;
  user: AuthUserSummary | null;
  authLoading: boolean;
  backendAvailable: boolean;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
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
  const [guestSessionId, setGuestSessionId] = useState<string>(
    "guest_init_session_0000",
  );
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState<boolean>(false);

  const backendAvailable = isBackendConfigured();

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
    area,
    effectiveScenarioId,
    starterDeckIds,
    initialFailedRun,
    winningRun,
    lastRun,
    guestSessionId,
    hydrated,
  ]);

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
    }
  }, []);

  const signOut = useCallback(async () => {
    const client = getBackendClient();
    if (client) {
      await client.auth.signOut().catch(() => {});
    }
    setUser(null);
  }, []);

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
      area,
      setArea,
      scenarioId: effectiveScenarioId,
      setScenarioId,
      starterDeckIds,
      currentDeckIds,
      initialFailedRun,
      winningRun,
      lastRun,
      recordRunResult,
      guestSessionId,
      user,
      authLoading,
      backendAvailable,
      refreshSession,
      signOut,
      authModalOpen,
      openAuthModal: () => setAuthModalOpen(true),
      closeAuthModal: () => setAuthModalOpen(false),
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
      area,
      setArea,
      effectiveScenarioId,
      setScenarioId,
      starterDeckIds,
      currentDeckIds,
      initialFailedRun,
      winningRun,
      lastRun,
      recordRunResult,
      guestSessionId,
      user,
      authLoading,
      backendAvailable,
      refreshSession,
      signOut,
      authModalOpen,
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
