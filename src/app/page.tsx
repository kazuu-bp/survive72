"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  Droplets,
  ExternalLink,
  Loader2,
  LogIn,
  MapPin,
  Play,
  Search,
  ShieldCheck,
  ThermometerSnowflake,
} from "lucide-react";
import { useSurvive72 } from "@/components/Survive72Provider";
import {
  AREA_PRESETS,
  PRESET_QUICK_LIST,
  resolvePresetArea,
} from "@/lib/areaPresets";
import {
  DISASTER_SCENARIOS,
  getAllowedScenarioIdsForArea,
  getAreaCountry,
  getEffectiveScenarioId,
} from "@/lib/disasterScenarios";
import { getCitationLabel, interpolate } from "@/lib/i18n";
import { buildGoogleMapsSearchUrl } from "@/lib/mapsLink";
import { sanitizeAreaInput } from "@/lib/piiGuard";
import type {
  AreaLookupResult,
  BatteryCapacityLevel,
  NeighborHelpLevel,
  StockDeficitId,
  WarmthKitLevel,
  WaterGuessPerPersonPerDay,
} from "@/lib/types";

const VALID_DEFICIT_IDS = new Set<StockDeficitId>([
  "water",
  "foodMeals",
  "toilets",
  "diapers",
  "power",
  "gasCans",
  "warmthLevel",
  "neighborLevel",
]);

function SetupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    lang,
    t,
    hasStarted,
    setHasStarted,
    waterGuess,
    setWaterGuess,
    profile,
    updateProfile,
    stock,
    updateStock,
    resetStock,
    area,
    setArea,
    scenarioId,
    setScenarioId,
    user,
    openAuthModal,
  } = useSurvive72();

  const highlightedFixes = useMemo<Set<StockDeficitId>>(() => {
    const raw = searchParams.get("fix") ?? "";
    const parsed = raw
      .split(",")
      .map((s) => s.trim() as StockDeficitId)
      .filter((id) => VALID_DEFICIT_IDS.has(id));
    return new Set(parsed);
  }, [searchParams]);

  const showIntro =
    !hasStarted &&
    highlightedFixes.size === 0 &&
    searchParams.get("step") !== "setup";

  const activeScenario = DISASTER_SCENARIOS[scenarioId];
  const areaCountry = getAreaCountry(area);
  const allowedScenarioIds = getAllowedScenarioIdsForArea(area);
  const autoScenarioId = getEffectiveScenarioId(area);
  const isManualOverride = scenarioId !== autoScenarioId;
  const hazardText =
    scenarioId === autoScenarioId && area.tsunamiSummary
      ? area.tsunamiSummary[lang]
      : activeScenario.hazardHighlight[lang];
  const isExtremeHazard =
    scenarioId === autoScenarioId &&
    (area.tsunamiBand === "pacific_extreme" ||
      area.tsunamiBand === "cascadia_coast");

  // Keep input synchronized with area.postalArea without setState-in-effect
  const [queryDraft, setQueryDraft] = useState<{
    base: string;
    value: string;
  } | null>(null);
  const query =
    queryDraft && queryDraft.base === area.postalArea
      ? queryDraft.value
      : area.postalArea;

  const [lookingUp, setLookingUp] = useState(false);
  const [searchingQuery, setSearchingQuery] = useState("");
  const [backgroundRefreshing, setBackgroundRefreshing] = useState(false);
  const [piiStrippedNotice, setPiiStrippedNotice] = useState<string | null>(null);
  const [rateLimitedNotice, setRateLimitedNotice] = useState<
    "none" | "guest" | "user" | "global"
  >("none");
  const [rateLimitedNeedsPreset, setRateLimitedNeedsPreset] = useState(false);
  const [presetSelectNotice, setPresetSelectNotice] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const effectiveRateLimitNotice =
    rateLimitedNotice === "guest" && user ? "none" : rateLimitedNotice;
  const highlightPresets =
    presetSelectNotice ||
    (effectiveRateLimitNotice !== "none" && rateLimitedNeedsPreset);

  const lookupAbortRef = useRef<AbortController | null>(null);
  const lookupSeqRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      lookupAbortRef.current?.abort();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  function showToast(msg: string) {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2400);
  }

  const liveSanitize = useMemo(() => sanitizeAreaInput(query), [query]);

  async function runAreaLookup(
    rawInput: string,
    opts?: { background?: boolean },
  ) {
    const background = Boolean(opts?.background);
    if (!background) {
      setLookupError(null);
      setRateLimitedNotice("none");
      setRateLimitedNeedsPreset(false);
      setPresetSelectNotice(false);
    }

    const check = sanitizeAreaInput(rawInput);

    if (!background) {
      if (check.piiDetected) {
        setPiiStrippedNotice(
          `${t.setup.areaPiiStripped} (${check.sanitized || "—"})`,
        );
        setQueryDraft({ base: area.postalArea, value: check.sanitized });
      } else {
        setPiiStrippedNotice(null);
      }
    }

    if (!check.sanitized) {
      if (!background) {
        setLookupError(t.setup.areaPrivacyCue);
      }
      return;
    }

    lookupAbortRef.current?.abort();
    const controller = new AbortController();
    lookupAbortRef.current = controller;
    const seq = ++lookupSeqRef.current;
    const timeoutMs = background ? 12_000 : 15_000;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    if (background) {
      setBackgroundRefreshing(true);
      setLookingUp(false);
    } else {
      setSearchingQuery(check.sanitized);
      setLookingUp(true);
      setBackgroundRefreshing(false);
    }

    try {
      const resp = await fetch("/api/area-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: check.sanitized }),
        signal: controller.signal,
      });
      if (seq !== lookupSeqRef.current) return;
      if (!resp.ok) {
        if (!background) {
          if (resp.status === 400) {
            setLookupError(t.setup.areaPrivacyCue);
          } else {
            const fallback = resolvePresetArea(check.sanitized);
            if (!fallback.isEstimate) {
              setArea(fallback);
              setQueryDraft(null);
            } else {
              setPresetSelectNotice(true);
            }
          }
        }
        return;
      }
      const data = (await resp.json()) as {
        area?: AreaLookupResult;
        rateLimited?: boolean;
        rateLimitReason?: string;
        needsPresetSelection?: boolean;
        piiDetected?: boolean;
        sanitizedQuery?: string;
      };
      if (seq !== lookupSeqRef.current) return;

      if (data.rateLimited) {
        if (!background) {
          const mode =
            data.rateLimitReason === "guest_daily_limit" ||
            data.rateLimitReason === "guest_ip_limit"
              ? "guest"
              : data.rateLimitReason === "user_daily_limit"
                ? "user"
                : "global";
          setRateLimitedNotice(mode);
          setRateLimitedNeedsPreset(
            Boolean(data.needsPresetSelection || !data.area),
          );
          if (data.area && !data.area.isEstimate) {
            setArea(data.area);
            setQueryDraft(null);
          }
        }
      } else if (
        data.needsPresetSelection ||
        !data.area ||
        data.area.isEstimate
      ) {
        if (!background) {
          setPresetSelectNotice(true);
        }
      } else if (!background || data.area.sourceMode === "agentcore") {
        setArea(data.area);
        setQueryDraft(null);
      }

      if (!background && data.piiDetected && !check.piiDetected) {
        setPiiStrippedNotice(
          `${t.setup.areaPiiStripped} (${data.sanitizedQuery ?? data.area?.postalArea ?? check.sanitized})`,
        );
      }
    } catch (err) {
      if (seq !== lookupSeqRef.current) return;
      const isAbort =
        err instanceof DOMException && err.name === "AbortError";
      if (!background && (!isAbort || timedOut)) {
        const fallback = resolvePresetArea(check.sanitized);
        if (!fallback.isEstimate) {
          setArea(fallback);
          setQueryDraft(null);
        } else {
          setPresetSelectNotice(true);
        }
      }
    } finally {
      window.clearTimeout(timer);
      if (seq === lookupSeqRef.current) {
        setLookingUp(false);
        setSearchingQuery("");
        setBackgroundRefreshing(false);
      }
    }
  }

  function handlePresetSelect(code: string) {
    const presetArea = AREA_PRESETS[code];
    if (!presetArea) {
      void runAreaLookup(code);
      return;
    }
    lookupAbortRef.current?.abort();
    setArea(presetArea);
    setQueryDraft(null);
    setLookupError(null);
    setPiiStrippedNotice(null);
    setRateLimitedNotice("none");
    setRateLimitedNeedsPreset(false);
    setPresetSelectNotice(false);
    void runAreaLookup(code, { background: true });
  }

  function handleIntroStart() {
    setHasStarted(true);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleStartChallenge() {
    lookupAbortRef.current?.abort();
    setHasStarted(true);
    router.push("/play");
  }

  function handleResetStock() {
    resetStock();
    showToast(t.setup.resetStockToast);
  }

  const totalPeople = profile.adults + profile.children;
  const infantActive = profile.hasInfant && profile.children > 0;

  const riskBadgeClass =
    area.heatLossRisk === "EXTREME"
      ? "bg-red-50 text-red-700 border-red-200"
      : area.heatLossRisk === "HIGH"
        ? "bg-amber-50 text-amber-800 border-amber-200"
        : "bg-[#f4f4f1] text-[#3f3f46] border-[var(--color-line)]";

  const riskText =
    area.heatLossRisk === "EXTREME"
      ? t.setup.riskExtreme
      : area.heatLossRisk === "HIGH"
        ? t.setup.riskHigh
        : t.setup.riskModerate;

  // ==================== INTRO SCREEN ====================
  if (showIntro) {
    return (
      <div id="view-intro" className="space-y-6 py-2">
        <section className="space-y-5 rounded-3xl border border-[var(--color-line)] bg-white p-6 text-center shadow-sm sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#f4f4f1] px-3 py-1 text-xs font-semibold text-[#3f3f46]">
            <span className="text-balance">{t.intro.scenarioBadge}</span>
          </div>

          <h1 className="text-balance text-2xl font-extrabold leading-tight tracking-tight text-[#111827] sm:text-4xl">
            {t.intro.titleLine1}
            <br className="hidden sm:inline" />
            <span className="text-[#0f766e]">{t.intro.titleHighlight}</span>
            {t.intro.titleLine2}
          </h1>

          <p className="text-pretty mx-auto max-w-2xl text-sm leading-relaxed text-[#52525b] sm:text-base">
            {t.intro.lead}
          </p>

          <div className="flex flex-col items-center gap-2.5 pt-2">
            <button
              type="button"
              id="intro-start-btn"
              onClick={handleIntroStart}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#111827] px-8 py-3.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#1f2937] active:scale-[0.99] sm:text-base"
            >
              <span>{t.intro.startBtn}</span>
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            </button>
            <p className="text-balance text-[11px] text-[#52525b]">
              {t.intro.privacyNote}
            </p>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-2.5 rounded-2xl border border-[var(--color-line)] bg-white p-5">
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-xs font-extrabold text-amber-900">
              72h
            </div>
            <h2 className="text-sm font-bold text-[#111827]">
              {t.intro.whyTitle}
            </h2>
            <p className="text-pretty text-xs leading-relaxed text-[#52525b]">
              {t.intro.whyBodyBefore}
              <strong className="text-[#111827]">{t.intro.whyStrong1}</strong>
              {t.intro.whyBodyMiddle}
              <strong className="text-[#111827]">{t.intro.whyStrong2}</strong>
              {t.intro.whyBodyBetween}
              <strong className="text-[#111827]">{t.intro.whyStrong3}</strong>
              {t.intro.whyBodyAfter}
            </p>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-[var(--color-line)] bg-white p-5">
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-sm font-extrabold text-sky-900">
              3
            </div>
            <h2 className="text-sm font-bold text-[#111827]">
              {t.intro.stepsTitle}
            </h2>
            <ol className="space-y-1.5 text-xs leading-relaxed text-[#52525b]">
              <li>
                <span className="font-bold text-[#111827]">
                  {t.intro.step1Title}
                </span>
                {t.intro.step1Desc}
              </li>
              <li>
                <span className="font-bold text-[#111827]">
                  {t.intro.step2Title}
                </span>
                {t.intro.step2Desc}
              </li>
              <li>
                <span className="font-bold text-[#111827]">
                  {t.intro.step3Title}
                </span>
                {t.intro.step3Desc}
              </li>
            </ol>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-[var(--color-line)] bg-white p-5">
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-teal-100 text-teal-900">
              <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-bold text-[#111827]">
              {t.intro.getTitle}
            </h2>
            <p className="text-pretty text-xs leading-relaxed text-[#52525b]">
              {t.intro.getBodyBefore}
              <strong className="text-[#111827]">{t.intro.getStrong1}</strong>
              {t.intro.getBodyMiddle}
              <strong className="text-[#111827]">{t.intro.getStrong2}</strong>
              {t.intro.getBodyAfter}
            </p>
          </div>
        </section>
      </div>
    );
  }

  // ==================== STEP 1: SETUP (Area + A / B / C) ====================
  const sc = t.setup.stockCards;
  const foodTitle =
    sc.foodMeals.titleBase +
    (infantActive ? sc.foodMeals.titleInfantSuffix : "") +
    (profile.hasMeds ? sc.foodMeals.titleMedsSuffix : "");

  type StockCardDef = {
    id: StockDeficitId;
    cat: string;
    title: string;
    sub: string;
    disabled?: boolean;
    colsClass: string;
    isPower?: boolean;
    currentVal: number;
    options: Array<{ val: number; label: string; onSelect: () => void }>;
  };

  const stockCards: StockCardDef[] = [
    {
      id: "water",
      cat: sc.water.cat,
      title: sc.water.title,
      sub: sc.water.sub,
      colsClass: "grid-cols-5",
      currentVal: stock.waterLiters,
      options: [0, 6, 12, 24, 36].map((v) => ({
        val: v,
        label: `${v}L`,
        onSelect: () => updateStock({ waterLiters: v }),
      })),
    },
    {
      id: "foodMeals",
      cat: sc.foodMeals.cat,
      title: foodTitle,
      sub: sc.foodMeals.sub,
      colsClass: "grid-cols-5",
      currentVal: stock.foodMeals,
      options: [0, 6, 12, 24, 36].map((v) => ({
        val: v,
        label: lang === "ja" ? `${v}食` : `${v}`,
        onSelect: () => updateStock({ foodMeals: v }),
      })),
    },
    {
      id: "toilets",
      cat: sc.toilets.cat,
      title: sc.toilets.title,
      sub: sc.toilets.sub,
      colsClass: "grid-cols-4",
      currentVal: stock.toiletUses,
      options: [0, 10, 30, 50].map((v) => ({
        val: v,
        label: v === 0 ? sc.toilets.noneLabel : `${v}${sc.toilets.unitSuffix}`,
        onSelect: () => updateStock({ toiletUses: v }),
      })),
    },
    {
      id: "diapers",
      cat: sc.diapers.cat,
      title: sc.diapers.title,
      sub: infantActive ? sc.diapers.subActive : sc.diapers.subDisabled,
      disabled: !infantActive,
      colsClass: "grid-cols-4",
      currentVal: stock.diapers,
      options: [0, 10, 25, 50].map((v) => ({
        val: v,
        label: `${v}${sc.diapers.unitSuffix}`,
        onSelect: () => updateStock({ diapers: v }),
      })),
    },
    {
      id: "power",
      cat: sc.power.cat,
      title: sc.power.title,
      sub: sc.power.sub,
      colsClass: "grid-cols-3",
      isPower: true,
      currentVal: stock.batteryCap,
      options: ([0, 1, 2] as BatteryCapacityLevel[]).map((v) => ({
        val: v,
        label:
          v === 0
            ? sc.power.capNone
            : v === 1
              ? sc.power.cap10k
              : sc.power.cap20k,
        onSelect: () => updateStock({ batteryCap: v }),
      })),
    },
    {
      id: "gasCans",
      cat: sc.gasCans.cat,
      title: sc.gasCans.title,
      sub: sc.gasCans.sub,
      colsClass: "grid-cols-4",
      currentVal: stock.gasCans,
      options: [0, 1, 3, 6].map((v) => ({
        val: v,
        label: v === 0 ? sc.gasCans.noneLabel : `${v}${sc.gasCans.unitSuffix}`,
        onSelect: () => updateStock({ gasCans: v }),
      })),
    },
    {
      id: "warmthLevel",
      cat: sc.warmthLevel.cat,
      title: sc.warmthLevel.title,
      sub: sc.warmthLevel.sub,
      colsClass: "grid-cols-4",
      currentVal: stock.warmthLevel,
      options: ([0, 1, 2, 3] as WarmthKitLevel[]).map((v) => ({
        val: v,
        label:
          v === 0
            ? sc.warmthLevel.opt0
            : v === 1
              ? sc.warmthLevel.opt1
              : v === 2
                ? sc.warmthLevel.opt2
                : sc.warmthLevel.opt3,
        onSelect: () => updateStock({ warmthLevel: v }),
      })),
    },
    {
      id: "neighborLevel",
      cat: sc.neighborLevel.cat,
      title: sc.neighborLevel.title,
      sub: sc.neighborLevel.sub,
      colsClass: "grid-cols-4",
      currentVal: stock.neighborLevel,
      options: ([0, 1, 2, 3] as NeighborHelpLevel[]).map((v) => ({
        val: v,
        label:
          v === 0
            ? sc.neighborLevel.opt0
            : v === 1
              ? sc.neighborLevel.opt1
              : v === 2
                ? sc.neighborLevel.opt2
                : sc.neighborLevel.opt3,
        onSelect: () => updateStock({ neighborLevel: v }),
      })),
    },
  ];

  const stockKeyMap: Record<StockDeficitId, string> = {
    water: "water",
    foodMeals: "foodMeals",
    toilets: "toiletUses",
    diapers: "diapers",
    power: "batteryCap",
    gasCans: "gasCans",
    warmthLevel: "warmthLevel",
    neighborLevel: "neighborLevel",
  };

  return (
    <div id="view-setup" className="space-y-5">
      {/* Screen-reader & page heading */}
      <h1 className="sr-only">{t.setup.heroTitle}</h1>

      {/* Area & Local Shelters (Zero-PII) */}
      <section className="rounded-2xl border border-[var(--color-line)] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#111827]">
            <MapPin className="h-4 w-4 text-[#52525b]" aria-hidden="true" />
            <span>{t.setup.areaHeading}</span>
          </h2>
          <span
            id="area-source-badge"
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${
              lookingUp
                ? "border-teal-300 bg-teal-50 text-teal-900"
                : area.sourceMode === "agentcore"
                  ? "border-teal-200 bg-teal-50 text-teal-800"
                  : "border-[var(--color-line)] bg-[#f4f4f1] text-[#52525b]"
            }`}
          >
            {lookingUp ? (
              <>
                <Loader2
                  className="h-3 w-3 motion-safe:animate-spin"
                  aria-hidden="true"
                />
                <span>{t.setup.areaLookingUp}</span>
              </>
            ) : (
              <>
                <span>
                  {area.sourceMode === "agentcore"
                    ? t.setup.sourceAgentCore
                    : t.setup.sourcePreset}
                </span>
                {backgroundRefreshing && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium opacity-80">
                    <Loader2
                      className="h-3 w-3 motion-safe:animate-spin"
                      aria-hidden="true"
                    />
                    <span>· {t.setup.sourceRefreshing}</span>
                  </span>
                )}
              </>
            )}
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runAreaLookup(query);
          }}
          className="mt-3 flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <label htmlFor="area-input" className="sr-only">
              {t.setup.areaPlaceholder}
            </label>
            <input
              id="area-input"
              type="text"
              disabled={lookingUp}
              value={query}
              onChange={(e) => {
                setQueryDraft({ base: area.postalArea, value: e.target.value });
                setLookupError(null);
                setPresetSelectNotice(false);
              }}
              placeholder={t.setup.areaPlaceholder}
              className="min-h-11 w-full rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-3.5 text-sm text-[#111827] placeholder:text-[#71717a] focus:border-[#111827] focus:outline-none disabled:cursor-wait disabled:bg-zinc-100 disabled:text-[#71717a]"
            />
          </div>
          <button
            type="submit"
            id="area-lookup-btn"
            disabled={lookingUp}
            className={`flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-4 text-sm font-semibold transition-colors disabled:cursor-wait ${
              lookingUp
                ? "border-[#111827] bg-[#111827] text-white"
                : "border-[#111827] bg-white text-[#111827] hover:bg-[#111827] hover:text-white"
            }`}
          >
            {lookingUp ? (
              <Loader2
                className="h-4 w-4 motion-safe:animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {lookingUp ? t.setup.areaLookingUp : t.setup.areaLookupBtn}
            </span>
          </button>
        </form>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div
            id="preset-area-group"
            className={`flex flex-wrap items-center gap-1.5 transition-colors ${
              highlightPresets
                ? "rounded-xl border border-amber-300 bg-amber-50/70 p-1.5 ring-2 ring-amber-200/80"
                : ""
            }`}
          >
            {PRESET_QUICK_LIST.map((preset) => (
              <button
                key={preset.code}
                type="button"
                id={`preset-btn-${preset.code}`}
                aria-pressed={area.queryKey === preset.code}
                onClick={() => handlePresetSelect(preset.code)}
                className={`min-h-9 rounded-lg border px-2.5 font-mono text-xs font-medium transition-colors ${
                  area.queryKey === preset.code
                    ? "border-[#111827] bg-[#111827] text-white"
                    : "border-[var(--color-line)] bg-[#fafaf8] text-[#3f3f46] hover:bg-[#efeee9]"
                }`}
              >
                {preset.label[lang]}
              </button>
            ))}
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-[#52525b]">
            <ShieldCheck
              className="h-3.5 w-3.5 text-[#0f766e]"
              aria-hidden="true"
            />
            <span>{t.setup.areaPrivacyCue}</span>
          </span>
        </div>

        {(liveSanitize.piiDetected || piiStrippedNotice) && (
          <div
            id="pii-guard-notice"
            role="status"
            className="mt-2.5 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900"
          >
            <AlertTriangle
              className="h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <span>
              {piiStrippedNotice ??
                `${t.setup.areaPiiStripped}: ${liveSanitize.sanitized || "—"}`}
            </span>
          </div>
        )}

        {presetSelectNotice && effectiveRateLimitNotice === "none" && (
          <div
            id="preset-select-notice"
            role="status"
            className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-950"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-bold">{t.setup.presetSelectTitle}</p>
              <p className="text-xs leading-relaxed text-amber-900">
                {t.setup.presetSelectBody}
              </p>
            </div>
          </div>
        )}

        {effectiveRateLimitNotice !== "none" && (
          <div
            id="rate-limit-notice"
            role="alert"
            className="mt-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-amber-950"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <p className="text-sm font-bold">{t.setup.rateLimitTitle}</p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-amber-900">
              {effectiveRateLimitNotice === "guest"
                ? t.setup.rateLimitGuestBody
                : effectiveRateLimitNotice === "user"
                  ? t.setup.rateLimitUserBody
                  : t.setup.rateLimitGlobalBody}
            </p>
            <p className="mt-1 text-xs font-medium text-amber-900">
              {t.setup.rateLimitPresetHint}
            </p>
            {effectiveRateLimitNotice === "guest" && (
              <button
                id="rate-limit-signin-btn"
                type="button"
                onClick={openAuthModal}
                className="mt-2.5 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#0f766e] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#115e59]"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.setup.rateLimitSignInBtn}</span>
              </button>
            )}
          </div>
        )}
        {lookupError && (
          <p className="mt-2 text-xs font-medium text-red-700">{lookupError}</p>
        )}

        {/* Compact Area Summary Grid + Disaster Scenario Selector (unified loading overlay) */}
        {(() => {
          const shelterMapUrl = buildGoogleMapsSearchUrl(
            area.meetingShelter[lang],
            area.areaLabel[lang],
          );
          const waterMapUrl = buildGoogleMapsSearchUrl(
            area.waterStation[lang],
            area.areaLabel[lang],
          );
          const walkDisplay =
            lang === "ja"
              ? `約${area.walkMinutes}${t.setup.walkMinLabel}`
              : `~${area.walkMinutes} ${t.setup.walkMinLabel}`;
          return (
            <div
              id="area-results-region"
              className="relative mt-3.5 space-y-3"
              aria-busy={lookingUp}
            >
              <div
                id="area-summary"
                inert={lookingUp || undefined}
                className={`grid gap-3 rounded-xl border border-[var(--color-line)] bg-[#fafaf8] p-3 transition-[opacity,filter] duration-150 sm:grid-cols-3 ${
                  lookingUp
                    ? "pointer-events-none select-none opacity-40 grayscale"
                    : ""
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#52525b]">
                    {t.setup.shelterLabel}
                  </div>
                  <div
                    title={area.meetingShelter[lang]}
                    className="text-balance break-words text-sm font-semibold leading-snug text-[#111827]"
                  >
                    {area.meetingShelter[lang]}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-mono text-[11px] text-[#52525b] tabular-nums">
                      {walkDisplay}
                    </span>
                    {shelterMapUrl && (
                      <a
                        id="shelter-map-link"
                        href={shelterMapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-[#0f766e] underline underline-offset-2 hover:text-[#115e59]"
                      >
                        <span>{t.openInMaps}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#52525b]">
                    {t.setup.waterLabel}
                  </div>
                  <div
                    title={area.waterStation[lang]}
                    className="flex items-start gap-1 break-words text-sm font-semibold leading-snug text-[#111827]"
                  >
                    <Droplets
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#52525b]"
                      aria-hidden="true"
                    />
                    <span className="text-balance min-w-0 break-words">
                      {area.waterStation[lang]}
                    </span>
                  </div>
                  <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span
                      title={area.areaLabel[lang]}
                      className="min-w-0 break-words text-[11px] text-[#52525b]"
                    >
                      {area.areaLabel[lang]}
                    </span>
                    {waterMapUrl && (
                      <a
                        id="water-map-link"
                        href={waterMapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-[#0f766e] underline underline-offset-2 hover:text-[#115e59]"
                      >
                        <span>{t.openInMaps}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-1">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#52525b]">
                    <span>{t.setup.winterLowLabel}</span>
                    <span>{t.setup.heatLossLabel}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1 font-mono text-base font-bold text-[#111827] tabular-nums">
                      <ThermometerSnowflake
                        className="h-4 w-4 text-[#52525b]"
                        aria-hidden="true"
                      />
                      {area.winterLowC}°C
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${riskBadgeClass}`}
                    >
                      {riskText}
                    </span>
                  </div>
                </div>
              </div>

              {/* Official Disaster Scenario Selector & Regional Hazard Bar */}
              <div
                id="scenario-selector-box"
                inert={lookingUp || undefined}
                className={`rounded-xl border border-[var(--color-line)] bg-[#fafaf8] p-3 transition-[opacity,filter] duration-150 ${
                  lookingUp
                    ? "pointer-events-none select-none opacity-40 grayscale"
                    : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[#52525b]">
                    {t.setup.scenarioLabel} ·{" "}
                    {areaCountry === "JP"
                      ? t.setup.regionJapan
                      : t.setup.regionUs}
                  </span>
                  <span className="rounded-md border border-[var(--color-line)] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#3f3f46]">
                    {isManualOverride
                      ? t.setup.manualOverrideBadge
                      : t.setup.autoMatchedBadge}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {allowedScenarioIds.map((id) => {
                    const profileItem = DISASTER_SCENARIOS[id];
                    const selected = scenarioId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        id={`scenario-btn-${id}`}
                        aria-pressed={selected}
                        onClick={() => setScenarioId(id)}
                        className={`min-h-9 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                          selected
                            ? "border-[#0f766e] bg-[#0f766e] text-white"
                            : "border-[var(--color-line)] bg-white text-[#3f3f46] hover:bg-[#efeee9]"
                        }`}
                      >
                        {profileItem.shortLabel[lang]}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="rounded-md border border-[var(--color-line)] bg-white px-2 py-0.5 font-mono font-semibold text-[#111827]">
                    {activeScenario.magnitude} ·{" "}
                    {activeScenario.authority[lang]}
                  </span>
                  <span className="rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 font-mono font-semibold text-teal-900">
                    {t.setup.targetDurationLabel}:{" "}
                    {activeScenario.selfSufficiencyBadge[lang]}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-semibold ${
                      isExtremeHazard
                        ? "border-red-200 bg-red-50 text-red-700"
                        : "border-amber-200 bg-amber-50 text-amber-900"
                    }`}
                  >
                    {hazardText}
                  </span>
                </div>

                <details id="scenario-facts-details" className="mt-2.5 group">
                  <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-xs font-medium text-[#52525b] hover:text-[#111827]">
                    <ChevronDown
                      className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                    <span>
                      {t.setup.officialFactsToggle} ·{" "}
                      {activeScenario.probabilityOrCycle[lang]}
                    </span>
                  </summary>
                  <div className="mt-2 space-y-2">
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {activeScenario.keyStats.map((stat) => (
                        <div
                          key={stat.label.en}
                          className="rounded-lg border border-[var(--color-line)] bg-white px-2.5 py-2"
                        >
                          <div className="text-[10px] font-semibold uppercase text-[#52525b]">
                            {stat.label[lang]}
                          </div>
                          <div className="mt-0.5 font-mono text-xs font-bold text-[#111827]">
                            {stat.value[lang]}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="font-semibold text-[#52525b]">
                        {t.setup.officialSourcesLabel}:
                      </span>
                      {activeScenario.officialCitations.map((cite) => (
                        <a
                          key={cite.url}
                          href={cite.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#0f766e] underline underline-offset-2 hover:text-[#115e59]"
                        >
                          <span>{getCitationLabel(cite, lang)}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  </div>
                </details>
              </div>

              {lookingUp && (
                <div
                  id="area-loading-overlay"
                  role="status"
                  aria-live="polite"
                  className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-zinc-200/75 p-4 backdrop-blur-[1.5px]"
                >
                  <div className="flex flex-col items-center gap-2 rounded-2xl border border-zinc-300 bg-white px-5 py-4 text-center shadow-md">
                    <progress
                      aria-label={t.setup.areaSearchingOverlay}
                      className="loading-spinner"
                    />
                    <span className="text-sm font-bold text-[#111827]">
                      {t.setup.areaSearchingOverlay}
                    </span>
                    {searchingQuery && (
                      <span className="text-xs text-[#52525b]">
                        {interpolate(t.setup.areaSearchingSubFormat, {
                          query: searchingQuery,
                        })}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Official Citations (Collapsed by default) */}
        <details className="mt-2.5 group">
          <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-xs font-medium text-[#52525b] hover:text-[#111827]">
            <ChevronDown
              className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
            <span>
              {t.setup.sourcesToggle} ({area.citations.length})
            </span>
          </summary>
          <ul className="mt-1.5 space-y-1 pl-5">
            {area.citations.map((cite) => (
              <li key={cite.url}>
                <a
                  href={cite.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0f766e] underline underline-offset-2 hover:text-[#115e59]"
                >
                  <span>{getCitationLabel(cite, lang)}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </details>
      </section>

      {/* Step A: Water Estimation (strictly independent of Step C water stock) */}
      <section
        id="step-a-water-guess"
        className="space-y-4 rounded-2xl border border-[var(--color-line)] bg-white p-5"
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-600 text-xs font-bold text-white">
              A
            </span>
            <h2 className="text-base font-bold text-[#111827]">
              {t.setup.stepATitle}
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#52525b]">{t.setup.stepASub}</p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {([1, 2, 3] as WaterGuessPerPersonPerDay[]).map((w) => {
            const selected = waterGuess === w;
            const sub =
              w === 1
                ? t.setup.waterSub1
                : w === 2
                  ? t.setup.waterSub2
                  : t.setup.waterSub3;
            return (
              <button
                key={w}
                type="button"
                id={`water-guess-${w}`}
                aria-pressed={selected}
                onClick={() => setWaterGuess(w)}
                className={`rounded-xl border-2 p-3 text-left transition-all sm:p-4 ${
                  selected
                    ? "border-sky-600 bg-sky-50/70 text-[#111827] shadow-sm"
                    : "border-[var(--color-line)] bg-white text-[#3f3f46] hover:border-zinc-300"
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <span className="text-lg font-extrabold sm:text-xl">
                    {w}L
                  </span>
                  <span className="text-[11px] font-medium text-[#52525b]">
                    {t.setup.waterPerDayUnit}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#52525b]">{sub}</p>
                <p className="mt-0.5 font-mono text-[11px] text-[#52525b] tabular-nums">
                  {interpolate(t.setup.waterTotalHintFormat, {
                    people: totalPeople,
                    total: totalPeople * w * 3,
                  })}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step B: Household Controls */}
      <section
        id="step-b-household"
        className="space-y-4 rounded-2xl border border-[var(--color-line)] bg-white p-5"
      >
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-600 text-xs font-bold text-white">
            B
          </span>
          <h2 className="text-base font-bold text-[#111827]">
            {t.setup.stepBTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center justify-between rounded-xl border border-[var(--color-line)] bg-[#fafaf8] p-3">
              <div>
                <div className="text-xs font-semibold text-[#3f3f46]">
                  {t.setup.adultsLabel}
                </div>
                <div className="text-[11px] text-[#52525b]">
                  {t.setup.adultsRange}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  id="btn-adults-minus"
                  aria-label={t.setup.adultsMinusAria}
                  disabled={profile.adults <= 1}
                  onClick={() => updateProfile({ adults: profile.adults - 1 })}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white font-bold text-[#3f3f46] hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  −
                </button>
                <span
                  id="val-adults"
                  className="w-5 text-center text-sm font-bold tabular-nums"
                >
                  {profile.adults}
                </span>
                <button
                  type="button"
                  id="btn-adults-plus"
                  aria-label={t.setup.adultsPlusAria}
                  disabled={profile.adults >= 4}
                  onClick={() => updateProfile({ adults: profile.adults + 1 })}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white font-bold text-[#3f3f46] hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--color-line)] bg-[#fafaf8] p-3">
              <div>
                <div className="text-xs font-semibold text-[#3f3f46]">
                  {t.setup.childrenLabel}
                </div>
                <div className="text-[11px] text-[#52525b]">
                  {t.setup.childrenRange}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  id="btn-children-minus"
                  aria-label={t.setup.childrenMinusAria}
                  disabled={profile.children <= 0}
                  onClick={() =>
                    updateProfile({ children: profile.children - 1 })
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white font-bold text-[#3f3f46] hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  −
                </button>
                <span
                  id="val-children"
                  className="w-5 text-center text-sm font-bold tabular-nums"
                >
                  {profile.children}
                </span>
                <button
                  type="button"
                  id="btn-children-plus"
                  aria-label={t.setup.childrenPlusAria}
                  disabled={profile.children >= 4}
                  onClick={() =>
                    updateProfile({ children: profile.children + 1 })
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-white font-bold text-[#3f3f46] hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                {
                  id: "toggle-hasInfant",
                  key: "hasInfant" as const,
                  label: t.setup.attrInfant,
                  active: infantActive,
                  disabled: profile.children === 0,
                },
                {
                  id: "toggle-hasMeds",
                  key: "hasMeds" as const,
                  label: t.setup.attrMeds,
                  active: profile.hasMeds,
                  disabled: false,
                },
                {
                  id: "toggle-hasCar",
                  key: "hasCar" as const,
                  label: t.setup.attrCar,
                  active: profile.hasCar,
                  disabled: false,
                },
              ] as const
            ).map((attr) => (
              <button
                key={attr.key}
                type="button"
                id={attr.id}
                disabled={attr.disabled}
                aria-pressed={attr.active}
                onClick={() =>
                  updateProfile({ [attr.key]: !profile[attr.key] })
                }
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                  attr.disabled
                    ? "cursor-not-allowed border-[var(--color-line)] bg-zinc-100 text-zinc-400"
                    : attr.active
                      ? "border-sky-600 bg-sky-50 text-sky-900"
                      : "border-[var(--color-line)] bg-white text-[#52525b] hover:border-zinc-300"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    attr.disabled
                      ? "bg-zinc-300"
                      : attr.active
                        ? "bg-sky-600"
                        : "bg-zinc-300"
                  }`}
                />
                <span>{attr.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Step C: Current Stock Selection (NO target hints shown, 8 items in 2x4 grid) */}
      <section
        id="step-c-stock"
        className="space-y-4 rounded-2xl border border-[var(--color-line)] bg-white p-5"
      >
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-600 text-xs font-bold text-white">
                C
              </span>
              <h2 className="text-base font-bold text-[#111827]">
                {t.setup.stepCTitle}
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#52525b]">{t.setup.stepCSub}</p>
          </div>
          <button
            type="button"
            id="reset-stock-btn"
            onClick={handleResetStock}
            className="self-start rounded-lg border border-[var(--color-line)] bg-[#fafaf8] px-3 py-1.5 text-xs font-medium text-[#52525b] hover:bg-[#efeee9] sm:self-auto"
          >
            {t.setup.resetStockBtn}
          </button>
        </div>

        {highlightedFixes.size > 0 && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
            <AlertTriangle
              className="h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <span>{t.setup.fixBannerTitle}</span>
          </div>
        )}

        <div
          id="deck-grid"
          className="grid grid-cols-1 gap-3.5 md:grid-cols-2"
        >
          {stockCards.map((card) => {
            const isHighlighted =
              highlightedFixes.has(card.id) && !card.disabled;
            const keyPrefix = stockKeyMap[card.id];
            return (
              <div
                key={card.id}
                id={`stock-card-${card.id}`}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors ${
                  card.disabled
                    ? "border-[var(--color-line)] bg-zinc-50/70 opacity-60"
                    : isHighlighted
                      ? "border-amber-400 bg-amber-50/40"
                      : "border-[var(--color-line)] bg-white"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#f4f4f1] px-2 py-0.5 text-[10px] font-bold text-[#52525b]">
                      {card.cat}
                    </span>
                    {isHighlighted && (
                      <span className="rounded bg-amber-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        {t.setup.missingHighlight}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-[#111827]">
                    {card.title}
                  </h3>
                  <p className="text-xs text-[#52525b]">{card.sub}</p>
                </div>

                <div className="space-y-2">
                  <div
                    className={`grid ${card.colsClass} gap-1 rounded-xl bg-[#f4f4f1] p-1`}
                  >
                    {card.options.map((opt) => {
                      const active =
                        card.currentVal === opt.val && !card.disabled;
                      return (
                        <button
                          key={opt.val}
                          type="button"
                          id={`stock-${keyPrefix}-${opt.val}`}
                          disabled={card.disabled}
                          aria-pressed={active}
                          onClick={opt.onSelect}
                          className={`min-h-9 rounded-lg px-1 py-1.5 text-[11px] font-bold leading-tight transition-all ${
                            active
                              ? "bg-[#111827] text-white shadow-sm"
                              : "text-[#52525b] hover:text-[#111827]"
                          } ${card.disabled ? "cursor-not-allowed" : ""}`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {card.isPower && (
                    <label
                      htmlFor="chk-has-light"
                      className={`flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-all ${
                        stock.hasLight
                          ? "border-sky-500 bg-sky-50 text-sky-950"
                          : "border-[var(--color-line)] bg-[#fafaf8] text-[#3f3f46] hover:bg-[#efeee9]"
                      }`}
                    >
                      <span className="text-[11px] font-bold">
                        {sc.power.lightLabel}
                      </span>
                      <input
                        type="checkbox"
                        id="chk-has-light"
                        checked={stock.hasLight}
                        onChange={(e) =>
                          updateStock({ hasLight: e.target.checked })
                        }
                        className="h-4 w-4 shrink-0 rounded border-zinc-300 text-sky-600 focus:ring-sky-500"
                      />
                    </label>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col items-stretch justify-between gap-3 border-t border-[var(--color-line)] pt-4 sm:flex-row sm:items-center">
          <p className="text-balance text-xs text-[#52525b]">
            {t.setup.startGameFooterNote}
          </p>
          <button
            type="button"
            id="start-challenge-btn"
            onClick={handleStartChallenge}
            className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0f766e] px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#115e59] active:scale-[0.99]"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>{t.setup.startChallenge}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed right-5 bottom-5 z-50 rounded-xl bg-[#111827] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default function SetupPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-[var(--color-line)] bg-white p-6 text-sm text-[#52525b]">
          Loading Survive72…
        </div>
      }
    >
      <SetupContent />
    </Suspense>
  );
}
