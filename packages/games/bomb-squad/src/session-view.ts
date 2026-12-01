import type { Session } from "./session";
import type { Viewer } from "./views";
import {
  projectModuleDefuser,
  projectModuleExpert,
  projectModuleProgress,
} from "./modules/registry";

/** Explicitly constructs role-scoped payloads; canonical modules never leave the server. */
export function projectSession(session: Session, viewer: Viewer) {
  const teams = session.teams.map((team) => {
    const member = viewer.kind === "player" && team.roster.includes(viewer.playerId);
    const base = {
      id: team.id,
      phase: team.phase,
      deadline: team.deadline,
      attempt: team.attempt,
      defuser: team.defuser,
      outcome: team.outcome,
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
        : assigned.map((module) => ({ id: module.id, kind: module.puzzle.kind })),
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
    ...(viewer.kind === "host"
      ? { waiting: [...session.waiting] }
      : viewer.kind === "player"
        ? { waiting: session.waiting.includes(viewer.playerId) }
        : {}),
  };
}
