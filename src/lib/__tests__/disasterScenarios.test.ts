import { describe, expect, it } from "vitest";
import { AREA_PRESETS, PRESET_QUICK_LIST, resolvePresetArea } from "../areaPresets";
import {
  DISASTER_SCENARIOS,
  DISASTER_SCENARIO_IDS,
  JP_DISASTER_SCENARIO_IDS,
  US_DISASTER_SCENARIO_IDS,
  getAllowedScenarioIdsForArea,
  getAreaCountry,
  getEffectiveScenarioId,
  inferAreaDisasterProfile,
  isScenarioAllowedForArea,
} from "../disasterScenarios";
import { getCitationLabel } from "../i18n";
import { estimateUsWinterLowC } from "../postalResolver";
import { GAUGE_KEYS } from "../simulation";

describe("disasterScenarios catalog & inference", () => {
  it("defines complete bilingual metadata, country tags, stats, failure notes, and official https citations for all 4 scenarios", () => {
    expect(DISASTER_SCENARIO_IDS).toEqual([
      "nankai_trough",
      "cascadia_csz",
      "san_andreas_shakeout",
      "new_madrid_nmsz",
    ]);
    expect(JP_DISASTER_SCENARIO_IDS).toEqual(["nankai_trough"]);
    expect(US_DISASTER_SCENARIO_IDS).toEqual([
      "cascadia_csz",
      "san_andreas_shakeout",
      "new_madrid_nmsz",
    ]);
    expect(DISASTER_SCENARIOS.nankai_trough.shortLabel).toEqual({
      en: "Nankai Trough",
      ja: "南海トラフ",
    });

    for (const id of DISASTER_SCENARIO_IDS) {
      const profile = DISASTER_SCENARIOS[id];
      expect(profile.id).toBe(id);
      expect(profile.country).toBe(id === "nankai_trough" ? "JP" : "US");
      expect(profile.shortLabel.en.trim().length).toBeGreaterThan(0);
      expect(profile.shortLabel.ja.trim().length).toBeGreaterThan(0);
      expect(profile.title.en.trim().length).toBeGreaterThan(0);
      expect(profile.title.ja.trim().length).toBeGreaterThan(0);
      expect(profile.authority.en.trim().length).toBeGreaterThan(0);
      expect(profile.authority.ja.trim().length).toBeGreaterThan(0);
      expect(profile.selfSufficiencyBadge.en.trim().length).toBeGreaterThan(0);
      expect(profile.selfSufficiencyBadge.ja.trim().length).toBeGreaterThan(0);
      expect(profile.beyond72hGuidance.en.trim().length).toBeGreaterThan(0);
      expect(profile.beyond72hGuidance.ja.trim().length).toBeGreaterThan(0);
      expect(profile.keyStats.length).toBe(4);
      for (const stat of profile.keyStats) {
        expect(stat.label.en.trim().length).toBeGreaterThan(0);
        expect(stat.label.ja.trim().length).toBeGreaterThan(0);
        expect(stat.value.en.trim().length).toBeGreaterThan(0);
        expect(stat.value.ja.trim().length).toBeGreaterThan(0);
      }
      for (const key of GAUGE_KEYS) {
        expect(profile.failureContextNote[key].en.trim().length).toBeGreaterThan(0);
        expect(profile.failureContextNote[key].ja.trim().length).toBeGreaterThan(0);
      }
      expect(profile.officialCitations.length).toBeGreaterThanOrEqual(2);
      for (const cite of profile.officialCitations) {
        expect(cite.url.startsWith("https://")).toBe(true);
        const enLabel = getCitationLabel(cite, "en");
        const jaLabel = getCitationLabel(cite, "ja");
        expect(enLabel.length).toBeGreaterThan(0);
        expect(jaLabel.length).toBeGreaterThan(0);
        expect(enLabel).not.toMatch(/[\u3040-\u30ff\u4e00-\u9faf]/);
        expect(enLabel).not.toMatch(/^https?:\/\//);
        expect(jaLabel).not.toMatch(/^https?:\/\//);
      }
    }
  });

  it("includes all 7 quick-select presets with scenario metadata and localized citations", () => {
    expect(PRESET_QUICK_LIST.map((p) => p.code)).toEqual([
      "182-0026",
      "530-0001",
      "420-0853",
      "060-0001",
      "98109",
      "90012",
      "38103",
    ]);
    for (const entry of PRESET_QUICK_LIST) {
      const preset = AREA_PRESETS[entry.code];
      expect(preset).toBeDefined();
      expect(preset.defaultScenarioId).toBeDefined();
      expect(preset.tsunamiBand).toBeDefined();
      expect(preset.tsunamiSummary?.en.trim().length).toBeGreaterThan(0);
      expect(preset.tsunamiSummary?.ja.trim().length).toBeGreaterThan(0);
      for (const cite of preset.citations) {
        const enLabel = getCitationLabel(cite, "en");
        const jaLabel = getCitationLabel(cite, "ja");
        expect(enLabel).not.toMatch(/[\u3040-\u30ff\u4e00-\u9faf]/);
        expect(jaLabel.length).toBeGreaterThan(0);
      }
    }
  });

  it("infers Nankai Trough regional tsunami bands across Japan", () => {
    expect(inferAreaDisasterProfile(AREA_PRESETS["182-0026"]).tsunamiBand).toBe(
      "bay_inland",
    );
    expect(
      inferAreaDisasterProfile(AREA_PRESETS["182-0026"]).tsunamiHeadline.en,
    ).toContain("3m");

    const shizuoka = inferAreaDisasterProfile(AREA_PRESETS["420-0853"]);
    expect(shizuoka.scenarioId).toBe("nankai_trough");
    expect(shizuoka.tsunamiBand).toBe("pacific_extreme");
    expect(shizuoka.tsunamiSummary.en).toContain("33m");

    const kochi = inferAreaDisasterProfile({ postalArea: "780-0850" });
    expect(kochi.scenarioId).toBe("nankai_trough");
    expect(kochi.tsunamiBand).toBe("pacific_extreme");
    expect(kochi.tsunamiSummary.en).toContain("34m");

    const osaka = inferAreaDisasterProfile(AREA_PRESETS["530-0001"]);
    expect(osaka.scenarioId).toBe("nankai_trough");
    expect(osaka.tsunamiBand).toBe("bay_inland");
    expect(osaka.tsunamiSummary.en).toContain("Osaka Bay");

    const sapporo = inferAreaDisasterProfile(AREA_PRESETS["060-0001"]);
    expect(sapporo.scenarioId).toBe("nankai_trough");
    expect(sapporo.tsunamiBand).toBe("distant_national");

    const aichi = inferAreaDisasterProfile({ postalArea: "460-0001" });
    expect(aichi.scenarioId).toBe("nankai_trough");
    expect(aichi.tsunamiBand).toBe("pacific_major");
    expect(aichi.tsunamiSummary.en).toContain("22m");

    const miyazaki = inferAreaDisasterProfile({ postalArea: "880-0805" });
    expect(miyazaki.scenarioId).toBe("nankai_trough");
    expect(miyazaki.tsunamiBand).toBe("pacific_major");
    expect(miyazaki.tsunamiSummary.en).toContain("17m");

    const tokyoIslands = inferAreaDisasterProfile({ postalArea: "100-0101" });
    expect(tokyoIslands.tsunamiBand).toBe("pacific_extreme");
    expect(tokyoIslands.tsunamiSummary.en).toContain("31m");
  });

  it("infers US official scenarios from presets, ZIP codes, and city names", () => {
    expect(inferAreaDisasterProfile(AREA_PRESETS["98109"]).scenarioId).toBe(
      "cascadia_csz",
    );
    expect(inferAreaDisasterProfile(AREA_PRESETS["90012"]).scenarioId).toBe(
      "san_andreas_shakeout",
    );
    expect(inferAreaDisasterProfile(AREA_PRESETS["38103"]).scenarioId).toBe(
      "new_madrid_nmsz",
    );
    expect(inferAreaDisasterProfile({ postalArea: "97204" }).scenarioId).toBe(
      "cascadia_csz",
    );
    expect(inferAreaDisasterProfile({ postalArea: "95501" }).scenarioId).toBe(
      "cascadia_csz",
    );
    expect(inferAreaDisasterProfile({ postalArea: "94102" }).scenarioId).toBe(
      "san_andreas_shakeout",
    );
    expect(inferAreaDisasterProfile({ postalArea: "63101" }).scenarioId).toBe(
      "new_madrid_nmsz",
    );
    expect(resolvePresetArea("Los Angeles").defaultScenarioId).toBe(
      "san_andreas_shakeout",
    );
    expect(resolvePresetArea("メンフィス").defaultScenarioId).toBe(
      "new_madrid_nmsz",
    );
    expect(resolvePresetArea("静岡").defaultScenarioId).toBe("nankai_trough");
    expect(resolvePresetArea("静岡").tsunamiBand).toBe("pacific_extreme");
    expect(estimateUsWinterLowC("CA")).toBe(9);
    expect(estimateUsWinterLowC("WA")).toBe(2);
    expect(estimateUsWinterLowC("TN")).toBe(1);
    expect(estimateUsWinterLowC("IL")).toBe(-7);
  });

  it("restricts selectable scenarios by country and clamps cross-country overrides", () => {
    for (const jpCode of ["182-0026", "530-0001", "420-0853", "060-0001"] as const) {
      const area = AREA_PRESETS[jpCode];
      expect(getAreaCountry(area)).toBe("JP");
      expect(getAllowedScenarioIdsForArea(area)).toEqual(["nankai_trough"]);
      expect(isScenarioAllowedForArea(area, "nankai_trough")).toBe(true);
      expect(isScenarioAllowedForArea(area, "cascadia_csz")).toBe(false);
      expect(getEffectiveScenarioId(area, "cascadia_csz")).toBe("nankai_trough");
    }

    for (const usCode of ["98109", "90012", "38103"] as const) {
      const area = AREA_PRESETS[usCode];
      expect(getAreaCountry(area)).toBe("US");
      expect(getAllowedScenarioIdsForArea(area)).toEqual([
        "cascadia_csz",
        "san_andreas_shakeout",
        "new_madrid_nmsz",
      ]);
      expect(isScenarioAllowedForArea(area, "nankai_trough")).toBe(false);
      expect(isScenarioAllowedForArea(area, "san_andreas_shakeout")).toBe(true);
    }

    expect(getEffectiveScenarioId(AREA_PRESETS["98109"], "nankai_trough")).toBe(
      "cascadia_csz",
    );
    expect(
      getEffectiveScenarioId(AREA_PRESETS["98109"], "san_andreas_shakeout"),
    ).toBe("san_andreas_shakeout");
  });

  it("infers US country and US scenarios for non-preset US cities and text queries", () => {
    for (const query of [
      "New York",
      "Chicago",
      "Boston, MA",
      "ニューヨーク",
      "アメリカ",
      "Washington, DC",
    ]) {
      const inferred = inferAreaDisasterProfile({ postalArea: query });
      expect(inferred.country, query).toBe("US");
      expect(inferred.scenarioId, query).not.toBe("nankai_trough");
      expect(inferred.scenarioId, query).toBe("new_madrid_nmsz");
    }

    const ny = resolvePresetArea("New York");
    expect(ny.country).toBe("US");
    expect(ny.defaultScenarioId).toBe("new_madrid_nmsz");
    expect(ny.citations[0]?.url).toContain("ready.gov");
    expect(ny.isEstimate).toBe(true);
    expect(ny.areaLabel.en).not.toMatch(/offline estimate/i);
    expect(ny.areaLabel.ja).not.toContain("オフライン推定");

    for (const curated of [
      AREA_PRESETS["182-0026"],
      resolvePresetArea("182-0011"),
      resolvePresetArea("98109"),
    ]) {
      expect(curated.isEstimate).toBeFalsy();
    }
  });
});
