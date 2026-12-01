import { describe, expect, it } from "vitest";
import { startSession, sessionAction, settleSession, sessionDeadlines } from "../src/session";
import { validateConfig } from "../src/config";
import { projectSession } from "../src/session-view";
import { inspectModule } from "../src/session";

const config = validateConfig({}).data!;
const groups = [
  { id: "a", roster: ["a1", "a2", "a3"] },
  { id: "b", roster: ["b1", "b2", "b3"] },
];
const rng = () => 0.4;
describe("session lifecycle", () => {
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
});
