import { describe, expect, it } from "vitest";
import { scoreBomb, rankTeams } from "../src/scoring";

describe("bomb scoring", () => {
  it("scores defused and exploded bombs with partial points and floors at zero", () => {
    expect(
      scoreBomb({
        difficulty: "medium",
        solved: 4,
        total: 4,
        defused: true,
        remaining: 210,
        duration: 420,
        strikes: 1,
      }).total,
    ).toBe(325);
    expect(
      scoreBomb({
        difficulty: "medium",
        solved: 3,
        total: 4,
        defused: false,
        remaining: 0,
        duration: 420,
        strikes: 2,
      }).total,
    ).toBe(100);
    expect(
      scoreBomb({
        difficulty: "medium",
        solved: 1,
        total: 4,
        defused: false,
        remaining: 0,
        duration: 420,
        strikes: 3,
      }).total,
    ).toBe(0);
    expect(
      scoreBomb({
        difficulty: "easy",
        solved: 3,
        total: 4,
        defused: false,
        remaining: 0,
        duration: 360,
        strikes: 0,
      }).total,
    ).toBe(75);
  });
  it("clamps remaining time and uses shared ranks for exact ties", () => {
    expect(
      scoreBomb({
        difficulty: "hard",
        solved: 5,
        total: 5,
        defused: true,
        remaining: 999,
        duration: 480,
        strikes: 0,
      }).total,
    ).toBe(600);
    expect(
      rankTeams([
        { id: "a", points: 100, defused: 1, activeTime: 10 },
        { id: "b", points: 100, defused: 1, activeTime: 10 },
        { id: "c", points: 90, defused: 2, activeTime: 5 },
      ]).map((x) => [x.id, x.rank]),
    ).toEqual([
      ["a", 1],
      ["b", 1],
      ["c", 3],
    ]);
  });
});
