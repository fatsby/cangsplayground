import { MAX_PLAYERS_PER_LOBBY } from "@cangsplayground/core";
import { describe, expect, it } from "vitest";
import { generateBomb } from "../src/modules/generation";
import { generateWire, cutWire } from "../src/modules/wire";
import { generateKeypad, pressKey } from "../src/modules/keypad";
import { generateBattery, toggleBattery } from "../src/modules/battery";
import { generateMixer, submitMixer } from "../src/modules/mixer";

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
describe("bomb generation", () => {
  it("generates independent module instances from narrow pools and assigns every expert", () => {
    const result = generateBomb(
      {
        pool: ["maze"],
        roster: ["a", "b", "c", "d", "e", "f", "g", "h"],
        defuser: "a",
        difficulty: "medium",
        timers: { easy: 360, medium: 420, hard: 480, extra: 60 },
        id: "bomb",
      },
      rng(3),
    );
    expect(result.modules).toHaveLength(7);
    expect(result.duration).toBe(600);
    expect(new Set(result.modules.map((m) => m.id)).size).toBe(7);
    expect(new Set(result.modules.map((m) => m.owner)).size).toBe(7);
    expect(new Set(result.modules.map((m) => JSON.stringify(m.puzzle.state))).size).toBeGreaterThan(
      1,
    );
  });
  it("assigns every expert in a team occupying the full lobby", () => {
    const roster = Array.from({ length: MAX_PLAYERS_PER_LOBBY }, (_, index) => `p${index}`);
    const [defuser, ...experts] = roster;
    const bomb = generateBomb(
      {
        pool: ["wire", "keypad", "battery", "maze", "mixer"],
        roster,
        defuser: defuser!,
        difficulty: "easy",
        timers: { easy: 360, medium: 420, hard: 480, extra: 60 },
        id: "full-lobby",
      },
      rng(9),
    );

    expect(bomb.modules).toHaveLength(experts.length);
    expect(new Set(bomb.modules.map((module) => module.owner))).toEqual(new Set(experts));
  });
  it("rejects an empty pool and invalid role membership instead of silently changing difficulty", () => {
    const input = {
      pool: [] as never[],
      roster: ["a", "b"],
      defuser: "a",
      difficulty: "hard" as const,
      timers: { easy: 360, medium: 420, hard: 480, extra: 60 },
      id: "bomb",
    };
    expect(() => generateBomb(input, rng(0))).toThrow();
    expect(() => generateBomb({ ...input, pool: ["wire"], defuser: "stranger" }, rng(0))).toThrow();
  });
});
it("simulates each generated rule over many seeds and all difficulties", () => {
  for (const difficulty of ["easy", "medium", "hard"] as const)
    for (let seed = 0; seed < 100; seed++) {
      let wire = generateWire(difficulty, rng(seed));
      for (const { strip } of wire.strips
        .map((strip, index) => ({ strip, index }))
        .sort((a, b) => {
          const diff = wire.priority.indexOf(a.strip.color) - wire.priority.indexOf(b.strip.color);
          return (
            (wire.variant === "last" ? -diff : diff) ||
            (wire.variant === "bottom" ? b.index - a.index : a.index - b.index)
          );
        })
        .slice(0, wire.required))
        wire = cutWire(wire, strip.id).state;
      expect(wire.solved).toBe(true);
      let keypad = generateKeypad(difficulty, rng(seed));
      while (!keypad.solved) {
        const reverse =
          keypad.variant === "last" ||
          (keypad.variant === "alternate" && keypad.completed.length % 2 === 1);
        const key = keypad.layout
          .filter((item) => !keypad.completed.includes(item))
          .sort(
            (a, b) =>
              (keypad.priority.indexOf(a) - keypad.priority.indexOf(b)) * (reverse ? -1 : 1),
          )[0]!;
        const step = pressKey(keypad, key);
        expect(["correct", "solved"]).toContain(step.status);
        keypad = step.state;
      }
      expect(keypad.solved).toBe(true);
      let battery = generateBattery(difficulty, rng(seed));
      for (const id of battery.steps) battery = toggleBattery(battery, id).state;
      expect(battery.solved).toBe(true);
      const mixer = generateMixer(difficulty, rng(seed));
      const vials = [...mixer.vials].sort(
        (a, b) => mixer.priority.indexOf(a.color) - mixer.priority.indexOf(b.color),
      );
      if (mixer.variant === "last") vials.reverse();
      if (mixer.variant === "alternate") {
        const remaining = [...vials];
        vials.length = 0;
        while (remaining.length) {
          vials.push(remaining.shift()!);
          if (remaining.length) vials.push(remaining.pop()!);
        }
      }
      const draft = vials
        .slice(0, mixer.required)
        .map((vial) => ({ vialId: vial.id, units: mixer.units }));
      expect(submitMixer(mixer, draft).status).toBe("solved");
    }
});
