import { describe, expect, it } from "vitest";
import { computeGaugeBarGeometry } from "../../components/SurvivalGauges";
import { AREA_PRESETS, PRESET_QUICK_LIST } from "../areaPresets";
import { getAllowedScenarioIdsForArea } from "../disasterScenarios";
import {
  DEFAULT_HOUSEHOLD_PROFILE,
  DEFAULT_HOUSEHOLD_STOCK,
  applyDeficitFix,
  applyTurnChoice,
  computeStockDeficits,
  createInitialState,
  getFridgeCardChecklist,
  getFullRecommendedStock,
  getStockTargets,
  getTurnScenario,
  isChoiceAvailable,
  normalizeHouseholdProfile,
  previewTurnChoice,
  runFullSimulation,
} from "../simulation";
import type { ChoiceId } from "../types";

const chofu = AREA_PRESETS["182-0026"];
const seattle = AREA_PRESETS["98109"];
const sapporo = AREA_PRESETS["060-0001"];

const defaultProfile = DEFAULT_HOUSEHOLD_PROFILE;
const defaultStock = DEFAULT_HOUSEHOLD_STOCK;
const fullStock = getFullRecommendedStock(defaultProfile);

describe("Survive72 targets & exact deficits (Issue #5)", () => {
  it("computes household targets accurately and disables infant flag when children = 0", () => {
    const t4 = getStockTargets(defaultProfile);
    expect(t4.people).toBe(4);
    expect(t4.infantActive).toBe(true);
    expect(t4.waterL).toBe(36);
    expect(t4.foodMeals).toBe(36);
    expect(t4.toiletUsers).toBe(3);
    expect(t4.toilets).toBe(50);
    expect(t4.diapers).toBe(25);
    expect(t4.batteryCap).toBe(2);
    expect(t4.hasLight).toBe(true);
    expect(t4.gasCans).toBe(6);
    expect(t4.warmthLevel).toBe(3);
    expect(t4.neighborLevel).toBe(3);

    const soloProfile = normalizeHouseholdProfile({
      adults: 1,
      children: 0,
      hasInfant: true,
      hasMeds: false,
      hasCar: false,
    });
    expect(soloProfile.hasInfant).toBe(false);
    const t1 = getStockTargets(soloProfile);
    expect(t1.people).toBe(1);
    expect(t1.infantActive).toBe(false);
    expect(t1.waterL).toBe(9);
    expect(t1.foodMeals).toBe(9);
    expect(t1.toilets).toBe(20);
    expect(t1.diapers).toBe(0);
    expect(t1.batteryCap).toBe(1);
  });

  it("reports ALL partial and missing deficits (no ID-exclusion bug)", () => {
    const deficits = computeStockDeficits(defaultProfile, defaultStock);
    const ids = deficits.map((d) => d.id);
    expect(ids).toEqual([
      "water",
      "foodMeals",
      "toilets",
      "diapers",
      "power",
      "gasCans",
      "warmthLevel",
      "neighborLevel",
    ]);

    const water = deficits.find((d) => d.id === "water")!;
    expect(water.plusText.ja).toContain("プラス 24L");

    const diapers = deficits.find((d) => d.id === "diapers")!;
    expect(diapers.plusText.ja).toContain("プラス 15枚以上");
    expect(diapers.title.ja).not.toContain("おしりふき");

    const power = deficits.find((d) => d.id === "power")!;
    expect(power.plusText.ja).toContain("バッテリー容量追加");
    expect(power.plusText.ja).toContain("LEDランタン");
  });

  it("reports battery-only, light-only, or zero power deficit accurately", () => {
    const baseFull = getFullRecommendedStock(defaultProfile);

    // Battery short only (2 adults need 20k)
    const capOnly = computeStockDeficits(defaultProfile, {
      ...baseFull,
      batteryCap: 1,
      hasLight: true,
    });
    expect(capOnly.map((d) => d.id)).toEqual(["power"]);
    expect(capOnly[0].plusText.ja).toContain("バッテリー容量追加");
    expect(capOnly[0].plusText.ja).not.toContain("LEDランタン");

    // Light missing only
    const lightOnly = computeStockDeficits(defaultProfile, {
      ...baseFull,
      batteryCap: 2,
      hasLight: false,
    });
    expect(lightOnly.map((d) => d.id)).toEqual(["power"]);
    expect(lightOnly[0].plusText.ja).toContain("LEDランタン");
    expect(lightOnly[0].plusText.ja).not.toContain("バッテリー");

    // 1 adult with 10k mAh + light -> ZERO power deficit
    const solo = normalizeHouseholdProfile({
      adults: 1,
      children: 0,
      hasInfant: false,
      hasMeds: false,
      hasCar: false,
    });
    const soloFull = getFullRecommendedStock(solo);
    expect(
      computeStockDeficits(solo, {
        ...soloFull,
        batteryCap: 1,
        hasLight: true,
      }),
    ).toHaveLength(0);
  });

  it("handles 0L water, omits diapers when infant is off, and resolves each deficit via applyDeficitFix", () => {
    const noInfant = normalizeHouseholdProfile({
      adults: 2,
      children: 1,
      hasInfant: false,
      hasMeds: false,
      hasCar: false,
    });
    const defs = computeStockDeficits(noInfant, {
      ...defaultStock,
      waterLiters: 0,
    });
    expect(defs.find((d) => d.id === "diapers")).toBeUndefined();
    expect(defs.find((d) => d.id === "water")?.plusText.ja).toContain("プラス 27L");

    let current = { ...defaultStock };
    for (const def of computeStockDeficits(defaultProfile, current)) {
      current = applyDeficitFix(defaultProfile, current, def.id);
    }
    expect(computeStockDeficits(defaultProfile, current)).toHaveLength(0);

    const cardItems = getFridgeCardChecklist(defaultProfile, current, "ja");
    expect(cardItems).toHaveLength(8);
    expect(cardItems.every((c) => c.ok)).toBe(true);
    expect(cardItems.map((c) => c.text).join(" ")).not.toContain("おしりふき");
    expect(cardItems.map((c) => c.text).join(" ")).not.toContain("バディ");
  });
});

describe("Survive72 simulation engine", () => {
  it("fails Starter Stock reliably at Hour 36 on default B choices", () => {
    const res = runFullSimulation(
      defaultProfile,
      defaultStock,
      ["B", "B", "B", "B", "B", "B"],
      chofu,
    );
    expect(res.survived).toBe(false);
    expect(res.rank).toBeNull();
    expect(res.failedHour).toBe(36);
    expect(res.failedGauge).toBe("sanitation");
    expect(res.failure?.recommendedDeficits).toContain("toilets");
  });

  it("proves Starter Stock fails before Hour 72 on EVERY reachable choice permutation across ALL 7 presets and allowed scenarios", () => {
    let testedPairs = 0;
    for (const preset of PRESET_QUICK_LIST) {
      const area = AREA_PRESETS[preset.code];
      for (const scenarioId of getAllowedScenarioIdsForArea(area)) {
        testedPairs++;
        let survivedCount = 0;
        let totalPaths = 0;

        function dfs(state: ReturnType<typeof createInitialState>) {
          if (state.finished) {
            totalPaths++;
            if (state.survived) survivedCount++;
            return;
          }
          const scenario = getTurnScenario(state.turnIndex, state.location);
          if (!scenario) return;
          for (const choice of scenario.choices) {
            if (!isChoiceAvailable(choice, state.stock)) continue;
            dfs(applyTurnChoice(state, choice.id));
          }
        }

        dfs(createInitialState(defaultProfile, defaultStock, area, scenarioId));
        expect(totalPaths, `${scenarioId} / ${preset.code}`).toBeGreaterThan(0);
        expect(survivedCount, `${scenarioId} / ${preset.code}`).toBe(0);
      }
    }
    expect(testedPairs).toBe(13);
  });

  it("differentiates hasLight on Night 1 (Turn 1) and Last Night (Turn 4)", () => {
    const withLight = createInitialState(defaultProfile, fullStock, chofu);
    const noLight = createInitialState(
      defaultProfile,
      { ...fullStock, hasLight: false },
      chofu,
    );

    const t1WithLight = applyTurnChoice(applyTurnChoice(withLight, "A"), "A");
    const t1NoLight = applyTurnChoice(applyTurnChoice(noLight, "A"), "A");
    expect(t1NoLight.gauges.power).toBeLessThan(t1WithLight.gauges.power);
    expect(t1WithLight.gauges.power - t1NoLight.gauges.power).toBe(14);

    const t4WithLight = runFullSimulation(
      defaultProfile,
      fullStock,
      ["A", "A", "A", "A", "A"],
      chofu,
    );
    const t4NoLight = runFullSimulation(
      defaultProfile,
      { ...fullStock, hasLight: false },
      ["A", "A", "A", "A", "A"],
      chofu,
    );
    expect(t4NoLight.finalGauges.power).toBeLessThan(t4WithLight.finalGauges.power);
  });

  it("differentiates batteryCap on Day 2-3 turns for 2+ adults", () => {
    const bat20k = createInitialState(defaultProfile, fullStock, chofu);
    const bat10k = createInitialState(
      defaultProfile,
      { ...fullStock, batteryCap: 1 },
      chofu,
    );

    // Day 2 Turn 2 preview delta differs significantly
    const s20 = applyTurnChoice(applyTurnChoice(bat20k, "A"), "A");
    const s10 = applyTurnChoice(applyTurnChoice(bat10k, "A"), "A");
    const p20 = previewTurnChoice(s20, "A")!;
    const p10 = previewTurnChoice(s10, "A")!;
    expect(p10.baseDrain.power).toBeLessThan(p20.baseDrain.power);
    expect(p20.baseDrain.power - p10.baseDrain.power).toBe(7);
  });

  it("fails before Hour 72 when drinking water is 0L even if all other stock is full", () => {
    const res = runFullSimulation(
      defaultProfile,
      { ...fullStock, waterLiters: 0 },
      ["A", "A", "A", "A", "A", "A"],
      chofu,
    );
    expect(res.survived).toBe(false);
    expect(res.failedGauge).toBe("water");
  });

  it("fixes T1-C power load, T3-C sanitation advantage, T5-C power inversion, and T6-B food inversion", () => {
    const t0State = createInitialState(defaultProfile, defaultStock, chofu);
    const t0B = previewTurnChoice(t0State, "B")!;
    const t0C = previewTurnChoice(t0State, "C")!;
    expect(t0C.netDelta.power).toBeLessThanOrEqual(-20);
    expect(t0C.netDelta.warmth).toBeGreaterThan(t0B.netDelta.warmth);

    const t2State = applyTurnChoice(applyTurnChoice(t0State, "B"), "B");
    const t2B = previewTurnChoice(t2State, "B")!;
    const t2C = previewTurnChoice(t2State, "C")!;
    expect(t2C.rawDelta.sanitation - t2B.rawDelta.sanitation).toBeGreaterThanOrEqual(25);
    expect(t2C.rawDelta.warmth).toBeLessThan(t2B.rawDelta.warmth - 15);

    const fullRec = createInitialState(defaultProfile, fullStock, chofu);
    const t4State = applyTurnChoice(
      applyTurnChoice(applyTurnChoice(applyTurnChoice(fullRec, "A"), "A"), "A"),
      "A",
    );
    const t4B = previewTurnChoice(t4State, "B")!;
    const t4C = previewTurnChoice(t4State, "C")!;
    expect(t4C.netDelta.power).toBeGreaterThan(t4B.netDelta.power);
    expect(t4C.netDelta.power).toBeGreaterThanOrEqual(-8);
    expect(t4C.netDelta.power).toBeLessThanOrEqual(-1);
    expect(t4C.netDelta.warmth).toBeLessThan(t4B.netDelta.warmth);

    const t5State = applyTurnChoice(t4State, "A");
    const t5A = previewTurnChoice(t5State, "A")!;
    const t5B = previewTurnChoice(t5State, "B")!;
    expect(t5B.rawDelta.water).toBeGreaterThanOrEqual(t5A.rawDelta.water);
    expect(t5B.netDelta.warmth).toBeLessThan(t5A.netDelta.warmth);
  });

  it("reports every depleted gauge in preview and failure diagnosis when multiple gauges hit 0", () => {
    const customState = {
      ...createInitialState(defaultProfile, defaultStock, chofu),
      turnIndex: 1,
      hour: 12,
      gauges: { warmth: 10, water: 100, sanitation: 20, power: 100 },
    };
    const preview = previewTurnChoice(customState, "C")!;
    expect(preview.willFail).toBe(true);
    expect(preview.failedGauges).toContain("warmth");
    expect(preview.failedGauges).toContain("sanitation");

    const failed = applyTurnChoice(customState, "C");
    expect(failed.survived).toBe(false);
    expect(failed.failure?.failedGauges).toEqual(preview.failedGauges);
  });

  it("branches location between home and shelter and changes subsequent turn scenarios", () => {
    let state = createInitialState(defaultProfile, fullStock, chofu);
    expect(state.location).toBe("home");

    state = applyTurnChoice(state, "A");
    expect(state.location).toBe("home");
    state = applyTurnChoice(state, "C");
    expect(state.location).toBe("shelter");

    for (let turn = 2; turn <= 5; turn++) {
      const homeScenario = getTurnScenario(turn, "home")!;
      const shelterScenario = getTurnScenario(turn, "shelter")!;
      expect(shelterScenario.titleKey).not.toBe(homeScenario.titleKey);
    }

    for (let turn = 2; turn <= 5; turn++) {
      const preview = previewTurnChoice(state, "A");
      expect(preview).not.toBeNull();
      const next = applyTurnChoice(state, "A");
      expect(preview!.gaugesAfter).toEqual(next.gauges);
      expect(next.location).toBe("shelter");
      state = next;
    }

    let branchState = createInitialState(defaultProfile, fullStock, chofu);
    branchState = applyTurnChoice(branchState, "A");
    branchState = applyTurnChoice(branchState, "A");
    branchState = applyTurnChoice(branchState, "C");
    expect(branchState.location).toBe("shelter");

    let returnState = createInitialState(defaultProfile, fullStock, chofu);
    returnState = applyTurnChoice(returnState, "A");
    returnState = applyTurnChoice(returnState, "C");
    expect(returnState.location).toBe("shelter");
    returnState = applyTurnChoice(returnState, "C");
    expect(returnState.location).toBe("home");
  });

  it("produces lower warmth and power when evacuating to shelter vs prepared home stay", () => {
    const homeRun = runFullSimulation(
      defaultProfile,
      fullStock,
      ["A", "A", "A", "A", "A", "A"],
      chofu,
    );
    const shelterRun = runFullSimulation(
      defaultProfile,
      fullStock,
      ["A", "C", "A", "A", "A", "A"],
      chofu,
    );

    expect(homeRun.finalLocation).toBe("home");
    expect(shelterRun.finalLocation).toBe("shelter");
    expect(shelterRun.survived).toBe(true);
    expect(shelterRun.finalGauges.warmth).toBeLessThan(homeRun.finalGauges.warmth);
    expect(shelterRun.finalGauges.power).toBeLessThan(homeRun.finalGauges.power);
  });

  it("keeps frontWidth anchored and drains backWidth monotonically during drop transitions", () => {
    const frames = [100, 97, 92, 84, 76];
    let prevBack = Infinity;
    for (const current of frames) {
      const geo = computeGaugeBarGeometry({ current, after: 76 });
      expect(geo.frontWidth).toBe(76);
      expect(geo.backWidth).toBe(current);
      expect(geo.backWidth).toBeLessThanOrEqual(prevBack);
      prevBack = geo.backWidth;
    }

    const gainFrames = [66, 68, 70, 72, 73];
    let prevFront = -Infinity;
    for (const current of gainFrames) {
      const geo = computeGaugeBarGeometry({ current, after: 73 });
      expect(geo.backWidth).toBe(73);
      expect(geo.frontWidth).toBe(current);
      expect(geo.frontWidth).toBeGreaterThanOrEqual(prevFront);
      prevFront = geo.frontWidth;
    }
  });

  it("clears 72 hours at RANK S with full target stock across ALL 7 presets, allowed scenarios, and with/without car", () => {
    const optimal: ChoiceId[] = ["A", "A", "A", "A", "A", "A"];
    let testedPairs = 0;
    for (const preset of PRESET_QUICK_LIST) {
      const area = AREA_PRESETS[preset.code];
      for (const scenarioId of getAllowedScenarioIdsForArea(area)) {
        testedPairs++;
        for (const hasCar of [true, false]) {
          const prof = { ...defaultProfile, hasCar };
          const res = runFullSimulation(prof, fullStock, optimal, area, scenarioId);
          expect(res.survived, `${scenarioId} / ${preset.code} / car=${hasCar}`).toBe(true);
          expect(res.rank, `${scenarioId} / ${preset.code} / car=${hasCar}`).toBe("S");
          for (const val of Object.values(res.finalGauges)) {
            expect(val).toBeGreaterThanOrEqual(50);
          }
        }
      }
    }
    expect(testedPairs).toBe(13);
  });

  it("differentiates survival gauge profiles across US scenarios on the same area and clamps cross-country scenarios", () => {
    const optimal: ChoiceId[] = ["A", "A", "A", "A", "A", "A"];
    const cascadia = runFullSimulation(defaultProfile, fullStock, optimal, seattle, "cascadia_csz");
    const sanAndreas = runFullSimulation(
      defaultProfile,
      fullStock,
      optimal,
      seattle,
      "san_andreas_shakeout",
    );
    const newMadrid = runFullSimulation(defaultProfile, fullStock, optimal, seattle, "new_madrid_nmsz");

    expect(sanAndreas.finalGauges.water).toBeLessThan(cascadia.finalGauges.water);
    expect(sanAndreas.finalGauges.water).toBeLessThan(newMadrid.finalGauges.water);
    expect(newMadrid.finalGauges.sanitation).toBeLessThan(cascadia.finalGauges.sanitation);

    expect(createInitialState(defaultProfile, fullStock, chofu, "cascadia_csz").scenarioId).toBe(
      "nankai_trough",
    );
    expect(createInitialState(defaultProfile, fullStock, seattle, "nankai_trough").scenarioId).toBe(
      "cascadia_csz",
    );
  });

  it("applies colder night modifier for sub-zero Sapporo and long walk penalty on Seattle", () => {
    const optimal: ChoiceId[] = ["A", "A", "A", "A", "A", "A"];
    const chofuRes = runFullSimulation(defaultProfile, fullStock, optimal, chofu);
    const sapporoRes = runFullSimulation(defaultProfile, fullStock, optimal, sapporo);
    expect(sapporoRes.finalGauges.warmth).toBeLessThan(chofuRes.finalGauges.warmth);

    const chofuWalk = runFullSimulation(
      defaultProfile,
      fullStock,
      ["A", "A", "A", "B", "A", "A"],
      chofu,
    );
    const seattleWalk = runFullSimulation(
      defaultProfile,
      fullStock,
      ["A", "A", "A", "B", "A", "A"],
      seattle,
    );
    expect(seattleWalk.finalGauges.warmth).toBeLessThan(chofuWalk.finalGauges.warmth);
    expect(seattleWalk.finalGauges.water).toBeLessThan(chofuWalk.finalGauges.water);
  });

  it("matches applyTurnChoice exactly across Starter turns 1-3, full turns 1-6, and previews locked choices", () => {
    let starter = createInitialState(defaultProfile, defaultStock, chofu);
    for (let turn = 0; turn < 3; turn++) {
      const preview = previewTurnChoice(starter, "B");
      expect(preview).not.toBeNull();
      const next = applyTurnChoice(starter, "B");
      expect(preview!.available).toBe(true);
      expect(preview!.gaugesAfter).toEqual(next.gauges);
      if (turn === 2) {
        expect(preview!.willFail).toBe(true);
        expect(preview!.primaryFailedGauge).toBe("sanitation");
      } else {
        expect(preview!.willFail).toBe(false);
      }
      starter = next;
    }

    let full = createInitialState(defaultProfile, fullStock, chofu);
    for (let turn = 0; turn < 6; turn++) {
      const preview = previewTurnChoice(full, "A");
      expect(preview).not.toBeNull();
      const next = applyTurnChoice(full, "A");
      expect(preview!.available).toBe(true);
      expect(preview!.willFail).toBe(false);
      expect(preview!.gaugesAfter).toEqual(next.gauges);
      full = next;
    }

    const lockedStarter = createInitialState(defaultProfile, defaultStock, chofu);
    const lockedPreview = previewTurnChoice(lockedStarter, "A");
    expect(lockedPreview).not.toBeNull();
    expect(lockedPreview!.available).toBe(false);
    const equippedState = createInitialState(
      defaultProfile,
      { ...defaultStock, gasCans: 6 },
      chofu,
    );
    expect(lockedPreview!.gaugesAfter).toEqual(applyTurnChoice(equippedState, "A").gauges);
  });
});
