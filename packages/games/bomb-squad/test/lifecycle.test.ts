import { describe, expect, it } from "vitest";
import {
  advanceTeam,
  deadlineFor,
  volunteer,
  difficultyFor,
  bombShape,
  type TeamState,
} from "../src/lifecycle";

const team: TeamState = {
  id: "a",
  roster: ["a", "b", "c"],
  volunteers: [],
  phase: "volunteer",
  deadline: 10000,
  attempt: 0,
  defuser: null,
};
describe("authoritative team lifecycle", () => {
  it("locks at ten seconds, selects an eligible volunteer, then starts after reveal", () => {
    const selected = volunteer(team, "b", true, 9999);
    expect(volunteer(selected, "c", true, 10000)).toEqual(selected);
    expect(advanceTeam(selected, 9999, () => 0)).toEqual(selected);
    const reveal = advanceTeam(selected, 10000, () => 0);
    expect(reveal).toMatchObject({ phase: "reveal", defuser: "b", deadline: 15000, attempt: 1 });
    expect(advanceTeam(reveal, 15000, () => 0)).toMatchObject({ phase: "active", deadline: null });
    expect(deadlineFor(advanceTeam(reveal, 15000, () => 0))).toBeNull();
  });
  it("allows withdrawal and uniformly selects the roster when no volunteers remain", () => {
    const withdrawn = volunteer(volunteer(team, "a", true, 1), "a", false, 2);
    expect(advanceTeam(withdrawn, 10000, () => 0.99).defuser).toBe("c");
    expect(volunteer(team, "other", true, 1)).toEqual(team);
  });
  it("computes progression and scales modules and time for every expert", () => {
    expect([1, 2, 3, 4, 5].map((n) => difficultyFor("progressive", n))).toEqual([
      "easy",
      "easy",
      "medium",
      "medium",
      "hard",
    ]);
    expect(bombShape("medium", 6, { easy: 360, medium: 420, hard: 480, extra: 60 })).toEqual({
      modules: 5,
      seconds: 480,
    });
    for (const difficulty of ["easy", "medium", "hard"] as const)
      expect(bombShape(difficulty, 8, { easy: 360, medium: 420, hard: 480, extra: 60 })).toEqual({
        modules: 7,
        seconds: 600,
      });
  });
});
