"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Droplets,
  FastForward,
  Flashlight,
  Lock,
  RotateCcw,
  ShieldAlert,
  SkipForward,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import { SurvivalGauges } from "@/components/SurvivalGauges";
import { useSurvive72 } from "@/components/Survive72Provider";
import { getBackendClient } from "@/lib/backendClient";
import {
  DISASTER_SCENARIOS,
  inferAreaDisasterProfile,
} from "@/lib/disasterScenarios";
import { GAUGE_LABELS, interpolate } from "@/lib/i18n";
import {
  TURN_SCENARIOS,
  applyTurnChoice,
  computeStockDeficits,
  createInitialState,
  getStockTargets,
  getTurnScenario,
  isChoiceAvailable,
  previewTurnChoice,
  stateToResult,
} from "@/lib/simulation";
import {
  AUTO_ADVANCE_BEAT_MS,
  getTurnTimelineBeats,
  interpolateGauges,
  type TimelineBeat,
  type TimelineCategory,
} from "@/lib/timelineEvents";
import type {
  ChoiceId,
  Gauges,
  SimulationState,
  StockDeficitItem,
  TurnChoicePreview,
} from "@/lib/types";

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
  shelter: "bg-indigo-100 text-indigo-900",
  relief: "bg-[#0f766e] text-white",
};

const CATEGORY_DOT_CLASSES: Record<TimelineCategory, string> = {
  tsunami: "bg-red-600",
  quake: "bg-amber-600",
  infra: "bg-amber-500",
  weather: "bg-sky-500",
  home: "bg-zinc-500",
  shelter: "bg-indigo-500",
  relief: "bg-[#0f766e]",
};

export default function PlayPage() {
  const router = useRouter();
  const {
    lang,
    t,
    setHasStarted,
    waterGuess,
    profile,
    stock,
    area,
    scenarioId,
    recordRunResult,
    guestSessionId,
    user,
  } = useSurvive72();

  const [sim, setSim] = useState<SimulationState>(() =>
    createInitialState(profile, stock, area, scenarioId),
  );
  const [hoveredChoiceId, setHoveredChoiceId] = useState<ChoiceId | null>(null);
  const [selectedChoiceByTurn, setSelectedChoiceByTurn] = useState<{
    turnIndex: number;
    choiceId: ChoiceId;
  } | null>(null);
  const [transition, setTransition] = useState<TurnTransitionState | null>(
    null,
  );
  const [fastForward, setFastForward] = useState(false);
  const [eventLog, setEventLog] = useState<TimelineBeat[]>([]);
  const [runSaved, setRunSaved] = useState(false);
  const persistedRef = useRef(false);

  // Derive fresh state if profile, stock, area, or scenario changed before Turn 1
  const activeSim =
    sim.steps.length === 0 && !sim.finished
      ? createInitialState(profile, stock, area, scenarioId)
      : sim;
  const activeScenario = DISASTER_SCENARIOS[activeSim.scenarioId];
  const areaDisasterProfile = inferAreaDisasterProfile(area);
  const targets = useMemo(
    () => getStockTargets(activeSim.profile),
    [activeSim.profile],
  );
  const deficits: StockDeficitItem[] = useMemo(
    () => computeStockDeficits(activeSim.profile, activeSim.stock),
    [activeSim.profile, activeSim.stock],
  );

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
    }, AUTO_ADVANCE_BEAT_MS);
    return () => window.clearTimeout(timer);
  }, [fastForward, transition, completeTransition]);

  function handleReset() {
    persistedRef.current = false;
    setRunSaved(false);
    setHoveredChoiceId(null);
    setSelectedChoiceByTurn(null);
    setTransition(null);
    setEventLog([]);
    setSim(createInitialState(profile, stock, area, scenarioId));
  }

  function handleChoose(choiceId: ChoiceId) {
    if (activeSim.finished || transition) return;
    setHoveredChoiceId(null);
    setSelectedChoiceByTurn(null);
    const next = applyTurnChoice(activeSim, choiceId);
    const beats = getTurnTimelineBeats(
      activeSim.turnIndex,
      activeSim.scenarioId,
      next.location,
    );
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

  const scenario = getTurnScenario(activeSim.turnIndex, activeSim.location);
  const turnCopy = scenario
    ? activeSim.location === "shelter" && t.play.shelterTurn[scenario.index]
      ? t.play.shelterTurn[scenario.index]
      : t.play.turn[scenario.index]
    : null;
  const displayLocation = transition
    ? transition.nextState.location
    : activeSim.location;
  const locationLabel =
    displayLocation === "shelter"
      ? t.play.locationShelter
      : t.play.locationHome;
  const phaseLabel = scenario
    ? activeSim.location === "shelter" && t.play.shelterPhase[scenario.index]
      ? t.play.shelterPhase[scenario.index]!
      : t.play.phase[scenario.index]
    : "";
  const labels = GAUGE_LABELS[lang];
  const interpVars = {
    shelter: area.meetingShelter[lang],
    water: area.waterStation[lang],
    temp: area.winterLowC,
    walk: area.walkMinutes,
    tsunamiWave:
      activeSim.scenarioId === "nankai_trough"
        ? areaDisasterProfile.tsunamiHeadline[lang]
        : activeScenario.hazardHighlight[lang],
  };

  const currentBeat = transition ? transition.beats[transition.beatIndex] : null;
  const displayHour = currentBeat ? currentBeat.hour : activeSim.hour;
  const displayWater = transition
    ? transition.nextState.remWaterLiters
    : activeSim.remWaterLiters;
  const displayToilets = transition
    ? transition.nextState.remToiletUses
    : activeSim.remToiletUses;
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

  const defaultChoiceId: ChoiceId | null = scenario
    ? (scenario.choices.find((c) => isChoiceAvailable(c, activeSim.stock))
        ?.id ??
      scenario.choices[0]?.id ??
      null)
    : null;
  const effectiveSelectedChoiceId: ChoiceId | null =
    !activeSim.finished && !transition && scenario
      ? selectedChoiceByTurn?.turnIndex === activeSim.turnIndex
        ? selectedChoiceByTurn.choiceId
        : defaultChoiceId
      : null;
  const activePreviewChoiceId: ChoiceId | null =
    !activeSim.finished && !transition && scenario
      ? (hoveredChoiceId ?? effectiveSelectedChoiceId)
      : null;
  const activePreview: TurnChoicePreview | null = activePreviewChoiceId
    ? (choicePreviews[activePreviewChoiceId] ?? null)
    : null;

  const activePreviewChoice =
    scenario && activePreviewChoiceId
      ? (scenario.choices.find((c) => c.id === activePreviewChoiceId) ?? null)
      : null;
  const previewReqLabel = activePreviewChoice?.requiredStock
    ? t.play.requiresStockLabels[activePreviewChoice.requiredStock.key]
    : null;
  const previewBadgeText = activePreview
    ? !activePreview.available && previewReqLabel
      ? `${interpolate(t.play.previewBadge, { choice: activePreview.choiceId })} · ${interpolate(
          t.play.previewLockedSuffix,
          { card: previewReqLabel },
        )}`
      : `${interpolate(t.play.previewBadge, { choice: activePreview.choiceId })}${
          activePreview.willFail ? ` · ${t.play.previewFailSuffix}` : ""
        }`
    : null;

  const selectedChoice =
    scenario && effectiveSelectedChoiceId
      ? (scenario.choices.find((c) => c.id === effectiveSelectedChoiceId) ??
        null)
      : null;
  const selectedPreview = effectiveSelectedChoiceId
    ? (choicePreviews[effectiveSelectedChoiceId] ?? null)
    : null;
  const selectedAvailable = Boolean(
    selectedChoice && isChoiceAvailable(selectedChoice, activeSim.stock),
  );
  const selectedReqLabel = selectedChoice?.requiredStock
    ? t.play.requiresStockLabels[selectedChoice.requiredStock.key]
    : null;

  const isGameStart =
    activeSim.steps.length === 0 && !activeSim.finished && !transition;
  const isNightTurn = scenario?.index === 1 || scenario?.index === 4;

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
              scenario ? ` · ${phaseLabel}` : ""
            }. ${turnCopy ? turnCopy.title : ""}`;

  function renderOutcomeDetails() {
    return (
      <div className="mt-4 space-y-3.5">
        {/* Water Guess (A) Reveal */}
        <div
          id="outcome-water-reveal"
          className="rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-950"
        >
          <span className="font-bold">{t.play.outcome.waterRevealPrefix}: </span>
          <span>
            {interpolate(t.play.outcome.waterRevealFormat, {
              guess: waterGuess,
              people: targets.people,
              total: targets.waterL,
            })}
          </span>
        </div>

        {/* Exact Deficits List */}
        {deficits.length > 0 ? (
          <div id="outcome-deficits-list" className="space-y-2">
            <h3 className="text-xs font-bold text-[#111827]">
              {interpolate(t.play.outcome.deficitsHeading, {
                count: deficits.length,
              })}
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {deficits.map((d) => (
                <div
                  key={d.id}
                  className="space-y-1 rounded-xl border border-amber-200 bg-amber-50/50 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-[#111827]">
                      {d.title[lang]}
                    </span>
                    <span className="shrink-0 text-[11px] text-[#52525b]">
                      {t.play.outcome.deficitCurrentLabel}: {d.current[lang]}
                    </span>
                  </div>
                  <div className="text-sm font-extrabold text-rose-700">
                    {d.plusText[lang]}
                  </div>
                  <div className="text-[11px] text-[#52525b]">
                    {t.play.outcome.deficitTargetLabel}: {d.target[lang]}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="rounded-xl border border-teal-200 bg-teal-50/60 px-3.5 py-2.5 text-xs font-medium text-teal-900">
            {t.play.outcome.allStockReadyNote}
          </p>
        )}

        {/* CO / Ventilation Safety Warning */}
        <div
          id="outcome-co-safety-note"
          className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
        >
          <span className="font-bold">{t.play.outcome.coSafetyLabel} </span>
          <span>{t.play.outcome.coSafetyBody}</span>
        </div>
      </div>
    );
  }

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
                    ? phaseLabel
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
            <span
              id="game-rem-water"
              className="inline-flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-500/15 px-2.5 py-2 font-mono text-xs font-bold text-sky-100 tabular-nums"
            >
              <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {t.play.remWaterLabel}: {displayWater}L
              </span>
            </span>
            <span
              id="game-rem-toilet"
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-2 font-mono text-xs font-bold text-emerald-100 tabular-nums"
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {t.play.remToiletLabel}: {displayToilets}
                {lang === "ja" ? "回" : ""}
              </span>
            </span>
            <button
              type="button"
              id="fast-forward-btn"
              aria-pressed={fastForward}
              title={t.play.fastForwardHint}
              aria-label={`${
                fastForward ? t.play.fastForwardOn : t.play.fastForwardOff
              } — ${t.play.fastForwardHint}`}
              onClick={() => setFastForward((prev) => !prev)}
              className={`flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                fastForward
                  ? "border-amber-300 bg-amber-400 text-[#111827] hover:bg-amber-300"
                  : "border-white/15 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {fastForward ? t.play.fastForwardOn : t.play.fastForwardOff}
              </span>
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
              href="/?step=setup"
              onClick={() => setHasStarted(true)}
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
              <span
                id="play-scenario-badge"
                className="rounded bg-white/15 px-1.5 py-0.5 font-semibold text-white"
              >
                {activeScenario.shortLabel[lang]}
              </span>
              <span aria-hidden="true">·</span>
              <span
                id="play-location-badge"
                className={`rounded px-1.5 py-0.5 font-semibold ${
                  displayLocation === "shelter"
                    ? "bg-amber-400 text-[#111827]"
                    : "bg-white/15 text-white"
                }`}
              >
                {locationLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.play.scenarioTargetPrefix}:{" "}
                {activeScenario.selfSufficiencyBadge[lang]}
              </span>
              <span aria-hidden="true">·</span>
              <span>{area.areaLabel[lang]}</span>
              <span aria-hidden="true">·</span>
              <span>{area.winterLowC}°C</span>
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

      {/* Single Shared 4 Survival Gauges */}
      <SurvivalGauges
        heading={t.play.gaugesHeading}
        lang={lang}
        gauges={displayGauges}
        labels={labels}
        preview={activePreview}
        transitionTarget={transition ? transition.nextState.gauges : null}
        previewBadgeText={previewBadgeText}
        previewLossLegend={t.play.gaugeLossLegend}
        previewGainLegend={t.play.gaugeGainLegend}
        depletedLabel={t.play.depletedLabel}
      />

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
          key={`${activeSim.turnIndex}-${activeSim.location}`}
          className="play-turn-enter rounded-2xl border-2 border-[#111827] bg-white p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-[11px] font-semibold text-[#52525b] tabular-nums">
              {scenario.startHour}–{scenario.endHour}h · {phaseLabel} ·{" "}
              {locationLabel}
            </div>
            {isNightTurn && (
              <span
                id="light-status-chip"
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  activeSim.stock.hasLight
                    ? "border-teal-200 bg-teal-50 text-teal-900"
                    : "border-amber-300 bg-amber-50 text-amber-950"
                }`}
              >
                <Flashlight className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>
                  {activeSim.stock.hasLight
                    ? t.play.lightReadyChip
                    : t.play.lightMissingChip}
                </span>
              </span>
            )}
          </div>
          <h2 className="mt-1 text-lg font-bold text-[#111827]">
            {turnCopy.title}
          </h2>
          <p className="mt-1 text-sm text-[#3f3f46]">
            {interpolate(turnCopy.prompt, interpVars)}
          </p>

          <div
            role="radiogroup"
            aria-label={turnCopy.title}
            className="mt-3.5 space-y-2.5"
          >
            {scenario.choices.map((choice) => {
              const available = isChoiceAvailable(choice, activeSim.stock);
              const isSelected = effectiveSelectedChoiceId === choice.id;
              const isCarFreeHomeTurn4 =
                scenario.index === 4 &&
                activeSim.location === "home" &&
                !activeSim.profile.hasCar;

              const labelKey =
                choice.id === "A"
                  ? isCarFreeHomeTurn4
                    ? t.play.turn4NoCarChoiceA
                    : turnCopy.choiceA
                  : choice.id === "B"
                    ? isCarFreeHomeTurn4
                      ? t.play.turn4NoCarChoiceB
                      : turnCopy.choiceB
                    : turnCopy.choiceC;
              const choiceNote =
                choice.id === "A"
                  ? isCarFreeHomeTurn4
                    ? t.play.turn4NoCarNoteA
                    : turnCopy.noteA
                  : undefined;
              const choiceWarning =
                choice.id === "B"
                  ? isCarFreeHomeTurn4
                    ? t.play.turn4NoCarWarningB
                    : turnCopy.warningB
                  : choice.id === "C"
                    ? turnCopy.warningC
                    : undefined;
              const preview = choicePreviews[choice.id] ?? null;
              const reqLabel = choice.requiredStock
                ? t.play.requiresStockLabels[choice.requiredStock.key]
                : null;
              const willFail = Boolean(available && preview?.willFail);
              const failedGauges = willFail ? (preview?.failedGauges ?? []) : [];
              const changesLocation = Boolean(
                choice.nextLocation &&
                  choice.nextLocation !== activeSim.location,
              );
              const showStatusRow =
                (!available && Boolean(reqLabel)) ||
                failedGauges.length > 0 ||
                changesLocation;

              const cardClass = !available
                ? isSelected
                  ? "border-dashed border-amber-500 bg-amber-50/50 ring-1 ring-amber-400/60"
                  : "border-dashed border-zinc-300 bg-zinc-50/70 hover:border-amber-400 hover:bg-amber-50/30"
                : isSelected
                  ? willFail
                    ? "border-red-500 bg-red-50/50 ring-1 ring-red-400/50"
                    : "border-[#0f766e] bg-teal-50/40 ring-1 ring-[#0f766e]/30"
                  : willFail
                    ? "border-red-200 bg-white shadow-[0_1px_2px_rgba(17,24,39,0.04)] hover:border-red-400 hover:bg-red-50/30"
                    : "border-[#d4d4cd] bg-white shadow-[0_1px_2px_rgba(17,24,39,0.04)] hover:border-[#0f766e] hover:bg-teal-50/25";

              const radioDotClass = isSelected
                ? !available
                  ? "border-amber-500 bg-amber-500"
                  : willFail
                    ? "border-red-600 bg-red-600"
                    : "border-[#0f766e] bg-[#0f766e]"
                : "border-zinc-300 bg-white";

              return (
                <button
                  key={choice.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  id={`choice-${choice.id}`}
                  onClick={() =>
                    setSelectedChoiceByTurn({
                      turnIndex: activeSim.turnIndex,
                      choiceId: choice.id,
                    })
                  }
                  onMouseEnter={() => setHoveredChoiceId(choice.id)}
                  onMouseLeave={() =>
                    setHoveredChoiceId((prev) =>
                      prev === choice.id ? null : prev,
                    )
                  }
                  onFocus={() => setHoveredChoiceId(choice.id)}
                  onBlur={() =>
                    setHoveredChoiceId((prev) =>
                      prev === choice.id ? null : prev,
                    )
                  }
                  className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all active:scale-[0.99] ${cardClass}`}
                >
                  <span className="flex min-w-0 items-start gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                        available
                          ? willFail
                            ? "bg-red-600 text-white"
                            : "bg-[#0f766e] text-white"
                          : "bg-zinc-200 text-zinc-600"
                      }`}
                    >
                      {available ? (
                        choice.id
                      ) : (
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </span>
                    <span className="block min-w-0">
                      <span
                        className={`block text-sm font-semibold ${
                          available ? "text-[#111827]" : "text-[#3f3f46]"
                        }`}
                      >
                        {interpolate(labelKey, interpVars)}
                      </span>
                      {choiceNote && (
                        <span className="mt-1 block text-[11px] leading-snug text-[#52525b]">
                          {choiceNote}
                        </span>
                      )}
                      {choiceWarning && (
                        <span className="mt-1 inline-flex items-start gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium leading-snug text-amber-900">
                          <AlertTriangle
                            className="mt-0.5 h-3 w-3 shrink-0 text-amber-700"
                            aria-hidden="true"
                          />
                          <span>{choiceWarning}</span>
                        </span>
                      )}
                      {showStatusRow && (
                        <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#52525b]">
                          {!available && reqLabel && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-900">
                              {t.play.requiresCard}: {reqLabel}
                            </span>
                          )}
                          {changesLocation && choice.nextLocation && (
                            <span
                              className={`rounded px-1.5 py-0.5 font-semibold ${
                                choice.nextLocation === "shelter"
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-teal-100 text-teal-900"
                              }`}
                            >
                              {choice.nextLocation === "shelter"
                                ? t.play.movesToShelterTag
                                : t.play.returnsHomeTag}
                            </span>
                          )}
                          {failedGauges.map((g) => (
                            <span
                              key={g}
                              className="inline-flex items-center gap-1 rounded bg-red-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                            >
                              <AlertTriangle
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              {interpolate(t.play.willFailBadge, {
                                gauge: labels[g],
                              })}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                  </span>

                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${radioDotClass}`}
                  >
                    {isSelected && (
                      <span className="h-2 w-2 rounded-full bg-white" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-col gap-2.5 border-t border-[var(--color-line)] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-medium text-[#52525b]">
              {t.play.selectHint}
            </p>
            <button
              type="button"
              id="confirm-choice-btn"
              disabled={!selectedAvailable || !effectiveSelectedChoiceId}
              onClick={() => {
                if (selectedAvailable && effectiveSelectedChoiceId) {
                  handleChoose(effectiveSelectedChoiceId);
                }
              }}
              className={`flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white shadow-sm transition-colors active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600 disabled:shadow-none ${
                selectedAvailable && selectedPreview?.willFail
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-[#0f766e] hover:bg-[#115e59]"
              }`}
            >
              <span>
                {!selectedAvailable && selectedReqLabel
                  ? interpolate(t.play.confirmChoiceLockedBtn, {
                      card: selectedReqLabel,
                    })
                  : effectiveSelectedChoiceId &&
                      selectedPreview?.willFail &&
                      selectedPreview.failedGauges.length > 0
                    ? interpolate(t.play.confirmChoiceFailBtn, {
                        choice: effectiveSelectedChoiceId,
                        gauge: selectedPreview.failedGauges
                          .map((g) => labels[g])
                          .join(lang === "ja" ? "・" : " & "),
                      })
                    : interpolate(t.play.confirmChoiceBtn, {
                        choice: effectiveSelectedChoiceId ?? "",
                      })}
              </span>
              {selectedAvailable && (
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </section>
      ) : activeSim.failure ? (
        <section
          id="outcome-failure-card"
          className="play-turn-enter rounded-2xl border-2 border-red-300 bg-white p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1 font-mono text-xs font-bold text-white tabular-nums">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              {(() => {
                const allFailed =
                  activeSim.failure.failedGauges &&
                  activeSim.failure.failedGauges.length > 0
                    ? activeSim.failure.failedGauges
                    : [activeSim.failure.failedGauge];
                const joined = allFailed
                  .map((g) => labels[g])
                  .join(lang === "ja" ? "・" : " & ");
                return lang === "en"
                  ? `${t.play.outcome.failedBadge} ${activeSim.failure.failedHour} · ${joined}`
                  : `${activeSim.failure.failedHour}${t.play.outcome.failedBadge} · ${joined}`;
              })()}
            </span>
            {runSaved && (
              <span className="font-mono text-[11px] text-[#52525b]">
                {t.play.outcome.savedRunNote}
              </span>
            )}
          </div>

          <p className="mt-3 text-sm font-medium text-[#111827]">
            <span className="font-bold">{t.play.outcome.rootCauseLabel}: </span>
            {activeSim.location === "shelter"
              ? t.play.outcome.shelterCause[activeSim.failure.failedGauge]
              : t.play.outcome.cause[activeSim.failure.failedGauge]}
          </p>
          <p
            id="outcome-family-note"
            className="mt-1.5 text-xs text-[#3f3f46]"
          >
            <span className="font-semibold">
              {t.play.outcome.familyNoteLabel}:{" "}
            </span>
            {t.play.outcome.familyNote.failed}
          </p>
          <p
            id="outcome-official-context"
            className="mt-2 rounded-lg border border-red-100 bg-red-50/50 px-3 py-2 text-xs text-[#3f3f46]"
          >
            <span className="font-semibold text-red-800">
              {t.play.officialContextLabel} ({activeScenario.shortLabel[lang]}):{" "}
            </span>
            {
              activeScenario.failureContextNote[activeSim.failure.failedGauge][
                lang
              ]
            }
          </p>

          {renderOutcomeDetails()}

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--color-line)] pt-4">
            <button
              type="button"
              id="fix-and-retry-btn"
              onClick={() => {
                setHasStarted(true);
                router.push(
                  `/?fix=${activeSim.failure!.recommendedDeficits.join(",")}`,
                );
              }}
              className="flex min-h-12 items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-[#fafaf8]"
            >
              <span>{t.play.outcome.fixAndRetry}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-12 rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-4 text-sm font-semibold text-[#111827] hover:bg-[#efeee9]"
            >
              {t.play.outcome.retrySame}
            </button>
            <Link
              href="/plan"
              id="open-plan-btn"
              className="flex min-h-12 items-center gap-1.5 rounded-xl bg-[#111827] px-5 text-sm font-semibold text-white hover:bg-[#1f2937]"
            >
              <span>{t.play.outcome.goToPlanDirect}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : (
        <section
          id="outcome-victory-card"
          className="play-turn-enter rounded-2xl border-2 border-teal-300 bg-white p-5"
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

          <p
            id="outcome-family-note"
            className="mt-3 text-sm font-medium text-[#111827]"
          >
            <span className="font-bold">
              {t.play.outcome.familyNoteLabel}:{" "}
            </span>
            {activeSim.location === "shelter"
              ? t.play.outcome.familyNote.shelterWin
              : activeSim.rank === "S"
                ? t.play.outcome.familyNote.homeStrong
                : t.play.outcome.familyNote.homeTight}
          </p>

          <p
            id="outcome-beyond72h-note"
            className="mt-2.5 rounded-lg border border-teal-200/70 bg-teal-50/40 px-3 py-2 text-xs text-teal-950"
          >
            <span className="font-semibold text-teal-900">
              {t.play.beyond72hLabel} ({activeScenario.shortLabel[lang]}):{" "}
            </span>
            {activeScenario.beyond72hGuidance[lang]}
          </p>

          {renderOutcomeDetails()}

          <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--color-line)] pt-4">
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
