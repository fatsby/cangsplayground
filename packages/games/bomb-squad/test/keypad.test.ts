import { describe, expect, it } from "vitest";
import {
  generateKeypad,
  pressKey,
  projectKeypadDefuser,
  projectKeypadExpert,
} from "../src/modules/keypad";

describe("keypad", () => {
  it("uses the declared priority direction on each step without revealing it to the Defuser", () => {
    const initial = generateKeypad("easy", () => 0);
    for (const [variant, expected] of [
      ["first", "star"],
      ["last", "cross"],
      ["alternate", "star"],
    ] as const) {
      const layout = ["star", "moon", "tri", "cross"] as typeof initial.layout;
      const state = {
        ...initial,
        variant,
        layout,
        layouts: Array.from({ length: 4 }, () => layout),
        priority: ["star", "moon", "tri", "cross", "spade", "diamond"] as typeof initial.priority,
      };
      expect(pressKey(state, expected).status).toBe("correct");
      expect(projectKeypadDefuser(state)).not.toHaveProperty("variant");
      if (variant === "alternate")
        expect(pressKey(pressKey(state, expected).state, "cross").status).toBe("correct");
    }
  });
  it("uses unique symbols and follows the manual across deterministic shuffles", () => {
    for (const [difficulty, count] of [
      ["easy", 4],
      ["medium", 5],
      ["hard", 6],
    ] as const) {
      let state = generateKeypad(difficulty, () => 0.37);
      expect(new Set(state.layout).size).toBe(count);
      const priority = projectKeypadExpert(state).priority;
      const sequence = [...state.layout].sort((a, b) => priority.indexOf(a) - priority.indexOf(b));
      for (const symbol of sequence) {
        state = pressKey(state, symbol).state;
        expect(state.completed).toContain(symbol);
      }
      expect(state.solved).toBe(true);
      expect(JSON.stringify(projectKeypadDefuser(state))).not.toContain("priority");
    }
  });
  it("does not shuffle or lose prior progress on a wrong press", () => {
    const state = generateKeypad("hard", () => 0.5);
    const ordered = [...state.layout].sort(
      (a, b) => state.priority.indexOf(a) - state.priority.indexOf(b),
    );
    const once = pressKey(state, ordered[0]!).state;
    expect(pressKey(once, ordered[2]!)).toEqual({ status: "wrong", state: once });
    expect(pressKey(once, ordered[0]!)).toEqual({ status: "rejected", state: once });
  });
});
