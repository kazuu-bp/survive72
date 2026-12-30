import { describe, expect, it } from "vitest";
import { TURN_SCENARIOS } from "../simulation";
import {
  TIMELINE_BEATS_BY_TURN,
  getTurnTimelineBeats,
  interpolateGauges,
} from "../timelineEvents";
import type { Gauges } from "../types";

describe("timelineEvents", () => {
  it("covers all 6 turns strictly inside (startHour, endHour] ending at endHour", () => {
    for (const scenario of TURN_SCENARIOS) {
      const beats = getTurnTimelineBeats(scenario.index);
      expect(beats.length).toBeGreaterThan(0);
      expect(beats[0].hour).toBeGreaterThan(scenario.startHour);
      expect(beats[beats.length - 1].hour).toBe(scenario.endHour);
      for (const beat of beats) {
        expect(beat.turnIndex).toBe(scenario.index);
        expect(beat.headline.en.trim().length).toBeGreaterThan(0);
        expect(beat.headline.ja.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("advances strictly by 1 or 2 hours between every consecutive beat from 0h to 72h", () => {
    const allBeats = TURN_SCENARIOS.flatMap((s) =>
      getTurnTimelineBeats(s.index),
    );
    let prevHour = 0;
    for (const beat of allBeats) {
      const gap = beat.hour - prevHour;
      expect(gap).toBeGreaterThanOrEqual(1);
      expect(gap).toBeLessThanOrEqual(2);
      prevHour = beat.hour;
    }
    expect(prevHour).toBe(72);
  });

  it("includes wide-area tsunami alerts with bilingual headlines", () => {
    const tsunamiBeats = Object.values(TIMELINE_BEATS_BY_TURN)
      .flat()
      .filter((b) => b.category === "tsunami");
    expect(tsunamiBeats.length).toBeGreaterThan(0);
    for (const beat of tsunamiBeats) {
      expect(beat.headline.en.toLowerCase()).toContain("tsunami");
      expect(beat.headline.ja).toContain("津波");
    }
  });

  it("interpolates gauges cleanly between start and end states", () => {
    const start: Gauges = {
      warmth: 100,
      water: 100,
      sanitation: 80,
      power: 90,
      calm: 50,
    };
    const end: Gauges = {
      warmth: 60,
      water: 80,
      sanitation: 0,
      power: 100,
      calm: 10,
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
      calm: 30,
    });
  });
});
