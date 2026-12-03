import { MAX_PLAYERS_PER_LOBBY } from "@cangsplayground/core";
import type { Difficulty } from "./scoring";
import type { Rng } from "./teams";

export interface TeamState {
  id: string;
  roster: string[];
  volunteers: string[];
  phase: "volunteer" | "reveal" | "active";
  deadline: number | null;
  attempt: number;
  defuser: string | null;
}
export function volunteer(
  team: TeamState,
  playerId: string,
  willing: boolean,
  now: number,
): TeamState {
  if (
    team.phase !== "volunteer" ||
    team.deadline === null ||
    now >= team.deadline ||
    !team.roster.includes(playerId)
  )
    return team;
  const others = team.volunteers.filter((id) => id !== playerId);
  return { ...team, volunteers: willing ? [...others, playerId] : others };
}
export function deadlineFor(team: TeamState): number | null {
  return team.deadline;
}
export function advanceTeam(team: TeamState, now: number, rng: Rng): TeamState {
  if (team.deadline === null || now < team.deadline) return team;
  if (team.phase === "volunteer") {
    const candidates = team.volunteers.filter((id) => team.roster.includes(id));
    const eligible = candidates.length ? candidates : team.roster;
    if (team.roster.length < 2) return team;
    const index = Math.max(0, Math.min(eligible.length - 1, Math.floor(rng() * eligible.length)));
    return {
      ...team,
      phase: "reveal",
      deadline: team.deadline + 5000,
      defuser: eligible[index]!,
      attempt: team.attempt + 1,
    };
  }
  if (team.phase === "reveal") return { ...team, phase: "active", deadline: null };
  return team;
}
export function difficultyFor(mode: "progressive" | Difficulty, attempt: number): Difficulty {
  if (!Number.isInteger(attempt) || attempt < 1) throw new Error("Invalid attempt");
  return mode === "progressive" ? (attempt <= 2 ? "easy" : attempt <= 4 ? "medium" : "hard") : mode;
}
export function bombShape(
  difficulty: Difficulty,
  rosterSize: number,
  timers: Record<Difficulty | "extra", number>,
) {
  if (!Number.isInteger(rosterSize) || rosterSize < 2 || rosterSize > MAX_PLAYERS_PER_LOBBY)
    throw new Error("Invalid roster");
  const base = { easy: 3, medium: 4, hard: 5 }[difficulty];
  const modules = Math.max(base, rosterSize - 1);
  return { modules, seconds: timers[difficulty] + (modules - base) * timers.extra };
}
