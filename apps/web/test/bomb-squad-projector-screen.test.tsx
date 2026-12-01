// @vitest-environment happy-dom
import { renderToStaticMarkup } from "react-dom/server";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { ProjectorScreen } from "../../../packages/games/bomb-squad/src/views/projector-screen";
import { validateConfig } from "../../../packages/games/bomb-squad/src/config";
import {
  startSession,
  settleSession,
  setTeamPaused,
} from "../../../packages/games/bomb-squad/src/session";
import { projectSession } from "../../../packages/games/bomb-squad/src/session-view";
import type { SessionViewProps } from "@cangsplayground/ui";

it("renders server-projected team status and the saved lobby avatar", () => {
  const config = validateConfig({}).data!;
  const state = settleSession(
    startSession(config, [{ id: "g", roster: ["a", "b", "c"] }], 0),
    15000,
    () => 0,
  );
  const shared = projectSession(state, { kind: "projector" });
  const props = {
    session: { shared },
    lobby: {
      groups: [{ id: "g", name: "Team Alpha" }],
      players: [{ id: "a", name: "Ada", avatar: { seed: "ada" } }],
    },
    serverNow: () => 15000,
  } as unknown as SessionViewProps;
  const html = renderToStaticMarkup(<ProjectorScreen {...props} />);
  expect(html).toContain("Team Alpha");
  expect(html).toContain("Ada");
  expect(html).toContain('data-player-id="a"');
  expect(html).toContain("06:00");
  expect(html).not.toContain("manual");
});

it("shows final aggregates from the authoritative session", () => {
  const config = validateConfig({ sessionMode: "count", bombCount: 1 }).data!;
  const state = settleSession(
    startSession(config, [{ id: "g", roster: ["a", "b", "c"] }], 0),
    375000,
    () => 0,
  );
  const props = {
    session: { shared: projectSession(state, { kind: "projector" }) },
    lobby: { groups: [{ id: "g", name: "Team Alpha" }], players: [] },
    serverNow: () => 375000,
  } as unknown as SessionViewProps;
  const html = renderToStaticMarkup(<ProjectorScreen {...props} />);
  expect(html).toContain("FINAL RESULTS");
  expect(html).toContain("0 BOMBS DEFUSED · 0 MODULES SOLVED · 3 PLAYERS");
});

it("shows the frozen time in a paused team panel", () => {
  const config = validateConfig({}).data!;
  const active = settleSession(
    startSession(config, [{ id: "g", roster: ["a", "b", "c"] }], 0),
    15000,
    () => 0,
  );
  const paused = setTeamPaused(active, "g", true, "pause", 25000);
  const props = {
    session: { shared: projectSession(paused, { kind: "projector" }) },
    lobby: { groups: [{ id: "g", name: "Team Alpha" }], players: [] },
    serverNow: () => 125000,
  } as unknown as SessionViewProps;
  const html = renderToStaticMarkup(<ProjectorScreen {...props} />);
  expect(html).toContain("PAUSED");
  expect(html).toContain("05:50");
});

it("announces a live result once after an observed server transition", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const config = validateConfig({}).data!;
  const active = settleSession(
    startSession(config, [{ id: "g", roster: ["a", "b", "c"] }], 0),
    15000,
    () => 0,
  );
  const result = settleSession(active, 375000, () => 0);
  const lobby = { groups: [{ id: "g", name: "Alpha" }], players: [] };
  const props = (state: typeof active) =>
    ({
      session: { shared: projectSession(state, { kind: "projector" }) },
      lobby,
      serverNow: () => 375000,
    }) as unknown as SessionViewProps;
  await act(async () => root.render(<ProjectorScreen {...props(active)} />));
  expect(el.textContent).not.toContain("BOMB #01 EXPLODED");
  await act(async () => root.render(<ProjectorScreen {...props(result)} />));
  expect(el.querySelector('[role="status"]')?.textContent).toContain("ALPHA · BOMB #01 EXPLODED");
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
