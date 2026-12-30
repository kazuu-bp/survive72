import { describe, expect, it } from "vitest";
import { AREA_PRESETS, PRESET_QUICK_LIST } from "../areaPresets";
import { DISASTER_SCENARIO_IDS } from "../disasterScenarios";
import {
  RECOMMENDED_DECK_IDS,
  STARTER_DECK_IDS,
  TURN_SCENARIOS,
  applyTurnChoice,
  computeShoppingGap,
  createInitialState,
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

  it("proves Starter Deck fails before Hour 72 on EVERY reachable choice permutation", () => {
    let survivedCount = 0;
    let totalPaths = 0;

    function dfs(state: ReturnType<typeof createInitialState>) {
      if (state.finished) {
        totalPaths++;
        if (state.survived) survivedCount++;
        return;
      }
      const scenario = TURN_SCENARIOS[state.turnIndex];
      for (const choice of scenario.choices) {
        if (!isChoiceAvailable(choice, state.deckIds)) continue;
        dfs(applyTurnChoice(state, choice.id));
      }
    }

    dfs(createInitialState(STARTER_DECK_IDS, chofu));
    expect(totalPaths).toBeGreaterThan(0);
    expect(survivedCount).toBe(0);
  });

  it("proves Starter Deck fails before Hour 72 across ALL 4 official disaster scenarios", () => {
    for (const scenarioId of DISASTER_SCENARIO_IDS) {
      let survivedCount = 0;
      let totalPaths = 0;

      function dfs(state: ReturnType<typeof createInitialState>) {
        if (state.finished) {
          totalPaths++;
          if (state.survived) survivedCount++;
          return;
        }
        const scenario = TURN_SCENARIOS[state.turnIndex];
        for (const choice of scenario.choices) {
          if (!isChoiceAvailable(choice, state.deckIds)) continue;
          dfs(applyTurnChoice(state, choice.id));
        }
      }

      dfs(createInitialState(STARTER_DECK_IDS, chofu, scenarioId));
      expect(totalPaths).toBeGreaterThan(0);
      expect(survivedCount).toBe(0);
    }
  });

  it("clears 72 hours at RANK S with full recommended deck on optimal choices", () => {
    const optimal: ChoiceId[] = ["A", "A", "A", "A", "A", "A"];
    const res = runFullSimulation(RECOMMENDED_DECK_IDS, optimal, chofu);
    expect(res.survived).toBe(true);
    expect(res.rank).toBe("S");
    expect(res.failedHour).toBeNull();
    for (const val of Object.values(res.finalGauges)) {
      expect(val).toBeGreaterThanOrEqual(50);
      expect(val).toBeLessThanOrEqual(100);
    }
  });

  it("clears 72 hours at RANK S across ALL 4 scenarios and ALL 7 presets", () => {
    const optimal: ChoiceId[] = ["A", "A", "A", "A", "A", "A"];
    for (const scenarioId of DISASTER_SCENARIO_IDS) {
      for (const preset of PRESET_QUICK_LIST) {
        const area = AREA_PRESETS[preset.code];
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
  });

  it("differentiates survival gauge profiles across official scenarios on the same area", () => {
    const optimal: ChoiceId[] = ["A", "A", "A", "A", "A", "A"];
    const nankai = runFullSimulation(RECOMMENDED_DECK_IDS, optimal, chofu, "nankai_trough");
    const cascadia = runFullSimulation(RECOMMENDED_DECK_IDS, optimal, chofu, "cascadia_csz");
    const sanAndreas = runFullSimulation(
      RECOMMENDED_DECK_IDS,
      optimal,
      chofu,
      "san_andreas_shakeout",
    );
    const newMadrid = runFullSimulation(RECOMMENDED_DECK_IDS, optimal, chofu, "new_madrid_nmsz");

    expect(sanAndreas.finalGauges.water).toBeLessThan(nankai.finalGauges.water);
    expect(sanAndreas.finalGauges.calm).toBeLessThan(nankai.finalGauges.calm);
    expect(cascadia.finalGauges.power).toBeLessThan(nankai.finalGauges.power);
    expect(newMadrid.finalGauges.power).toBeLessThan(nankai.finalGauges.power);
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
    expect(seattleWalk.finalGauges.calm).toBeLessThan(chofuWalk.finalGauges.calm);
  });

  it("computes exact shopping gap from starter deck to winning deck", () => {
    const gap = computeShoppingGap(STARTER_DECK_IDS, RECOMMENDED_DECK_IDS);
    const gapIds = gap.map((c) => c.id);
    expect(gapIds).toContain("portable_toilets");
    expect(gapIds).toContain("cassette_stove");
    expect(gapIds).toContain("thermal_kit");
    expect(gapIds).toContain("kids_comfort");
    expect(gapIds).toContain("neighbor_buddy");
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
