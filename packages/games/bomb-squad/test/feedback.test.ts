import { expect, it } from "vitest";
import { progressCue } from "../src/views/feedback";

it("emits one cue only for a confirmed advance of the same module revision", () => {
  const before = [{ id: "m", revision: 1, kind: "maze" as const, progress: { moves: 2 } }];
  expect(progressCue(before, [{ ...before[0]!, progress: { moves: 3 } }])).toBe("move");
  expect(progressCue(before, [{ ...before[0]!, revision: 2, progress: { moves: 3 } }])).toBeNull();
  expect(progressCue(before, before)).toBeNull();
});
