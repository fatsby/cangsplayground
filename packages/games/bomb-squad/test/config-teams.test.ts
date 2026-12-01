import { describe, expect, it } from "vitest";
import { validateConfig } from "../src/config";
import { partitionTeams, assignModules } from "../src/teams";

describe("configuration", () => {
  it("uses agreed defaults and rejects invalid team bounds and empty pools", () => {
    const result = validateConfig({});
    expect(result.success && result.data).toMatchObject({
      minTeamSize: 3,
      maxTeamSize: 5,
      difficulty: "progressive",
      bombCount: 5,
      sessionMinutes: 30,
      penalty: "strike-only",
      maxStrikes: 3,
      easySeconds: 360,
      mediumSeconds: 420,
      hardSeconds: 480,
      extraSeconds: 60,
    });
    expect(validateConfig({ minTeamSize: 1 }).success).toBe(false);
    expect(validateConfig({ minTeamSize: 6, maxTeamSize: 5 }).success).toBe(false);
    expect(validateConfig({ modulePool: [] }).success).toBe(false);
  });
});

describe("teams", () => {
  it("partitions evenly and leaves an explicit remainder when minimum cannot be met", () => {
    expect(partitionTeams(["a", "b", "c", "d", "e", "f", "g"], 3, 5)).toEqual({
      teams: [
        ["a", "b", "c", "d"],
        ["e", "f", "g"],
      ],
      waiting: [],
    });
    expect(partitionTeams(["a", "b"], 3, 5)).toEqual({ teams: [], waiting: ["a", "b"] });
    expect(partitionTeams(["a", "b", "c", "d", "e", "f"], 4, 5)).toEqual({
      teams: [["a", "b", "c", "d", "e"]],
      waiting: ["f"],
    });
  });
  it("assigns every expert a balanced number of modules while minimizing load", () => {
    const assignments = assignModules(
      ["a", "b"],
      [
        { id: "1", complexity: 4 },
        { id: "2", complexity: 3 },
        { id: "3", complexity: 2 },
        { id: "4", complexity: 1 },
      ],
      () => 0,
    );
    expect(assignments).toHaveLength(4);
    const loads = ["a", "b"].map((owner) =>
      assignments.filter((a) => a.expertId === owner).reduce((s, a) => s + Number(a.moduleId), 0),
    );
    expect(loads).toEqual([5, 5]);
    expect(() => assignModules(["a", "b"], [{ id: "1", complexity: 1 }], () => 0)).toThrow();
  });
  it("assigns all experts for every roster size and never differs by more than one module", () => {
    for (let roster = 2; roster <= 8; roster++) {
      const experts = Array.from({ length: roster - 1 }, (_, i) => `p${i}`);
      const modules = Array.from({ length: Math.max(5, experts.length) }, (_, i) => ({
        id: `m${i}`,
        complexity: i + 1,
      }));
      const assignments = assignModules(experts, modules, () => 0.5);
      const counts = experts.map(
        (expert) => assignments.filter((a) => a.expertId === expert).length,
      );
      expect(Math.min(...counts)).toBeGreaterThanOrEqual(1);
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
      expect(new Set(assignments.map((a) => a.moduleId)).size).toBe(modules.length);
    }
  });
});
