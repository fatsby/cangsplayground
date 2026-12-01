import { describe, expect, it } from "vitest";
import { project } from "../src/views";
import type { ActiveSession } from "../src/logic";

const session: ActiveSession = {
  endsAt: 1000,
  teams: [
    {
      id: "t",
      bombId: "b",
      deadline: 900,
      defuser: "def",
      strikes: 0,
      maxStrikes: 3,
      phase: "active",
      modules: [
        {
          id: "m",
          owner: "expert",
          revision: 1,
          puzzle: {
            kind: "maze",
            state: {
              width: 2,
              height: 2,
              position: { x: 0, y: 0 },
              goal: { x: 1, y: 1 },
              trail: [{ x: 0, y: 0 }],
              walls: ["0,0:1,0"],
              blockedEdges: ["0,1:1,1"],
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
describe("allowlisted projections", () => {
  it("gives each role only its authorized maze information", () => {
    const def = JSON.stringify(project(session, { kind: "player", playerId: "def" }));
    const exp = JSON.stringify(project(session, { kind: "player", playerId: "expert" }));
    expect(def).toContain("position");
    expect(def).not.toContain("walls");
    expect(exp).toContain("walls");
    expect(exp).toContain("progress");
    expect(exp).not.toContain("position");
    expect(exp).not.toContain("blockedEdges");
    for (const viewer of [
      { kind: "projector" } as const,
      { kind: "host" } as const,
      { kind: "player", playerId: "waiting" } as const,
    ]) {
      const json = JSON.stringify(project(session, viewer));
      for (const field of ["walls", "position", "blockedEdges", "actionIds"])
        expect(json).not.toContain(field);
    }
  });
});
