import { describe, expect, it } from "vitest";
import {
  generateBattery,
  toggleBattery,
  projectBatteryExpert,
  projectBatteryDefuser,
} from "../src/modules/battery";

describe("battery sequence", () => {
  it("generates three manual-directed orderings without disclosing the sequence to the Defuser", () => {
    for (const [roll, text] of [
      [0.1, "color priority"],
      [0.6, "reverse color priority"],
      [0.9, "most lights"],
    ] as const) {
      let state = generateBattery("hard", () => roll);
      const manual = projectBatteryExpert(state);
      expect(manual.rule).toContain(text);
      const ordered = [...state.units].sort((a, b) => {
        const priority = manual.priority.indexOf(a.color) - manual.priority.indexOf(b.color);
        return roll === 0.6 ? -priority : roll === 0.9 ? b.lights - a.lights || priority : priority;
      });
      for (const unit of [...ordered, ordered[0]!]) state = toggleBattery(state, unit.id).state;
      expect(state.solved).toBe(true);
      expect(projectBatteryDefuser(state)).not.toHaveProperty("steps");
    }
  });
  it("manual directs all steps including an explicit repeated toggle in hard mode", () => {
    for (const [difficulty, count, steps] of [
      ["easy", 3, 3],
      ["medium", 4, 4],
      ["hard", 5, 6],
    ] as const) {
      let state = generateBattery(difficulty, () => 0.4);
      expect(state.units).toHaveLength(count);
      const manual = projectBatteryExpert(state);
      expect(manual.required).toBe(steps);
      const ordered = [...state.units].sort(
        (a, b) => manual.priority.indexOf(a.color) - manual.priority.indexOf(b.color),
      );
      const sequence = [...ordered, ...(steps > count ? [ordered[0]!] : [])];
      for (const unit of sequence) state = toggleBattery(state, unit.id).state;
      expect(state.solved).toBe(true);
      expect(JSON.stringify(projectBatteryDefuser(state))).not.toContain("steps");
    }
  });
  it("rejects unknown unit and retains state for wrong input", () => {
    const state = generateBattery("hard", () => 0.4);
    expect(toggleBattery(state, "?")).toEqual({ status: "rejected", state });
    const other = state.units.find((unit) => unit.id !== state.steps[0])!;
    expect(toggleBattery(state, other.id)).toEqual({ status: "wrong", state });
  });
});
