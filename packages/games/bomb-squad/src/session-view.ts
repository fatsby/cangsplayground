import type { Session } from "./session";
import type { Viewer } from "./views";
import {
  projectModuleDefuser,
  projectModuleExpert,
  projectModuleProgress,
} from "./modules/registry";
import { rankTeams } from "./scoring";
import { difficultyFor } from "./lifecycle";

/** Explicitly constructs role-scoped payloads; canonical modules never leave the server. */
export function projectSession(session: Session, viewer: Viewer) {
  const inspectedTeam =
    viewer.kind === "host" && session.inspection
      ? session.teams.find(
          (team) => team.id === session.inspection!.teamId && team.phase === "active",
        )
      : undefined;
  const inspectedModule = inspectedTeam?.bomb?.modules.find(
    (module) => module.id === session.inspection?.moduleId,
  );
  const ranks = rankTeams(
    session.teams.map((team) => ({
      id: team.id,
      points: team.points,
      defused: team.history.filter((result) => result.outcome === "defused").length,
      activeTime: team.history.reduce((sum, result) => sum + result.activeSeconds, 0),
    })),
  );
  const teams = session.teams.map((team) => {
    const member = viewer.kind === "player" && team.roster.includes(viewer.playerId);
    const base = {
      id: team.id,
      phase: team.phase,
      deadline: team.deadline,
      attempt: team.attempt,
      difficulty:
        team.attempt > 0
          ? difficultyFor(session.config.difficulty, team.attempt)
          : difficultyFor(session.config.difficulty, 1),
      defuser: team.defuser,
      outcome: team.outcome,
      strikes: team.strikes,
      maxStrikes: session.config.maxStrikes,
      points: team.points,
      rank: ranks.find((result) => result.id === team.id)!.rank,
      solved: team.bomb?.modules.filter((module) => module.puzzle.state.solved).length ?? 0,
      total: team.bomb?.modules.length ?? 0,
    };
    if (viewer.kind !== "player" || !member) return base;
    const own = { ...base, roster: [...team.roster], volunteers: [...team.volunteers] };
    if (!team.bomb || (team.phase !== "reveal" && team.phase !== "active")) return own;
    const defuser = viewer.playerId === team.defuser;
    const assigned = team.bomb.modules.filter((module) => module.owner === viewer.playerId);
    const role = defuser ? ("defuser" as const) : ("expert" as const);
    const reveal = {
      ...own,
      role,
      bombId: team.bomb.id,
      duration: team.bomb.duration,
      assignments: defuser
        ? []
        : assigned.map((module) => ({
            id: module.id,
            kind: module.puzzle.kind,
            number: team.bomb!.modules.indexOf(module) + 1,
          })),
    };
    if (team.phase !== "active") return reveal;
    return defuser
      ? {
          ...reveal,
          modules: team.bomb.modules.map((module) => ({
            id: module.id,
            revision: module.revision,
            kind: module.puzzle.kind,
            puzzle: projectModuleDefuser(module.puzzle),
          })),
        }
      : {
          ...reveal,
          manuals: assigned.map((module) => ({
            id: module.id,
            revision: module.revision,
            kind: module.puzzle.kind,
            manual: projectModuleExpert(module.puzzle),
            progress: projectModuleProgress(module.puzzle),
          })),
        };
  });
  return {
    ended: session.ended,
    endsAt: session.endsAt,
    teams,
    ...(viewer.kind === "host" && inspectedTeam && inspectedModule
      ? {
          inspection: {
            teamId: inspectedTeam.id,
            moduleId: inspectedModule.id,
            revision: inspectedModule.revision,
            puzzle: structuredClone(inspectedModule.puzzle),
            manual: projectModuleExpert(inspectedModule.puzzle),
          },
        }
      : {}),
    ...(viewer.kind === "host"
      ? { waiting: [...session.waiting] }
      : viewer.kind === "player"
        ? { waiting: session.waiting.includes(viewer.playerId) }
        : {}),
  };
}
