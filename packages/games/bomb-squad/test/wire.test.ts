import { describe, expect, it } from "vitest";
import { generateWire, cutWire, projectWireDefuser, projectWireExpert } from "../src/modules/wire";

const rng = () => 0.4;
describe("fictional wire puzzle", () => {
  it("generates labeled strips and a manual whose priority determines each required cut", () => {
    for (const [difficulty, count, steps] of [
      ["easy", 4, 2],
      ["medium", 5, 3],
      ["hard", 6, 4],
    ] as const) {
      let puzzle = generateWire(difficulty, rng);
      expect(puzzle.strips).toHaveLength(count);
      expect(
        puzzle.strips.every((strip) =>
          ["red", "blue", "yellow", "green", "white"].includes(strip.color),
        ),
      ).toBe(true);
      const manual = projectWireExpert(puzzle);
      const order = [...puzzle.strips].sort(
        (a, b) => manual.priority.indexOf(a.color) - manual.priority.indexOf(b.color),
      );
      for (const strip of order.slice(0, steps)) puzzle = cutWire(puzzle, strip.id).state;
      expect(puzzle.solved).toBe(true);
      expect(JSON.stringify(projectWireDefuser(puzzle))).not.toContain("priority");
    }
  });
  it("preserves progress for wrong selections and rejects repeated cuts", () => {
    let puzzle = generateWire("easy", rng);
    const ordered = [...puzzle.strips].sort(
      (a, b) => puzzle.priority.indexOf(a.color) - puzzle.priority.indexOf(b.color),
    );
    puzzle = cutWire(puzzle, ordered[0]!.id).state;
    expect(cutWire(puzzle, ordered[3]!.id)).toEqual({ status: "wrong", state: puzzle });
    expect(cutWire(puzzle, ordered[0]!.id)).toEqual({ status: "rejected", state: puzzle });
  });
});
