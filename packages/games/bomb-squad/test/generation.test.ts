import { describe, expect, it } from "vitest";
import { generateBomb } from "../src/modules/generation";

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
