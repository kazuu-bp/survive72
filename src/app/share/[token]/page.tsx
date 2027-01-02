"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Droplets,
  ExternalLink,
  Handshake,
  MapPin,
  ShieldCheck,
  ShieldOff,
  ThermometerSnowflake,
} from "lucide-react";
import { useSurvive72 } from "@/components/Survive72Provider";
import { getBackendClient } from "@/lib/backendClient";
import { formatSourceDisplay } from "@/lib/i18n";
import { buildGoogleMapsSearchUrl } from "@/lib/mapsLink";
import { localizeBuddyRoleDisplay, sanitizeHttpUrl } from "@/lib/planSync";
import type { BuddyPlanPublic } from "@/lib/types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ShareBuddyPage() {
  const params = useParams<{ token: string }>();
  const { lang, t } = useSurvive72();
  const token = typeof params?.token === "string" ? params.token : "";

  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState<BuddyPlanPublic | null>(null);

  useEffect(() => {
    let active = true;
    async function fetchSharedPlan() {
      if (!UUID_RE.test(token)) {
        setPlan(null);
        setLoading(false);
        return;
      }
      const client = getBackendClient();
      if (!client) {
        setPlan(null);
        setLoading(false);
        return;
      }
      try {
        const { data, error } = await client.rpc("get_buddy_plan", {
          p_token: token,
        });
        if (!active) return;
        if (error || !Array.isArray(data) || data.length === 0) {
          setPlan(null);
        } else {
          setPlan(data[0] as BuddyPlanPublic);
        }
      } catch {
        if (active) setPlan(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    void fetchSharedPlan();
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <section className="rounded-2xl border border-[var(--color-line)] bg-white p-6 text-sm text-[#52525b]">
        {t.share.loading}
      </section>
    );
  }

  if (!plan) {
    return (
      <section
        id="share-not-found"
        className="rounded-2xl border border-[var(--color-line)] bg-white p-6 text-center"
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#f4f4f1] text-[#52525b]">
          <ShieldOff className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-3 text-lg font-bold text-[#111827]">
          {t.share.notFoundTitle}
        </h1>
        <p className="mt-1 text-sm text-[#52525b]">{t.share.notFoundDesc}</p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#111827] px-4 text-sm font-semibold text-white hover:bg-[#1f2937]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.share.backHome}</span>
        </Link>
      </section>
    );
  }

  const checklist = Array.isArray(plan.shared_checklist)
    ? plan.shared_checklist
    : [];
  const shelterMapUrl = buildGoogleMapsSearchUrl(
    plan.meeting_shelter,
    plan.area_label,
  );
  const waterMapUrl = buildGoogleMapsSearchUrl(
    plan.water_station,
    plan.area_label,
  );
  const safeSourceUrl = sanitizeHttpUrl(plan.shelter_source_url);
  const displayBuddyRole = localizeBuddyRoleDisplay(plan.buddy_role, lang);

  return (
    <article
      id="share-buddy-card"
      className="space-y-4 rounded-2xl border border-[var(--color-line)] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-teal-800">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {t.share.badge}
        </span>
        <span className="font-mono text-[11px] text-[#52525b]">
          {plan.area_label}
        </span>
      </div>

      <h1 className="text-xl font-bold text-[#111827]">{t.share.title}</h1>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--color-line)] bg-[#fafaf8] p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52525b]">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.share.shelterLabel}</span>
          </div>
          <div className="mt-1 text-balance text-base font-bold text-[#111827]">
            {plan.meeting_shelter}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-xs text-[#52525b] tabular-nums">
            <span>
              {lang === "ja"
                ? `約${plan.walk_minutes}${t.share.walkLabel}`
                : `~${plan.walk_minutes} ${t.share.walkLabel}`}
            </span>
            <span className="inline-flex items-center gap-1">
              <ThermometerSnowflake className="h-3.5 w-3.5" aria-hidden="true" />
              {plan.winter_low_c}°C
            </span>
          </div>
          {(safeSourceUrl || shelterMapUrl) && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              {shelterMapUrl && (
                <a
                  id="share-shelter-map-link"
                  href={shelterMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0f766e] underline underline-offset-2 hover:text-[#115e59]"
                >
                  <span>{t.openInMaps}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
              {safeSourceUrl && (
                <a
                  href={safeSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0f766e] underline underline-offset-2 hover:text-[#115e59]"
                >
                  <span>
                    {formatSourceDisplay(
                      plan.shelter_source_title,
                      safeSourceUrl,
                      lang,
                    )}
                  </span>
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
              {plan.water_station}
            </div>
            {waterMapUrl && (
              <a
                id="share-water-map-link"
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
              {displayBuddyRole}
            </div>
          </div>
        </div>
      </div>

      {checklist.length > 0 && (
        <div className="rounded-xl border border-[var(--color-line)] bg-[#fafaf8] p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#52525b]">
            {t.share.checklistLabel}
          </h2>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {checklist.map((item) => (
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

      <p className="text-xs text-[#52525b]">{t.share.privacyNote}</p>
    </article>
  );
}
