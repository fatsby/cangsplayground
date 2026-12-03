import { MAX_PLAYERS_PER_LOBBY } from "@cangsplayground/core";
import type { Config } from "./config";
import { difficultyFor } from "./lifecycle";
import { generateBomb } from "./modules/generation";
import type { Rng } from "./teams";
import { act, type ModuleInstance } from "./logic";
import { scoreBomb } from "./scoring";

type Bomb = { id: string; duration: number; modules: ModuleInstance[] };
export interface SessionTeam {
  id: string;
  roster: string[];
  volunteers: string[];
  phase: "waiting" | "volunteer" | "reveal" | "active" | "result" | "finished" | "generation-error";
  deadline: number | null;
  pausedRemaining: number | null;
  globalRemaining: number | null;
  overrideNext: boolean;
  attempt: number;
  defuser: string | null;
  bomb: Bomb | null;
  outcome: "defused" | "exploded" | "incomplete" | null;
  strikes: number;
  actionIds: string[];
  points: number;
  history: {
    bombId: string;
    outcome: "defused" | "exploded" | "incomplete";
    score: ReturnType<typeof scoreBomb>;
    activeSeconds: number;
    reason: "time" | "strikes" | "defused" | "session";
    remaining: number;
    defuser: string;
    roster: string[];
    assignments: { owner: string; solved: boolean }[];
  }[];
}
export interface Session {
  config: Config;
  startedAt: number;
  teams: SessionTeam[];
  endsAt: number | null;
  ended: boolean;
  globalPausedAt: number | null;
  globalSessionRemaining: number | null;
  waiting: string[];
  inspection: { teamId: string; moduleId: string } | null;
  audit: {
    action: "force-next" | "pause-team" | "resume-team" | "pause-all" | "resume-all" | "end-session" | "manage";
    teamId: string;
    at: number;
    actionId: string;
  }[];
}
export function startSession(
  config: Config,
  groups: { id: string; roster: string[] }[],
  now: number,
): Session {
  const players = groups.flatMap((group) => group.roster);
  if (
    !groups.length ||
    new Set(groups.map((g) => g.id)).size !== groups.length ||
    new Set(players).size !== players.length ||
    players.length > MAX_PLAYERS_PER_LOBBY
  )
    throw new Error("Invalid team roster");
  return {
    config,
    startedAt: now,
    ended: false,
    globalPausedAt: null,
    globalSessionRemaining: null,
    waiting: [],
    inspection: null,
    audit: [],
    endsAt: config.sessionMode === "duration" ? now + config.sessionMinutes * 60000 : null,
    teams: groups.map((group) => ({
      ...group,
      roster: [...group.roster],
      volunteers: [],
      phase: group.roster.length < config.minTeamSize ? "waiting" : "volunteer",
      deadline: group.roster.length < config.minTeamSize ? null : now + 10000,
      pausedRemaining: null,
      globalRemaining: null,
      overrideNext: false,
      attempt: 0,
      defuser: null,
      bomb: null,
      outcome: null,
      strikes: 0,
      actionIds: [],
      points: 0,
      history: [],
    })),
  };
}
export function setGlobalPaused(session: Session, pause: boolean, actionId: string, now: number): Session {
  if (session.ended || !actionId || session.audit.some(item => item.actionId === actionId)) return session;
  if (pause) {
    if (session.globalPausedAt !== null || (session.endsAt !== null && now >= session.endsAt) || session.teams.some(team => team.deadline !== null && team.deadline <= now)) return session;
    return { ...session, globalPausedAt: now, globalSessionRemaining: session.endsAt === null ? null : session.endsAt - now, endsAt: null, teams: session.teams.map(team => team.deadline === null ? team : { ...team, globalRemaining: team.deadline - now, deadline: null }), audit: [...session.audit, { action: "pause-all", teamId: "", actionId, at: now }] };
  }
  if (session.globalPausedAt === null) return session;
  return { ...session, startedAt: session.startedAt + now - session.globalPausedAt, endsAt: session.globalSessionRemaining === null ? null : now + session.globalSessionRemaining, globalPausedAt: null, globalSessionRemaining: null, teams: session.teams.map(team => team.globalRemaining === null ? team : { ...team, deadline: now + team.globalRemaining, globalRemaining: null }), audit: [...session.audit, { action: "resume-all", teamId: "", actionId, at: now }] };
}
export function endSession(session: Session, now: number, actionId?: string): Session {
  if (session.ended || (actionId && session.audit.some(item => item.actionId === actionId))) return session;
  const teams = session.teams.map(team => {
    if (team.phase === "result" || team.phase === "finished") return { ...team, phase: "finished" as const, deadline: null, pausedRemaining: null, globalRemaining: null };
    const history = team.bomb && team.defuser && (team.phase === "active" || team.phase === "reveal") ? [...team.history, { bombId: team.bomb.id, outcome: "incomplete" as const, reason: "session" as const, score: { modules: 0, completion: 0, time: 0, penalty: 0, total: 0 }, activeSeconds: 0, remaining: team.pausedRemaining !== null ? team.pausedRemaining / 1000 : team.globalRemaining !== null ? team.globalRemaining / 1000 : team.deadline !== null && team.phase === "active" ? Math.max(0, (team.deadline - now) / 1000) : team.bomb.duration, defuser: team.defuser, roster: [...team.roster], assignments: team.bomb.modules.map(module => ({ owner: module.owner, solved: module.puzzle.state.solved })) }] : team.history;
    return { ...team, history, phase: "finished" as const, deadline: null, pausedRemaining: null, globalRemaining: null, outcome: "incomplete" as const };
  });
  return { ...session, teams, ended: true, globalPausedAt: null, globalSessionRemaining: null, endsAt: null, ...(actionId ? { audit: [...session.audit, { action: "end-session" as const, teamId: "", at: now, actionId }] } : {}) };
}
export function manageTeam(session: Session, action: { kind: "admit" | "override" | "replace" | "reassign" | "disband"; teamId: string; actionId: string; playerId?: string; moduleId?: string }, now: number): Session {
  if (session.ended || session.audit.some(item => item.actionId === action.actionId)) return session;
  const index = session.teams.findIndex(team => team.id === action.teamId), team = session.teams[index];
  if (!team) return session;
  let updated = team, waiting = session.waiting;
  if (action.kind === "admit") {
    if (team.phase !== "volunteer" || !action.playerId || !waiting.includes(action.playerId) || session.teams.some(item => item.roster.includes(action.playerId!)) || team.roster.length >= session.config.maxTeamSize || (team.deadline !== null && now >= team.deadline)) return session;
    updated = { ...team, roster: [...team.roster, action.playerId] }; waiting = waiting.filter(id => id !== action.playerId);
  } else if (action.kind === "override") {
    if (session.globalPausedAt !== null || !["waiting", "result"].includes(team.phase) || team.roster.length < 2) return session;
    updated = team.phase === "waiting" ? { ...team, overrideNext: true, phase: "volunteer", deadline: now + 10000 } : { ...team, overrideNext: true };
  } else if (action.kind === "replace") {
    if (team.phase !== "active" || !team.bomb || team.roster.length < 2 || !action.playerId || !team.roster.includes(action.playerId) || action.playerId === team.defuser) return session;
    const newDefuser = action.playerId, recipient = team.roster.find(id => id !== newDefuser && id !== team.defuser) ?? team.defuser!;
    updated = { ...team, defuser: newDefuser, bomb: { ...team.bomb, modules: team.bomb.modules.map(module => module.owner === newDefuser ? { ...module, owner: recipient } : module) } };
  } else if (action.kind === "reassign") {
    if (team.phase !== "active" || !team.bomb || !action.playerId || !team.roster.includes(action.playerId) || action.playerId === team.defuser || !team.bomb.modules.some(module => module.id === action.moduleId)) return session;
    updated = { ...team, bomb: { ...team.bomb, modules: team.bomb.modules.map(module => module.id === action.moduleId ? { ...module, owner: action.playerId! } : module) } };
  } else {
    waiting = [...new Set([...waiting, ...team.roster])];
    const teams = session.teams.filter(item => item.id !== team.id);
    return { ...session, teams, waiting, ended: session.config.sessionMode === "count" && teams.length > 0 && teams.every(item => item.phase === "finished"), audit: [...session.audit, { action: "manage", teamId: team.id, at: now, actionId: action.actionId }] };
  }
  const teams = [...session.teams]; teams[index] = updated;
  return { ...session, teams, waiting, audit: [...session.audit, { action: "manage", teamId: team.id, at: now, actionId: action.actionId }] };
}
/** Team pause freezes its timed phase; the session and other teams continue. */
export function setTeamPaused(
  session: Session,
  teamId: string,
  pause: boolean,
  actionId: string,
  now: number,
): Session {
  if (
    session.ended ||
    (session.endsAt !== null && now >= session.endsAt) ||
    !actionId ||
    actionId.length > 128 ||
    session.audit.some((item) => item.actionId === actionId)
  )
    return session;
  const index = session.teams.findIndex((team) => team.id === teamId);
  const team = session.teams[index];
  if (!team || !["volunteer", "reveal", "active"].includes(team.phase)) return session;
  if (pause ? (session.globalPausedAt === null ? team.deadline === null || team.deadline <= now : team.globalRemaining === null) : team.pausedRemaining === null)
    return session;
  const teams = [...session.teams];
  teams[index] = pause
    ? { ...team, pausedRemaining: session.globalPausedAt === null ? team.deadline! - now : team.globalRemaining, deadline: null, globalRemaining: null }
    : session.globalPausedAt === null ? { ...team, deadline: now + team.pausedRemaining!, pausedRemaining: null } : { ...team, globalRemaining: team.pausedRemaining, pausedRemaining: null };
  return {
    ...session,
    teams,
    audit: [
      ...session.audit,
      {
        action: pause ? ("pause-team" as const) : ("resume-team" as const),
        teamId,
        at: now,
        actionId,
      },
    ],
  };
}
export function inspectModule(session: Session, teamId: string, moduleId: string): Session {
  const team = session.teams.find((candidate) => candidate.id === teamId);
  if (
    !team ||
    team.phase !== "active" ||
    !team.bomb?.modules.some((module) => module.id === moduleId)
  )
    return session;
  return { ...session, inspection: { teamId, moduleId } };
}
export function forceNext(
  session: Session,
  teamId: string,
  attempt: number,
  actionId: string,
  now: number,
): Session {
  const team = session.teams.find((item) => item.id === teamId);
  if (
    !team?.defuser ||
    !actionId ||
    actionId.length > 128 ||
    session.audit.some((item) => item.actionId === actionId)
  )
    return session;
  const next = sessionAction(
    session,
    team.defuser,
    { type: "next", attempt, actionId: `host:${actionId}` },
    now,
    () => 0,
  );
  if (next === session) return session;
  return {
    ...next,
    audit: [...next.audit, { action: "force-next" as const, teamId, at: now, actionId }],
  };
}
export function sessionDeadlines(session: Session) {
  if (session.ended || session.globalPausedAt !== null) return [];
  const deadlines = session.endsAt === null ? [] : [{ key: "session", endsAt: session.endsAt }];
  for (const team of session.teams)
    if (team.deadline !== null)
      deadlines.push({
        key: `team:${team.id}:${team.phase}:${team.attempt}`,
        endsAt: team.deadline,
      });
  return deadlines.sort(
    (a, b) => a.endsAt - b.endsAt || (a.key === "session" ? -1 : b.key === "session" ? 1 : 0),
  );
}
export function sessionAction(
  session: Session,
  actor: string,
  action:
    | { type: "volunteer"; willing: boolean; actionId: string; attempt: number }
    | { type: "module"; payload: unknown }
    | { type: "next"; actionId: string; attempt: number },
  now: number,
  rng: Rng,
): Session {
  if (session.ended || session.globalPausedAt !== null || (session.endsAt !== null && now >= session.endsAt)) return session;
  const index = session.teams.findIndex((team) => team.roster.includes(actor));
  const team = session.teams[index];
  if (!team) return session;
  if (team.pausedRemaining !== null) return session;
  if (
    action.type !== "module" &&
    (typeof action.actionId !== "string" ||
      !action.actionId ||
      action.actionId.length > 128 ||
      action.attempt !== team.attempt ||
      team.actionIds.includes(`${actor}:${action.actionId}`))
  )
    return session;
  if (action.type === "next") {
    if (
      team.phase !== "result" ||
      team.defuser !== actor ||
      (session.config.sessionMode === "count" && team.attempt >= session.config.bombCount)
    )
      return session;
    const teams = [...session.teams];
    teams[index] = {
      ...team,
      phase: team.roster.length < session.config.minTeamSize && !team.overrideNext ? "waiting" : "volunteer",
      deadline: team.roster.length < session.config.minTeamSize && !team.overrideNext ? null : now + 10000,
      bomb: null,
      volunteers: [],
      outcome: null,
      strikes: 0,
      actionIds: [...team.actionIds, `${actor}:${action.actionId}`],
    };
    return { ...session, teams };
  }
  if (team.deadline === null || now >= team.deadline) return session;
  if (action.type === "module") {
    if (team.phase !== "active" || !team.bomb || !team.defuser) return session;
    const active = {
      endsAt: session.endsAt,
      teams: [
        {
          id: team.id,
          bombId: team.bomb.id,
          deadline: team.deadline,
          defuser: team.defuser,
          strikes: team.strikes,
          maxStrikes: session.config.maxStrikes,
          penalty: session.config.penalty,
          phase: "active" as const,
          modules: team.bomb.modules,
          actionIds: team.actionIds,
        },
      ],
    };
    const result = act(active, actor, action.payload, now, rng);
    if (result === active) return session;
    const updated = result.teams[0]!;
    const teams = [...session.teams];
    const nextTeam: SessionTeam = {
      ...team,
      strikes: updated.strikes,
      actionIds: updated.actionIds,
      bomb: { ...team.bomb, modules: updated.modules },
      phase: updated.phase === "active" ? "active" : "result",
      deadline: updated.phase === "active" ? team.deadline : null,
      outcome: updated.phase === "defused" || updated.phase === "exploded" ? updated.phase : null,
    };
    teams[index] =
      updated.phase === "defused" || updated.phase === "exploded"
        ? finalize(
            nextTeam,
            session.config,
            updated.phase,
            Math.max(0, (team.deadline - now) / 1000),
          )
        : nextTeam;
    return {
      ...session,
      teams,
      ended:
        session.config.sessionMode === "count" && teams.every((item) => item.phase === "finished"),
    };
  }
  if (
    action.type !== "volunteer" ||
    typeof action.willing !== "boolean" ||
    team.phase !== "volunteer"
  )
    return session;
  const volunteers = team.volunteers.filter((id) => id !== actor);
  if (action.willing) volunteers.push(actor);
  const teams = [...session.teams];
  teams[index] = {
    ...team,
    volunteers,
    actionIds: [...team.actionIds, `${actor}:${action.actionId}`],
  };
  return { ...session, teams };
}
/** Settle all due events chronologically. The session deadline wins equal-time races. */
export function settleSession(current: Session, now: number, rng: Rng): Session {
  let session = current;
  while (true) {
    const next = sessionDeadlines(session)[0];
    if (!next || next.endsAt > now) return session;
    if (next.key === "session") return endSession(session, next.endsAt);
    const index = session.teams.findIndex(
      (team) => `team:${team.id}:${team.phase}:${team.attempt}` === next.key,
    );
    const team = session.teams[index];
    if (!team) return session;
    let updated: SessionTeam;
    if (team.phase === "volunteer") {
      const volunteers = team.volunteers.filter((id) => team.roster.includes(id));
      const candidates = volunteers.length ? volunteers : team.roster;
      if (team.roster.length < 2 || (team.roster.length < session.config.minTeamSize && !team.overrideNext)) updated = { ...team, phase: "waiting", deadline: null };
      else {
        const defuser =
          candidates[
            Math.max(0, Math.min(candidates.length - 1, Math.floor(rng() * candidates.length)))
          ]!;
        const attempt = team.attempt + 1;
        const difficulty = difficultyFor(session.config.difficulty, attempt);
        const id = `${team.id}:${attempt}`;
        try {
          const bomb = generateBomb(
            {
              pool: session.config.modulePool,
              roster: team.roster,
              defuser,
              difficulty,
              id,
              timers: {
                easy: session.config.easySeconds,
                medium: session.config.mediumSeconds,
                hard: session.config.hardSeconds,
                extra: session.config.extraSeconds,
              },
            },
            rng,
          );
          updated = {
            ...team,
            defuser,
            attempt,
            bomb: { ...bomb, id },
            phase: "reveal",
            overrideNext: false,
            deadline: next.endsAt + 5000,
          };
        } catch {
          updated = { ...team, phase: "generation-error", deadline: null };
        }
      }
    } else if (team.phase === "reveal" && team.bomb)
      updated = { ...team, phase: "active", deadline: next.endsAt + team.bomb.duration * 1000 };
    else if (team.phase === "active")
      updated = finalize(
        { ...team, phase: "result", deadline: null, outcome: "exploded" },
        session.config,
        "exploded",
        0,
      );
    else updated = { ...team, deadline: null };
    const teams = [...session.teams];
    teams[index] = updated;
    session = {
      ...session,
      teams,
      ended:
        session.config.sessionMode === "count" && teams.every((item) => item.phase === "finished"),
    };
  }
}
function finalize(
  team: SessionTeam,
  config: Config,
  outcome: "defused" | "exploded",
  remaining: number,
): SessionTeam {
  if (!team.bomb || team.history.some((result) => result.bombId === team.bomb!.id)) return team;
  const score = scoreBomb({
    difficulty: difficultyFor(config.difficulty, team.attempt),
    solved: team.bomb.modules.filter((module) => module.puzzle.state.solved).length,
    total: team.bomb.modules.length,
    defused: outcome === "defused",
    remaining,
    duration: team.bomb.duration,
    strikes: team.strikes,
  });
  return {
    ...team,
    phase:
      config.sessionMode === "count" && team.attempt >= config.bombCount ? "finished" : team.phase,
    points: team.points + score.total,
    history: [
      ...team.history,
      {
        bombId: team.bomb.id,
        outcome,
        score,
        activeSeconds: outcome === "defused" ? Math.max(0, team.bomb.duration - remaining) : 0,
        reason: outcome === "defused" ? "defused" : remaining === 0 ? "time" : "strikes",
        remaining,
        defuser: team.defuser!,
        roster: [...team.roster],
        assignments: team.bomb.modules.map((module) => ({
          owner: module.owner,
          solved: module.puzzle.state.solved,
        })),
      },
    ],
  };
}
