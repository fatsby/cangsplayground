import type { Difficulty } from "../scoring";
import type { Rng } from "../teams";

const colors = ["red", "blue", "yellow", "green", "white"] as const;
export type WireColor = (typeof colors)[number];
export interface WireState {
  strips: { id: string; color: WireColor; cut: boolean }[];
  priority: WireColor[];
  required: number;
  solved: boolean;
}
function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.max(0, Math.min(i, Math.floor(rng() * (i + 1))));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}
export function generateWire(difficulty: Difficulty, rng: Rng): WireState {
  const [count, required] = { easy: [4, 2], medium: [5, 3], hard: [6, 4] }[difficulty]!;
  const choices: WireColor[] = shuffle(colors, rng);
  if (count! > choices.length)
    choices.push(choices[Math.min(choices.length - 1, Math.floor(rng() * choices.length))]!);
  return {
    strips: shuffle(choices, rng)
      .slice(0, count)
      .map((color, i) => ({ id: String(i + 1), color, cut: false })),
    priority: shuffle(colors, rng),
    required: required!,
    solved: false,
  };
}
export function cutWire(
  state: WireState,
  id: string,
): { status: "rejected" | "wrong" | "correct" | "solved"; state: WireState } {
  const strip = state.strips.find((item) => item.id === id);
  if (!strip || strip.cut || state.solved) return { status: "rejected", state };
  const next = state.strips
    .filter((item) => !item.cut)
    .sort((a, b) => state.priority.indexOf(a.color) - state.priority.indexOf(b.color))[0];
  if (next?.id !== id) return { status: "wrong", state };
  const strips = state.strips.map((item) => (item.id === id ? { ...item, cut: true } : item));
  const solved = strips.filter((item) => item.cut).length === state.required;
  return { status: solved ? "solved" : "correct", state: { ...state, strips, solved } };
}
export function projectWireDefuser(state: WireState) {
  return {
    strips: state.strips.map((strip) => ({ ...strip })),
    required: state.required,
    solved: state.solved,
  };
}
export function projectWireExpert(state: WireState) {
  return {
    priority: [...state.priority],
    rule: "Cut the highest-priority remaining color each time; if colors match, choose the uppermost strip.",
    required: state.required,
  };
}
