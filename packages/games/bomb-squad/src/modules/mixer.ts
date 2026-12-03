import type { Difficulty } from "../scoring";
import type { Rng } from "../teams";
import type { WireColor } from "./wire";

export interface Pour {
  vialId: string;
  units: number;
}
export interface MixerState {
  vials: { id: string; color: WireColor; inventory: number }[];
  priority: WireColor[];
  variant: "first" | "last" | "alternate";
  units: number;
  required: number;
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
export function generateMixer(difficulty: Difficulty, rng: Rng): MixerState {
  const [count, required] = { easy: [3, 2], medium: [4, 3], hard: [5, 4] }[difficulty]!;
  const roll = rng();
  const variant = roll < 0.5 ? "first" : roll < 0.75 ? "last" : "alternate";
  return {
    vials: shuffled(colors, rng)
      .slice(0, count)
      .map((color, i) => ({
        id: String.fromCharCode(65 + i),
        color,
        inventory: 80 + 10 * Math.min(7, Math.floor(rng() * 8)),
      })),
    priority: shuffled(colors, rng),
    variant,
    units: 20,
    required: required!,
    solved: false,
  };
}
export function submitMixer(
  state: MixerState,
  draft: unknown,
): { status: "rejected" | "wrong" | "solved"; state: MixerState } {
  if (state.solved || !Array.isArray(draft) || !draft.length || draft.length > 20)
    return { status: "rejected", state };
  const consumed = new Map<string, number>();
  let chamber = 0;
  for (const entry of draft) {
    if (
      !entry ||
      typeof entry !== "object" ||
      typeof entry.vialId !== "string" ||
      !Number.isInteger(entry.units) ||
      entry.units <= 0 ||
      entry.units % 10 !== 0
    )
      return { status: "rejected", state };
    const vial = state.vials.find((item) => item.id === entry.vialId);
    if (!vial) return { status: "rejected", state };
    const total = (consumed.get(vial.id) ?? 0) + entry.units;
    chamber += entry.units;
    if (total > vial.inventory || chamber > 150) return { status: "rejected", state };
    consumed.set(vial.id, total);
  }
  const ordered = [...state.vials].sort(
    (a, b) => state.priority.indexOf(a.color) - state.priority.indexOf(b.color),
  );
  if (state.variant === "last") ordered.reverse();
  if (state.variant === "alternate") {
    const remaining = [...ordered];
    ordered.length = 0;
    while (remaining.length) {
      ordered.push(remaining.shift()!);
      if (remaining.length) ordered.push(remaining.pop()!);
    }
  }
  const correct =
    draft.length === state.required &&
    draft.every((entry, i) => entry.vialId === ordered[i]?.id && entry.units === state.units);
  return correct
    ? { status: "solved", state: { ...state, solved: true } }
    : { status: "wrong", state };
}
export function projectMixerDefuser(state: MixerState) {
  return { vials: state.vials.map((vial) => ({ ...vial })), solved: state.solved };
}
export function projectMixerExpert(state: MixerState) {
  return {
    kind: "mixer" as const,
    priority: [...state.priority],
    variant: state.variant,
    units: state.units,
    required: state.required,
    rule:
      state.variant === "alternate"
        ? "Pour alternate highest- and lowest-priority available colors, starting with highest, using the indicated units for each."
        : `Pour the ${state.variant === "last" ? "lowest-priority" : "highest-priority"} available colors in order, using the indicated units for each.`,
  };
}
