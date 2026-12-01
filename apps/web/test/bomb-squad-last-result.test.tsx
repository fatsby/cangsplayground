// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import type { LobbyView } from "@cangsplayground/core";
import type { SessionViewProps } from "@cangsplayground/ui";
import { PlayerSessionScreen } from "../../../packages/games/bomb-squad/src/views/player-screen";
import { validateConfig } from "../../../packages/games/bomb-squad/src/config";
import { startSession, settleSession } from "../../../packages/games/bomb-squad/src/session";
import { projectSession } from "../../../packages/games/bomb-squad/src/session-view";

const roster = ["a", "b", "c"];
const lobby = {
  players: roster.map((id) => ({ id, name: id })),
  groups: [{ id: "g", name: "Alpha" }],
} as unknown as LobbyView;

async function renderFinalBomb(playerId: string, now: number) {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const config = validateConfig({ sessionMode: "count", bombCount: 1 }).data!;
  const state = settleSession(startSession(config, [{ id: "g", roster }], 0), now, () => 0);
  const props = {
    session: { shared: projectSession(state, { kind: "player", playerId }) },
    lobby,
    me: { playerId, name: playerId, groupId: "g" },
    serverNow: () => now,
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  const cleanup = async () => {
    await act(async () => root.unmount());
    el.remove();
    Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
  };
  return { el, cleanup };
}

it("keeps the last bomb's result, reason and score ledger before the team summary", async () => {
  const { el, cleanup } = await renderFinalBomb("a", 375000);
  // Reconnecting straight into the finished phase shows the result first, with no transition replay.
  expect(el.textContent).toContain("BOMB EXPLODED");
  expect(el.textContent).toContain("TIME RAN OUT");
  expect(el.querySelector('[aria-label="Score breakdown"]')?.textContent).toContain("BOMB SCORE");
  expect(el.querySelector('[aria-label="Modules"]')).toBeTruthy();
  expect(el.textContent).not.toContain("NEXT BOMB");
  expect(el.textContent).not.toContain("SESSION FINISHED");
  const summary = [...el.querySelectorAll("button")].find((button) =>
    button.textContent?.includes("TEAM SUMMARY"),
  )!;
  expect(summary).toBeTruthy();
  await act(async () => summary.click());
  expect(el.textContent).toContain("SESSION FINISHED");
  expect(el.querySelector('[aria-label="Mission history"]')?.textContent).toContain("#01");
  expect(el.textContent).not.toContain("NEXT BOMB");
  await cleanup();
});

it("offers every team member the local summary step at the final bomb", async () => {
  const { el, cleanup } = await renderFinalBomb("b", 375000);
  expect(el.textContent).toContain("BOMB EXPLODED");
  expect(el.textContent).not.toContain("WAITING FOR");
  expect(el.textContent).toContain("TEAM SUMMARY");
  await cleanup();
});
