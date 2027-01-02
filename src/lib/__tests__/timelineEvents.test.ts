import { describe, expect, it } from "vitest";
import { DISASTER_SCENARIO_IDS } from "../disasterScenarios";
import { TURN_SCENARIOS } from "../simulation";
import {
  AUTO_ADVANCE_BEAT_MS,
  TIMELINE_BEATS_BY_SCENARIO,
  TIMELINE_BEATS_BY_TURN,
  getTurnTimelineBeats,
  interpolateGauges,
} from "../timelineEvents";
import type { Gauges } from "../types";

describe("timelineEvents", () => {
  it("sets auto-advance beat interval to 1.5 seconds", () => {
    expect(AUTO_ADVANCE_BEAT_MS).toBe(1500);
  });

  it("covers all 6 turns strictly inside (startHour, endHour] ending at endHour across all 4 scenarios", () => {
    for (const scenarioId of DISASTER_SCENARIO_IDS) {
      for (const scenario of TURN_SCENARIOS) {
        const beats = getTurnTimelineBeats(scenario.index, scenarioId);
        expect(beats.length, `${scenarioId} turn ${scenario.index}`).toBeGreaterThan(0);
        expect(beats[0].hour).toBeGreaterThan(scenario.startHour);
        expect(beats[beats.length - 1].hour).toBe(scenario.endHour);
        for (const beat of beats) {
          expect(beat.turnIndex).toBe(scenario.index);
          expect(beat.headline.en.trim().length).toBeGreaterThan(0);
          expect(beat.headline.ja.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("advances strictly by 1 or 2 hours between every consecutive beat from 0h to 72h for all 4 scenarios", () => {
    for (const scenarioId of DISASTER_SCENARIO_IDS) {
      const allBeats = TURN_SCENARIOS.flatMap((s) =>
        getTurnTimelineBeats(s.index, scenarioId),
      );
      let prevHour = 0;
      for (const beat of allBeats) {
        const gap = beat.hour - prevHour;
        expect(gap, `${scenarioId} h${beat.hour}`).toBeGreaterThanOrEqual(1);
        expect(gap, `${scenarioId} h${beat.hour}`).toBeLessThanOrEqual(2);
        prevHour = beat.hour;
      }
      expect(prevHour).toBe(72);
    }
  });

  it("includes wide-area tsunami alerts for subduction scenarios and none for inland fault scenarios", () => {
    for (const subductionId of ["nankai_trough", "cascadia_csz"] as const) {
      const tsunamiBeats = Object.values(TIMELINE_BEATS_BY_SCENARIO[subductionId])
        .flat()
        .filter((b) => b.category === "tsunami");
      expect(tsunamiBeats.length).toBeGreaterThan(0);
      for (const beat of tsunamiBeats) {
        expect(beat.headline.en.toLowerCase()).toContain("tsunami");
        expect(beat.headline.ja).toContain("津波");
      }
    }

    for (const inlandId of ["san_andreas_shakeout", "new_madrid_nmsz"] as const) {
      const tsunamiBeats = Object.values(TIMELINE_BEATS_BY_SCENARIO[inlandId])
        .flat()
        .filter((b) => b.category === "tsunami");
      expect(tsunamiBeats).toHaveLength(0);
    }

    expect(TIMELINE_BEATS_BY_TURN).toBe(TIMELINE_BEATS_BY_SCENARIO.nankai_trough);
  });

  it("interpolates gauges cleanly between start and end states", () => {
    const start: Gauges = {
      warmth: 100,
      water: 100,
      sanitation: 80,
      power: 90,
    };
    const end: Gauges = {
      warmth: 60,
      water: 80,
      sanitation: 0,
      power: 100,
    };

    expect(interpolateGauges(start, end, 0)).toEqual(start);
    expect(interpolateGauges(start, end, 1)).toEqual(end);
    expect(interpolateGauges(start, end, -0.5)).toEqual(start);
    expect(interpolateGauges(start, end, 1.5)).toEqual(end);
    expect(interpolateGauges(start, end, 0.5)).toEqual({
      warmth: 80,
      water: 90,
      sanitation: 40,
      power: 95,
    });

    const nearlyZeroStart: Gauges = {
      warmth: 2,
      water: 100,
      sanitation: 1,
      power: 100,
    };
    const zeroEnd: Gauges = {
      warmth: 0,
      water: 100,
      sanitation: 0,
      power: 100,
    };
    const mid = interpolateGauges(nearlyZeroStart, zeroEnd, 5 / 6);
    expect(mid.warmth).toBeGreaterThanOrEqual(1);
    expect(mid.sanitation).toBeGreaterThanOrEqual(1);
    expect(interpolateGauges(nearlyZeroStart, zeroEnd, 1)).toEqual(zeroEnd);
  });

  it("uses shelter-consistent timeline beats (no home category or home-only copy) across all 4 scenarios for Turns 1–5", () => {
    const bannedEn =
      /\b(unheated house|powerless homes|powerless houses|home flush toilets|household sanitation|shakes apartments|in sinks|room warmth|isolated families|avoid heaters indoors|unvented heaters)\b/i;
    const bannedJa =
      /(戸建て|家庭内|家庭の水洗|自宅が|停電した住宅|無暖房の室内|孤立世帯|孤立家庭|蛇口から水|CO中毒|無換気)/;

    for (const scenarioId of DISASTER_SCENARIO_IDS) {
      for (const scenario of TURN_SCENARIOS.slice(1)) {
        const beats = getTurnTimelineBeats(
          scenario.index,
          scenarioId,
          "shelter",
        );
        expect(beats.length).toBeGreaterThan(0);
        expect(beats[0].hour).toBeGreaterThan(scenario.startHour);
        expect(beats[beats.length - 1].hour).toBe(scenario.endHour);

        let prevHour = scenario.startHour;
        for (const beat of beats) {
          const gap = beat.hour - prevHour;
          expect(gap).toBeGreaterThanOrEqual(1);
          expect(gap).toBeLessThanOrEqual(2);
          prevHour = beat.hour;

          expect(beat.category, `${scenarioId} h${beat.hour}`).not.toBe("home");
          expect(
            beat.headline.en,
            `${scenarioId} h${beat.hour} EN`,
          ).not.toMatch(bannedEn);
          expect(
            beat.headline.ja,
            `${scenarioId} h${beat.hour} JA`,
          ).not.toMatch(bannedJa);
        }
      }
    }

    const nankaiHome14 = getTurnTimelineBeats(1, "nankai_trough", "home").find(
      (b) => b.hour === 14,
    );
    const nankaiShelter14 = getTurnTimelineBeats(
      1,
      "nankai_trough",
      "shelter",
    ).find((b) => b.hour === 14);
    expect(nankaiHome14?.headline.ja).toContain("戸建て");
    expect(nankaiShelter14?.headline.ja).toContain("{shelter}");
    expect(nankaiShelter14?.headline.ja).not.toContain("戸建て");
  });
});
