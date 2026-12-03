import type { Difficulty } from "../scoring";
import type { Rng } from "../teams";

const symbols = ["star", "moon", "tri", "diamond", "spade", "cross"] as const;
export type SymbolId = (typeof symbols)[number];
export interface KeypadState {
  layout: SymbolId[];
  completed: SymbolId[];
  priority: SymbolId[];
  variant: "first" | "last" | "alternate";
  layouts: SymbolId[][];
  solved: boolean;
}
function shuffled<T>(values: readonly T[], rng: Rng): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.max(0, Math.min(i, Math.floor(rng() * (i + 1))));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}
export function generateKeypad(difficulty: Difficulty, rng: Rng): KeypadState {
  const count = { easy: 4, medium: 5, hard: 6 }[difficulty];
  const initial = shuffled(symbols, rng).slice(0, count);
  const roll = rng();
  const variant = roll <= 0.5 ? "first" : roll < 0.75 ? "last" : "alternate";
  return {
    layout: initial,
    completed: [],
    variant,
    priority: shuffled(symbols, rng),
    layouts: Array.from({ length: count }, () =>
      difficulty === "easy" ? [...initial] : shuffled(initial, rng),
    ),
    solved: false,
  };
}
export function pressKey(
  state: KeypadState,
  symbol: SymbolId,
): { status: "rejected" | "wrong" | "correct" | "solved"; state: KeypadState } {
  if (state.solved || !state.layout.includes(symbol) || state.completed.includes(symbol))
    return { status: "rejected", state };
  const reverse =
    state.variant === "last" || (state.variant === "alternate" && state.completed.length % 2 === 1);
  const next = state.layout
    .filter((item) => !state.completed.includes(item))
    .sort(
      (a, b) => (state.priority.indexOf(a) - state.priority.indexOf(b)) * (reverse ? -1 : 1),
    )[0];
  if (symbol !== next) return { status: "wrong", state };
  const completed = [...state.completed, symbol];
  const solved = completed.length === state.layout.length;
  return {
    status: solved ? "solved" : "correct",
    state: { ...state, completed, solved, layout: [...state.layouts[completed.length - 1]!] },
  };
}
export function projectKeypadDefuser(state: KeypadState) {
  return { layout: [...state.layout], completed: [...state.completed], solved: state.solved };
}
export function projectKeypadExpert(state: KeypadState) {
  return {
    kind: "keypad" as const,
    priority: [...state.priority],
    variant: state.variant,
    rule:
      state.variant === "alternate"
        ? "Alternate the highest- and lowest-priority unused symbols, starting with highest. Symbols may move after a correct press."
        : `Press the ${state.variant === "last" ? "lowest" : "highest"}-priority unused symbol. Symbols may move after a correct press.`,
  };
}
