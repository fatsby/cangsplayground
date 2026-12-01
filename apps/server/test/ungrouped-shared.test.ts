import { describe, expect, it } from "vitest";
import { sharedGame, setupShared } from "./shared-game.js";

describe("opt-in ungrouped shared games", () => {
  it("announces late joiners once and routes only shared actions while retaining no group", () => {
    const original = { ...sharedGame };
    Object.assign(sharedGame, {
      allowUngroupedSharedActions: true,
      onSharedUngroupedPlayerJoined: ({
        shared,
        playerId,
      }: {
        shared: { log: string[] };
        playerId: string;
      }) => ({ log: [...shared.log, `joined:${playerId}`] }),
    });
    try {
      const { lobby, log } = setupShared();
      const late = lobby.join("Late");
      expect(late.groupId).toBeNull();
      expect(log().filter((line) => line === `joined:${late.id}`)).toHaveLength(1);
      lobby.action(late.id, { type: "queue" });
      expect(log()).toContain("player:queue:5");
      expect(() => lobby.action(late.id, { type: "turn:done" })).toThrow();
    } finally {
      Object.assign(sharedGame, original);
      delete sharedGame.allowUngroupedSharedActions;
      delete sharedGame.onSharedUngroupedPlayerJoined;
    }
  });
  it("keeps ungrouped actions disabled by default", () => {
    const { lobby } = setupShared();
    const late = lobby.join("Late");
    expect(() => lobby.action(late.id, { type: "queue" })).toThrow();
  });
  it("does not reclaim an offline name for an active token-only game", () => {
    sharedGame.requireTokenReclaim = true;
    try {
      const { lobby } = setupShared();
      expect(() => lobby.join("P0")).toThrow(/name/i);
    } finally {
      delete sharedGame.requireTokenReclaim;
    }
  });
});
