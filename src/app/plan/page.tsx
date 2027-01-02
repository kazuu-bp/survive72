"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  Car,
  Check,
  Copy,
  ExternalLink,
  Link2,
  Lock,
  Printer,
  Save,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";
import { BuddyDemoModal } from "@/components/BuddyDemoModal";
import { useSurvive72 } from "@/components/Survive72Provider";
import { getBackendClient } from "@/lib/backendClient";
import { DISASTER_SCENARIOS } from "@/lib/disasterScenarios";
import { getCitationLabel, interpolate } from "@/lib/i18n";
import { buildGoogleMapsSearchUrl } from "@/lib/mapsLink";
import {
  RECOMMENDED_DECK_IDS,
  SUPPLEMENTAL_ITEMS,
  computeStockDeficits,
  getFridgeCardChecklist,
  getStockTargets,
  normalizeDeckIds,
} from "@/lib/simulation";
import type { HouseholdPlanRecord, StockDeficitItem } from "@/lib/types";

export default function PlanPage() {
  const {
    lang,
    t,
    profile,
    stock,
    deficitChecked,
    toggleDeficitChecked,
    supplementalChecked,
    toggleSupplemental,
    area,
    scenarioId,
    starterDeckIds,
    winningRun,
    user,
    openAuthModal,
  } = useSurvive72();

  const activeScenario = DISASTER_SCENARIOS[scenarioId];
  const targets = useMemo(() => getStockTargets(profile), [profile]);
  const deficits: StockDeficitItem[] = useMemo(
    () => computeStockDeficits(profile, stock),
    [profile, stock],
  );
  const cardChecklist = useMemo(
    () =>
      getFridgeCardChecklist(profile, stock, lang).map((item) => ({
        ...item,
        ok: item.ok || Boolean(deficitChecked[item.id]),
      })),
    [profile, stock, lang, deficitChecked],
  );
  const sharedChecklist = useMemo(
    () => cardChecklist.map((item) => item.text),
    [cardChecklist],
  );

  const effectiveWinningDeck = useMemo(
    () => normalizeDeckIds(winningRun?.deckIds ?? RECOMMENDED_DECK_IDS),
    [winningRun],
  );
  const rank = winningRun?.rank ?? "S";

  const checkedDeficitCount = deficits.filter((d) =>
    Boolean(deficitChecked[d.id]),
  ).length;
  const allDeficitsChecked =
    deficits.length > 0 && checkedDeficitCount === deficits.length;

  const supplementalCheckedCount = Object.values(supplementalChecked).filter(
    Boolean,
  ).length;

  // Cloud-persisted household plan fields (PostgreSQL 17 RLS protected; owner-only table, zero anon grant)
  const [savedPlan, setSavedPlan] = useState<HouseholdPlanRecord | null>(null);
  const [buddyRoleCustom, setBuddyRoleCustom] = useState<string | null>(null);
  const buddyRole = buddyRoleCustom ?? t.plan.buddyRoleDefault;
  const [privateNotes, setPrivateNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  // Zero-Server printable refrigerator card fields (browser React state ONLY — 0 bytes sent to server)
  const [localMeetingPlace, setLocalMeetingPlace] = useState("");
  const [localStreetMemo, setLocalStreetMemo] = useState("");
  const [localPhone, setLocalPhone] = useState("");
  const [localAllergies, setLocalAllergies] = useState("");

  // Load owner's latest saved plan when signed in
  useEffect(() => {
    let active = true;
    async function loadPlan() {
      if (!user) {
        setSavedPlan(null);
        return;
      }
      const client = getBackendClient();
      if (!client) return;
      const { data } = await client
        .from("household_plans")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!active || !data) return;
      const record = data as HouseholdPlanRecord;
      setSavedPlan(record);
      if (record.buddy_role) setBuddyRoleCustom(record.buddy_role);
      if (typeof record.private_notes === "string") {
        setPrivateNotes(record.private_notes);
      }
    }
    void loadPlan();
    return () => {
      active = false;
    };
  }, [user]);

  async function savePlan(
    enableShare?: boolean,
  ): Promise<HouseholdPlanRecord | null> {
    if (!user) {
      openAuthModal();
      return null;
    }
    const client = getBackendClient();
    if (!client) return null;

    setSaving(true);
    setSaveMessage(null);
    const primaryCitation = area.citations[0];
    const nextShareEnabled =
      typeof enableShare === "boolean"
        ? enableShare
        : savedPlan?.is_share_enabled ?? false;

    const payload = {
      area_label: area.areaLabel[lang],
      postal_area: area.postalArea,
      meeting_shelter: area.meetingShelter[lang],
      shelter_source_url: primaryCitation?.url ?? "",
      shelter_source_title: primaryCitation
        ? getCitationLabel(primaryCitation, lang)
        : "",
      water_station: area.waterStation[lang],
      winter_low_c: area.winterLowC,
      walk_minutes: area.walkMinutes,
      starter_deck_ids: starterDeckIds,
      winning_deck_ids: effectiveWinningDeck,
      shared_checklist: sharedChecklist,
      best_rank: rank,
      private_notes: privateNotes,
      buddy_role: buddyRole.trim() || t.plan.buddyRoleDefault,
      is_share_enabled: nextShareEnabled,
      updated_at: new Date().toISOString(),
    };

    try {
      const res = savedPlan
        ? await client
            .from("household_plans")
            .update(payload)
            .eq("id", savedPlan.id)
            .select()
            .single()
        : await client
            .from("household_plans")
            .insert(payload)
            .select()
            .single();

      if (res.error || !res.data) {
        setSaveMessage(res.error?.message ?? t.plan.saveFailed);
        return null;
      }
      const updated = res.data as HouseholdPlanRecord;
      setSavedPlan(updated);
      setSaveMessage(t.plan.savedBadge);
      return updated;
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateShare() {
    const record = await savePlan(true);
    if (!record?.share_token || typeof window === "undefined") return;
    const url = `${window.location.origin}/share/${record.share_token}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch {
      // clipboard permission optional
    }
  }

  async function handleCopyExistingShare() {
    if (!savedPlan?.share_token || typeof window === "undefined") return;
    const url = `${window.location.origin}/share/${savedPlan.share_token}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch {
      // clipboard permission optional
    }
  }

  async function handleRevokeShare() {
    await savePlan(false);
  }

  const sharePath =
    savedPlan?.is_share_enabled && savedPlan?.share_token
      ? `/share/${savedPlan.share_token}`
      : null;

  const householdSubtitle =
    lang === "ja"
      ? `${t.plan.cardSubtitlePrefix}｜大人${profile.adults}${
          profile.children > 0 ? `・子ども${profile.children}` : ""
        }${targets.infantActive ? "（乳幼児あり）" : ""}${
          profile.hasCar ? "・車あり" : ""
        }`
      : `${t.plan.cardSubtitlePrefix} · ${profile.adults} Adult${
          profile.adults > 1 ? "s" : ""
        }${
          profile.children > 0
            ? `, ${profile.children} Child${profile.children > 1 ? "ren" : ""}`
            : ""
        }${targets.infantActive ? " (infant)" : ""}${
          profile.hasCar ? " · Car" : ""
        }`;

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <section className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-line)] bg-white p-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-lg font-bold text-[#111827] sm:text-xl">
            {t.plan.title}
          </h1>
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#111827] px-2.5 py-1 font-mono text-xs font-bold text-white">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            {winningRun ? `${t.plan.rankBadge} ${rank}` : t.plan.noWinBadge}
          </span>
          <span
            id="plan-scenario-badge"
            className="inline-flex items-center rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-teal-900"
          >
            {activeScenario.shortLabel[lang]} ·{" "}
            {activeScenario.selfSufficiencyBadge[lang]}
          </span>
          {saveMessage && (
            <span className="rounded-md bg-teal-50 px-2 py-0.5 font-mono text-xs font-semibold text-teal-800">
              {saveMessage}
            </span>
          )}
        </div>

        <button
          type="button"
          id="save-plan-btn"
          disabled={saving}
          onClick={() => void savePlan()}
          className="flex min-h-11 items-center gap-1.5 rounded-xl bg-[#111827] px-4 text-sm font-semibold text-white hover:bg-[#1f2937] disabled:opacity-60"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>
            {saving
              ? t.plan.savingBtn
              : user
                ? t.plan.savePlanBtn
                : t.plan.signInToSave}
          </span>
        </button>
      </section>

      {/* 1. Exact Deficit Gap List */}
      <section className="no-print space-y-4 rounded-2xl border border-[var(--color-line)] bg-white p-5">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-[#111827]">
              {t.plan.shoppingHeading}
            </h2>
            <p className="mt-0.5 text-xs text-[#52525b]">
              {t.plan.shoppingSub}
            </p>
          </div>
          <span
            id="plan-gap-count"
            className={`self-start rounded-full px-3 py-1 text-xs font-semibold tabular-nums sm:self-auto ${
              deficits.length === 0 || allDeficitsChecked
                ? "bg-teal-100 text-teal-900"
                : "bg-sky-50 text-sky-800"
            }`}
          >
            {deficits.length === 0
              ? t.plan.gapAllReadyBadge
              : `${checkedDeficitCount} / ${deficits.length}`}
          </span>
        </div>

        <p className="text-xs text-[#52525b]">
          <span className="font-semibold text-[#3f3f46]">
            {t.plan.scalingNotePrefix} ({activeScenario.selfSufficiencyBadge[lang]}):{" "}
          </span>
          {activeScenario.beyond72hGuidance[lang]}
        </p>

        {deficits.length === 0 ? (
          <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-xs font-medium text-teal-950">
            {t.plan.shoppingEmpty}
          </div>
        ) : (
          <div id="prep-gap-list" className="space-y-2">
            {deficits.map((d) => {
              const checked = Boolean(deficitChecked[d.id]);
              return (
                <label
                  key={d.id}
                  htmlFor={`gap-${d.id}`}
                  data-deficit-id={d.id}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-all ${
                    checked
                      ? "border-teal-200 bg-teal-50/40"
                      : "border-[var(--color-line)] hover:bg-[#fafaf8]"
                  }`}
                >
                  <input
                    id={`gap-${d.id}`}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleDeficitChecked(d.id)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-zinc-300 text-[#0f766e] focus:ring-[#0f766e]"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition-opacity ${
                          checked ? "opacity-60" : ""
                        } ${
                          d.kind === "action"
                            ? "bg-sky-100 text-sky-900"
                            : "bg-amber-200 text-amber-950"
                        }`}
                      >
                        {d.kind === "action"
                          ? t.plan.gapActionBadge
                          : t.plan.gapItemBadge}
                      </span>
                      <span
                        className={`text-sm font-bold ${
                          checked
                            ? "text-[#52525b] line-through"
                            : "text-[#111827]"
                        }`}
                      >
                        {d.title[lang]}
                        {lang === "ja" ? "：" : ": "}
                        {d.plusText[lang]}
                      </span>
                    </div>
                    <p className="text-xs text-[#52525b]">
                      {t.plan.gapCurrentLabel}: {d.current[lang]} →{" "}
                      {t.plan.gapTargetLabel}: {d.target[lang]}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Supplemental Checklist & Car Tips */}
      <div className="no-print grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="space-y-3.5 rounded-2xl border border-[var(--color-line)] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#111827]">
                {t.plan.supplementalHeading}
              </h2>
              <p className="text-xs text-[#52525b]">{t.plan.supplementalSub}</p>
            </div>
            <span
              id="supp-progress"
              className="shrink-0 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 tabular-nums"
            >
              {supplementalCheckedCount} / {SUPPLEMENTAL_ITEMS.length}
            </span>
          </div>

          <div id="supplemental-list" className="space-y-2">
            {SUPPLEMENTAL_ITEMS.map((item) => {
              const checked = Boolean(supplementalChecked[item.id]);
              return (
                <label
                  key={item.id}
                  htmlFor={`supp-${item.id}`}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition-all ${
                    checked
                      ? "border-teal-200 bg-teal-50/40"
                      : "border-[var(--color-line)] hover:bg-[#fafaf8]"
                  }`}
                >
                  <input
                    id={`supp-${item.id}`}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSupplemental(item.id)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-zinc-300 text-[#0f766e] focus:ring-[#0f766e]"
                  />
                  <div className="text-xs">
                    <div
                      className={`font-bold ${
                        checked
                          ? "text-[#52525b] line-through"
                          : "text-[#111827]"
                      }`}
                    >
                      {item.title[lang]}
                    </div>
                    <div className="mt-0.5 text-[#52525b]">
                      {item.desc[lang]}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        <section
          id="car-tips-panel"
          className="space-y-3 rounded-2xl border border-[var(--color-line)] bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#111827]">
              <Car className="h-4 w-4 text-[#52525b]" aria-hidden="true" />
              <span>{t.plan.carTipsHeading}</span>
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                profile.hasCar
                  ? "bg-sky-100 text-sky-900"
                  : "bg-[#f4f4f1] text-[#52525b]"
              }`}
            >
              {profile.hasCar ? t.plan.carOnBadge : t.plan.carOffBadge}
            </span>
          </div>

          {profile.hasCar ? (
            <ul className="list-disc space-y-2 pl-4 text-xs leading-relaxed text-[#3f3f46]">
              <li>
                <span className="font-bold text-[#111827]">
                  {t.plan.carTip1Title}
                </span>
                {lang === "ja" ? "" : ": "}
                {t.plan.carTip1Body}
              </li>
              <li>
                <span className="font-bold text-[#111827]">
                  {t.plan.carTip2Title}
                </span>
                {lang === "ja" ? "" : ": "}
                {t.plan.carTip2Body}
              </li>
              <li>
                <span className="font-bold text-[#111827]">
                  {t.plan.carTip3Title}
                </span>
                {lang === "ja" ? "：" : ": "}
                {t.plan.carTip3Body}
              </li>
            </ul>
          ) : (
            <p className="text-xs leading-relaxed text-[#52525b]">
              {t.plan.carOffHint}
            </p>
          )}
        </section>
      </div>

      {/* 3. Neighbor Share Link — PostgreSQL 17 RLS boundary:
          - public.household_plans is owner-only (auth.uid() = owner_id, zero anon grant).
          - Shared links call SECURITY DEFINER RPC public.get_buddy_plan(p_token uuid)
            with set search_path = '' returning only minimal public shelter/kit columns.
          - Private notes, owner_id, email, and browser-only fridge card memos are never exposed. */}
      <section className="no-print rounded-2xl border border-[var(--color-line)] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#111827]">
            <Link2 className="h-4 w-4 text-[#52525b]" aria-hidden="true" />
            <span>{t.plan.shareHeading}</span>
          </h2>
          <span
            id="share-status-badge"
            className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${
              sharePath
                ? "border-teal-200 bg-teal-50 text-teal-800"
                : "border-[var(--color-line)] bg-[#f4f4f1] text-[#52525b]"
            }`}
          >
            {sharePath ? t.plan.shareActiveBadge : t.plan.shareDisabledBadge}
          </span>
        </div>

        {/* RLS visibility matrix */}
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-teal-200/70 bg-teal-50/40 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-900">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.plan.sharedLabel}</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {t.plan.sharedItems.map((item) => (
                <span
                  key={item}
                  className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-teal-900"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--color-line)] bg-[#fafaf8] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#3f3f46]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.plan.neverSharedLabel}</span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {t.plan.neverSharedItems.map((item) => (
                <span
                  key={item}
                  className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-[#52525b]"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="buddy-role-input"
              className="mb-1 block text-xs font-semibold text-[#3f3f46]"
            >
              {t.plan.buddyRoleLabel}
            </label>
            <input
              id="buddy-role-input"
              type="text"
              value={buddyRole}
              onChange={(e) => setBuddyRoleCustom(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-3 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="private-notes-input"
              className="mb-1 block text-xs font-semibold text-[#3f3f46]"
            >
              {t.plan.privateNotesLabel}
            </label>
            <input
              id="private-notes-input"
              type="text"
              value={privateNotes}
              onChange={(e) => setPrivateNotes(e.target.value)}
              placeholder={t.plan.privateNotesPlaceholder}
              className="min-h-11 w-full rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-3 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="buddy-demo-btn"
            onClick={() => setDemoModalOpen(true)}
            className="flex min-h-11 items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-4 text-sm font-semibold text-teal-900 transition-colors hover:bg-teal-100"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>{t.plan.demoShareBtn}</span>
          </button>

          {!user ? (
            <button
              type="button"
              id="signin-for-share-btn"
              onClick={openAuthModal}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-[#111827] bg-white px-4 text-sm font-semibold text-[#111827] hover:bg-[#111827] hover:text-white"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>{t.plan.signInToSave}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                id="generate-share-btn"
                disabled={saving}
                onClick={() => void handleGenerateShare()}
                className="flex min-h-11 items-center gap-1.5 rounded-xl bg-[#111827] px-4 text-sm font-semibold text-white hover:bg-[#1f2937] disabled:opacity-60"
              >
                <Link2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.plan.generateShareBtn}</span>
              </button>

              {sharePath && (
                <>
                  <button
                    type="button"
                    id="copy-share-btn"
                    onClick={() => void handleCopyExistingShare()}
                    className="flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-3.5 text-sm font-semibold text-[#111827] hover:bg-[#efeee9]"
                  >
                    {shareCopied ? (
                      <Check
                        className="h-4 w-4 text-teal-700"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>
                      {shareCopied ? t.plan.copiedBadge : t.plan.copyShareBtn}
                    </span>
                  </button>

                  <Link
                    href={sharePath}
                    id="open-share-link"
                    className="flex min-h-11 items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 text-sm font-semibold text-teal-900 hover:bg-teal-100"
                  >
                    <span>{t.plan.openShareBtn}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>

                  <button
                    type="button"
                    id="revoke-share-btn"
                    disabled={saving}
                    onClick={() => void handleRevokeShare()}
                    className="flex min-h-11 items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 text-sm font-semibold text-red-700 hover:bg-red-100"
                  >
                    <ShieldOff className="h-4 w-4" aria-hidden="true" />
                    <span>{t.plan.revokeShareBtn}</span>
                  </button>
                </>
              )}
            </>
          )}
        </div>

        {sharePath && (
          <div className="mt-2.5 truncate rounded-lg bg-[#f4f4f1] px-3 py-2 font-mono text-xs text-[#3f3f46]">
            {sharePath}
          </div>
        )}
      </section>

      {/* 4. Zero-Server Printable Refrigerator Card */}
      <section className="space-y-4">
        <div className="no-print rounded-2xl border border-[var(--color-line)] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#111827]">
              {t.plan.printHeading}
            </h2>
            <span
              id="zero-server-badge"
              className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-teal-800"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t.plan.zeroServerBadge}
            </span>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="local-meeting-place-input"
                className="mb-1 block text-xs font-semibold text-[#3f3f46]"
              >
                {t.plan.localMeetingPlaceLabel}
              </label>
              <input
                id="local-meeting-place-input"
                type="text"
                value={localMeetingPlace}
                onChange={(e) => setLocalMeetingPlace(e.target.value)}
                placeholder={t.plan.localMeetingPlacePlaceholder}
                className="min-h-11 w-full rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-3 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="local-street-input"
                className="mb-1 block text-xs font-semibold text-[#3f3f46]"
              >
                {t.plan.localStreetLabel}
              </label>
              <input
                id="local-street-input"
                type="text"
                value={localStreetMemo}
                onChange={(e) => setLocalStreetMemo(e.target.value)}
                placeholder={t.plan.localStreetPlaceholder}
                className="min-h-11 w-full rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-3 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="local-phone-input"
                className="mb-1 block text-xs font-semibold text-[#3f3f46]"
              >
                {t.plan.localPhoneLabel}
              </label>
              <input
                id="local-phone-input"
                type="text"
                value={localPhone}
                onChange={(e) => setLocalPhone(e.target.value)}
                placeholder={t.plan.localPhonePlaceholder}
                className="min-h-11 w-full rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-3 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="local-allergies-input"
                className="mb-1 block text-xs font-semibold text-[#3f3f46]"
              >
                {t.plan.localAllergiesLabel}
              </label>
              <input
                id="local-allergies-input"
                type="text"
                value={localAllergies}
                onChange={(e) => setLocalAllergies(e.target.value)}
                placeholder={t.plan.localAllergiesPlaceholder}
                className="min-h-11 w-full rounded-xl border border-[var(--color-line)] bg-[#fafaf8] px-3 text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              id="print-card-btn"
              onClick={() => window.print()}
              className="flex min-h-11 items-center gap-2 rounded-xl bg-[#111827] px-5 text-sm font-semibold text-white hover:bg-[#1f2937]"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>{t.plan.printBtn}</span>
            </button>
          </div>
        </div>

        {/* Printable 1-Page Refrigerator Card Preview */}
        <article
          id="printable-fridge-card"
          className="print-card space-y-4 rounded-2xl border-2 border-[#111827] bg-white p-5 sm:p-6"
        >
          <header className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-[#111827] pb-3">
            <div>
              <h3 className="text-base font-extrabold tracking-tight text-[#111827] sm:text-lg">
                {t.plan.cardTitle}
              </h3>
              <p className="text-xs font-medium text-[#52525b]">
                {householdSubtitle}
              </p>
              <p className="mt-0.5 font-mono text-[10px] font-semibold text-[#3f3f46]">
                {t.plan.cardScenarioLabel}: {activeScenario.shortLabel[lang]} ·{" "}
                {activeScenario.selfSufficiencyBadge[lang]}
              </p>
            </div>
            <span className="rounded border border-[#111827] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#111827]">
              {t.plan.cardLocalOnlyTag}
            </span>
          </header>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[#d4d4cd] p-3">
              <div className="font-mono text-[10px] font-bold uppercase text-[#52525b]">
                {t.plan.cardShelter}
              </div>
              <div className="text-balance mt-0.5 break-words text-sm font-bold text-[#111827]">
                {area.meetingShelter[lang]}
              </div>
              <div className="text-xs text-[#52525b]">
                {area.areaLabel[lang]} ·{" "}
                {lang === "ja"
                  ? `徒歩約${area.walkMinutes}分`
                  : `~${area.walkMinutes} min`}{" "}
                · {area.winterLowC}°C
              </div>
              {(() => {
                const shelterMapUrl = buildGoogleMapsSearchUrl(
                  area.meetingShelter[lang],
                  area.areaLabel[lang],
                );
                return shelterMapUrl ? (
                  <a
                    id="plan-shelter-map-link"
                    href={shelterMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-print mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#0f766e] underline underline-offset-2 hover:text-[#115e59]"
                  >
                    <span>{t.openInMaps}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : null;
              })()}
            </div>

            <div className="rounded-lg border border-[#d4d4cd] p-3">
              <div className="font-mono text-[10px] font-bold uppercase text-[#52525b]">
                {t.plan.cardWater}
              </div>
              <div className="text-balance mt-0.5 break-words text-sm font-bold text-[#111827]">
                {area.waterStation[lang]}
              </div>
              <div className="mt-1 text-xs font-semibold text-[#3f3f46]">
                {t.plan.cardBuddyRole}: {buddyRole}
              </div>
              {(() => {
                const waterMapUrl = buildGoogleMapsSearchUrl(
                  area.waterStation[lang],
                  area.areaLabel[lang],
                );
                return waterMapUrl ? (
                  <a
                    id="plan-water-map-link"
                    href={waterMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-print mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#0f766e] underline underline-offset-2 hover:text-[#115e59]"
                  >
                    <span>{t.openInMaps}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : null;
              })()}
            </div>
          </div>

          <div className="rounded-lg border border-[#d4d4cd] p-3">
            <div className="mb-2 font-mono text-[10px] font-bold uppercase text-[#52525b]">
              {interpolate(t.plan.cardChecklistHeadingFormat, {
                count: cardChecklist.length,
              })}
            </div>
            <ul className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
              {cardChecklist.map((item) => (
                <li key={item.id} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className={`font-bold ${
                      item.ok ? "text-teal-700" : "text-zinc-400"
                    }`}
                  >
                    {item.ok ? "☑" : "☐"}
                  </span>
                  <span
                    className={
                      item.ok
                        ? "font-medium text-[#111827]"
                        : "text-[#3f3f46]"
                    }
                  >
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div
            id="card-co-safety-note"
            className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950"
          >
            <span className="font-bold">{t.plan.cardCoSafetyLabel} </span>
            <span>
              {t.plan.cardCoSafetyBody}
              {profile.hasCar ? t.plan.cardCarSafetyAddon : ""}
            </span>
          </div>

          <div className="rounded-lg border border-[#d4d4cd] p-3">
            <div className="mb-1.5 font-mono text-[10px] font-bold uppercase text-[#52525b]">
              {t.plan.cardContacts}
            </div>
            <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <div>
                <dt className="font-semibold text-[#52525b]">
                  {t.plan.localMeetingPlaceLabel}
                </dt>
                <dd className="min-h-[18px] break-words border-b border-dashed border-zinc-400 font-medium text-[#111827]">
                  {localMeetingPlace || " "}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#52525b]">
                  {t.plan.localStreetLabel}
                </dt>
                <dd className="min-h-[18px] break-words border-b border-dashed border-zinc-400 font-medium text-[#111827]">
                  {localStreetMemo || " "}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#52525b]">
                  {t.plan.localPhoneLabel}
                </dt>
                <dd className="min-h-[18px] break-words border-b border-dashed border-zinc-400 font-mono font-medium text-[#111827]">
                  {localPhone || " "}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#52525b]">
                  {t.plan.localAllergiesLabel}
                </dt>
                <dd className="min-h-[18px] break-words border-b border-dashed border-zinc-400 font-medium text-[#111827]">
                  {localAllergies ||
                    (profile.hasMeds ? (
                      <span className="text-[#52525b]">
                        {t.plan.medsCardHint}
                      </span>
                    ) : (
                      " "
                    ))}
                </dd>
              </div>
            </dl>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e4e4df] pt-2 text-[10px] text-[#52525b]">
            <span className="text-balance">{t.plan.cardFooter}</span>
            {area.citations[0] && (
              <span className="font-medium text-[#3f3f46]">
                {getCitationLabel(area.citations[0], lang)}
              </span>
            )}
          </footer>
        </article>
      </section>

      <BuddyDemoModal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        area={area}
        buddyRole={buddyRole}
        sharedChecklist={sharedChecklist}
      />
    </div>
  );
}
