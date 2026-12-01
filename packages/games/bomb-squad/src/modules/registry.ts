import { z } from "zod";
import type { Difficulty } from "../scoring";
import type { Rng } from "../teams";
import {
  cutWire,
  generateWire,
  projectWireDefuser,
  projectWireExpert,
  type WireState,
} from "./wire";
import {
  generateKeypad,
  pressKey,
  projectKeypadDefuser,
  projectKeypadExpert,
  type KeypadState,
  type SymbolId,
} from "./keypad";
import {
  generateBattery,
  toggleBattery,
  projectBatteryDefuser,
  projectBatteryExpert,
  type BatteryState,
} from "./battery";
import {
  generateMaze,
  moveMaze,
  projectMazeDefuser,
  projectMazeExpert,
  type MazeState,
} from "./maze";
import {
  generateMixer,
  submitMixer,
  projectMixerDefuser,
  projectMixerExpert,
  type MixerState,
} from "./mixer";

export type Module =
  | { kind: "wire"; state: WireState }
  | { kind: "keypad"; state: KeypadState }
  | { kind: "battery"; state: BatteryState }
  | { kind: "maze"; state: MazeState }
  | { kind: "mixer"; state: MixerState };
export type ModuleKind = Module["kind"];
export function generateModule(kind: ModuleKind, difficulty: Difficulty, rng: Rng): Module {
  switch (kind) {
    case "wire":
      return { kind, state: generateWire(difficulty, rng) };
    case "keypad":
      return { kind, state: generateKeypad(difficulty, rng) };
    case "battery":
      return { kind, state: generateBattery(difficulty, rng) };
    case "maze":
      return { kind, state: generateMaze(difficulty, rng) };
    case "mixer":
      return { kind, state: generateMixer(difficulty, rng) };
  }
}
const actionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("wire"), id: z.string().min(1) }).strict(),
  z
    .object({
      kind: z.literal("keypad"),
      symbol: z.enum(["star", "moon", "triangle", "diamond", "spiral", "cross"]),
    })
    .strict(),
  z.object({ kind: z.literal("battery"), id: z.string().min(1) }).strict(),
  z
    .object({ kind: z.literal("maze"), direction: z.enum(["up", "down", "left", "right"]) })
    .strict(),
  z
    .object({
      kind: z.literal("mixer"),
      draft: z
        .array(z.object({ vialId: z.string().min(1), units: z.number().int().positive() }).strict())
        .min(1)
        .max(20),
    })
    .strict(),
]);
export function applyModuleAction(
  module: Module,
  raw: unknown,
): { status: "rejected" | "wrong" | "correct" | "solved"; module: Module } {
  const parsed = actionSchema.safeParse(raw);
  if (!parsed.success || parsed.data.kind !== module.kind) return { status: "rejected", module };
  const action = parsed.data;
  switch (module.kind) {
    case "wire": {
      if (action.kind !== "wire") break;
      const result = cutWire(module.state, action.id);
      return { status: result.status, module: { ...module, state: result.state } };
    }
    case "keypad": {
      if (action.kind !== "keypad") break;
      const result = pressKey(module.state, action.symbol as SymbolId);
      return { status: result.status, module: { ...module, state: result.state } };
    }
    case "battery": {
      if (action.kind !== "battery") break;
      const result = toggleBattery(module.state, action.id);
      return { status: result.status, module: { ...module, state: result.state } };
    }
    case "maze": {
      if (action.kind !== "maze") break;
      const result = moveMaze(module.state, action.direction);
      return { status: result.status, module: { ...module, state: result.state } };
    }
    case "mixer": {
      if (action.kind !== "mixer") break;
      const result = submitMixer(module.state, action.draft);
      return { status: result.status, module: { ...module, state: result.state } };
    }
  }
  return { status: "rejected", module };
}
export function projectModuleDefuser(module: Module) {
  switch (module.kind) {
    case "wire":
      return projectWireDefuser(module.state);
    case "keypad":
      return projectKeypadDefuser(module.state);
    case "battery":
      return projectBatteryDefuser(module.state);
    case "maze":
      return projectMazeDefuser(module.state);
    case "mixer":
      return projectMixerDefuser(module.state);
  }
}
export function projectModuleExpert(module: Module) {
  switch (module.kind) {
    case "wire":
      return projectWireExpert(module.state);
    case "keypad":
      return projectKeypadExpert(module.state);
    case "battery":
      return projectBatteryExpert(module.state);
    case "maze":
      return projectMazeExpert(module.state);
    case "mixer":
      return projectMixerExpert(module.state);
  }
}
export function projectModuleProgress(module: Module) {
  const solved = module.state.solved;
  switch (module.kind) {
    case "wire":
      return {
        solved,
        completed: module.state.strips.filter((strip) => strip.cut).length,
        total: module.state.required,
      };
    case "keypad":
      return {
        solved,
        completed: module.state.completed.length,
        total: module.state.layout.length,
      };
    case "battery":
      return { solved, completed: module.state.history.length, total: module.state.steps.length };
    case "maze":
      return { solved, moves: module.state.trail.length - 1 };
    case "mixer":
      return { solved };
  }
}
