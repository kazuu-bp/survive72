"use client";

import { AlertTriangle } from "lucide-react";
import { GAUGE_ICONS } from "@/components/DeckIcon";
import { GAUGE_LABELS } from "@/lib/i18n";
import { GAUGE_KEYS } from "@/lib/simulation";
import type { GaugeKey, Gauges, Locale, TurnChoicePreview } from "@/lib/types";

export function getGaugeVisual(value: number): {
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

export interface GaugeBarGeometry {
  backWidth: number;
  backColor: string;
  frontWidth: number;
  frontColor: string;
  showDivider: boolean;
  isDrop: boolean;
  isGain: boolean;
}

export function computeGaugeBarGeometry({
  current,
  after,
  rawDelta,
}: {
  current: number;
  after: number | null;
  rawDelta?: number;
}): GaugeBarGeometry {
  const hasTarget = typeof after === "number";
  const isDrop = hasTarget && after < current;
  const isGain = hasTarget && after > current;
  const isMaintainedFull =
    hasTarget &&
    after === current &&
    typeof rawDelta === "number" &&
    rawDelta >= 0 &&
    current === 100;

  const backWidth = isGain ? after : current;
  const backColor = isDrop
    ? after === 0 || after < 25
      ? "bg-red-400"
      : after < 50 || current - after >= 20
        ? "bg-amber-400"
        : "bg-amber-300"
    : isGain
      ? "bg-teal-400"
      : "bg-transparent";

  const frontWidth = isDrop ? after : current;
  const frontColor = isDrop
    ? getGaugeVisual(after).bar
    : isGain
      ? getGaugeVisual(current).bar
      : isMaintainedFull
        ? "bg-[#0f766e]"
        : getGaugeVisual(current).bar;
  const showDivider = (isDrop && after > 0) || (isGain && current > 0);

  return {
    backWidth,
    backColor,
    frontWidth,
    frontColor,
    showDivider,
    isDrop,
    isGain,
  };
}

export function SurvivalGaugeBar({
  current,
  after = null,
  rawDelta,
}: {
  current: number;
  after?: number | null;
  rawDelta?: number;
}) {
  const { backWidth, backColor, frontWidth, frontColor, showDivider } =
    computeGaugeBarGeometry({ current, after, rawDelta });

  return (
    <span
      aria-hidden="true"
      className="relative block h-3.5 w-full overflow-hidden rounded-full bg-zinc-200/90"
    >
      {/* Layer 1: Persistent back overlay (loss or gain band) */}
      <span
        className={`absolute inset-y-0 left-0 block rounded-full transition-[width,background-color] duration-300 ease-out ${backColor}`}
        style={{ width: `${backWidth}%` }}
      />
      {/* Layer 2: Persistent front solid bar (remaining level) */}
      <span
        className={`relative block h-full rounded-full transition-[width,background-color] duration-300 ease-out ${frontColor} ${
          showDivider ? "border-r-2 border-white" : ""
        }`}
        style={{ width: `${frontWidth}%` }}
      />
      <span className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-white/55" />
      <span className="pointer-events-none absolute inset-y-0 left-2/4 w-px bg-white/55" />
      <span className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-white/55" />
    </span>
  );
}

export interface SurvivalGaugesProps {
  heading: string;
  gauges: Gauges;
  lang?: Locale;
  labels?: Record<GaugeKey, string>;
  preview: TurnChoicePreview | null;
  transitionTarget?: Gauges | null;
  previewBadgeText: string | null;
  previewLossLegend: string;
  previewGainLegend: string;
  depletedLabel?: string;
}

export function SurvivalGauges({
  heading,
  gauges,
  lang = "en",
  labels: labelsProp,
  preview,
  transitionTarget = null,
  previewBadgeText,
  previewLossLegend,
  previewGainLegend,
  depletedLabel,
}: SurvivalGaugesProps) {
  const labels = labelsProp ?? GAUGE_LABELS[lang];
  const resolvedDepletedLabel =
    depletedLabel ?? (lang === "ja" ? "枯渇" : "Depleted");
  const badgeClass = !preview
    ? ""
    : preview.available && preview.willFail
      ? "bg-red-600 text-white"
      : !preview.available
        ? "bg-amber-500 text-white"
        : "bg-[#0f766e] text-white";

  return (
    <section
      id="survival-gauges-panel"
      className="rounded-2xl border border-[var(--color-line)] bg-white p-3.5 sm:p-4"
    >
      <h2 className="sr-only">{heading}</h2>
      {preview && (
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-[11px] font-medium text-[#52525b]">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full bg-amber-400"
              />
              <span>{previewLossLegend}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full bg-teal-400"
              />
              <span>{previewGainLegend}</span>
            </span>
          </div>
          {previewBadgeText && (
            <span
              id="gauge-preview-badge"
              className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold transition-colors duration-200 ${badgeClass}`}
            >
              {previewBadgeText}
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {GAUGE_KEYS.map((key: GaugeKey) => {
          const val = gauges[key];
          const Icon = GAUGE_ICONS[key];
          const visual = getGaugeVisual(val);
          const targetVal = preview
            ? preview.gaugesAfter[key]
            : transitionTarget
              ? transitionTarget[key]
              : null;
          const effectiveVisualVal = targetVal ?? val;
          const targetVisual =
            targetVal !== null ? getGaugeVisual(effectiveVisualVal) : visual;
          const activeContainer =
            preview && targetVal !== null
              ? `${targetVisual.container} ${
                  targetVal === 0
                    ? "ring-1 ring-red-400"
                    : !preview.available
                      ? "border-dashed ring-1 ring-amber-400/70"
                      : "ring-1 ring-[#0f766e]/35"
                }`
              : targetVal !== null
                ? targetVisual.container
                : visual.container;
          const ariaValue = preview ? (targetVal ?? val) : val;
          const netDelta = preview ? preview.netDelta[key] : 0;
          const deltaStr =
            netDelta > 0 ? `+${netDelta}` : netDelta < 0 ? `${netDelta}` : "±0";
          const isDepleted = effectiveVisualVal === 0;
          const numericColor = isDepleted || effectiveVisualVal < 25
            ? "text-red-700 font-bold"
            : preview && netDelta < 0
              ? "text-amber-800 font-semibold"
              : preview && netDelta > 0
                ? "text-[#0f766e] font-semibold"
                : "text-[#3f3f46] font-semibold";

          return (
            <div
              key={key}
              data-testid={`gauge-${key}`}
              data-value={val}
              data-preview-value={preview ? (targetVal ?? "") : ""}
              data-delta={preview ? netDelta : ""}
              className={`rounded-xl border p-2.5 transition-colors duration-200 ${activeContainer}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors duration-200 ${
                      targetVal !== null ? targetVisual.iconBg : visual.iconBg
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="truncate text-[11px] font-semibold text-[#111827]">
                    {labels[key]}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <span
                    className={`font-mono text-[11px] leading-tight tabular-nums whitespace-nowrap ${numericColor}`}
                  >
                    {preview && targetVal !== null ? (
                      <span>
                        {val} → {targetVal} ({deltaStr})
                      </span>
                    ) : (
                      <span>{val}</span>
                    )}
                  </span>
                  {isDepleted ? (
                    <span className="shrink-0 rounded bg-red-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      {resolvedDepletedLabel}
                    </span>
                  ) : effectiveVisualVal < 25 ? (
                    <AlertTriangle
                      className="h-3.5 w-3.5 shrink-0 text-red-600"
                      aria-hidden="true"
                    />
                  ) : null}
                </div>
              </div>

              <div
                className="mt-1.5"
                role="progressbar"
                aria-label={labels[key]}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={ariaValue}
              >
                <SurvivalGaugeBar
                  current={val}
                  after={targetVal}
                  rawDelta={preview?.rawDelta[key]}
                />
                <span className="sr-only">
                  {preview && targetVal !== null
                    ? `${labels[key]} ${val} → ${targetVal} (${deltaStr})${
                        targetVal === 0 ? ` ${resolvedDepletedLabel}` : ""
                      }`
                    : `${labels[key]} ${val}`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
