import { describe, expect, it } from "vitest";
import {
  generateMixer,
  submitMixer,
  projectMixerDefuser,
  projectMixerExpert,
} from "../src/modules/mixer";

describe("mixer", () => {
  it("supports each manual ordering without revealing the rule in the Defuser payload", () => {
    for (const [roll, text] of [
      [0.1, "highest-priority"],
      [0.6, "lowest-priority"],
      [0.9, "alternate"],
    ] as const) {
      const state = generateMixer("hard", () => roll),
        manual = projectMixerExpert(state);
      expect(manual.rule).toContain(text);
      const vials = [...state.vials].sort(
        (a, b) => manual.priority.indexOf(a.color) - manual.priority.indexOf(b.color),
      );
      if (roll === 0.6) vials.reverse();
      if (roll === 0.9) {
        const list = [...vials];
        vials.splice(0);
        while (list.length) {
          vials.push(list.shift()!);
          if (list.length) vials.push(list.pop()!);
        }
      }
      const draft = vials
        .slice(0, manual.required)
        .map((vial) => ({ vialId: vial.id, units: manual.units }));
      expect(submitMixer(state, draft).status).toBe("solved");
      expect(projectMixerDefuser(state)).not.toHaveProperty("variant");
    }
  });
  it("validates an ordered draft based on the manual without revealing the solution", () => {
    for (const [difficulty, count, entries] of [
      ["easy", 3, 2],
      ["medium", 4, 3],
      ["hard", 5, 4],
    ] as const) {
      const state = generateMixer(difficulty, () => 0.4);
      const manual = projectMixerExpert(state);
      expect(manual.units % 10).toBe(0);
      expect(state.vials.every((vial) => vial.inventory >= 10)).toBe(true);
      expect(state.vials).toHaveLength(count);
      const ordered = [...state.vials].sort(
        (a, b) => manual.priority.indexOf(a.color) - manual.priority.indexOf(b.color),
      );
      const draft = ordered
        .slice(0, entries)
        .map((vial) => ({ vialId: vial.id, units: manual.units }));
      expect(submitMixer(state, draft).status).toBe("solved");
      expect(JSON.stringify(projectMixerDefuser(state))).not.toContain("priority");
      expect(submitMixer(state, [...draft].reverse())).toEqual({ status: "wrong", state });
    }
  });
  it("rejects invalid drafts without a strike", () => {
    const state = generateMixer("easy", () => 0);
    expect(submitMixer(state, [{ vialId: "?", units: 1 }])).toEqual({ status: "rejected", state });
    expect(submitMixer(state, [{ vialId: state.vials[0]!.id, units: -1 }])).toEqual({
      status: "rejected",
      state,
    });
  });
});
