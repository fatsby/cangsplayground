import { z } from "zod";
import { applyModuleAction, generateModule, type Module } from "./modules/registry";
import type { Difficulty } from "./scoring";
import type { Rng } from "./teams";

export interface ModuleInstance {
  id: string;
  revision: number;
  owner: string;
  puzzle: Module;
  difficulty?: Difficulty;
  errors?: number;
  complexity?: number;
}
export interface ActiveTeam {
  id: string;
  bombId: string;
  deadline: number;
  defuser: string;
  strikes: number;
  maxStrikes: number;
  penalty?: "strike-only" | "strike-reset" | "adaptive";
  phase: "active" | "defused" | "exploded" | "incomplete";
  modules: ModuleInstance[];
  actionIds: string[];
}
export interface ActiveSession {
  endsAt: number | null;
  teams: ActiveTeam[];
}
const commandSchema = z
  .object({
    actionId: z.string().min(1).max(128),
    bombId: z.string().min(1),
    moduleId: z.string().min(1),
    revision: z.number().int().nonnegative(),
    input: z.unknown(),
  })
  .strict();

/** Settle deadlines in chronological order, with the session winning ties. */
export function settle(session: ActiveSession, now: number): ActiveSession {
  let changed = false;
  const teams = session.teams.map((team) => {
    if (team.phase !== "active") return team;
    const sessionDue = session.endsAt !== null && now >= session.endsAt;
    const bombDue = now >= team.deadline;
    if (!sessionDue && !bombDue) return team;
    changed = true;
    const sessionFirst = sessionDue && (!bombDue || session.endsAt! <= team.deadline);
    return { ...team, phase: sessionFirst ? ("incomplete" as const) : ("exploded" as const) };
  });
  return changed ? { ...session, teams } : session;
}

/** Pure reducer: callers settle authoritative deadlines before invoking it. */
export function act(
  session: ActiveSession,
  actor: string,
  raw: unknown,
  now: number,
  rng?: Rng,
): ActiveSession {
  const parsed = commandSchema.safeParse(raw);
  if (!parsed.success || (session.endsAt !== null && now >= session.endsAt)) return session;
  const command = parsed.data;
  const index = session.teams.findIndex(
    (team) => team.defuser === actor && team.bombId === command.bombId,
  );
  const team = session.teams[index];
  if (
    !team ||
    team.phase !== "active" ||
    now >= team.deadline ||
    team.actionIds.includes(`${actor}:${command.actionId}`)
  )
    return session;
  const moduleIndex = team.modules.findIndex(
    (module) => module.id === command.moduleId && module.revision === command.revision,
  );
  const module = team.modules[moduleIndex];
  if (!module || module.puzzle.state.solved) return session;
  const result = applyModuleAction(module.puzzle, command.input);
  if (result.status === "rejected") return session;
  const modules = [...team.modules];
  const strikes = team.strikes + (result.status === "wrong" ? 1 : 0);
  const errors = (module.errors ?? 0) + (result.status === "wrong" ? 1 : 0);
  const reset =
    result.status === "wrong" &&
    strikes < team.maxStrikes &&
    (team.penalty === "strike-reset" || (team.penalty === "adaptive" && errors >= 2));
  if (reset && (!rng || !module.difficulty))
    throw new Error("Reset requires difficulty and random source");
  modules[moduleIndex] = {
    ...module,
    errors,
    revision: module.revision + (reset ? 1 : 0),
    puzzle: reset ? generateModule(module.puzzle.kind, module.difficulty!, rng!) : result.module,
  };
  const phase =
    strikes >= team.maxStrikes
      ? "exploded"
      : modules.every((item) => item.puzzle.state.solved)
        ? "defused"
        : "active";
  const teams = [...session.teams];
  teams[index] = {
    ...team,
    modules,
    strikes,
    phase,
    actionIds: [...team.actionIds, `${actor}:${command.actionId}`].slice(-200),
  };
  return { ...session, teams };
}
