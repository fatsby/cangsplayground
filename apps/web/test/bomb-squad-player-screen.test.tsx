// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import type { LobbyView } from "@cangsplayground/core";
import type { SessionViewProps } from "@cangsplayground/ui";
import { PlayerSessionScreen } from "../../../packages/games/bomb-squad/src/views/player-screen";
import { validateConfig } from "../../../packages/games/bomb-squad/src/config";
import {
  startSession,
  settleSession,
  setTeamPaused,
} from "../../../packages/games/bomb-squad/src/session";
import { projectSession } from "../../../packages/games/bomb-squad/src/session-view";

it("shows reconnecting and disables gameplay without stopping the authoritative display clock", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const state = settleSession(
    startSession(
      validateConfig({ modulePool: ["maze"] }).data!,
      [{ id: "g", roster: ["a", "b", "c"] }],
      0,
    ),
    15000,
    () => 0,
  );
  const id = state.teams[0]!.defuser!,
    send = vi.fn();
  const props = {
    session: { shared: projectSession(state, { kind: "player", playerId: id }) },
    lobby: { players: [], groups: [] },
    me: { playerId: id, name: id, groupId: "g" },
    serverNow: () => 25000,
    act: send,
    connection: "reconnecting",
    onRetry: vi.fn(),
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  expect(el.textContent).toContain("RECONNECTING");
  expect(el.textContent).not.toContain("VALIDATING");
  expect(el.querySelector('[aria-label="Bomb time remaining"]')?.textContent).toContain(
    "5 minutes 50 seconds",
  );
  await act(async () =>
    [...el.querySelectorAll("button")]
      .find((button) => button.getAttribute("aria-label")?.includes("Maze Navigation. Open"))!
      .click(),
  );
  expect(
    [...el.querySelectorAll<HTMLButtonElement>(".dpad button")].every((button) => button.disabled),
  ).toBe(true);
  expect(send).not.toHaveBeenCalled();
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});

it("does not replay an explosion transition missed during a disconnect", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const active = settleSession(
    startSession(validateConfig({}).data!, [{ id: "g", roster: ["a", "b", "c"] }], 0),
    15000,
    () => 0,
  );
  const result = settleSession(active, 375000, () => 0),
    id = active.teams[0]!.defuser!;
  const props = (state: typeof active, connection: "online" | "reconnecting") =>
    ({
      session: { shared: projectSession(state, { kind: "player", playerId: id }) },
      lobby: { players: [], groups: [] },
      me: { playerId: id, name: id, groupId: "g" },
      serverNow: () => 375000,
      connection,
    }) as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props(active, "online")} />));
  await act(async () => root.render(<PlayerSessionScreen {...props(active, "reconnecting")} />));
  await act(async () => root.render(<PlayerSessionScreen {...props(result, "online")} />));
  expect(el.textContent).toContain("BOMB EXPLODED");
  expect(el.textContent).not.toContain("SKIP TO RESULT");
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});

it("honors explicit motion preferences and otherwise follows the system setting", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const original = window.matchMedia;
  window.matchMedia = vi.fn().mockReturnValue({ matches: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const state = startSession(validateConfig({}).data!, [{ id: "g", roster: ["a", "b", "c"] }], 0);
  const props = {
    session: { shared: projectSession(state, { kind: "player", playerId: "a" }) },
    lobby: { players: [], groups: [] },
    me: { playerId: "a", name: "a", groupId: "g" },
    serverNow: () => 0,
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  localStorage.removeItem("bomb-squad-preferences");
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  expect(el.querySelector(".bs-reduced")).toBeTruthy();
  await act(async () => root.unmount());
  localStorage.setItem(
    "bomb-squad-preferences",
    JSON.stringify({ sfx: false, timerAudio: false, haptics: true, volume: 50, motion: "full" }),
  );
  const second = createRoot(el);
  await act(async () => second.render(<PlayerSessionScreen {...props} />));
  expect(el.querySelector(".bs-reduced")).toBeNull();
  await act(async () => second.unmount());
  window.matchMedia = vi.fn().mockReturnValue({ matches: false });
  localStorage.setItem(
    "bomb-squad-preferences",
    JSON.stringify({ sfx: false, timerAudio: false, haptics: true, volume: 50, motion: "reduce" }),
  );
  const third = createRoot(el);
  await act(async () => third.render(<PlayerSessionScreen {...props} />));
  expect(el.querySelector(".bs-reduced")).toBeTruthy();
  await act(async () => third.unmount());
  el.remove();
  localStorage.removeItem("bomb-squad-preferences");
  window.matchMedia = original;
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});

it("freezes volunteer controls during a team pause", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const start = startSession(validateConfig({}).data!, [{ id: "g", roster: ["a", "b", "c"] }], 0);
  const paused = setTeamPaused(start, "g", true, "pause-volunteer", 4000);
  const lobby = {
    players: ["a", "b", "c"].map((id) => ({ id, name: id })),
    groups: [{ id: "g", name: "Alpha" }],
  } as unknown as LobbyView;
  const props = {
    session: { shared: projectSession(paused, { kind: "player", playerId: "a" }) },
    lobby,
    me: { playerId: "a", name: "a", groupId: "g" },
    serverNow: () => 50000,
    act: vi.fn(),
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  expect(el.textContent).toContain("HOST PAUSED YOUR TEAM");
  expect(el.querySelector('[role="timer"]')?.getAttribute("aria-label")).toContain("6 seconds");
  expect(
    [...el.querySelectorAll("button")].find((button) =>
      button.textContent?.includes("I'LL BE THE DEFUSER"),
    )?.disabled,
  ).toBe(true);
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});

it("shows the frozen team timer and disables module actions while paused", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const config = validateConfig({ modulePool: ["maze"] }).data!;
  const active = settleSession(
    startSession(config, [{ id: "g", roster: ["a", "b", "c"] }], 0),
    15000,
    () => 0,
  );
  const paused = setTeamPaused(active, "g", true, "pause", 25000);
  const id = paused.teams[0]!.defuser!;
  const lobby = {
    players: ["a", "b", "c"].map((id) => ({ id, name: id })),
    groups: [{ id: "g", name: "Alpha" }],
  } as unknown as LobbyView;
  const props = {
    session: { shared: projectSession(paused, { kind: "player", playerId: id }) },
    lobby,
    me: { playerId: id, name: id, groupId: "g" },
    serverNow: () => 125000,
    act: vi.fn(),
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  expect(el.textContent).toContain("HOST PAUSED YOUR TEAM");
  expect(el.querySelector('[aria-label="Bomb time remaining"]')?.textContent).toContain(
    "5 minutes 50 seconds",
  );
  const module = [...el.querySelectorAll("button")].find((button) =>
    button.getAttribute("aria-label")?.includes("Maze Navigation. Open"),
  );
  await act(async () => module!.click());
  expect(
    [...el.querySelectorAll<HTMLButtonElement>(".dpad button")].every((button) => button.disabled),
  ).toBe(true);
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});

it("shows the final team summary from server history without a next-bomb action", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const config = validateConfig({ sessionMode: "count", bombCount: 1 }).data!;
  const state = settleSession(
    startSession(config, [{ id: "g", roster: ["a", "b", "c"] }], 0),
    375000,
    () => 0,
  );
  const lobby = {
    players: ["a", "b", "c"].map((id) => ({ id, name: id })),
    groups: [{ id: "g", name: "Alpha" }],
  } as unknown as LobbyView;
  const props = {
    session: { shared: projectSession(state, { kind: "player", playerId: "a" }) },
    lobby,
    me: { playerId: "a", name: "a", groupId: "g" },
    serverNow: () => 375000,
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  await act(async () =>
    [...el.querySelectorAll("button")]
      .find((button) => button.textContent?.includes("TEAM SUMMARY"))!
      .click(),
  );
  expect(el.textContent).toContain("SESSION FINISHED");
  expect(document.activeElement?.tagName).toBe("H2");
  expect(el.textContent).toContain("ALPHA");
  expect(el.querySelector('[aria-label="Mission history"]')?.textContent).toContain("#01");
  expect(el.textContent).not.toContain("NEXT BOMB");
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});

it("sends volunteer action through the game action entry with a phase guard", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const send = vi.fn().mockResolvedValue(true);
  const state = startSession(validateConfig({}).data!, [{ id: "g", roster: ["a", "b", "c"] }], 0);
  const me = { playerId: "a", name: "Ada", groupId: "g" };
  const lobby = {
    players: [
      { id: "a", name: "Ada" },
      { id: "b", name: "Bo" },
      { id: "c", name: "Cy" },
    ],
    groups: [{ id: "g", name: "Alpha" }],
  } as unknown as LobbyView;
  const props = {
    session: { shared: projectSession(state, { kind: "player", playerId: "a" }) },
    lobby,
    me,
    act: send,
    serverNow: () => 1000,
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  expect(el.textContent).toContain("NEXT DEFUSER?");
  await act(async () =>
    [...el.querySelectorAll("button")]
      .find((button) => button.textContent?.includes("I'LL BE THE DEFUSER"))!
      .click(),
  );
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      type: "bomb:volunteer",
      payload: expect.objectContaining({ willing: true, attempt: 0, actionId: expect.any(String) }),
    }),
  );
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
it("opens a single authorized manual automatically for its Expert", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const config = validateConfig({ modulePool: ["maze"] }).data!;
  const state = settleSession(
    startSession(config, [{ id: "g", roster: ["a", "b", "c", "d"] }], 0),
    15000,
    () => 0,
  );
  const assigned = state.teams[0]!.bomb!.modules[0]!.owner;
  const me = { playerId: assigned, name: assigned, groupId: "g" };
  const lobby = {
    players: ["a", "b", "c", "d"].map((id) => ({ id, name: id })),
    groups: [{ id: "g", name: "Alpha" }],
  } as unknown as LobbyView;
  const props = {
    session: { shared: projectSession(state, { kind: "player", playerId: assigned }) },
    lobby,
    me,
    serverNow: () => 15000,
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  expect(el.textContent).toContain("WALL MAP");
  expect(el.querySelector(".dpad")).toBeNull();
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
it("renders authoritative timeout result and lets only the previous Defuser continue", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const send = vi.fn().mockResolvedValue(true);
  const state = settleSession(
    startSession(validateConfig({}).data!, [{ id: "g", roster: ["a", "b", "c"] }], 0),
    375000,
    () => 0,
  );
  const me = { playerId: "a", name: "Ada", groupId: "g" };
  const lobby = {
    players: [
      { id: "a", name: "Ada" },
      { id: "b", name: "Bo" },
      { id: "c", name: "Cy" },
    ],
    groups: [{ id: "g", name: "Alpha" }],
  } as unknown as LobbyView;
  const props = {
    session: { shared: projectSession(state, { kind: "player", playerId: "a" }) },
    lobby,
    me,
    act: send,
    serverNow: () => 375000,
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  expect(el.textContent).toContain("BOMB EXPLODED");
  expect(document.activeElement?.textContent).toBe("BOMB EXPLODED");
  expect(el.textContent).toContain("TIME RAN OUT");
  await act(async () =>
    [...el.querySelectorAll("button")]
      .find((button) => button.textContent?.includes("NEXT BOMB"))!
      .click(),
  );
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      type: "bomb:next",
      payload: expect.objectContaining({ attempt: 1, actionId: expect.any(String) }),
    }),
  );
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
it("shows the real team count while waiting for players", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const state = startSession(validateConfig({}).data!, [{ id: "g", roster: ["a", "b"] }], 0);
  const me = { playerId: "a", name: "Ada", groupId: "g" },
    lobby = {
      players: [
        { id: "a", name: "Ada" },
        { id: "b", name: "Bo" },
      ],
      groups: [{ id: "g", name: "Alpha" }],
    } as unknown as LobbyView;
  const props = {
    session: { shared: projectSession(state, { kind: "player", playerId: "a" }) },
    lobby,
    me,
    serverNow: () => 0,
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  expect(el.textContent).toContain("WAITING FOR PLAYERS");
  expect(el.textContent).toContain("2 / 3");
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
it("shows the on-case timeout transition only when this client observed the active bomb and allows skip", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const initial = startSession(validateConfig({}).data!, [{ id: "g", roster: ["a", "b", "c"] }], 0);
  const active = settleSession(initial, 15000, () => 0),
    result = settleSession(active, 375000, () => 0);
  const me = { playerId: "a", name: "Ada", groupId: "g" },
    lobby = {
      players: [
        { id: "a", name: "Ada" },
        { id: "b", name: "Bo" },
        { id: "c", name: "Cy" },
      ],
      groups: [{ id: "g", name: "Alpha" }],
    } as unknown as LobbyView;
  const props = {
    session: { shared: projectSession(active, { kind: "player", playerId: "a" }) },
    lobby,
    me,
    serverNow: () => 15000,
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  await act(async () =>
    root.render(
      <PlayerSessionScreen
        {...props}
        session={{
          ...props.session,
          shared: projectSession(result, { kind: "player", playerId: "a" }),
        }}
      />,
    ),
  );
  expect(el.textContent).toContain("TIME UP");
  expect(el.querySelector(".bs-haptic")).toBeTruthy();
  expect(el.querySelector(".case")).toBeTruthy();
  await act(async () =>
    [...el.querySelectorAll("button")]
      .find((button) => button.textContent?.includes("SKIP TO RESULT"))!
      .click(),
  );
  expect(el.textContent).toContain("BOMB EXPLODED");
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
it("shows the paper failure transition to an Expert who observed active play", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const initial = startSession(
      validateConfig({ modulePool: ["maze"] }).data!,
      [{ id: "g", roster: ["a", "b", "c", "d"] }],
      0,
    ),
    active = settleSession(initial, 15000, () => 0),
    result = settleSession(active, 375000, () => 0);
  const expert = active.teams[0]!.bomb!.modules[0]!.owner,
    me = { playerId: expert, name: expert, groupId: "g" };
  const lobby = {
    players: ["a", "b", "c", "d"].map((id) => ({ id, name: id })),
    groups: [{ id: "g", name: "Alpha" }],
  } as unknown as LobbyView;
  const props = {
    session: { shared: projectSession(active, { kind: "player", playerId: expert }) },
    lobby,
    me,
    serverNow: () => 15000,
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  await act(async () =>
    root.render(
      <PlayerSessionScreen
        {...props}
        session={{
          ...props.session,
          shared: projectSession(result, { kind: "player", playerId: expert }),
        }}
      />,
    ),
  );
  expect(el.textContent).toContain("TIME UP");
  expect(el.querySelector(".paper-body")).toBeTruthy();
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
it("does not retain a previous Defuser view after role replacement", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const active = settleSession(
    startSession(
      validateConfig({ modulePool: ["maze"] }).data!,
      [{ id: "g", roster: ["a", "b", "c"] }],
      0,
    ),
    15000,
    () => 0,
  );
  const replaced = { ...active, teams: [{ ...active.teams[0]!, defuser: "b" }] };
  const me = { playerId: "a", name: "Ada", groupId: "g" },
    lobby = {
      players: ["a", "b", "c"].map((id) => ({ id, name: id })),
      groups: [{ id: "g", name: "Alpha" }],
    } as unknown as LobbyView;
  const props = {
    session: { shared: projectSession(active, { kind: "player", playerId: "a" }) },
    lobby,
    me,
    serverNow: () => 15000,
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  expect(el.querySelector(".case")).toBeTruthy();
  await act(async () =>
    root.render(
      <PlayerSessionScreen
        {...props}
        session={{
          ...props.session,
          shared: projectSession(replaced, { kind: "player", playerId: "a" }),
        }}
      />,
    ),
  );
  expect(el.querySelector(".case")).toBeNull();
  expect(el.querySelector(".dpad")).toBeNull();
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
it("opens a real maze bay and sends an authorized action using its bomb and revision", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const send = vi.fn().mockResolvedValue(true);
  const config = validateConfig({ modulePool: ["maze"] }).data!;
  const state = settleSession(
    startSession(config, [{ id: "g", roster: ["a", "b", "c"] }], 0),
    15000,
    () => 0,
  );
  const me = { playerId: "a", name: "Ada", groupId: "g" };
  const lobby = {
    players: [
      { id: "a", name: "Ada" },
      { id: "b", name: "Bo" },
      { id: "c", name: "Cy" },
    ],
    groups: [{ id: "g", name: "Alpha" }],
  } as unknown as LobbyView;
  const props = {
    session: { shared: projectSession(state, { kind: "player", playerId: "a" }) },
    lobby,
    me,
    act: send,
    serverNow: () => 15000,
  } as unknown as SessionViewProps & { me: NonNullable<LobbyView["me"]> };
  await act(async () => root.render(<PlayerSessionScreen {...props} />));
  const bay = el.querySelector<HTMLButtonElement>(".bay")!;
  expect(bay).toBeTruthy();
  await act(async () => bay.click());
  const move = [...el.querySelectorAll<HTMLButtonElement>(".dpad button")].find(
    (button) => !button.disabled,
  )!;
  await act(async () => move.click());
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      type: "bomb:module",
      payload: expect.objectContaining({
        bombId: state.teams[0]!.bomb!.id,
        moduleId: state.teams[0]!.bomb!.modules[0]!.id,
        revision: 1,
        actionId: expect.any(String),
        input: expect.objectContaining({ kind: "maze" }),
      }),
    }),
  );
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
