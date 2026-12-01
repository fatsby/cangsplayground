import { describe, expect, it } from "vitest";
import bombSquad from "../../../packages/games/bomb-squad/src/index";
import type { Session } from "../../../packages/games/bomb-squad/src/session";
import { LobbyManager } from "../src/lobby/LobbyManager.js";
import { registry } from "../src/games/registry.js";
import { buildView } from "../src/broadcast.js";

describe("Bomb Squad integration foundation", () => {
  it("registers Bomb Squad in the server catalog", () => {
    expect(registry.get("bomb-squad")).toBe(bombSquad);
  });
  it("uses real lobby deadlines and token reconnect while filtering private state", () => {
    let now = 0;
    registry.set(bombSquad.id, bombSquad);
    try {
      const manager = new LobbyManager({ seed: 7, now: () => now });
      const lobby = manager.create();
      const players = Array.from(
        { length: 6 },
        (_, i) => manager.join(lobby.code, `Player ${i}`).player,
      );
      lobby.selectGame(bombSquad.id);
      lobby.assign("count", 2);
      lobby.control("prepare");
      const vote = {
        type: "bomb:volunteer",
        payload: { actionId: "vol-1", attempt: 0, willing: true },
      };
      lobby.action(players[0]!.id, vote);
      expect(() => lobby.action(players[0]!.id, vote)).not.toThrow();
      const waiting = manager.join(lobby.code, "Waiting").player;
      expect(waiting.groupId).toBeNull();
      expect((lobby.game!.shared as Session).waiting).toContain(waiting.id);
      expect(() => lobby.action(waiting.id, { type: "bomb:module", payload: {} })).toThrow();
      expect(() => manager.join(lobby.code, "Player 0")).toThrow();
      expect(manager.resume(players[0]!.token).player.id).toBe(players[0]!.id);
      now = 15000;
      for (const deadline of lobby.sharedDeadlines())
        lobby.expireSharedDeadline(lobby.game!, deadline);
      const playerView = JSON.stringify(
        buildView(lobby, { kind: "player", playerId: players[0]!.id }),
      );
      const publicView = JSON.stringify(buildView(lobby, { kind: "projector" }));
      expect(playerView).toContain("active");
      for (const secret of ["priority", "walls", "puzzle", "manual"])
        expect(publicView).not.toContain(secret);
      expect(publicView).not.toContain(players[0]!.token);
      const waitingView = JSON.stringify(
        buildView(lobby, { kind: "player", playerId: waiting.id }),
      );
      for (const secret of ["priority", "walls", "puzzle", "manual"])
        expect(waitingView).not.toContain(secret);
      const teamId = (lobby.game!.shared as Session).teams[0]!.id;
      const pause = {
        type: "bomb:team-pause",
        payload: { teamId, pause: true, actionId: "pause-test" },
      };
      expect(() => lobby.action(players[0]!.id, pause)).toThrow();
      lobby.hostAction(pause);
      expect((lobby.game!.shared as Session).teams[0]!.pausedRemaining).toBe(360000);
      expect(() => lobby.hostAction(pause)).not.toThrow();
      now = 25000;
      lobby.hostAction({
        type: "bomb:team-pause",
        payload: { teamId, pause: false, actionId: "resume-test" },
      });
      expect((lobby.game!.shared as Session).teams[0]!.deadline).toBe(385000);
      const active = lobby.game!.shared as Session;
      now = active.teams[0]!.deadline!;
      for (const deadline of lobby.sharedDeadlines())
        lobby.expireSharedDeadline(lobby.game!, deadline);
      const team = (lobby.game!.shared as Session).teams[0]!;
      const force = {
        type: "bomb:force-next",
        payload: { teamId: team.id, attempt: team.attempt, actionId: "force-test" },
      };
      lobby.hostAction(force);
      expect(() => lobby.hostAction(force)).not.toThrow();
      expect(
        (lobby.game!.shared as Session).audit.filter((entry) => entry.actionId === "force-test"),
      ).toHaveLength(1);
    } finally {
      registry.delete(bombSquad.id);
    }
  });
});
