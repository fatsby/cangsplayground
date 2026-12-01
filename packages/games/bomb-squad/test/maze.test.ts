import { describe, expect, it } from "vitest";
import {
  moveMaze,
  projectMazeDefuser,
  projectMazeExpert,
  type MazeState,
  generateMaze,
  shortestMazePath,
} from "../src/modules/maze";

const maze: MazeState = {
  width: 3,
  height: 3,
  position: { x: 0, y: 0 },
  goal: { x: 2, y: 2 },
  trail: [{ x: 0, y: 0 }],
  walls: ["0,0:1,0"],
  blockedEdges: [],
  forbiddenCells: ["1,1"],
  strikes: 0,
  solved: false,
};
describe("Maze movement", () => {
  it("generates difficulty-appropriate special obstacles while retaining a safe route", () => {
    for (const difficulty of ["easy", "medium", "hard"] as const) {
      const state = generateMaze(difficulty, () => 0.3);
      expect(state.blockedEdges.length).toBe(difficulty === "easy" ? 0 : 1);
      expect(state.forbiddenCells.length).toBe(difficulty === "hard" ? 1 : 0);
      expect(shortestMazePath(state)).not.toBeNull();
    }
  });
  it("rejects outward movement without a strike or any state change", () => {
    expect(moveMaze(maze, "up")).toEqual({ status: "rejected", state: maze });
    expect(moveMaze(maze, "left")).toEqual({ status: "rejected", state: maze });
  });
  it("strikes for an in-grid wall or forbidden cell and retains the valid trail", () => {
    expect(moveMaze(maze, "right")).toEqual({ status: "wrong", state: { ...maze, strikes: 1 } });
    const moved = moveMaze(maze, "down").state;
    expect(moveMaze(moved, "right")).toEqual({ status: "wrong", state: { ...moved, strikes: 1 } });
  });
  it("strikes for a visible special blocked edge in the grid without moving", () => {
    const blocked = { ...maze, walls: [], forbiddenCells: [], blockedEdges: ["0,0:1,0"] };
    expect(moveMaze(blocked, "right")).toEqual({ status: "wrong", state: { ...blocked, strikes: 1 } });
    expect(projectMazeDefuser(blocked).blockedEdges).toEqual(["0,0:1,0"]);
    expect(projectMazeExpert(blocked)).not.toHaveProperty("blockedEdges");
  });
  it("allows backtracking and solves on reaching the goal", () => {
    let state = moveMaze(maze, "down").state;
    state = moveMaze(state, "up").state;
    expect(state.trail).toHaveLength(3);
    state = moveMaze(state, "down").state;
    state = moveMaze(state, "down").state;
    state = moveMaze(state, "right").state;
    expect(moveMaze(state, "right")).toMatchObject({
      status: "solved",
      state: { solved: true, position: { x: 2, y: 2 } },
    });
  });
  it("separates ordinary wall topology from position, goal, trail and special obstacles", () => {
    const defuser = JSON.stringify(projectMazeDefuser(maze));
    const expert = JSON.stringify(projectMazeExpert(maze));
    expect(defuser).not.toContain("walls");
    expect(expert).toContain("walls");
    for (const field of ["position", "goal", "trail", "blockedEdges", "forbiddenCells"])
      expect(expert).not.toContain(field);
  });
});
