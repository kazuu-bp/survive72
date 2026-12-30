"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  FastForward,
  Lock,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import { GAUGE_ICONS } from "@/components/DeckIcon";
import { useSurvive72 } from "@/components/Survive72Provider";
import { getBackendClient } from "@/lib/backendClient";
import { GAUGE_LABELS, interpolate } from "@/lib/i18n";
import {
  DECK_CARDS,
  DECK_CARD_MAP,
  GAUGE_KEYS,
  TURN_SCENARIOS,
  applyTurnChoice,
  createInitialState,
  getTurnScenario,
  isChoiceAvailable,
  previewTurnChoice,
  stateToResult,
} from "@/lib/simulation";
import {
  getTurnTimelineBeats,
  interpolateGauges,
  type TimelineBeat,
  type TimelineCategory,
} from "@/lib/timelineEvents";
import type {
  ChoiceId,
  GaugeKey,
  Gauges,
  SimulationState,
  TurnChoicePreview,
} from "@/lib/types";

function getGaugeVisual(value: number): {
  bar: string;
  text: string;
  iconBg: string;
  container: string;
} {
  if (value < 25) {
    return {
      bar: "bg-red-600",
      text: "text-red-700",
      iconBg: "bg-red-50 text-red-700",
      container: "border-red-200 bg-red-50/40",
    };
  }
  if (value < 50) {
    return {
      bar: "bg-amber-500",
      text: "text-amber-800",
      iconBg: "bg-amber-50 text-amber-800",
      container: "border-amber-200 bg-amber-50/30",
    };
  }
  return {
    bar: "bg-[#27272a]",
    text: "text-[#111827]",
    iconBg: "bg-[#f4f4f1] text-[#52525b]",
    container: "border-[var(--color-line)] bg-[#fafaf8]",
  };
}

function getForecastTileClass(
  afterVal: number,
  netDelta: number,
  rawDelta: number,
  failed: boolean,
): string {
  if (failed || afterVal === 0) {
    return "border-red-300 bg-red-50 text-red-800";
  }
  if (afterVal < 25) {
    return "border-red-200 bg-red-50/70 text-red-700";
  }
  if (afterVal < 50) {
    return "border-amber-200 bg-amber-50/70 text-amber-900";
  }
  if (netDelta >= 0 && rawDelta >= 0) {
    return "border-teal-200 bg-teal-50/70 text-teal-900";
  }
  return "border-[var(--color-line)] bg-[#fafaf8] text-[#111827]";
}

function SurvivalGaugeBar({
  current,
  after = null,
  rawDelta,
  size = "md",
}: {
  current: number;
  after?: number | null;
  rawDelta?: number;
  size?: "sm" | "md";
}) {
  const heightClass = size === "md" ? "h-3" : "h-2";
  const hasPreview = typeof after === "number";
  const isDrop = hasPreview && after < current;
  const isGain = hasPreview && after > current;
  const isMaintainedFull =
    hasPreview &&
    after === current &&
    typeof rawDelta === "number" &&
    rawDelta >= 0 &&
    current === 100;

  const lostBarClass =
    hasPreview && (after === 0 || after < 25)
      ? "bg-red-400"
      : hasPreview && (after < 50 || current - after >= 20)
        ? "bg-amber-400"
        : "bg-amber-300";

  const remainingBarClass = hasPreview
    ? getGaugeVisual(after).bar
    : getGaugeVisual(current).bar;

  return (
    <span
      aria-hidden="true"
      className={`relative block ${heightClass} w-full overflow-hidden rounded-full bg-zinc-200/90`}
    >
      {isDrop ? (
        <>
          <span
            className={`absolute inset-y-0 left-0 block rounded-full transition-all duration-200 ${lostBarClass}`}
            style={{ width: `${current}%` }}
          />
          <span
            className={`relative block h-full rounded-full transition-all duration-200 ${remainingBarClass} ${
              after > 0 ? "border-r border-white/80" : ""
            }`}
            style={{ width: `${after}%` }}
          />
        </>
      ) : isGain ? (
        <>
          <span
            className="absolute inset-y-0 left-0 block rounded-full bg-teal-400 transition-all duration-200"
            style={{ width: `${after}%` }}
          />
          <span
            className={`relative block h-full rounded-full ${getGaugeVisual(current).bar} ${
              current > 0 ? "border-r border-white/80" : ""
            }`}
            style={{ width: `${current}%` }}
          />
        </>
      ) : (
        <span
          className={`block h-full rounded-full transition-all duration-300 ${
            isMaintainedFull ? "bg-[#0f766e]" : getGaugeVisual(current).bar
          }`}
          style={{ width: `${current}%` }}
        />
      )}
      {size === "md" ? (
        <>
          <span className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-white/55" />
          <span className="pointer-events-none absolute inset-y-0 left-2/4 w-px bg-white/55" />
          <span className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-white/55" />
        </>
      ) : (
        <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/55" />
      )}
    </span>
  );
}

interface TurnTransitionState {
  turnIndex: number;
  choiceId: ChoiceId;
  startGauges: Gauges;
  nextState: SimulationState;
  beats: TimelineBeat[];
  beatIndex: number;
}

const CATEGORY_BADGE_CLASSES: Record<TimelineCategory, string> = {
  tsunami: "bg-red-600 text-white",
  quake: "bg-amber-600 text-white",
  infra: "bg-amber-100 text-amber-900",
  weather: "bg-sky-100 text-sky-900",
  home: "bg-zinc-200 text-zinc-900",
  relief: "bg-[#0f766e] text-white",
};

const CATEGORY_DOT_CLASSES: Record<TimelineCategory, string> = {
  tsunami: "bg-red-600",
  quake: "bg-amber-600",
  infra: "bg-amber-500",
  weather: "bg-sky-500",
  home: "bg-zinc-500",
  relief: "bg-[#0f766e]",
};

export default function PlayPage() {
  const router = useRouter();
  const {
    lang,
    t,
    area,
    currentDeckIds,
    recordRunResult,
    guestSessionId,
    user,
  } = useSurvive72();

  const [sim, setSim] = useState<SimulationState>(() =>
    createInitialState(currentDeckIds, area),
  );
  const [hoveredChoiceId, setHoveredChoiceId] = useState<ChoiceId | null>(null);
  const [transition, setTransition] = useState<TurnTransitionState | null>(
    null,
  );
  const [fastForward, setFastForward] = useState(false);
  const [eventLog, setEventLog] = useState<TimelineBeat[]>([]);
  const [runSaved, setRunSaved] = useState(false);
  const persistedRef = useRef(false);

  // Derive fresh state if deck or area changed before Turn 1 without setState-in-effect
  const activeSim =
    sim.steps.length === 0 && !sim.finished
      ? createInitialState(currentDeckIds, area)
      : sim;

  const persistRun = useCallback(
    async (finalState: SimulationState) => {
      if (persistedRef.current) return;
      persistedRef.current = true;
      const result = stateToResult(finalState);
      recordRunResult(result);

      const client = getBackendClient();
      if (!client) return;

      try {
        if (user) {
          const { error } = await client.from("simulation_runs").insert({
            is_guest: false,
            area_label: area.areaLabel.en,
            deck_ids: finalState.deckIds,
            survived: finalState.survived,
            rank: finalState.rank,
            failed_hour: finalState.failure?.failedHour ?? null,
            failed_gauge: finalState.failure?.failedGauge ?? null,
            final_gauges: finalState.gauges,
          });
          if (!error) setRunSaved(true);
        } else {
          const { error } = await client.from("simulation_runs").insert({
            is_guest: true,
            owner_id: null,
            guest_session_id: guestSessionId,
            area_label: area.areaLabel.en,
            deck_ids: finalState.deckIds,
            survived: finalState.survived,
            rank: finalState.rank,
            failed_hour: finalState.failure?.failedHour ?? null,
            failed_gauge: finalState.failure?.failedGauge ?? null,
            final_gauges: finalState.gauges,
          });
          if (!error) setRunSaved(true);
        }
      } catch {
        // Non-blocking: local simulation always succeeds even if offline
      }
    },
    [area.areaLabel.en, guestSessionId, recordRunResult, user],
  );

  const completeTransition = useCallback(
    (tr: TurnTransitionState) => {
      setEventLog((prev) => [...prev, ...tr.beats]);
      setSim(tr.nextState);
      setTransition(null);
      if (tr.nextState.finished) {
        void persistRun(tr.nextState);
      }
    },
    [persistRun],
  );

  useEffect(() => {
    if (!fastForward || !transition) return;
    const timer = window.setTimeout(() => {
      if (transition.beatIndex < transition.beats.length - 1) {
        setTransition((prev) =>
          prev ? { ...prev, beatIndex: prev.beatIndex + 1 } : null,
        );
      } else {
        completeTransition(transition);
      }
    }, 160);
    return () => window.clearTimeout(timer);
  }, [fastForward, transition, completeTransition]);

  function handleReset() {
    persistedRef.current = false;
    setRunSaved(false);
    setHoveredChoiceId(null);
    setTransition(null);
    setEventLog([]);
    setSim(createInitialState(currentDeckIds, area));
  }

  function handleChoose(choiceId: ChoiceId) {
    if (activeSim.finished || transition) return;
    setHoveredChoiceId(null);
    const next = applyTurnChoice(activeSim, choiceId);
    const beats = getTurnTimelineBeats(activeSim.turnIndex);
    if (beats.length === 0) {
      setSim(next);
      if (next.finished) {
        void persistRun(next);
      }
      return;
    }
    setTransition({
      turnIndex: activeSim.turnIndex,
      choiceId,
      startGauges: activeSim.gauges,
      nextState: next,
      beats,
      beatIndex: 0,
    });
  }

  function handleAdvanceBeat() {
    if (!transition) return;
    if (transition.beatIndex < transition.beats.length - 1) {
      setTransition((prev) =>
        prev ? { ...prev, beatIndex: prev.beatIndex + 1 } : null,
      );
    } else {
      completeTransition(transition);
    }
  }

  function handleSkipBlock() {
    if (!transition) return;
    completeTransition(transition);
  }

  const scenario = getTurnScenario(activeSim.turnIndex);
  const turnCopy = scenario ? t.play.turn[scenario.index] : null;
  const labels = GAUGE_LABELS[lang];
  const interpVars = {
    shelter: area.meetingShelter[lang],
    water: area.waterStation[lang],
    temp: area.winterLowC,
    walk: area.walkMinutes,
  };

  const currentBeat = transition ? transition.beats[transition.beatIndex] : null;
  const displayHour = currentBeat ? currentBeat.hour : activeSim.hour;
  const displayGauges = transition
    ? interpolateGauges(
        transition.startGauges,
        transition.nextState.gauges,
        (transition.beatIndex + 1) / transition.beats.length,
      )
    : activeSim.gauges;

  const choicePreviews: Partial<Record<ChoiceId, TurnChoicePreview | null>> =
    !activeSim.finished && !transition && scenario
      ? Object.fromEntries(
          scenario.choices.map((c) => [
            c.id,
            previewTurnChoice(activeSim, c.id),
          ]),
        )
      : {};
  const hoveredPreview =
    !activeSim.finished && !transition && hoveredChoiceId && scenario
      ? choicePreviews[hoveredChoiceId]?.available
        ? (choicePreviews[hoveredChoiceId] ?? null)
        : null
      : null;

  // Pure derived display state (no setState in useEffect)
  const isGameStart =
    activeSim.steps.length === 0 && !activeSim.finished && !transition;

  const failedBannerText = activeSim.failure
    ? lang === "en"
      ? `${t.play.outcome.failedBadge} ${activeSim.failure.failedHour} · ${labels[activeSim.failure.failedGauge]}`
      : `${activeSim.failure.failedHour}${t.play.outcome.failedBadge} · ${labels[activeSim.failure.failedGauge]}`
    : "";

  const liveStatusMessage =
    transition && currentBeat
      ? fastForward
        ? ""
        : `${interpolate(t.play.hourAfterFormat, { hour: currentBeat.hour })}. ${interpolate(currentBeat.headline[lang], interpVars)}`
      : activeSim.finished
        ? activeSim.failure
          ? `${t.play.endedFailedBadge}. ${failedBannerText}`
          : `${t.play.endedVictoryBadge}. ${t.play.outcome.rankLabel} ${activeSim.rank}`
        : isGameStart
          ? `${t.play.startTitle}. ${turnCopy ? turnCopy.title : ""}`
          : `${t.play.turnLabel} ${activeSim.turnIndex + 1} / ${TURN_SCENARIOS.length}${
              scenario ? ` · ${t.play.phase[scenario.index]}` : ""
            }. ${turnCopy ? turnCopy.title : ""}`;

  return (
    <div className="space-y-3.5">
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {liveStatusMessage}
      </p>

      {/* Dark Mission HUD */}
      <section
        id="play-mission-hud"
        className="play-turn-enter rounded-2xl bg-[#111827] p-4 text-white sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            {activeSim.finished ? (
              activeSim.failure ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wide text-white">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.play.endedFailedBadge}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0f766e] px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wide text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.play.endedVictoryBadge}</span>
                </span>
              )
            ) : isGameStart ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wide text-[#111827]">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.play.startBadge}</span>
              </span>
            ) : null}

            <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
              {activeSim.finished
                ? activeSim.failure
                  ? failedBannerText
                  : `${t.play.outcome.survivedBadge} · ${t.play.outcome.rankLabel} ${activeSim.rank}`
                : isGameStart
                  ? t.play.startTitle
                  : scenario
                    ? t.play.phase[scenario.index]
                    : ""}
            </h1>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            <span
              id="hour-badge"
              className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-2 font-mono text-xs font-bold text-white tabular-nums"
            >
              {displayHour} / 72h
            </span>
            <button
              type="button"
              id="fast-forward-btn"
              aria-pressed={fastForward}
              onClick={() => setFastForward((prev) => !prev)}
              className={`flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                fastForward
                  ? "border-amber-300 bg-amber-400 text-[#111827] hover:bg-amber-300"
                  : "border-white/15 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.play.fastForwardLabel}</span>
            </button>
            <button
              type="button"
              id="reset-play-btn"
              onClick={handleReset}
              className="flex min-h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.play.resetBtn}</span>
            </button>
            <Link
              href="/"
              className="flex min-h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.play.editDeckBtn}</span>
            </Link>
          </div>
        </div>

        {/* 6-segment 72h progress bar & compact context tags */}
        <div className="mt-3.5 space-y-2 border-t border-white/10 pt-3">
          <div className="grid grid-cols-6 gap-1.5" aria-hidden="true">
            {TURN_SCENARIOS.map((turn, idx) => {
              const isFailed = Boolean(
                activeSim.failure && idx === activeSim.steps.length - 1,
              );
              const isCompleted = idx < activeSim.steps.length && !isFailed;
              const isCurrent = !activeSim.finished && idx === activeSim.turnIndex;
              if (transition && idx === transition.turnIndex) {
                const pct =
                  ((transition.beatIndex + 1) / transition.beats.length) * 100;
                return (
                  <div
                    key={turn.index}
                    className="h-1.5 overflow-hidden rounded-full bg-white/15"
                  >
                    <div
                      className="h-full rounded-full bg-amber-400 transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                );
              }
              const segClass = isFailed
                ? "bg-red-500"
                : isCompleted
                  ? "bg-teal-400"
                  : isCurrent
                    ? "bg-amber-400"
                    : "bg-white/15";
              return (
                <div
                  key={turn.index}
                  className={`h-1.5 rounded-full transition-colors ${segClass}`}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-zinc-300 tabular-nums">
            <div className="flex flex-wrap items-center gap-2">
              <span>{area.areaLabel[lang]}</span>
              <span aria-hidden="true">·</span>
              <span>{area.winterLowC}°C</span>
              <span aria-hidden="true">·</span>
              <span>
                {t.play.deckCountLabel} {activeSim.deckIds.length}/
                {DECK_CARDS.length}
              </span>
            </div>
            <span>
              {t.play.turnLabel}{" "}
              {Math.min(
                activeSim.turnIndex + (activeSim.finished ? 0 : 1),
                TURN_SCENARIOS.length,
              )}{" "}
              / {TURN_SCENARIOS.length}
            </span>
          </div>
        </div>
      </section>

      {/* 5 Survival Gauges (compact) */}
      <section className="rounded-2xl border border-[var(--color-line)] bg-white p-3.5 sm:p-4">
        <h2 className="sr-only">{t.play.gaugesHeading}</h2>
        {hoveredPreview && (
          <div className="mb-2 flex justify-end">
            <span
              id="gauge-preview-badge"
              className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                hoveredPreview.willFail
                  ? "bg-red-600 text-white"
                  : "bg-[#0f766e] text-white"
              }`}
            >
              {interpolate(t.play.previewBadge, {
                choice: hoveredPreview.choiceId,
              })}
              {hoveredPreview.willFail ? ` · ${t.play.previewFailSuffix}` : ""}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {GAUGE_KEYS.map((key: GaugeKey) => {
            const val = displayGauges[key];
            const Icon = GAUGE_ICONS[key];
            const visual = getGaugeVisual(val);
            const afterVal = hoveredPreview
              ? hoveredPreview.gaugesAfter[key]
              : null;
            const displayVal = afterVal ?? val;
            const previewVisual =
              afterVal !== null ? getGaugeVisual(afterVal) : visual;
            const activeContainer =
              afterVal !== null
                ? `${previewVisual.container} ${
                    afterVal === 0
                      ? "ring-1 ring-red-400"
                      : "ring-1 ring-[#0f766e]/35"
                  }`
                : visual.container;

            return (
              <div
                key={key}
                data-testid={`gauge-${key}`}
                data-value={val}
                data-preview-value={afterVal ?? ""}
                className={`rounded-xl border p-2.5 transition-colors ${activeContainer}`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                        afterVal !== null ? previewVisual.iconBg : visual.iconBg
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="truncate text-[11px] font-semibold text-[#111827]">
                      {labels[key]}
                    </span>
                  </div>
                  {displayVal < 25 && (
                    <AlertTriangle
                      className="h-3.5 w-3.5 shrink-0 text-red-600"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div
                  className="mt-2"
                  role="progressbar"
                  aria-label={labels[key]}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={displayVal}
                >
                  <SurvivalGaugeBar
                    current={val}
                    after={afterVal}
                    rawDelta={hoveredPreview?.rawDelta[key]}
                    size="md"
                  />
                  <span className="sr-only">
                    {afterVal !== null
                      ? `${labels[key]} ${val}% → ${afterVal}%`
                      : `${labels[key]} ${val}%`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Hourly Event Confirmation OR Active Event Card OR Outcome / Diagnosis */}
      {transition && currentBeat ? (
        <section
          id="timeline-event-card"
          className="rounded-2xl border-2 border-[#111827] bg-white p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#111827] px-2.5 py-0.5 font-mono text-xs font-bold text-white tabular-nums">
                {interpolate(t.play.hourAfterFormat, {
                  hour: currentBeat.hour,
                })}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold tracking-wide ${CATEGORY_BADGE_CLASSES[currentBeat.category]}`}
              >
                {t.play.timelineCategories[currentBeat.category]}
              </span>
            </div>
            <span className="font-mono text-[11px] font-semibold text-[#52525b] tabular-nums">
              {transition.beatIndex + 1}/{transition.beats.length}
            </span>
          </div>

          <div
            key={currentBeat.hour}
            className={`play-turn-enter mt-3 rounded-xl border p-4 ${
              currentBeat.category === "tsunami"
                ? "border-red-300 bg-red-50/70"
                : currentBeat.category === "quake"
                  ? "border-amber-300 bg-amber-50/60"
                  : currentBeat.category === "relief"
                    ? "border-teal-200 bg-teal-50/60"
                    : "border-[var(--color-line)] bg-[#fafaf8]"
            }`}
          >
            <h2 className="text-base font-bold text-[#111827] sm:text-lg">
              {interpolate(currentBeat.headline[lang], interpVars)}
            </h2>
          </div>

          {transition.beatIndex > 0 && (
            <ul className="mt-3 space-y-1.5 border-t border-[var(--color-line)] pt-2.5">
              {transition.beats
                .slice(0, transition.beatIndex)
                .reverse()
                .map((beat) => (
                  <li
                    key={beat.hour}
                    className="flex items-center gap-2 text-xs text-[#52525b]"
                  >
                    <span className="w-8 shrink-0 font-mono text-[11px] font-semibold tabular-nums">
                      {beat.hour}h
                    </span>
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 shrink-0 rounded-full ${CATEGORY_DOT_CLASSES[beat.category]}`}
                    />
                    <span className="truncate">
                      {interpolate(beat.headline[lang], interpVars)}
                    </span>
                  </li>
                ))}
            </ul>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              id="timeline-skip-btn"
              onClick={handleSkipBlock}
              className="flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-4 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#efeee9]"
            >
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.play.skipBlockBtn}</span>
            </button>

            <button
              type="button"
              id="timeline-next-btn"
              onClick={handleAdvanceBeat}
              className="flex min-h-11 items-center gap-2 rounded-xl bg-[#0f766e] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#115e59] active:scale-[0.99]"
            >
              <span>
                {transition.beatIndex < transition.beats.length - 1
                  ? interpolate(t.play.nextBeatBtn, {
                      hours:
                        transition.beats[transition.beatIndex + 1].hour -
                        currentBeat.hour,
                    })
                  : transition.nextState.finished
                    ? t.play.toResultBtn
                    : t.play.toNextTurnBtn}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : !activeSim.finished && scenario && turnCopy ? (
        <section
          key={activeSim.turnIndex}
          className="play-turn-enter rounded-2xl border-2 border-[#111827] bg-white p-4 shadow-sm sm:p-5"
        >
          <div className="font-mono text-[11px] font-semibold text-[#52525b] tabular-nums">
            {scenario.startHour}–{scenario.endHour}h ·{" "}
            {t.play.phase[scenario.index]}
          </div>
          <h2 className="mt-1 text-lg font-bold text-[#111827]">
            {turnCopy.title}
          </h2>
          <p className="mt-1 text-sm text-[#3f3f46]">
            {interpolate(turnCopy.prompt, interpVars)}
          </p>

          <div className="mt-3.5 space-y-2.5">
            {scenario.choices.map((choice) => {
              const available = isChoiceAvailable(choice, activeSim.deckIds);
              const labelKey =
                choice.id === "A"
                  ? turnCopy.choiceA
                  : choice.id === "B"
                    ? turnCopy.choiceB
                    : turnCopy.choiceC;
              const preview = choicePreviews[choice.id] ?? null;
              const reqCard = choice.requiredCard
                ? DECK_CARD_MAP[choice.requiredCard]
                : null;
              const willFail = Boolean(available && preview?.willFail);
              const showStatusRow =
                (!available && Boolean(reqCard)) ||
                (willFail && Boolean(preview?.primaryFailedGauge));

              return (
                <button
                  key={choice.id}
                  type="button"
                  id={`choice-${choice.id}`}
                  disabled={!available}
                  onClick={() => handleChoose(choice.id)}
                  onMouseEnter={() =>
                    available && setHoveredChoiceId(choice.id)
                  }
                  onMouseLeave={() =>
                    setHoveredChoiceId((prev) =>
                      prev === choice.id ? null : prev,
                    )
                  }
                  onFocus={() => available && setHoveredChoiceId(choice.id)}
                  onBlur={() =>
                    setHoveredChoiceId((prev) =>
                      prev === choice.id ? null : prev,
                    )
                  }
                  className={`flex min-h-[60px] w-full flex-col gap-2.5 rounded-xl border p-3.5 text-left transition-all ${
                    available
                      ? willFail
                        ? "border-red-200 bg-white shadow-[0_1px_2px_rgba(17,24,39,0.04)] hover:border-red-500 hover:bg-red-50/40 active:scale-[0.99]"
                        : "border-[#d4d4cd] bg-white shadow-[0_1px_2px_rgba(17,24,39,0.04)] hover:border-[#0f766e] hover:bg-teal-50/40 active:scale-[0.99]"
                      : "cursor-not-allowed border-dashed border-zinc-300 bg-zinc-50/70 opacity-65"
                  }`}
                >
                  <span className="flex w-full items-start justify-between gap-3">
                    <span className="flex items-start gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                          available
                            ? willFail
                              ? "bg-red-600 text-white"
                              : "bg-[#0f766e] text-white"
                            : "bg-zinc-200 text-zinc-500"
                        }`}
                      >
                        {available ? (
                          choice.id
                        ) : (
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <span className="block">
                        <span className="block text-sm font-semibold text-[#111827]">
                          {interpolate(labelKey, interpVars)}
                        </span>
                        {showStatusRow && (
                          <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#52525b]">
                            {!available && reqCard && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-900">
                                {t.play.requiresCard}: {reqCard.title[lang]}
                              </span>
                            )}
                            {willFail && preview?.primaryFailedGauge && (
                              <span className="inline-flex items-center gap-1 rounded bg-red-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                                <AlertTriangle
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                {interpolate(t.play.willFailBadge, {
                                  gauge: labels[preview.primaryFailedGauge],
                                })}
                              </span>
                            )}
                          </span>
                        )}
                      </span>
                    </span>
                    {available && (
                      <ChevronRight
                        className={`mt-1 hidden h-4 w-4 shrink-0 sm:block ${
                          willFail ? "text-red-600" : "text-[#0f766e]"
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </span>

                  {preview && (
                    <span
                      data-testid={`choice-${choice.id}-forecast`}
                      className="grid w-full grid-cols-2 gap-1.5 border-t border-[var(--color-line)]/80 pt-2.5 sm:grid-cols-5"
                    >
                      {GAUGE_KEYS.map((key: GaugeKey) => {
                        const Icon = GAUGE_ICONS[key];
                        const curVal = activeSim.gauges[key];
                        const afterVal = preview.gaugesAfter[key];
                        const netDelta = preview.netDelta[key];
                        const rawDelta = preview.rawDelta[key];
                        const isFailed = preview.failedGauges.includes(key);
                        const tileClass = getForecastTileClass(
                          afterVal,
                          netDelta,
                          rawDelta,
                          isFailed,
                        );

                        return (
                          <span
                            key={key}
                            data-testid={`choice-${choice.id}-gauge-${key}`}
                            data-current={curVal}
                            data-after={afterVal}
                            className={`block rounded-lg border px-2 py-1.5 ${tileClass}`}
                          >
                            <span className="flex items-center justify-between gap-1 text-[10px] font-semibold opacity-90">
                              <span className="flex min-w-0 items-center gap-1">
                                <Icon
                                  className="h-3 w-3 shrink-0"
                                  aria-hidden="true"
                                />
                                <span className="truncate">{labels[key]}</span>
                              </span>
                              {isFailed && (
                                <AlertTriangle
                                  className="h-3 w-3 shrink-0 text-red-600"
                                  aria-hidden="true"
                                />
                              )}
                            </span>
                            <span className="mt-1.5 block">
                              <SurvivalGaugeBar
                                current={curVal}
                                after={afterVal}
                                rawDelta={rawDelta}
                                size="sm"
                              />
                            </span>
                            <span className="sr-only">
                              {labels[key]} {curVal}% → {afterVal}%
                            </span>
                          </span>
                        );
                      })}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ) : activeSim.failure ? (
        <section
          id="outcome-failure-card"
          className="play-turn-enter rounded-2xl border border-red-200 bg-white p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1 font-mono text-xs font-bold text-white tabular-nums">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              {failedBannerText}
            </span>
            {runSaved && (
              <span className="font-mono text-[11px] text-[#52525b]">
                {t.play.outcome.savedRunNote}
              </span>
            )}
          </div>

          <p className="mt-3 text-sm font-medium text-[#111827]">
            <span className="font-bold">{t.play.outcome.rootCauseLabel}: </span>
            {t.play.outcome.cause[activeSim.failure.failedGauge]}
          </p>

          <div className="mt-3">
            <div className="text-xs font-semibold text-[#52525b]">
              {t.play.outcome.recommendedLabel}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {activeSim.failure.recommendedCards.map((id) => (
                <span
                  key={id}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"
                >
                  + {DECK_CARD_MAP[id].title[lang]}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              id="fix-and-retry-btn"
              onClick={() =>
                router.push(
                  `/?fix=${activeSim.failure!.recommendedCards.join(",")}`,
                )
              }
              className="flex min-h-12 items-center gap-2 rounded-xl bg-[#111827] px-5 text-sm font-semibold text-white hover:bg-[#1f2937]"
            >
              <span>{t.play.outcome.fixAndRetry}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-12 rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-4 text-sm font-semibold text-[#111827] hover:bg-[#efeee9]"
            >
              {t.play.outcome.retrySame}
            </button>
          </div>
        </section>
      ) : (
        <section
          id="outcome-victory-card"
          className="play-turn-enter rounded-2xl border border-teal-200 bg-white p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f766e] px-3 py-1 font-mono text-xs font-bold text-white">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t.play.outcome.survivedBadge}
              </span>
              <span
                id="victory-rank-badge"
                className="inline-flex items-center gap-1 rounded-lg border border-[#111827] bg-[#111827] px-3 py-1 font-mono text-xs font-bold text-white"
              >
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                {t.play.outcome.rankLabel} {activeSim.rank}
              </span>
            </div>
            {runSaved && (
              <span className="font-mono text-[11px] text-[#52525b]">
                {t.play.outcome.savedRunNote}
              </span>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/plan"
              id="open-plan-btn"
              className="flex min-h-12 items-center gap-2 rounded-xl bg-[#111827] px-5 text-sm font-semibold text-white hover:bg-[#1f2937]"
            >
              <span>{t.play.outcome.goToPlan}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-12 rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-4 text-sm font-semibold text-[#111827] hover:bg-[#efeee9]"
            >
              {t.play.outcome.retrySame}
            </button>
          </div>
        </section>
      )}

      {/* Compact Turn Log + Collapsed Hourly Event Log */}
      {(activeSim.steps.length > 0 || eventLog.length > 0) && (
        <section className="rounded-2xl border border-[var(--color-line)] bg-white px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase text-[#52525b]">
              {t.play.turnHistory}
            </span>
            {activeSim.steps.map((step) => (
              <span
                key={step.turnIndex}
                className="rounded-md bg-[#f4f4f1] px-2 py-0.5 font-mono text-[11px] text-[#3f3f46] tabular-nums"
              >
                {step.hourReached}h:{step.choiceId}
              </span>
            ))}
          </div>
          {eventLog.length > 0 && (
            <details className="mt-2 border-t border-[var(--color-line)] pt-2">
              <summary className="cursor-pointer font-mono text-[11px] font-semibold text-[#52525b] hover:text-[#111827]">
                {t.play.turnHistory} ({eventLog.length})
              </summary>
              <ul className="mt-2 space-y-1.5">
                {eventLog
                  .slice()
                  .reverse()
                  .map((beat) => (
                    <li
                      key={`${beat.turnIndex}-${beat.hour}`}
                      className="flex items-center gap-2 text-xs text-[#3f3f46]"
                    >
                      <span className="w-8 shrink-0 font-mono text-[11px] font-semibold text-[#52525b] tabular-nums">
                        {beat.hour}h
                      </span>
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 shrink-0 rounded-full ${CATEGORY_DOT_CLASSES[beat.category]}`}
                      />
                      <span className="truncate">
                        {interpolate(beat.headline[lang], interpVars)}
                      </span>
                    </li>
                  ))}
              </ul>
            </details>
          )}
        </section>
      )}
    </div>
  );
}
