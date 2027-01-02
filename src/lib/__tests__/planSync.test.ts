import { describe, expect, it } from "vitest";
import { AREA_PRESETS } from "../areaPresets";
import {
  BUDDY_ROLE_PRESETS,
  DEFAULT_BUDDY_ROLE_ID,
  buildHouseholdPlanPayload,
  computePlanSyncFingerprint,
  getBuddyRoleLabel,
  hasUnsavedPlanChanges,
  localizeBuddyRoleDisplay,
  resolveBuddyRoleId,
  restorePlanStateFromRecord,
  sanitizeAreaSnapshot,
  sanitizeDeficitChecked,
  sanitizeHttpUrl,
  sanitizeSupplementalChecked,
} from "../planSync";
import {
  DEFAULT_HOUSEHOLD_PROFILE,
  DEFAULT_HOUSEHOLD_STOCK,
  DEFAULT_SUPPLEMENTAL_CHECKED,
  getFullRecommendedStock,
} from "../simulation";
import type {
  AreaLookupResult,
  HouseholdPlanRecord,
  StockDeficitId,
  SupplementalChecklistState,
} from "../types";

const chofu = AREA_PRESETS["182-0026"];
const seattle = AREA_PRESETS["98109"];

describe("planSync — Zero-PII structured cloud sync", () => {
  it("defines 5 fixed bilingual buddy role presets and resolves legacy strings safely", () => {
    expect(BUDDY_ROLE_PRESETS).toHaveLength(5);
    expect(resolveBuddyRoleId("supply_sharing")).toBe("supply_sharing");
    expect(
      resolveBuddyRoleId("invalid_free_text", "給水拠点の往復・安否確認"),
    ).toBe("water_and_checkin");
    expect(
      resolveBuddyRoleId(
        undefined,
        "Share official municipal & relief updates",
      ),
    ).toBe("info_relay");
    expect(
      resolveBuddyRoleId(undefined, "Arbitrary user note with phone 090-1234-5678"),
    ).toBe(DEFAULT_BUDDY_ROLE_ID);

    expect(
      localizeBuddyRoleDisplay("Share spare water, batteries & warmth gear", "ja"),
    ).toBe(getBuddyRoleLabel("supply_sharing", "ja"));
    expect(localizeBuddyRoleDisplay("予備の水・電池・防寒具の融通", "en")).toBe(
      getBuddyRoleLabel("supply_sharing", "en"),
    );
    expect(localizeBuddyRoleDisplay("Custom legacy role", "ja")).toBe(
      "Custom legacy role",
    );
  });

  it("forces private_notes empty, strips PII from postal/query keys, filters URLs, and clamps values", () => {
    const dirtyArea: AreaLookupResult = {
      ...chofu,
      queryKey: "182-0026 Chofu 1-2-3 Apt 4B",
      postalArea: "182-0026 3丁目5番 090-1234-5678",
      winterLowC: -999,
      walkMinutes: 999,
      citations: [
        { title: "Evil JS", url: "javascript:alert(1)" },
        { title: "Data URI", url: "data:text/html,hi" },
        { title: "File URI", url: "file:///etc/passwd" },
        {
          title: "Official City",
          url: "https://user:pass@www.city.chofu.lg.jp/020090/p013113.html",
        },
        { title: "HTTP OK", url: "http://example.gov/shelter" },
      ],
    };

    const payload = buildHouseholdPlanPayload({
      lang: "en",
      area: dirtyArea,
      scenarioId: "nankai_trough",
      waterGuess: 3,
      profile: { ...DEFAULT_HOUSEHOLD_PROFILE, adults: 99, children: -3 },
      stock: { ...DEFAULT_HOUSEHOLD_STOCK, waterLiters: 999, gasCans: -2 },
      deficitChecked: {
        water: true,
        invalid_key: true,
        toilets: false,
      } as Partial<Record<StockDeficitId, boolean>>,
      supplementalChecked: {
        ...DEFAULT_SUPPLEMENTAL_CHECKED,
        cash: true,
        extra_bad_key: true,
      } as SupplementalChecklistState,
      starterDeckIds: ["water_12l"],
      winningDeckIds: ["water_12l", "portable_toilets"],
      bestRank: "S",
      buddyRoleId: "shelter_meetup",
      isShareEnabled: true,
    });

    expect(payload.private_notes).toBe("");
    expect(payload.buddy_role_id).toBe("shelter_meetup");
    expect(payload.buddy_role).toBe(getBuddyRoleLabel("shelter_meetup", "en"));
    expect(payload.postal_area).toBe("182-0026");
    expect(payload.area_snapshot.postalArea).toBe("182-0026");
    expect(payload.area_snapshot.queryKey).not.toContain("1-2-3");
    expect(payload.area_snapshot.queryKey).not.toContain("Apt 4B");
    expect(payload.area_snapshot.winterLowC).toBe(-40);
    expect(payload.area_snapshot.walkMinutes).toBe(120);
    expect(payload.area_snapshot.citations.map((c) => c.url)).toEqual([
      "https://www.city.chofu.lg.jp/020090/p013113.html",
      "http://example.gov/shelter",
    ]);
    expect(payload.shelter_source_url).toBe(
      "https://www.city.chofu.lg.jp/020090/p013113.html",
    );
    expect(payload.household_profile.adults).toBe(4);
    expect(payload.household_profile.children).toBe(0);
    expect(payload.household_profile.hasInfant).toBe(false);
    expect(payload.household_stock.waterLiters).toBe(96);
    expect(payload.household_stock.gasCans).toBe(0);
    expect(payload.deficit_checked).toEqual({ water: true });
    expect(payload.supplemental_checked).toEqual({
      water_bag: false,
      hygiene_pack: false,
      kairo: false,
      radio: false,
      cash: true,
    });
  });

  it("rejects isEstimate areas, invalid URLs, and unknown checklist keys", () => {
    const est = sanitizeAreaSnapshot({
      ...seattle,
      isEstimate: true,
    });
    expect(est.postalArea).toBe(chofu.postalArea);

    expect(sanitizeHttpUrl("javascript:void(0)")).toBe("");
    expect(sanitizeHttpUrl("ftp://example.com")).toBe("");
    expect(sanitizeHttpUrl("not a url")).toBe("");
    expect(sanitizeHttpUrl("https://www.city.chofu.lg.jp/")).toBe(
      "https://www.city.chofu.lg.jp/",
    );

    expect(
      sanitizeDeficitChecked({ water: true, nope: true, gasCans: "yes" }),
    ).toEqual({ water: true });
    expect(
      sanitizeSupplementalChecked({ radio: true, bad: true, cash: "1" }),
    ).toEqual({
      ...DEFAULT_SUPPLEMENTAL_CHECKED,
      radio: true,
    });
  });

  it("round-trips structured records and gracefully restores legacy rows with empty jsonb", () => {
    const fullStock = getFullRecommendedStock({
      adults: 3,
      children: 1,
      hasInfant: false,
      hasMeds: false,
      hasCar: false,
    });
    const payload = buildHouseholdPlanPayload({
      lang: "en",
      area: seattle,
      scenarioId: "cascadia_csz",
      waterGuess: 3,
      profile: {
        adults: 3,
        children: 1,
        hasInfant: false,
        hasMeds: false,
        hasCar: false,
      },
      stock: fullStock,
      deficitChecked: { water: true },
      supplementalChecked: { ...DEFAULT_SUPPLEMENTAL_CHECKED, cash: true },
      starterDeckIds: ["water_12l"],
      winningDeckIds: ["water_12l", "thermal_kit"],
      bestRank: "S",
      buddyRoleId: "supply_sharing",
      isShareEnabled: false,
    });

    const record: HouseholdPlanRecord = {
      id: 1,
      owner_id: "user_1",
      share_token: "11111111-1111-4111-8111-111111111111",
      created_at: "2027-01-02T00:00:00.000Z",
      ...payload,
    };

    const restored = restorePlanStateFromRecord(record);
    expect(restored.area.postalArea).toBe("98109");
    expect(restored.scenarioId).toBe("cascadia_csz");
    expect(restored.waterGuess).toBe(3);
    expect(restored.profile.adults).toBe(3);
    expect(restored.profile.children).toBe(1);
    expect(restored.stock.waterLiters).toBe(fullStock.waterLiters);
    expect(restored.deficitChecked).toEqual({ water: true });
    expect(restored.supplementalChecked.cash).toBe(true);
    expect(restored.buddyRoleId).toBe("supply_sharing");
    expect(restored.bestRank).toBe("S");

    // Legacy row fallback (empty jsonb columns)
    const legacyRecord: HouseholdPlanRecord = {
      id: 2,
      owner_id: "user_1",
      area_label: "Queen Anne, Seattle (98109)",
      postal_area: "98109",
      meeting_shelter: "Queen Anne Community Center",
      shelter_source_url: "https://www.seattle.gov/emergency-management",
      shelter_source_title: "Seattle OEM",
      water_station: "Seattle Center Water Point",
      winter_low_c: 2,
      walk_minutes: 11,
      starter_deck_ids: ["water_12l"],
      winning_deck_ids: ["water_12l"],
      shared_checklist: [],
      best_rank: "A",
      private_notes: "",
      buddy_role: "Water-station run & safety check-in",
      buddy_role_id: "water_and_checkin",
      water_guess: 1,
      household_profile: {},
      household_stock: {},
      scenario_id: "nankai_trough",
      area_snapshot: {},
      deficit_checked: {},
      supplemental_checked: {},
      share_token: "22222222-2222-4222-8222-222222222222",
      is_share_enabled: false,
      created_at: "2026-12-30T00:00:00.000Z",
      updated_at: "2026-12-30T00:00:00.000Z",
    };

    const legacyRestored = restorePlanStateFromRecord(legacyRecord);
    expect(legacyRestored.area.postalArea).toBe("98109");
    expect(legacyRestored.scenarioId).toBe("cascadia_csz");
    expect(legacyRestored.buddyRoleId).toBe("water_and_checkin");
    expect(legacyRestored.profile).toEqual(DEFAULT_HOUSEHOLD_PROFILE);
    expect(legacyRestored.stock).toEqual(DEFAULT_HOUSEHOLD_STOCK);
  });

  it("ignores updated_at and detects meaningful state changes in fingerprint", () => {
    const base = {
      lang: "en" as const,
      area: chofu,
      scenarioId: "nankai_trough" as const,
      waterGuess: 1 as const,
      profile: DEFAULT_HOUSEHOLD_PROFILE,
      stock: DEFAULT_HOUSEHOLD_STOCK,
      deficitChecked: {},
      supplementalChecked: DEFAULT_SUPPLEMENTAL_CHECKED,
      starterDeckIds: ["water_12l" as const],
      winningDeckIds: ["water_12l" as const],
      bestRank: "S" as const,
      buddyRoleId: "water_and_checkin" as const,
      isShareEnabled: false,
    };
    const p1 = buildHouseholdPlanPayload(base);
    const p2 = {
      ...buildHouseholdPlanPayload(base),
      updated_at: "2099-01-01T00:00:00.000Z",
    };
    const p3 = buildHouseholdPlanPayload({
      ...base,
      buddyRoleId: "info_relay",
    });

    expect(computePlanSyncFingerprint(p1)).toBe(computePlanSyncFingerprint(p2));
    expect(computePlanSyncFingerprint(p1)).not.toBe(
      computePlanSyncFingerprint(p3),
    );
  });

  it("evaluates hasUnsavedPlanChanges for guest, loading, error, initial save, and fingerprint diffs", () => {
    expect(
      hasUnsavedPlanChanges({
        isSignedIn: false,
        syncStatus: "idle",
        hasSavedPlan: false,
        currentFingerprint: "a",
        lastSyncedFingerprint: null,
      }),
    ).toBe(false);

    expect(
      hasUnsavedPlanChanges({
        isSignedIn: true,
        syncStatus: "loading",
        hasSavedPlan: false,
        currentFingerprint: "a",
        lastSyncedFingerprint: null,
      }),
    ).toBe(false);

    expect(
      hasUnsavedPlanChanges({
        isSignedIn: true,
        syncStatus: "error",
        hasSavedPlan: true,
        currentFingerprint: "a",
        lastSyncedFingerprint: "a",
      }),
    ).toBe(true);

    expect(
      hasUnsavedPlanChanges({
        isSignedIn: true,
        syncStatus: "idle",
        hasSavedPlan: false,
        currentFingerprint: "a",
        lastSyncedFingerprint: null,
      }),
    ).toBe(true);

    expect(
      hasUnsavedPlanChanges({
        isSignedIn: true,
        syncStatus: "saved",
        hasSavedPlan: true,
        currentFingerprint: "a",
        lastSyncedFingerprint: "a",
      }),
    ).toBe(false);

    expect(
      hasUnsavedPlanChanges({
        isSignedIn: true,
        syncStatus: "saved",
        hasSavedPlan: true,
        currentFingerprint: "b",
        lastSyncedFingerprint: "a",
      }),
    ).toBe(true);
  });
});
