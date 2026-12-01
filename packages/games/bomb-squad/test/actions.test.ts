import { describe, expect, it } from "vitest";
import { act, settle, type ActiveSession } from "../src/logic";
import { generateModule } from "../src/modules/registry";

const session: ActiveSession = {
  endsAt: 1000,
  teams: [
    {
      id: "team",
      bombId: "bomb",
      deadline: 900,
      defuser: "def",
      strikes: 0,
      maxStrikes: 3,
      phase: "active",
      modules: [
        {
          id: "maze",
          revision: 1,
          owner: "expert",
          puzzle: {
            kind: "maze",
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
          },
        },
      ],
      actionIds: [],
    },
  ],
};
const command = {
  actionId: "action",
  bombId: "bomb",
  moduleId: "maze",
  revision: 1,
  input: { kind: "maze", direction: "right" },
};
describe("action authorization and replay", () => {
  it("keeps action IDs idempotent throughout a bomb even after more than 200 moves", () => {
    const initial = structuredClone(session);
    const puzzle = initial.teams[0]!.modules[0]!.puzzle;
    if (puzzle.kind !== "maze") throw new Error("Expected a Maze");
    puzzle.state.walls = [];
    let current = initial;
    for (let i = 0; i < 202; i++) {
      current = act(
        current,
        "def",
        {
          ...command,
          actionId: `move-${i}`,
          input: { kind: "maze", direction: i % 2 ? "left" : "right" },
        },
        100,
      );
    }
    expect(current.teams[0]!.actionIds).toHaveLength(202);
    expect(act(current, "def", { ...command, actionId: "move-0" }, 101)).toBe(current);
  });
  it("strikes once for a wrong authorized move and ignores replay", () => {
    const wrong = act(session, "def", command, 100);
    expect(wrong.teams[0]?.strikes).toBe(1);
    expect(act(wrong, "def", command, 101)).toEqual(wrong);
  });
  it("rejects malformed, stale, unauthorized, expired and out-of-grid requests without mutation", () => {
    expect(act(session, "expert", command, 100)).toEqual(session);
    expect(act(session, "def", { ...command, revision: 0 }, 100)).toEqual(session);
    expect(
      act(session, "def", { ...command, input: { kind: "maze", direction: "up" } }, 100),
    ).toEqual(session);
    expect(
      act(session, "def", { ...command, input: { kind: "maze", direction: "teleport" } }, 100),
    ).toEqual(session);
    expect(act(session, "def", command, 900)).toEqual(session);
    expect(act(session, "def", command, 1000)).toEqual(session);
  });
  it("gives the session deadline priority on a tie and settles only once", () => {
    const tied = { ...session, endsAt: 900 };
    const expired = settle(tied, 900);
    expect(expired.teams[0]?.phase).toBe("incomplete");
    expect(settle(expired, 1000)).toEqual(expired);
    expect(act(tied, "def", command, 900)).toEqual(tied);
  });
  it("explodes on bomb expiry before a later session deadline", () => {
    expect(settle(session, 900).teams[0]?.phase).toBe("exploded");
  });
  it("reset policy replaces only the failed instance atomically and increments revision", () => {
    const team = session.teams[0]!;
    const reset = {
      ...session,
      teams: [
        {
          ...team,
          penalty: "strike-reset" as const,
          modules: team.modules.map((m) => ({ ...m, difficulty: "easy" as const, errors: 0 })),
        },
      ],
    };
    const result = act(reset, "def", command, 100, () => 0.4);
    expect(result.teams[0]?.strikes).toBe(1);
    expect(result.teams[0]?.modules[0]).toMatchObject({
      id: "maze",
      owner: "expert",
      revision: 2,
      errors: 1,
      difficulty: "easy",
    });
    expect(result.teams[0]?.modules[0]?.puzzle).not.toEqual(reset.teams[0]?.modules[0]?.puzzle);
    expect(act(result, "def", { ...command, actionId: "new" }, 101, () => 0.4)).toEqual(result);
  });
  it("adaptive preserves the first error and resets on the second, unless the strike limit ends the bomb", () => {
    const team = session.teams[0]!;
    const adaptive = {
      ...session,
      teams: [
        {
          ...team,
          penalty: "adaptive" as const,
          modules: team.modules.map((m) => ({ ...m, difficulty: "easy" as const, errors: 0 })),
        },
      ],
    };
    const first = act(adaptive, "def", command, 100, () => 0.4);
    expect(first.teams[0]?.modules[0]).toMatchObject({ revision: 1, errors: 1 });
    const second = act(first, "def", { ...command, actionId: "second" }, 101, () => 0.4);
    expect(second.teams[0]?.modules[0]).toMatchObject({ revision: 2, errors: 2 });
    const terminal = { ...first, teams: [{ ...first.teams[0]!, strikes: 2 }] };
    const exploded = act(terminal, "def", { ...command, actionId: "terminal" }, 102, () => {
      throw new Error("must not regenerate");
    });
    expect(exploded.teams[0]).toMatchObject({ phase: "exploded", strikes: 3 });
    expect(exploded.teams[0]?.modules[0]).toMatchObject({ revision: 1, errors: 2 });
  });
  it("accepts validated wire actions through the common module pipeline", () => {
    const wire = generateModule("wire", "easy", () => 0.4);
    if (wire.kind !== "wire") throw new Error("unexpected type");
    const next = [...wire.state.strips].sort(
      (a, b) => wire.state.priority.indexOf(a.color) - wire.state.priority.indexOf(b.color),
    )[0]!;
    const newSession = {
      ...session,
      teams: [
        {
          ...session.teams[0]!,
          modules: [{ id: "wire", revision: 1, owner: "expert", puzzle: wire }],
        },
      ],
    };
    const result = act(
      newSession,
      "def",
      {
        actionId: "wire-1",
        bombId: "bomb",
        moduleId: "wire",
        revision: 1,
        input: { kind: "wire", id: next.id },
      },
      100,
    );
    expect(result).not.toEqual(newSession);
  });
});
