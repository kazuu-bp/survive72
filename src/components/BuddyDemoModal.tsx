"use client";

import { useEffect, useRef } from "react";
import {
  Droplets,
  ExternalLink,
  Handshake,
  Lock,
  MapPin,
  ShieldCheck,
  ThermometerSnowflake,
  X,
} from "lucide-react";
import { getCitationLabel } from "@/lib/i18n";
import { buildGoogleMapsSearchUrl } from "@/lib/mapsLink";
import type { AreaLookupResult } from "@/lib/types";
import { useSurvive72 } from "./Survive72Provider";

export interface BuddyDemoModalProps {
  open: boolean;
  onClose: () => void;
  area: AreaLookupResult;
  buddyRole: string;
  sharedChecklist: string[];
}

export function BuddyDemoModal({
  open,
  onClose,
  area,
  buddyRole,
  sharedChecklist,
}: BuddyDemoModalProps) {
  const { lang, t } = useSurvive72();
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Light-dismiss fallback for browsers without closedby="any" (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof HTMLDialogElement === "undefined") return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const shelterMapUrl = buildGoogleMapsSearchUrl(
    area.meetingShelter[lang],
    area.areaLabel[lang],
  );
  const waterMapUrl = buildGoogleMapsSearchUrl(
    area.waterStation[lang],
    area.areaLabel[lang],
  );
  const primaryCite = area.citations[0];
  const walkLabel =
    lang === "ja" ? `徒歩約${area.walkMinutes}分` : `~${area.walkMinutes} min`;

  return (
    <dialog
      ref={dialogRef}
      id="buddy-demo-dialog"
      aria-labelledby="buddy-demo-title"
      onClose={onClose}
      className="no-print m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-[var(--color-line)] bg-white p-0 shadow-2xl"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-line)] pb-3">
          <div className="min-w-0 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-teal-800">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.share.badge}</span>
            </span>
            <h1
              id="buddy-demo-title"
              className="text-lg font-bold tracking-tight text-[#111827] sm:text-xl"
            >
              {t.plan.demoModalTitle}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={t.plan.demoCloseBtn}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#52525b] hover:bg-[#f4f4f1] hover:text-[#111827]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 font-mono text-[11px] font-semibold text-amber-900">
          {t.plan.demoBanner}
        </p>

        {/* Exact public-only Buddy View preview */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--color-line)] bg-[#fafaf8] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52525b]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.share.shelterLabel}</span>
            </div>
            <div className="mt-1 text-balance text-base font-bold text-[#111827]">
              {area.meetingShelter[lang]}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-xs text-[#52525b] tabular-nums">
              <span>{walkLabel}</span>
              <span className="inline-flex items-center gap-1">
                <ThermometerSnowflake className="h-3.5 w-3.5" aria-hidden="true" />
                {area.winterLowC}°C
              </span>
            </div>
            {(shelterMapUrl || primaryCite) && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                {shelterMapUrl && (
                  <a
                    href={shelterMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0f766e] underline underline-offset-2 hover:text-[#115e59]"
                  >
                    <span>{t.openInMaps}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
                {primaryCite && (
                  <a
                    href={primaryCite.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0f766e] underline underline-offset-2 hover:text-[#115e59]"
                  >
                    <span>{getCitationLabel(primaryCite, lang)}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-[var(--color-line)] bg-[#fafaf8] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52525b]">
                <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.share.waterLabel}</span>
              </div>
              <div className="mt-1 text-balance text-sm font-bold text-[#111827]">
                {area.waterStation[lang]}
              </div>
              {waterMapUrl && (
                <a
                  href={waterMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#0f766e] underline underline-offset-2 hover:text-[#115e59]"
                >
                  <span>{t.openInMaps}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>

            <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-900">
                <Handshake className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.share.buddyRoleLabel}</span>
              </div>
              <div className="mt-1 text-sm font-bold text-[#111827]">
                {buddyRole}
              </div>
            </div>
          </div>
        </div>

        {sharedChecklist.length > 0 && (
          <div className="rounded-xl border border-[var(--color-line)] bg-[#fafaf8] p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#52525b]">
              {t.share.checklistLabel}
            </h2>
            <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {sharedChecklist.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 text-sm font-medium text-[#111827]"
                >
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#111827]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Strictly Hidden / Redacted RLS Boundary Demonstration:
            - public.household_plans has zero anon grant; owner reads/writes require auth.uid() = owner_id.
            - Shared views call SECURITY DEFINER RPC public.get_buddy_plan(p_token uuid) with set search_path = ''.
            - Private notes, owner_id, and email are excluded from the RPC return table.
            - Fridge card memos stay strictly in browser React state (0 bytes sent to server). */}
        <div
          id="buddy-demo-blocked"
          className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-4"
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#3f3f46]">
            <Lock className="h-3.5 w-3.5 text-[#52525b]" aria-hidden="true" />
            <span>{t.plan.demoBlockedTitle}</span>
          </div>
          <ul className="mt-2 space-y-1.5 text-xs text-[#52525b]">
            {[
              t.plan.demoBlockedNotes,
              t.plan.demoBlockedAccount,
              t.plan.demoBlockedLocal,
            ].map((label) => (
              <li
                key={label}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5"
              >
                <span>{label}</span>
                <span className="rounded bg-zinc-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-700">
                  {t.plan.demoRedactedTag}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex justify-end border-t border-[var(--color-line)] pt-3">
          <button
            type="button"
            id="buddy-demo-close-btn"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 rounded-xl bg-[#111827] px-5 text-sm font-semibold text-white hover:bg-[#1f2937]"
          >
            {t.plan.demoCloseBtn}
          </button>
        </div>
      </div>
    </dialog>
  );
}
