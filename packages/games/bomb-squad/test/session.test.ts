import { describe, expect, it } from "vitest";
import { startSession, sessionAction, settleSession, sessionDeadlines } from "../src/session";
import { validateConfig } from "../src/config";
import { projectSession } from "../src/session-view";
import { inspectModule, forceNext, setTeamPaused, setGlobalPaused, endSession, manageTeam } from "../src/session";

const config = validateConfig({}).data!;
const groups = [
  { id: "a", roster: ["a1", "a2", "a3"] },
  { id: "b", roster: ["b1", "b2", "b3"] },
];
const rng = () => 0.4;
describe("session lifecycle", () => {
  it("ends active bombs as incomplete with zero new points and retains an authoritative result", () => {
    const active = settleSession(startSession(config, groups, 0), 15000, rng);
    const ended = endSession(active, 20000, "end");
    expect(ended.ended).toBe(true);
    expect(ended.teams[0]!.history[0]).toMatchObject({ outcome: "incomplete", reason: "session", score: { total: 0 } });
    expect(projectSession(ended, { kind: "player", playerId: "a1" }).teams[0]).toMatchObject({ phase: "finished", result: { reason: "session" } });
  });
  it("admits waiting players during volunteer, applies a one-bomb override, and transfers role permissions", () => {
    const initial = startSession(config, [{ id: "a", roster: ["a1", "a2"] }], 0);
    const waiting = { ...initial, waiting: ["new"] };
    const allowed = manageTeam(waiting, { kind: "override", teamId: "a", actionId: "o" }, 0);
    const admitted = manageTeam(allowed, { kind: "admit", teamId: "a", playerId: "new", actionId: "a" }, 1000);
    expect(admitted.teams[0]!.deadline).toBe(10000);
    expect(admitted.teams[0]!.roster).toContain("new");
    const active = settleSession(admitted, 15000, rng);
    const old = active.teams[0]!.defuser!, replacement = active.teams[0]!.roster.find(id => id !== old)!;
    const changed = manageTeam(active, { kind: "replace", teamId: "a", playerId: replacement, actionId: "r" }, 16000);
    expect(changed.teams[0]!.defuser).toBe(replacement);
    expect(changed.teams[0]!.bomb!.modules.every(module => module.owner !== replacement)).toBe(true);
    expect(projectSession(changed, { kind: "player", playerId: old }).teams[0]).toMatchObject({ role: "expert" });
  });
  it("freezes the session and both teams globally, then preserves an individual pause on resume", () => {
    const cfg = validateConfig({ sessionMode: "duration", sessionMinutes: 30 }).data!;
    const active = settleSession(startSession(cfg, groups, 0), 15000, rng);
    const teamPaused = setTeamPaused(active, "a", true, "t", 25000);
    const global = setGlobalPaused(teamPaused, true, "g", 30000);
    expect(global.globalSessionRemaining).toBe(1770000);
    expect(global.teams[0]!.pausedRemaining).toBe(350000);
    expect(global.teams[1]!.globalRemaining).toBe(345000);
    expect(sessionDeadlines(global)).toEqual([]);
    expect(settleSession(global, 1000000, rng)).toBe(global);
    const resumed = setGlobalPaused(global, false, "r", 130000);
    expect(resumed.endsAt).toBe(1900000);
    expect(resumed.teams[0]).toMatchObject({ deadline: null, pausedRemaining: 350000 });
    expect(resumed.teams[1]!.deadline).toBe(475000);
  });
  it("freezes volunteer and reveal deadlines without accepting volunteer changes", () => {
    const start = startSession(config, groups, 0);
    const paused = setTeamPaused(start, "a", true, "vol-pause", 4000);
    expect(paused.teams[0]).toMatchObject({
      phase: "volunteer",
      deadline: null,
      pausedRemaining: 6000,
    });
    expect(
      sessionAction(
        paused,
        "a1",
        { type: "volunteer", willing: true, actionId: "v-paused", attempt: 0 },
        4500,
        rng,
      ),
    ).toBe(paused);
    const resumed = setTeamPaused(paused, "a", false, "vol-resume", 10000);
    expect(resumed.teams[0]!.deadline).toBe(16000);
    const reveal = settleSession(resumed, 16000, rng);
    const revealPaused = setTeamPaused(reveal, "a", true, "reveal-pause", 18000);
    expect(revealPaused.teams[0]).toMatchObject({
      phase: "reveal",
      deadline: null,
      pausedRemaining: 3000,
    });
    const revealResumed = setTeamPaused(revealPaused, "a", false, "reveal-resume", 30000);
    expect(revealResumed.teams[0]!.deadline).toBe(33000);
    expect(settleSession(revealResumed, 33000, rng).teams[0]!.phase).toBe("active");
  });
  it("freezes one active team while the other team and session continue", () => {
    const durationConfig = validateConfig({
      sessionMode: "duration",
      sessionMinutes: 30,
      modulePool: ["maze"],
    }).data!;
    const active = settleSession(startSession(durationConfig, groups, 0), 15000, rng);
    const paused = setTeamPaused(active, "a", true, "pause1", 25000);
    expect(paused.teams[0]).toMatchObject({ deadline: null, pausedRemaining: 350000 });
    expect(paused.teams[1]?.deadline).toBe(375000);
    expect(sessionDeadlines(paused)).not.toContainEqual(
      expect.objectContaining({ key: "team:a:active:1" }),
    );
    expect(paused.endsAt).toBe(active.endsAt);
    const module = active.teams[0]!.bomb!.modules[0]!;
    if (module.puzzle.kind !== "maze") throw new Error("Expected a Maze");
    const direction = module.puzzle.state.position.x === 0 ? "right" : "left";
    const command = {
      type: "module" as const,
      payload: {
        actionId: "during-pause",
        bombId: active.teams[0]!.bomb!.id,
        moduleId: module.id,
        revision: module.revision,
        input: { kind: "maze", direction },
      },
    };
    expect(sessionAction(active, active.teams[0]!.defuser!, command, 25001, rng)).not.toBe(active);
    expect(sessionAction(paused, paused.teams[0]!.defuser!, command, 25001, rng)).toBe(paused);
    expect(projectSession(paused, { kind: "player", playerId: "a1" }).teams[0]).toMatchObject({
      pausedRemaining: 350000,
    });
    expect(setTeamPaused(paused, "a", true, "pause1", 26000)).toBe(paused);
    const resumed = setTeamPaused(paused, "a", false, "resume1", 125000);
    expect(resumed.teams[0]).toMatchObject({ deadline: 475000, pausedRemaining: null });
    expect(setTeamPaused(resumed, "a", true, "pause1", 126000)).toBe(resumed);
  });
  it("rejects a replayed host pause even after more than 200 later interventions", () => {
    let state = settleSession(startSession(config, groups, 0), 15000, rng);
    for (let i = 0; i < 202; i++)
      state = setTeamPaused(state, "a", i % 2 === 0, `host-${i}`, 15001 + i);
    expect(state.audit).toHaveLength(202);
    expect(setTeamPaused(state, "a", true, "host-0", 15300)).toBe(state);
  });
  it("progresses two teams independently and keeps secrets hidden before active play", () => {
    let session = startSession(config, groups, 0);
    session = sessionAction(
      session,
      "a2",
      { type: "volunteer", willing: true, actionId: "v", attempt: 0 },
      9999,
      rng,
    );
    session = settleSession(session, 10000, rng);
    expect(session.teams[0]).toMatchObject({
      phase: "reveal",
      defuser: "a2",
      attempt: 1,
      deadline: 15000,
    });
    expect(session.teams[1]).toMatchObject({ phase: "reveal", attempt: 1, deadline: 15000 });
    for (const viewer of [
      { kind: "host" },
      { kind: "projector" },
      { kind: "player", playerId: "a2" },
      { kind: "player", playerId: "a1" },
    ] as const) {
      const payload = JSON.stringify(projectSession(session, viewer));
      for (const secret of ["puzzle", "manual", "priority", "walls"])
        expect(payload).not.toContain(secret);
    }
    expect(sessionDeadlines(session).map((d) => d.endsAt)).toEqual([15000, 15000]);
    session = settleSession(session, 15000, rng);
    expect(session.teams[0]).toMatchObject({ phase: "active", deadline: 375000 });
    expect(session.teams[0]?.bomb?.modules).toHaveLength(3);
    const team = session.teams[0]!;
    const expert = team.roster.find((id) => id !== team.defuser)!;
    const payload = JSON.stringify(projectSession(session, { kind: "player", playerId: expert }));
    for (const module of team.bomb!.modules) {
      if (module.owner === expert) expect(payload).toContain(module.id);
      else expect(payload).not.toContain(module.id);
    }
    const publicPayload = JSON.stringify(projectSession(session, { kind: "projector" }));
    expect(projectSession(session, { kind: "projector" }).teams[0]).toMatchObject({
      strikes: 0,
      points: 0,
      solved: 0,
      total: 3,
      rank: 1,
      duration: 360,
    });
    for (const secret of ["priority", "walls", "puzzle", "manual"])
      expect(publicPayload).not.toContain(secret);
  });
  it("does not restart volunteer on late invalid commands and settles expired callbacks idempotently", () => {
    const session = startSession(config, groups, 0);
    expect(
      sessionAction(
        session,
        "a1",
        { type: "volunteer", willing: true, actionId: "v", attempt: 0 },
        10000,
        rng,
      ),
    ).toEqual(session);
    const revealed = settleSession(session, 10000, rng);
    expect(settleSession(revealed, 10000, rng)).toEqual(revealed);
    expect(
      sessionAction(
        revealed,
        "a1",
        { type: "volunteer", willing: true, actionId: "v", attempt: 1 },
        10001,
        rng,
      ),
    ).toEqual(revealed);
  });
  it("routes a confirmed defuser action through its own team only", () => {
    let session = settleSession(startSession(config, groups, 0), 15000, rng);
    const team = session.teams[0]!;
    const maze = {
      kind: "maze" as const,
      state: {
        width: 2,
        height: 2,
        position: { x: 0, y: 0 },
        goal: { x: 1, y: 1 },
        trail: [{ x: 0, y: 0 }],
        walls: ["0,0:1,0"],
        blockedEdges: [],
        forbiddenCells: [],
        strikes: 0,
        solved: false,
      },
    };
    session = {
      ...session,
      teams: [
        {
          ...team,
          bomb: {
            ...team.bomb!,
            modules: [
              {
                id: "m",
                owner: "a1",
                revision: 1,
                errors: 0,
                difficulty: "easy",
                complexity: 4,
                puzzle: maze,
              },
            ],
          },
        },
        session.teams[1]!,
      ],
    };
    const payload = {
      actionId: "one",
      bombId: team.bomb!.id,
      moduleId: "m",
      revision: 1,
      input: { kind: "maze", direction: "right" },
    };
    const wrong = sessionAction(session, team.defuser!, { type: "module", payload }, 15001, rng);
    expect(wrong.teams[0]?.strikes).toBe(1);
    expect(wrong.teams[1]).toEqual(session.teams[1]);
    expect(sessionAction(wrong, team.defuser!, { type: "module", payload }, 15002, rng)).toEqual(
      wrong,
    );
    expect(sessionAction(session, "a1", { type: "module", payload }, 15001, rng)).toEqual(session);
  });
  it("finalizes a timeout once and only the previous defuser may start the next bomb", () => {
    const active = settleSession(startSession(config, groups, 0), 15000, rng);
    const ended = settleSession(active, 375000, rng);
    const team = ended.teams[0]!;
    expect(team).toMatchObject({ phase: "result", outcome: "exploded", attempt: 1 });
    expect(team.history).toHaveLength(1);
    const defuserView = projectSession(ended, { kind: "player", playerId: team.defuser! });
    expect(defuserView.teams[0]).toMatchObject({
      canNext: true,
      result: { outcome: "exploded", score: { total: 0 } },
    });
    const expertView = projectSession(ended, { kind: "player", playerId: "a1" });
    expect(expertView.teams[0]).toMatchObject({ canNext: false });
    expect(settleSession(ended, 375000, rng)).toEqual(ended);
    expect(
      sessionAction(ended, "a1", { type: "next", actionId: "n", attempt: 1 }, 375001, rng),
    ).toEqual(ended);
    const next = sessionAction(
      ended,
      team.defuser!,
      { type: "next", actionId: "n", attempt: 1 },
      375001,
      rng,
    );
    expect(next.teams[0]).toMatchObject({ phase: "volunteer", attempt: 1, deadline: 385001 });
    expect(
      sessionAction(next, team.defuser!, { type: "next", actionId: "n", attempt: 1 }, 375002, rng),
    ).toEqual(next);
  });
  it("rejects a stale volunteer or next action from an earlier attempt", () => {
    const active = settleSession(startSession(config, groups, 0), 15000, rng);
    const ended = settleSession(active, 375000, rng);
    const team = ended.teams[0]!;
    const staleNext = { type: "next" as const, actionId: "old-next", attempt: 0 };
    expect(sessionAction(ended, team.defuser!, staleNext, 375001, rng)).toEqual(ended);
    const next = sessionAction(
      ended,
      team.defuser!,
      { type: "next", actionId: "next", attempt: 1 },
      375001,
      rng,
    );
    expect(
      sessionAction(
        next,
        team.defuser!,
        { type: "volunteer", actionId: "old-vol", attempt: 0, willing: true },
        375002,
        rng,
      ),
    ).toEqual(next);
  });
  it("exposes inspection only to the host and only for the selected instance", () => {
    const active = settleSession(startSession(config, groups, 0), 15000, rng);
    const chosen = active.teams[0]!.bomb!.modules[0]!;
    const inspected = inspectModule(active, "a", chosen.id);
    const host = JSON.stringify(projectSession(inspected, { kind: "host" }));
    expect(host).toContain("inspection");
    expect(host).toContain(chosen.id);
    const defaultHost = projectSession(active, { kind: "host" });
    expect(defaultHost.teams[0]).toMatchObject({
      moduleSummaries: expect.arrayContaining([expect.objectContaining({ id: chosen.id })]),
    });
    expect(JSON.stringify(defaultHost)).not.toContain("walls");
    for (const other of [
      { kind: "projector" } as const,
      { kind: "player", playerId: "a1" } as const,
    ])
      expect(JSON.stringify(projectSession(inspected, other))).not.toContain("inspection");
    expect(inspectModule(active, "a", "missing")).toEqual(active);
  });
  it("gives the fixed session deadline priority over a coincident reveal deadline", () => {
    const durationConfig = { ...config, sessionMode: "duration" as const, sessionMinutes: 0.25 };
    const initial = startSession(durationConfig, groups, 0);
    const result = settleSession(initial, 15000, rng);
    expect(result.ended).toBe(true);
    expect(
      result.teams.every((team) => team.phase === "finished" && team.outcome === "incomplete"),
    ).toBe(true);
    expect(settleSession(result, 15000, rng)).toEqual(result);
  });
  it("audits an authorized forced continuation and rejects a stale repeat", () => {
    const result = settleSession(startSession(config, groups, 0), 375000, rng);
    const next = forceNext(result, "a", 1, "force-1", 375001);
    expect(next.teams[0]?.phase).toBe("volunteer");
    expect(next.audit).toEqual([
      expect.objectContaining({ action: "force-next", teamId: "a", at: 375001 }),
    ]);
    expect(forceNext(next, "a", 1, "force-1", 375002)).toEqual(next);
  });
  it("finishes fixed-count teams and ends the session once every team reaches the count", () => {
    const oneBomb = { ...config, bombCount: 1 };
    const finished = settleSession(startSession(oneBomb, groups, 0), 375000, rng);
    expect(finished.ended).toBe(true);
    expect(
      finished.teams.every((team) => team.phase === "finished" && team.history.length === 1),
    ).toBe(true);
    const view = projectSession(finished, { kind: "player", playerId: "a1" });
    expect(projectSession(finished, { kind: "projector" }).aggregate).toEqual({
      defused: 0,
      modules: 0,
      players: 6,
    });
    expect(view.teams[0]).toMatchObject({
      phase: "finished",
      summary: { attempts: 1, defused: 0, points: 0 },
    });
    expect(view.teams[0]).toMatchObject({
      history: [{ attempt: 1, outcome: "exploded" }],
      contributions: expect.arrayContaining([{ id: "a2", defuser: 1, expert: 0 }]),
    });
    expect(view.teams[1]).not.toHaveProperty("history");
    expect(JSON.stringify(view)).not.toContain("walls");
  });
});
