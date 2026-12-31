import { describe, expect, it } from "vitest";
import { computeGaugeBarGeometry } from "../../components/SurvivalGauges";
import { AREA_PRESETS, PRESET_QUICK_LIST } from "../areaPresets";
import { getAllowedScenarioIdsForArea } from "../disasterScenarios";
import {
  RECOMMENDED_DECK_IDS,
  STARTER_DECK_IDS,
  applyTurnChoice,
  computeShoppingGap,
  createInitialState,
  getTurnScenario,
  isChoiceAvailable,
  previewTurnChoice,
  runFullSimulation,
} from "../simulation";
import type { ChoiceId } from "../types";

const chofu = AREA_PRESETS["182-0026"];
const seattle = AREA_PRESETS["98109"];
const sapporo = AREA_PRESETS["060-0001"];

describe("Survive72 simulation engine", () => {
  it("fails Starter Deck reliably at Hour 36 on default B choices", () => {
    const res = runFullSimulation(STARTER_DECK_IDS, ["B", "B", "B", "B", "B", "B"], chofu);
    expect(res.survived).toBe(false);
    expect(res.rank).toBeNull();
    expect(res.failedHour).toBe(36);
    expect(res.failedGauge).toBe("sanitation");
    expect(res.failure?.recommendedCards).toContain("portable_toilets");
  });

  it("proves Starter Deck fails before Hour 72 on EVERY reachable choice permutation (Home & Shelter branches)", () => {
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
        if (!isChoiceAvailable(choice, state.deckIds)) continue;
        dfs(applyTurnChoice(state, choice.id));
      }
    }

    dfs(createInitialState(STARTER_DECK_IDS, chofu));
    expect(totalPaths).toBeGreaterThan(0);
    expect(survivedCount).toBe(0);
  });

  it("proves Starter Deck fails before Hour 72 across ALL 7 presets and their allowed country scenarios (Home & Shelter branches)", () => {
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
            if (!isChoiceAvailable(choice, state.deckIds)) continue;
            dfs(applyTurnChoice(state, choice.id));
          }
        }

        dfs(createInitialState(STARTER_DECK_IDS, area, scenarioId));
        expect(totalPaths, `${scenarioId} / ${preset.code}`).toBeGreaterThan(0);
        expect(survivedCount, `${scenarioId} / ${preset.code}`).toBe(0);
      }
    }
    expect(testedPairs).toBe(13);
  });

  it("fixes T1-C power load, T3-C sanitation advantage, T5-C power inversion, and T6-B food inversion", () => {
    // T1-C: power bank USB warmer & lights (drains power significantly, tiny warmth edge over B)
    const t0State = createInitialState(STARTER_DECK_IDS, chofu);
    const t0B = previewTurnChoice(t0State, "B")!;
    const t0C = previewTurnChoice(t0State, "C")!;
    expect(t0C.netDelta.power).toBeLessThanOrEqual(-20);
    expect(t0C.netDelta.warmth).toBeGreaterThan(t0B.netDelta.warmth);

    // T3-C: shelter portable toilets beat T3-B trash bags in sanitation by 25+ pts while costing much more warmth
    const t2State = applyTurnChoice(applyTurnChoice(t0State, "B"), "B");
    const t2B = previewTurnChoice(t2State, "B")!;
    const t2C = previewTurnChoice(t2State, "C")!;
    expect(t2C.rawDelta.sanitation - t2B.rawDelta.sanitation).toBeGreaterThanOrEqual(25);
    expect(t2C.rawDelta.warmth).toBeLessThan(t2B.rawDelta.warmth - 15);

    // T5-C: phones off drains strictly less power than T5-B car heater overnight (no inversion)
    const fullRec = createInitialState(RECOMMENDED_DECK_IDS, chofu);
    const t4State = applyTurnChoice(
      applyTurnChoice(applyTurnChoice(applyTurnChoice(fullRec, "A"), "A"), "A"),
      "A",
    );
    const t4B = previewTurnChoice(t4State, "B")!;
    const t4C = previewTurnChoice(t4State, "C")!;
    expect(t4C.netDelta.power).toBeGreaterThan(t4B.netDelta.power);
    expect(t4C.netDelta.power).toBeGreaterThanOrEqual(-8);
    expect(t4C.netDelta.power).toBeLessThanOrEqual(-3);
    expect(t4C.netDelta.warmth).toBeLessThan(t4B.netDelta.warmth);

    // T6-B: enduring quietly does NOT consume more water/food than T6-A
    const t5State = applyTurnChoice(t4State, "A");
    const t5A = previewTurnChoice(t5State, "A")!;
    const t5B = previewTurnChoice(t5State, "B")!;
    expect(t5B.rawDelta.water).toBeGreaterThanOrEqual(t5A.rawDelta.water);
    expect(t5B.netDelta.warmth).toBeLessThan(t5A.netDelta.warmth);
  });

  it("reports every depleted gauge in preview and failure diagnosis when multiple gauges hit 0", () => {
    const customState = {
      ...createInitialState(STARTER_DECK_IDS, chofu),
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
    let state = createInitialState(RECOMMENDED_DECK_IDS, chofu);
    expect(state.location).toBe("home");

    // Turn 0 stays home -> Turn 1 Choice C moves to shelter
    state = applyTurnChoice(state, "A");
    expect(state.location).toBe("home");
    state = applyTurnChoice(state, "C");
    expect(state.location).toBe("shelter");

    // Turns 2-5 return distinct shelter scenarios
    for (let turn = 2; turn <= 5; turn++) {
      const homeScenario = getTurnScenario(turn, "home")!;
      const shelterScenario = getTurnScenario(turn, "shelter")!;
      expect(shelterScenario.titleKey).not.toBe(homeScenario.titleKey);
    }

    // Preview matches apply across all Shelter-branch turns (2-5) staying at shelter
    for (let turn = 2; turn <= 5; turn++) {
      const preview = previewTurnChoice(state, "A");
      expect(preview).not.toBeNull();
      const next = applyTurnChoice(state, "A");
      expect(preview!.gaugesAfter).toEqual(next.gauges);
      expect(next.location).toBe("shelter");
      state = next;
    }

    // Verify Turn 2 Home C -> shelter, then Turn 2 Shelter C -> home return transition
    let branchState = createInitialState(RECOMMENDED_DECK_IDS, chofu);
    branchState = applyTurnChoice(branchState, "A");
    branchState = applyTurnChoice(branchState, "A");
    branchState = applyTurnChoice(branchState, "C");
    expect(branchState.location).toBe("shelter");

    let returnState = createInitialState(RECOMMENDED_DECK_IDS, chofu);
    returnState = applyTurnChoice(returnState, "A");
    returnState = applyTurnChoice(returnState, "C");
    expect(returnState.location).toBe("shelter");
    returnState = applyTurnChoice(returnState, "C");
    expect(returnState.location).toBe("home");
  });

  it("produces lower warmth and power when evacuating to shelter vs prepared home stay", () => {
    const homeRun = runFullSimulation(
      RECOMMENDED_DECK_IDS,
      ["A", "A", "A", "A", "A", "A"],
      chofu,
    );
    const shelterRun = runFullSimulation(
      RECOMMENDED_DECK_IDS,
      ["A", "C", "A", "A", "A", "A"],
      chofu,
    );

    expect(homeRun.finalLocation).toBe("home");
    expect(shelterRun.finalLocation).toBe("shelter");
    expect(shelterRun.survived).toBe(true);
    expect(shelterRun.finalGauges.warmth).toBeLessThan(homeRun.finalGauges.warmth);
    expect(shelterRun.finalGauges.power).toBeLessThan(homeRun.finalGauges.power);
  });

  it("keeps frontWidth anchored and drains backWidth monotonically during drop transitions (zero fake recovery)", () => {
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

  it("clears 72 hours at RANK S with full recommended deck on optimal choices", () => {
    const optimal: ChoiceId[] = ["A", "A", "A", "A", "A", "A"];
    const res = runFullSimulation(RECOMMENDED_DECK_IDS, optimal, chofu);
    expect(res.survived).toBe(true);
    expect(res.rank).toBe("S");
    expect(res.failedHour).toBeNull();
    expect(Object.keys(res.finalGauges)).toEqual([
      "warmth",
      "water",
      "sanitation",
      "power",
    ]);
    for (const val of Object.values(res.finalGauges)) {
      expect(val).toBeGreaterThanOrEqual(50);
      expect(val).toBeLessThanOrEqual(100);
    }
  });

  it("clears 72 hours at RANK S across ALL 7 presets and their allowed country scenarios", () => {
    const optimal: ChoiceId[] = ["A", "A", "A", "A", "A", "A"];
    let testedPairs = 0;
    for (const preset of PRESET_QUICK_LIST) {
      const area = AREA_PRESETS[preset.code];
      for (const scenarioId of getAllowedScenarioIdsForArea(area)) {
        testedPairs++;
        const res = runFullSimulation(
          RECOMMENDED_DECK_IDS,
          optimal,
          area,
          scenarioId,
        );
        expect(res.survived, `${scenarioId} / ${preset.code}`).toBe(true);
        expect(res.rank, `${scenarioId} / ${preset.code}`).toBe("S");
        for (const val of Object.values(res.finalGauges)) {
          expect(val).toBeGreaterThanOrEqual(50);
        }
      }
    }
    expect(testedPairs).toBe(13);
  });

  it("differentiates survival gauge profiles across US scenarios on the same area and clamps cross-country scenarios", () => {
    const optimal: ChoiceId[] = ["A", "A", "A", "A", "A", "A"];
    const cascadia = runFullSimulation(
      RECOMMENDED_DECK_IDS,
      optimal,
      seattle,
      "cascadia_csz",
    );
    const sanAndreas = runFullSimulation(
      RECOMMENDED_DECK_IDS,
      optimal,
      seattle,
      "san_andreas_shakeout",
    );
    const newMadrid = runFullSimulation(
      RECOMMENDED_DECK_IDS,
      optimal,
      seattle,
      "new_madrid_nmsz",
    );
    const nankai = runFullSimulation(
      RECOMMENDED_DECK_IDS,
      optimal,
      chofu,
      "nankai_trough",
    );

    expect(sanAndreas.finalGauges.water).toBeLessThan(cascadia.finalGauges.water);
    expect(sanAndreas.finalGauges.water).toBeLessThan(newMadrid.finalGauges.water);
    expect(newMadrid.finalGauges.sanitation).toBeLessThan(
      cascadia.finalGauges.sanitation,
    );
    expect(nankai.survived).toBe(true);

    expect(
      createInitialState(RECOMMENDED_DECK_IDS, chofu, "cascadia_csz").scenarioId,
    ).toBe("nankai_trough");
    expect(
      createInitialState(RECOMMENDED_DECK_IDS, seattle, "nankai_trough").scenarioId,
    ).toBe("cascadia_csz");
  });

  it("applies colder night modifier for sub-zero Sapporo area", () => {
    const optimal: ChoiceId[] = ["A", "A", "A", "A", "A", "A"];
    const chofuRes = runFullSimulation(RECOMMENDED_DECK_IDS, optimal, chofu);
    const sapporoRes = runFullSimulation(RECOMMENDED_DECK_IDS, optimal, sapporo);
    expect(sapporoRes.finalGauges.warmth).toBeLessThan(chofuRes.finalGauges.warmth);
  });

  it("applies longer walk penalty on Seattle (>= 15 min) walking choice", () => {
    const chofuWalk = runFullSimulation(
      RECOMMENDED_DECK_IDS,
      ["A", "A", "A", "B", "A", "A"],
      chofu,
    );
    const seattleWalk = runFullSimulation(
      RECOMMENDED_DECK_IDS,
      ["A", "A", "A", "B", "A", "A"],
      seattle,
    );
    expect(seattleWalk.finalGauges.warmth).toBeLessThan(chofuWalk.finalGauges.warmth);
    expect(seattleWalk.finalGauges.water).toBeLessThan(chofuWalk.finalGauges.water);
  });

  it("computes exact shopping gap from starter deck to winning deck", () => {
    const gap = computeShoppingGap(STARTER_DECK_IDS, RECOMMENDED_DECK_IDS);
    const gapIds = gap.map((c) => c.id);
    expect(gapIds).toHaveLength(4);
    expect(gapIds).toContain("portable_toilets");
    expect(gapIds).toContain("cassette_stove");
    expect(gapIds).toContain("thermal_kit");
    expect(gapIds).toContain("neighbor_buddy");
    expect(gapIds).not.toContain("kids_comfort" as never);
    expect(gapIds).not.toContain("water_12l");
  });

  it("is strictly deterministic for identical inputs", () => {
    const a = runFullSimulation(RECOMMENDED_DECK_IDS, ["A", "A", "A", "A", "A", "A"], chofu);
    const b = runFullSimulation(RECOMMENDED_DECK_IDS, ["A", "A", "A", "A", "A", "A"], chofu);
    expect(a.finalGauges).toEqual(b.finalGauges);
    expect(a.rank).toBe(b.rank);
    expect(a.survived).toBe(b.survived);
  });

  it("matches applyTurnChoice exactly across Starter Deck turns 1-3 and predicts failure", () => {
    let state = createInitialState(STARTER_DECK_IDS, chofu);
    for (let turn = 0; turn < 3; turn++) {
      const preview = previewTurnChoice(state, "B");
      expect(preview).not.toBeNull();
      const next = applyTurnChoice(state, "B");
      expect(preview!.available).toBe(true);
      expect(preview!.gaugesAfter).toEqual(next.gauges);
      for (const key of Object.keys(next.gauges) as Array<keyof typeof next.gauges>) {
        expect(preview!.netDelta[key]).toBe(next.gauges[key] - state.gauges[key]);
      }
      if (turn === 2) {
        expect(preview!.willFail).toBe(true);
        expect(preview!.primaryFailedGauge).toBe("sanitation");
        expect(preview!.failedGauges).toContain("sanitation");
      } else {
        expect(preview!.willFail).toBe(false);
      }
      state = next;
    }
  });

  it("matches applyTurnChoice exactly across all 6 turns with Recommended Deck", () => {
    let state = createInitialState(RECOMMENDED_DECK_IDS, chofu);
    for (let turn = 0; turn < 6; turn++) {
      const preview = previewTurnChoice(state, "A");
      expect(preview).not.toBeNull();
      const next = applyTurnChoice(state, "A");
      expect(preview!.available).toBe(true);
      expect(preview!.willFail).toBe(false);
      expect(preview!.gaugesAfter).toEqual(next.gauges);
      for (const key of Object.keys(next.gauges) as Array<keyof typeof next.gauges>) {
        expect(preview!.netDelta[key]).toBe(next.gauges[key] - state.gauges[key]);
      }
      state = next;
    }
  });

  it("previews locked choices without throwing by simulating requiredCard equipped", () => {
    const starterState = createInitialState(STARTER_DECK_IDS, chofu);
    const preview = previewTurnChoice(starterState, "A");
    expect(preview).not.toBeNull();
    expect(preview!.available).toBe(false);

    const equippedState = createInitialState(
      [...STARTER_DECK_IDS, "cassette_stove"],
      chofu,
    );
    const equippedNext = applyTurnChoice(equippedState, "A");
    expect(preview!.gaugesAfter).toEqual(equippedNext.gauges);
  });
});
