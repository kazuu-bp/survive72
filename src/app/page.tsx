"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Car,
  Check,
  ChevronDown,
  Droplets,
  ExternalLink,
  Home,
  Loader2,
  LogIn,
  MapPin,
  Play,
  Search,
  ShieldCheck,
  ThermometerSnowflake,
  Users,
} from "lucide-react";
import { CARD_ICONS } from "@/components/DeckIcon";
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
import { getCitationLabel } from "@/lib/i18n";
import { buildGoogleMapsSearchUrl } from "@/lib/mapsLink";
import { sanitizeAreaInput } from "@/lib/piiGuard";
import {
  DECK_CARDS,
  RECOMMENDED_DECK_IDS,
  STARTER_DECK_IDS,
} from "@/lib/simulation";
import type { AreaLookupResult, DeckCardId } from "@/lib/types";

function SetupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    lang,
    t,
    area,
    setArea,
    scenarioId,
    setScenarioId,
    currentDeckIds,
    setCurrentDeckIds,
    toggleDeckCard,
    user,
    openAuthModal,
  } = useSurvive72();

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
  const [backgroundRefreshing, setBackgroundRefreshing] = useState(false);
  const [piiStrippedNotice, setPiiStrippedNotice] = useState<string | null>(null);
  const [rateLimitedNotice, setRateLimitedNotice] = useState<
    "none" | "guest" | "user" | "global"
  >("none");
  const [rateLimitedNeedsPreset, setRateLimitedNeedsPreset] = useState(false);
  const [presetSelectNotice, setPresetSelectNotice] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const effectiveRateLimitNotice =
    rateLimitedNotice === "guest" && user ? "none" : rateLimitedNotice;
  const highlightPresets =
    presetSelectNotice ||
    (effectiveRateLimitNotice !== "none" && rateLimitedNeedsPreset);

  const lookupAbortRef = useRef<AbortController | null>(null);
  const lookupSeqRef = useRef(0);

  useEffect(() => {
    return () => {
      lookupAbortRef.current?.abort();
    };
  }, []);

  const liveSanitize = useMemo(() => sanitizeAreaInput(query), [query]);

  const highlightedFixes = useMemo<Set<DeckCardId>>(() => {
    const raw = searchParams.get("fix") ?? "";
    const valid = new Set<DeckCardId>(DECK_CARDS.map((c) => c.id));
    const parsed = raw
      .split(",")
      .map((s) => s.trim() as DeckCardId)
      .filter((id) => valid.has(id));
    return new Set(parsed);
  }, [searchParams]);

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

  function handleQuickStart() {
    lookupAbortRef.current?.abort();
    setCurrentDeckIds(STARTER_DECK_IDS);
    router.push("/play");
  }

  function handleStartChallenge() {
    lookupAbortRef.current?.abort();
    router.push("/play");
  }

  function handleApplyRecommended() {
    setCurrentDeckIds(RECOMMENDED_DECK_IDS);
  }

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

  return (
    <div className="space-y-5">
      {/* Compact Hero */}
      <section className="rounded-2xl border border-[var(--color-line)] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl">
              {t.setup.heroTitle}
            </h1>
          </div>
          <button
            type="button"
            id="quick-start-btn"
            onClick={handleQuickStart}
            className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0f766e] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#115e59] active:scale-[0.99]"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>{t.setup.quickStart}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* 1. Area & Local Shelters (Zero-PII) */}
      <section className="rounded-2xl border border-[var(--color-line)] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#111827]">
            <MapPin className="h-4 w-4 text-[#52525b]" aria-hidden="true" />
            <span>{t.setup.areaHeading}</span>
          </h2>
          <span
            id="area-source-badge"
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${
              area.sourceMode === "agentcore"
                ? "border-teal-200 bg-teal-50 text-teal-800"
                : "border-[var(--color-line)] bg-[#f4f4f1] text-[#52525b]"
            }`}
          >
            <span>
              {area.sourceMode === "agentcore"
                ? t.setup.sourceAgentCore
                : t.setup.sourcePreset}
            </span>
            {backgroundRefreshing && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium opacity-80">
                <Loader2 className="h-3 w-3 motion-safe:animate-spin" aria-hidden="true" />
                <span>· {t.setup.sourceRefreshing}</span>
              </span>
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
              value={query}
              onChange={(e) => {
                setQueryDraft({ base: area.postalArea, value: e.target.value });
                setLookupError(null);
                setPresetSelectNotice(false);
              }}
              placeholder={t.setup.areaPlaceholder}
              className="min-h-11 w-full rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-3.5 text-sm text-[#111827] placeholder:text-[#71717a] focus:border-[#111827] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            id="area-lookup-btn"
            disabled={lookingUp}
            className="flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#111827] bg-white px-4 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#111827] hover:text-white disabled:opacity-60"
          >
            {lookingUp ? (
              <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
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
            <ShieldCheck className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />
            <span>{t.setup.areaPrivacyCue}</span>
          </span>
        </div>

        {(liveSanitize.piiDetected || piiStrippedNotice) && (
          <div
            id="pii-guard-notice"
            role="status"
            className="mt-2.5 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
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

        {/* Compact Area Summary Grid */}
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
            <div className="relative mt-3.5" aria-busy={lookingUp}>
              <div
                id="area-summary"
                inert={lookingUp || undefined}
                className={`grid gap-3 rounded-xl border border-[var(--color-line)] bg-[#fafaf8] p-3 transition-[opacity,filter] duration-150 sm:grid-cols-3 ${
                  lookingUp
                    ? "pointer-events-none select-none opacity-45 grayscale"
                    : ""
                }`}
              >
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[#52525b]">
                  {t.setup.shelterLabel}
                </div>
                <div
                  title={area.meetingShelter[lang]}
                  className="break-words text-sm font-semibold leading-snug text-[#111827]"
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
                  <span className="min-w-0 break-words">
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
                    <ThermometerSnowflake className="h-4 w-4 text-[#52525b]" aria-hidden="true" />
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
              {lookingUp && (
                <div
                  id="area-loading-overlay"
                  role="status"
                  aria-live="polite"
                  className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-white/60 backdrop-blur-[1px]"
                >
                  <div className="flex items-center gap-2.5 rounded-full border border-[var(--color-line)] bg-white/95 px-4 py-2 text-xs font-semibold text-[#111827] shadow-sm">
                    <progress
                      aria-label={t.setup.areaSearchingOverlay}
                      className="loading-spinner"
                    />
                    <span>{t.setup.areaSearchingOverlay}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Official Disaster Scenario Selector & Regional Hazard Bar */}
        <div
          id="scenario-selector-box"
          aria-busy={lookingUp}
          inert={lookingUp || undefined}
          className={`mt-3 rounded-xl border border-[var(--color-line)] bg-[#fafaf8] p-3 transition-[opacity,filter] duration-150 ${
            lookingUp ? "pointer-events-none select-none opacity-45 grayscale" : ""
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-[#52525b]">
              {t.setup.scenarioLabel} ·{" "}
              {areaCountry === "JP" ? t.setup.regionJapan : t.setup.regionUs}
            </span>
            <span className="rounded-md border border-[var(--color-line)] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#3f3f46]">
              {isManualOverride
                ? t.setup.manualOverrideBadge
                : t.setup.autoMatchedBadge}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {allowedScenarioIds.map((id) => {
              const profile = DISASTER_SCENARIOS[id];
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
                  {profile.shortLabel[lang]}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="rounded-md border border-[var(--color-line)] bg-white px-2 py-0.5 font-mono font-semibold text-[#111827]">
              {activeScenario.magnitude} · {activeScenario.authority[lang]}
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
                {t.setup.officialFactsToggle} · {activeScenario.probabilityOrCycle[lang]}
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

        {/* Official Citations (Collapsed by default) */}
        <details className="mt-2.5 group">
          <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-xs font-medium text-[#52525b] hover:text-[#111827]">
            <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden="true" />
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

      {/* 2. Household Profile (Focused Scenario Baseline) */}
      <section className="rounded-2xl border border-[var(--color-line)] bg-white px-5 py-3.5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-[#111827]">
          <Users className="h-4 w-4 text-[#52525b]" aria-hidden="true" />
          <span>{t.setup.profileHeading}</span>
        </h2>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {[
            { icon: Home, text: t.setup.profileChips.housing },
            {
              icon: ThermometerSnowflake,
              text: `${t.setup.profileChips.season} ${area.winterLowC}°C`,
            },
            { icon: Users, text: t.setup.profileChips.adults },
            { icon: Users, text: t.setup.profileChips.child4 },
            { icon: Users, text: t.setup.profileChips.child1 },
            { icon: Car, text: t.setup.profileChips.car },
          ].map((chip) => {
            const Icon = chip.icon;
            return (
              <span
                key={chip.text}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-line)] bg-[#fafaf8] px-2.5 py-1.5 text-xs font-semibold text-[#111827]"
              >
                <Icon className="h-3.5 w-3.5 text-[#52525b]" aria-hidden="true" />
                <span>{chip.text}</span>
              </span>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-[#52525b]">{t.setup.profileFocusNote}</p>
      </section>

      {/* 3. Supply & Strategy Deck */}
      <section className="rounded-2xl border border-[var(--color-line)] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#111827]">
            {t.setup.deckHeading}
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              id="reset-starter-btn"
              onClick={() => setCurrentDeckIds(STARTER_DECK_IDS)}
              className="min-h-10 rounded-lg border border-[var(--color-line)] bg-[#fafaf8] px-3 text-xs font-semibold text-[#3f3f46] hover:bg-[#efeee9]"
            >
              {t.setup.resetStarter}
            </button>
            <button
              type="button"
              id="apply-recommended-btn"
              onClick={handleApplyRecommended}
              className="min-h-10 rounded-lg border border-[#111827] bg-white px-3 text-xs font-semibold text-[#111827] hover:bg-[#111827] hover:text-white"
            >
              {t.setup.applyRecommended}
            </button>
          </div>
        </div>

        {highlightedFixes.size > 0 && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>{t.setup.fixBannerTitle}</span>
          </div>
        )}

        <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
          {DECK_CARDS.map((card) => {
            const Icon = CARD_ICONS[card.id];
            const selected = currentDeckIds.includes(card.id);
            const isFixTarget = highlightedFixes.has(card.id) && !selected;

            return (
              <button
                key={card.id}
                type="button"
                id={`deck-card-${card.id}`}
                aria-pressed={selected}
                onClick={() => toggleDeckCard(card.id)}
                className={`flex min-h-[56px] items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all active:scale-[0.99] ${
                  selected
                    ? "border-[#111827] bg-[#111827] text-white"
                    : isFixTarget
                      ? "border-amber-400 bg-amber-50 text-[#111827]"
                      : "border-[var(--color-line)] bg-[#fafaf8] text-[#111827] hover:bg-[#efeee9]"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      selected
                        ? "bg-white/15 text-white"
                        : isFixTarget
                          ? "bg-amber-200/80 text-amber-900"
                          : "bg-white text-[#52525b]"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-semibold">
                      {card.title[lang]}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        selected
                          ? "bg-white/20 text-white"
                          : "bg-white text-[#52525b]"
                      }`}
                    >
                      {card.quantityBadge[lang]}
                    </span>
                    {isFixTarget && (
                      <span className="rounded bg-amber-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        {t.setup.missingHighlight}
                      </span>
                    )}
                  </div>
                </div>

                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                    selected
                      ? "border-white bg-white text-[#111827]"
                      : "border-[#d4d4cd] bg-white text-transparent"
                  }`}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-teal-200/80 bg-teal-50/40 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 truncate text-xs font-medium text-[#52525b]">
            {area.areaLabel[lang]}
          </div>
          <button
            type="button"
            id="start-challenge-btn"
            onClick={handleStartChallenge}
            className="flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0f766e] px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#115e59] active:scale-[0.99] sm:w-auto"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>{t.setup.startChallenge}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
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
