import type { Difficulty } from "../scoring";
import type { Rng } from "../teams";
export interface Point {
  x: number;
  y: number;
}
export interface MazeState {
  width: number;
  height: number;
  position: Point;
  goal: Point;
  trail: Point[];
  walls: string[];
  blockedEdges: string[];
  forbiddenCells: string[];
  strikes: number;
  solved: boolean;
}
export type Direction = "up" | "down" | "left" | "right";
const delta: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const key = (p: Point) => `${p.x},${p.y}`;
const edgeKey = (a: Point, b: Point) => [key(a), key(b)].sort().join(":");
const directions = Object.values(delta);
function distances(state: MazeState, start: Point): Map<string, number> {
  const distance = new Map([[key(start), 0]]);
  const queue = [start];
  const blocked = new Set([...state.walls, ...state.blockedEdges]);
  for (let i = 0; i < queue.length; i++) {
    const point = queue[i]!;
    for (const step of directions) {
      const next = { x: point.x + step.x, y: point.y + step.y };
      const forward = `${key(point)}:${key(next)}`;
      const reverse = `${key(next)}:${key(point)}`;
      if (
        next.x < 0 ||
        next.y < 0 ||
        next.x >= state.width ||
        next.y >= state.height ||
        state.forbiddenCells.includes(key(next)) ||
        blocked.has(forward) ||
        blocked.has(reverse) ||
        distance.has(key(next))
      )
        continue;
      distance.set(key(next), distance.get(key(point))! + 1);
      queue.push(next);
    }
  }
  return distance;
}
export function shortestMazePath(state: MazeState): number | null {
  return distances(state, state.position).get(key(state.goal)) ?? null;
}

/** Builds a connected fictional wall maze; it never lowers the selected difficulty. */
export function generateMaze(difficulty: Difficulty, rng: Rng): MazeState {
  const [size, min, max] = { easy: [4, 4, 6], medium: [5, 7, 10], hard: [6, 11, 16] }[difficulty]!;
  const points = Array.from({ length: size! * size! }, (_, i) => ({
    x: i % size!,
    y: Math.floor(i / size!),
  }));
  const randomIndex = (length: number) =>
    Math.max(0, Math.min(length - 1, Math.floor(rng() * length)));
  for (let attempt = 0; attempt < 16; attempt++) {
    const family = randomIndex(3);
    const start = points[randomIndex(points.length)]!;
    const visited = new Set([key(start)]);
    const stack = [start];
    const open = new Set<string>();
    while (stack.length) {
      const stackIndex = family === 1 ? randomIndex(stack.length) : stack.length - 1;
      const point = stack[stackIndex]!;
      const options = directions
        .map((step) => ({ x: point.x + step.x, y: point.y + step.y }))
        .filter(
          (next) =>
            next.x >= 0 &&
            next.y >= 0 &&
            next.x < size! &&
            next.y < size! &&
            !visited.has(key(next)),
        );
      if (!options.length) {
        stack.splice(stackIndex, 1);
        continue;
      }
      const next = options[randomIndex(options.length)]!;
      open.add(edgeKey(point, next));
      visited.add(key(next));
      stack.push(next);
    }
    const walls: string[] = [];
    for (const p of points)
      for (const step of [delta.right, delta.down]) {
        const next = { x: p.x + step.x, y: p.y + step.y };
        if (next.x < size! && next.y < size! && !open.has(edgeKey(p, next)))
          walls.push(edgeKey(p, next));
      }
    if (family === 2 && walls.length) {
      const edge = walls.splice(randomIndex(walls.length), 1)[0]!;
      open.add(edge);
    }
    const state: MazeState = {
      width: size!,
      height: size!,
      position: start,
      goal: start,
      trail: [start],
      walls,
      blockedEdges: [],
      forbiddenCells: [],
      strikes: 0,
      solved: false,
    };
    const candidates: [Point, Point][] = [];
    for (const a of points) {
      const paths = distances(state, a);
      for (const b of points) {
        const distance = paths.get(key(b));
        if (distance !== undefined && distance >= min! && distance <= max!) candidates.push([a, b]);
      }
    }
    if (candidates.length) {
      const [position, goal] = candidates[randomIndex(candidates.length)]!;
      const candidate = { ...state, position, goal, trail: [position] };
      if (difficulty === "easy") return candidate;
      const safeEdges = [...open].filter((edge) => {
        const distance = shortestMazePath({ ...candidate, blockedEdges: [edge] });
        return distance !== null && distance >= min! && distance <= max!;
      });
      if (!safeEdges.length) continue;
      const withEdge = { ...candidate, blockedEdges: [safeEdges[randomIndex(safeEdges.length)]!] };
      if (difficulty === "medium") return withEdge;
      const safeObstacles = points.filter((point) => {
        if (key(point) === key(position) || key(point) === key(goal)) return false;
        const distance = shortestMazePath({ ...withEdge, forbiddenCells: [key(point)] });
        return distance !== null && distance >= min! && distance <= max!;
      });
      if (safeObstacles.length)
        return {
          ...withEdge,
          forbiddenCells: [key(safeObstacles[randomIndex(safeObstacles.length)]!)],
        };
    }
  }
  throw new Error("Unable to generate a valid maze");
}
export function projectMazeDefuser(state: MazeState) {
  return {
    width: state.width,
    height: state.height,
    position: { ...state.position },
    goal: { ...state.goal },
    trail: state.trail.map((point) => ({ ...point })),
    blockedEdges: [...state.blockedEdges],
    forbiddenCells: [...state.forbiddenCells],
    solved: state.solved,
  };
}
export function projectMazeExpert(state: MazeState) {
  return { width: state.width, height: state.height, walls: [...state.walls] };
}
export function moveMaze(
  state: MazeState,
  direction: Direction,
): { status: "rejected" | "wrong" | "correct" | "solved"; state: MazeState } {
  const step = delta[direction];
  if (!step || state.solved) return { status: "rejected", state };
  const next = { x: state.position.x + step.x, y: state.position.y + step.y };
  if (next.x < 0 || next.y < 0 || next.x >= state.width || next.y >= state.height)
    return { status: "rejected", state };
  const edge = `${key(state.position)}:${key(next)}`;
  const reverse = `${key(next)}:${key(state.position)}`;
  if (
    state.forbiddenCells.includes(key(next)) ||
    [...state.walls, ...state.blockedEdges].some((e) => e === edge || e === reverse)
  )
    return { status: "wrong", state: { ...state, strikes: state.strikes + 1 } };
  const solved = next.x === state.goal.x && next.y === state.goal.y;
  return {
    status: solved ? "solved" : "correct",
    state: { ...state, position: next, trail: [...state.trail, next], solved },
  };
}
