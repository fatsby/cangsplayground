import type { ActiveSession } from "./logic";
import {
  projectModuleDefuser,
  projectModuleExpert,
  projectModuleProgress,
} from "./modules/registry";

export type Viewer = { kind: "host" | "projector" } | { kind: "player"; playerId: string };
export function project(session: ActiveSession, viewer: Viewer) {
  return {
    endsAt: session.endsAt,
    teams: session.teams.map((team) => ({
      id: team.id,
      phase: team.phase,
      deadline: team.deadline,
      strikes: team.strikes,
      maxStrikes: team.maxStrikes,
      solved: team.modules.filter((module) => module.puzzle.state.solved).length,
      total: team.modules.length,
      ...(viewer.kind === "player" && team.phase === "active" && viewer.playerId === team.defuser
        ? {
            bombId: team.bombId,
            modules: team.modules.map((module) => ({
              id: module.id,
              revision: module.revision,
              kind: module.puzzle.kind,
              puzzle: projectModuleDefuser(module.puzzle),
            })),
          }
        : {}),
      ...(viewer.kind === "player" &&
      team.phase === "active" &&
      viewer.playerId !== team.defuser &&
      team.modules.some((module) => module.owner === viewer.playerId)
        ? {
            bombId: team.bombId,
            manuals: team.modules
              .filter((module) => module.owner === viewer.playerId)
              .map((module) => ({
                id: module.id,
                revision: module.revision,
                kind: module.puzzle.kind,
                manual: projectModuleExpert(module.puzzle),
                progress: projectModuleProgress(module.puzzle),
              })),
          }
        : {}),
    })),
  };
}
