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
      pausedRemaining: team.pausedRemaining,
      globalRemaining: team.globalRemaining,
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
      lastScore: team.history.at(-1)?.score.total ?? null,
      rank: ranks.find((result) => result.id === team.id)!.rank,
      solved: team.bomb?.modules.filter((module) => module.puzzle.state.solved).length ?? 0,
      total: team.bomb?.modules.length ?? 0,
      duration: team.bomb?.duration ?? 0,
      summary: {
        attempts: team.history.length,
        defused: team.history.filter((result) => result.outcome === "defused").length,
        points: team.points,
      },
    };
    if (viewer.kind === "host")
      return {
        ...base,
        roster: [...team.roster],
        canForceNext:
          team.phase === "result" &&
          !session.ended &&
          (session.config.sessionMode !== "count" || team.attempt < session.config.bombCount),
        ...(team.phase === "active" && team.bomb
          ? {
              moduleSummaries: team.bomb.modules.map((module, index) => ({
                id: module.id,
                number: index + 1,
                kind: module.puzzle.kind,
                owner: module.owner,
                solved: module.puzzle.state.solved,
              })),
            }
          : {}),
      };
    if (viewer.kind !== "player" || !member) return base;
    const own = {
      ...base,
      roster: [...team.roster],
      volunteers: [...team.volunteers],
      minimum: session.config.minTeamSize,
      ...(team.phase === "finished"
        ? {
            history: team.history.map((result, index) => ({
              attempt: index + 1,
              difficulty: difficultyFor(session.config.difficulty, index + 1),
              outcome: result.outcome,
              points: result.score.total,
              solved: result.assignments.filter((assignment) => assignment.solved).length,
            })),
            contributions: team.roster.map((id) => ({
              id,
              defuser: team.history.filter((result) => result.defuser === id).length,
              expert: team.history.filter(
                (result) => result.roster.includes(id) && result.defuser !== id,
              ).length,
            })),
          }
        : {}),
    };
    if ((team.phase === "result" || team.phase === "finished") && team.bomb)
      return {
        ...own,
        canNext:
          !session.ended &&
          viewer.playerId === team.defuser &&
          (session.config.sessionMode !== "count" || team.attempt < session.config.bombCount),
        result: team.history.at(-1) ?? null,
        resultModules: team.bomb.modules.map((module, index) => ({
          number: index + 1,
          kind: module.puzzle.kind,
          solved: module.puzzle.state.solved,
        })),
      };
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
          modules: team.bomb.modules.map((module, index) => ({
            id: module.id,
            revision: module.revision,
            kind: module.puzzle.kind,
            number: index + 1,
            progress: projectModuleProgress(module.puzzle),
            puzzle: projectModuleDefuser(module.puzzle),
          })),
        }
      : {
          ...reveal,
          manuals: assigned.map((module) => ({
            id: module.id,
            revision: module.revision,
            kind: module.puzzle.kind,
            number: team.bomb!.modules.indexOf(module) + 1,
            manual: projectModuleExpert(module.puzzle),
            progress: projectModuleProgress(module.puzzle),
          })),
        };
  });
  return {
    ended: session.ended,
    globalPaused: session.globalPausedAt !== null,
    globalPausedAt: session.globalPausedAt,
    startedAt: session.startedAt,
    endsAt: session.endsAt,
    teams,
    aggregate: {
      defused: session.teams.reduce(
        (sum, team) => sum + team.history.filter((result) => result.outcome === "defused").length,
        0,
      ),
      modules: session.teams.reduce(
        (sum, team) =>
          sum +
          team.history.reduce(
            (total, result) =>
              total + result.assignments.filter((assignment) => assignment.solved).length,
            0,
          ),
        0,
      ),
      players: new Set(session.teams.flatMap((team) => team.roster)).size,
    },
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
