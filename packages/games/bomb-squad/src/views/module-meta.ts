import type { HudIconName } from "./icons";

export type ModuleKind = "wire" | "keypad" | "battery" | "maze" | "mixer";
/** Public shared progress of one module, as the server projects it to both roles. */
export interface ModuleProgress {
  solved: boolean;
  completed?: number;
  total?: number;
  moves?: number;
}
export type ModuleStatus = "done" | "prog" | "pend";

interface KindMeta {
  name: string;
  short: string;
  icon: HudIconName;
}
/** English names, short bay labels and icons for the five fictional module types. */
export const MODULE_META: Record<ModuleKind, KindMeta> = {
  wire: { name: "Wire Cutting", short: "WIRES", icon: "wires" },
  keypad: { name: "Keypad", short: "KEYS", icon: "keys" },
  battery: { name: "Battery Sequence", short: "BATT", icon: "batt" },
  maze: { name: "Maze Navigation", short: "MAZE", icon: "maze" },
  mixer: { name: "Chemical Mixer", short: "MIX", icon: "mix" },
};

/**
 * Solved, in progress or pending. `draft` counts private local work (a Mixer recipe draft) that
 * the server has not seen, so it only affects the Defuser's own view.
 */
export function moduleStatus(progress: ModuleProgress, draft = 0): ModuleStatus {
  if (progress.solved) return "done";
  const started = (progress.completed ?? 0) > 0 || (progress.moves ?? 0) > 0 || draft > 0;
  return started ? "prog" : "pend";
}

/** Spoken status of a module, for accessible names. Experts never hear about a Mixer draft. */
export function moduleStatusText(
  kind: ModuleKind,
  progress: ModuleProgress,
  draft = 0,
  forExpert = false,
): string {
  if (progress.solved) return "solved and locked";
  if (kind === "maze") return progress.moves ? `${progress.moves} valid moves` : "not started";
  if (kind === "mixer")
    return forExpert ? "not solved yet" : draft ? `${draft} entries in draft` : "not started";
  return `${progress.completed ?? 0} of ${progress.total ?? 0} steps done`;
}
