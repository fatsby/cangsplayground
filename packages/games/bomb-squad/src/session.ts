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
  attempt: number;
  defuser: string | null;
  bomb: Bomb | null;
  outcome: "defused" | "exploded" | "incomplete" | null;
  strikes: number;
  actionIds: string[];
  points: number;
  history: {
    bombId: string;
    outcome: "defused" | "exploded";
    score: ReturnType<typeof scoreBomb>;
    activeSeconds: number;
    reason: "time" | "strikes" | "defused";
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
  waiting: string[];
  inspection: { teamId: string; moduleId: string } | null;
  audit: {
    action: "force-next" | "pause-team" | "resume-team";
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
    groups.some((g) => g.roster.length > config.maxTeamSize)
  )
    throw new Error("Invalid team roster");
  return {
    config,
    startedAt: now,
    ended: false,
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
  if (pause ? team.deadline === null || team.deadline <= now : team.pausedRemaining === null)
    return session;
  const teams = [...session.teams];
  teams[index] = pause
    ? { ...team, pausedRemaining: team.deadline! - now, deadline: null }
    : { ...team, deadline: now + team.pausedRemaining!, pausedRemaining: null };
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
    ].slice(-200),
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
    audit: [...next.audit, { action: "force-next" as const, teamId, at: now, actionId }].slice(
      -200,
    ),
  };
}
export function sessionDeadlines(session: Session) {
  if (session.ended) return [];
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
  if (session.ended || (session.endsAt !== null && now >= session.endsAt)) return session;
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
      phase: team.roster.length < session.config.minTeamSize ? "waiting" : "volunteer",
      deadline: team.roster.length < session.config.minTeamSize ? null : now + 10000,
      bomb: null,
      volunteers: [],
      outcome: null,
      strikes: 0,
      actionIds: [...team.actionIds, `${actor}:${action.actionId}`].slice(-200),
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
    actionIds: [...team.actionIds, `${actor}:${action.actionId}`].slice(-200),
  };
  return { ...session, teams };
}
/** Settle all due events chronologically. The session deadline wins equal-time races. */
export function settleSession(current: Session, now: number, rng: Rng): Session {
  let session = current;
  while (true) {
    const next = sessionDeadlines(session)[0];
    if (!next || next.endsAt > now) return session;
    if (next.key === "session")
      return {
        ...session,
        ended: true,
        teams: session.teams.map((team) =>
          team.phase === "finished" || team.phase === "result"
            ? { ...team, deadline: null, pausedRemaining: null }
            : {
                ...team,
                phase: "finished",
                deadline: null,
                pausedRemaining: null,
                outcome: "incomplete",
              },
        ),
      };
    const index = session.teams.findIndex(
      (team) => `team:${team.id}:${team.phase}:${team.attempt}` === next.key,
    );
    const team = session.teams[index];
    if (!team) return session;
    let updated: SessionTeam;
    if (team.phase === "volunteer") {
      const volunteers = team.volunteers.filter((id) => team.roster.includes(id));
      const candidates = volunteers.length ? volunteers : team.roster;
      if (team.roster.length < 2) updated = { ...team, phase: "waiting", deadline: null };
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
