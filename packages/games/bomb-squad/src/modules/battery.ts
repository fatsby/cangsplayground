import type { Difficulty } from "../scoring";
import type { Rng } from "../teams";
import type { WireColor } from "./wire";

export interface BatteryState {
  units: { id: string; color: WireColor; active: boolean; lights: number }[];
  priority: WireColor[];
  variant: "priority" | "reverse" | "lights";
  steps: string[];
  history: string[];
  solved: boolean;
}
const colors: WireColor[] = ["red", "blue", "yellow", "green", "white"];
function shuffled<T>(items: readonly T[], rng: Rng) {
  const values = [...items];
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.max(0, Math.min(i, Math.floor(rng() * (i + 1))));
    [values[i], values[j]] = [values[j]!, values[i]!];
  }
  return values;
}
export function generateBattery(difficulty: Difficulty, rng: Rng): BatteryState {
  const count = { easy: 3, medium: 4, hard: 5 }[difficulty];
  const units = shuffled(colors, rng)
    .slice(0, count)
    .map((color, i) => ({
      id: String.fromCharCode(65 + i),
      color,
      active: false,
      lights: (i % 3) + 1,
    }));
  const priority = shuffled(colors, rng);
  const roll = rng();
  const variant = roll < 0.5 ? "priority" : roll < 0.75 ? "reverse" : "lights";
  const ordered = [...units].sort((a, b) => {
    const difference = priority.indexOf(a.color) - priority.indexOf(b.color);
    return variant === "reverse"
      ? -difference
      : variant === "lights"
        ? b.lights - a.lights || difference
        : difference;
  });
  return {
    units,
    priority,
    variant,
    steps: [...ordered.map((u) => u.id), ...(difficulty === "hard" ? [ordered[0]!.id] : [])],
    history: [],
    solved: false,
  };
}
export function toggleBattery(
  state: BatteryState,
  id: string,
): { status: "rejected" | "wrong" | "correct" | "solved"; state: BatteryState } {
  if (state.solved || !state.units.some((unit) => unit.id === id))
    return { status: "rejected", state };
  if (state.steps[state.history.length] !== id) return { status: "wrong", state };
  const history = [...state.history, id];
  const solved = history.length === state.steps.length;
  const units = state.units.map((unit) =>
    unit.id === id ? { ...unit, active: !unit.active } : unit,
  );
  return { status: solved ? "solved" : "correct", state: { ...state, history, units, solved } };
}
export function projectBatteryDefuser(state: BatteryState) {
  return {
    units: state.units.map((unit) => ({ ...unit })),
    history: [...state.history],
    required: state.steps.length,
    solved: state.solved,
  };
}
export function projectBatteryExpert(state: BatteryState) {
  const repeatFirst = state.steps.length > state.units.length;
  return {
    kind: "battery" as const,
    priority: [...state.priority],
    variant: state.variant,
    required: state.steps.length,
    repeatFirst,
    rule: `Toggle each unit ${state.variant === "reverse" ? "in reverse color priority order" : state.variant === "lights" ? "with most lights first, breaking ties by color priority" : "in color priority order"}${repeatFirst ? ", then toggle the first unit again" : ""}.`,
  };
}
