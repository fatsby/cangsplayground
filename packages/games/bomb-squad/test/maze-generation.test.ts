import { describe, expect, it } from "vitest";
import { generateMaze, shortestMazePath } from "../src/modules/maze";

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
describe("maze generation", () => {
  it("generates solvable grids within each difficulty path target over deterministic seeds", () => {
    for (const [difficulty, size, min, max] of [
      ["easy", 4, 4, 6],
      ["medium", 5, 7, 10],
      ["hard", 6, 11, 16],
    ] as const) {
      for (let seed = 0; seed < 100; seed++) {
        const maze = generateMaze(difficulty, seeded(seed));
        expect(maze.width).toBe(size);
        expect(maze.height).toBe(size);
        expect(maze.blockedEdges.length).toBe(difficulty === "easy" ? 0 : 1);
        expect(maze.forbiddenCells.length).toBe(difficulty === "hard" ? 1 : 0);
        expect(shortestMazePath(maze)).toBeGreaterThanOrEqual(min);
        expect(shortestMazePath(maze)).toBeLessThanOrEqual(max);
        expect(generateMaze(difficulty, seeded(seed))).toEqual(maze);
      }
    }
  });
});
