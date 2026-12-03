import { afterEach, expect, it } from "vitest";
import { io, type Socket } from "socket.io-client";
import {
  applyPatch,
  MAX_PLAYERS_PER_LOBBY,
  type Ack,
  type C2SEventName,
  type C2SPayload,
  type C2SResults,
  type ClientToServerEvents,
  type LobbyView,
  type ServerToClientEvents,
} from "@cangsplayground/core";
import bombSquad from "../../../packages/games/bomb-squad/src/index";
import type { Session } from "../../../packages/games/bomb-squad/src/session";
import type { projectSession } from "../../../packages/games/bomb-squad/src/session-view";
import { registry } from "../src/games/registry.js";
import { createServer } from "../src/index.js";

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;
const sockets: Client[] = [];
let server: Awaited<ReturnType<typeof createServer>> | undefined;
afterEach(async () => {
  for (const socket of sockets.splice(0)) socket.disconnect();
  await server?.close();
  server = undefined;
  registry.delete(bombSquad.id);
});
function send<E extends C2SEventName>(socket: Client, event: E, payload: C2SPayload<E>) {
  return new Promise<Ack<C2SResults[E]>>((resolve) => {
    const emit = socket.emit.bind(socket) as (
      event: E,
      payload: C2SPayload<E>,
      cb: (result: Ack<C2SResults[E]>) => void,
    ) => void;
    emit(event, payload, resolve);
  });
}
async function ok<E extends C2SEventName>(
  socket: Client,
  event: E,
  payload: C2SPayload<E>,
): Promise<C2SResults[E]> {
  const result = await send(socket, event, payload);
  if (!result.ok) throw new Error(result.error.message);
  return result.data;
}
async function connect(url: string) {
  const socket: Client = io(url, { transports: ["websocket"], forceNew: true });
  sockets.push(socket);
  const state: { view?: LobbyView; traffic: unknown[] } = { traffic: [] };
  socket.on("state:sync", (view) => {
    state.view = view;
    state.traffic.push(view);
  });
  socket.on("state:patch", (patch) => {
    if (state.view) state.view = applyPatch(state.view, patch);
    state.traffic.push(patch);
  });
  await new Promise<void>((resolve, reject) => {
    socket.once("connect", resolve);
    socket.once("connect_error", reject);
  });
  return { socket, state };
}
it.each([
  { count: 3, sizes: [3] },
  { count: 6, sizes: [6] },
  { count: 10, sizes: [10] },
  { count: 9, sizes: [6, 3] },
  { count: MAX_PLAYERS_PER_LOBBY, sizes: [MAX_PLAYERS_PER_LOBBY] },
])(
  "plays consecutive bombs with default settings and team sizes $sizes",
  async ({ count, sizes }) => {
    let now = 1000000;
    registry.set(bombSquad.id, bombSquad);
    server = await createServer({ now: () => now, seed: 9 });
    const url = await server.listen(0, "127.0.0.1");
    const host = await connect(url);
    const lobbyInfo = await ok(host.socket, "lobby:create", {});
    await ok(host.socket, "host:attach", lobbyInfo);
    const players: (Awaited<ReturnType<typeof connect>> & { playerId: string })[] = [];
    for (let i = 0; i < count; i++) {
      const player = await connect(url);
      const { playerId } = await ok(player.socket, "lobby:join", {
        code: lobbyInfo.code,
        name: `P${i}`,
      });
      players.push({ ...player, playerId });
    }
    if (count === MAX_PLAYERS_PER_LOBBY) {
      const extra = await connect(url);
      expect(
        await send(extra.socket, "lobby:join", { code: lobbyInfo.code, name: "Extra" }),
      ).toMatchObject({ ok: false, error: { code: "LOBBY_FULL" } });
    }
    await ok(host.socket, "groups:assign", {
      mode: "count",
      value: sizes.length,
      commandId: "groups",
    });
    const lobby = server.manager.get(lobbyInfo.code);
    if (sizes.length === 2) {
      const [first, second] = lobby.groups;
      await ok(host.socket, "groups:move", {
        playerId: second!.playerIds[0]!,
        toGroupId: first!.id,
        commandId: "move",
      });
    }
    const groups = structuredClone(lobby.groups);
    expect(groups.map((group) => group.playerIds.length)).toEqual(sizes);
    await ok(host.socket, "game:select", { gameId: "bomb-squad", commandId: "game" });
    expect(lobby.game!.config).toEqual(bombSquad.defaultConfig);
    expect(
      await send(host.socket, "game:control", { cmd: "prepare", commandId: "prepare" }),
    ).toMatchObject({
      ok: true,
    });
    const game = lobby.game!;
    const session = () => game.shared as Session;
    expect(game.stage).toBe("ACTIVE");
    expect(session().teams.map((team) => team.phase)).toEqual(sizes.map(() => "volunteer"));
    expect(
      await send(host.socket, "game:control", { cmd: "start", commandId: "generic-start" }),
    ).toMatchObject({ ok: false, error: { code: "INVALID_STATE" } });

    const defusers = groups.map((group) =>
      players.find((player) => player.playerId === group.playerIds[0])!,
    );
    const volunteer = (player: (typeof players)[number], attempt: number) =>
      ok(player.socket, "game:action", {
        type: "bomb:volunteer",
        payload: { actionId: `pick-${attempt}`, attempt, willing: true },
      });
    await Promise.all(defusers.map((player) => volunteer(player, 0)));
    now += 10000;
    lobby.settleSharedDeadlines();
    expect(session().teams.map((team) => team.phase)).toEqual(sizes.map(() => "reveal"));
    expect(session().teams.map((team) => team.defuser)).toEqual(
      defusers.map((player) => player.playerId),
    );
    now += 5000;
    lobby.settleSharedDeadlines();

    function expectActiveTeam(index: number, attempt: number) {
      const { playerIds } = groups[index]!;
      const defuser = defusers[index]!.playerId;
      const team = session().teams[index]!;
      expect(team).toMatchObject({ phase: "active", attempt, defuser });
      expect(new Set(team.roster)).toEqual(new Set(playerIds));
      expect(new Set(team.bomb!.modules.map((module) => module.owner))).toEqual(
        new Set(playerIds.filter((id) => id !== defuser)),
      );
    }
    groups.forEach((_, index) => expectActiveTeam(index, 1));
    expect(lobby.groups).toEqual(groups);

    const defuser = defusers[0]!;
    const expert = players.find((player) => player.playerId === groups[0]!.playerIds[1])!;
    const viewTeam = (player: (typeof players)[number]) =>
      (player.state.view?.game?.shared as ReturnType<typeof projectSession> | undefined)?.teams[0];
    await expect
      .poll(() => viewTeam(defuser))
      .toMatchObject({ phase: "active", role: "defuser", modules: expect.any(Array) });
    await expect
      .poll(() => viewTeam(expert))
      .toMatchObject({
        phase: "active",
        role: "expert",
        manuals: expect.arrayContaining([expect.any(Object)]),
      });

    now = session().teams[0]!.deadline!;
    lobby.settleSharedDeadlines();
    expect(session().teams[0]!.phase).toBe("result");
    await ok(defuser.socket, "game:action", {
      type: "bomb:next",
      payload: { actionId: "next-bomb", attempt: 1 },
    });
    expect(session().teams[0]!.phase).toBe("volunteer");
    await volunteer(defuser, 1);
    now += 15000;
    lobby.settleSharedDeadlines();
    expectActiveTeam(0, 2);
    expect(lobby.groups).toEqual(groups);
  },
);

it("keeps Prepare host-only and enforces group minimums and game state", async () => {
  registry.set(bombSquad.id, bombSquad);
  server = await createServer({ seed: 9 });
  const url = await server.listen(0, "127.0.0.1");
  const host = await connect(url);
  const lobbyInfo = await ok(host.socket, "lobby:create", {});
  await ok(host.socket, "host:attach", lobbyInfo);
  const first = await connect(url);
  const second = await connect(url);
  await ok(first.socket, "lobby:join", { code: lobbyInfo.code, name: "First" });
  await ok(second.socket, "lobby:join", { code: lobbyInfo.code, name: "Second" });
  await ok(host.socket, "game:select", { gameId: "bomb-squad", commandId: "game" });
  const prepare = (client: Client, commandId: string) =>
    send(client, "game:control", { cmd: "prepare", commandId });
  expect(await prepare(host.socket, "no-groups")).toMatchObject({
    ok: false,
    error: { code: "GROUPS_TOO_SMALL" },
  });
  expect(await prepare(first.socket, "forged")).toMatchObject({
    ok: false,
    error: { code: "UNAUTHORIZED" },
  });
  await ok(host.socket, "game:control", { cmd: "exit", commandId: "exit" });
  await ok(host.socket, "groups:assign", {
    mode: "count",
    value: 2,
    commandId: "singleton-groups",
  });
  await ok(host.socket, "game:select", { gameId: "bomb-squad", commandId: "game-again" });
  expect(await prepare(host.socket, "too-small")).toMatchObject({
    ok: false,
    error: { code: "GROUPS_TOO_SMALL" },
  });
  await ok(host.socket, "groups:assign", { mode: "count", value: 1, commandId: "pair" });
  expect(await prepare(host.socket, "prepare")).toMatchObject({ ok: true });
  const lobby = server.manager.get(lobbyInfo.code);
  expect((lobby.game!.shared as Session).teams[0]!.phase).toBe("waiting");
  expect(await prepare(host.socket, "already-prepared")).toMatchObject({
    ok: false,
    error: { code: "INVALID_STATE" },
  });
});

it("protects token reclaim and filters actual Socket.IO payloads after reconnect", async () => {
  let now = 1000000;
  registry.set(bombSquad.id, bombSquad);
  server = await createServer({ now: () => now, seed: 9 });
  const url = await server.listen(0, "127.0.0.1");
  const host = await connect(url),
    projector = await connect(url);
  const lobbyInfo = await ok(host.socket, "lobby:create", {});
  await ok(host.socket, "host:attach", lobbyInfo);
  await ok(projector.socket, "display:watch", { code: lobbyInfo.code });
  const players: (Awaited<ReturnType<typeof connect>> & C2SResults["lobby:join"])[] = [];
  for (let i = 0; i < 3; i++) {
    const client = await connect(url);
    const identity = await ok(client.socket, "lobby:join", { code: lobbyInfo.code, name: `P${i}` });
    players.push({ ...client, ...identity });
  }
  await ok(host.socket, "groups:assign", { mode: "count", value: 1, commandId: "groups" });
  await ok(host.socket, "game:select", { gameId: "bomb-squad", commandId: "game" });
  await ok(host.socket, "game:control", { cmd: "prepare", commandId: "prepare" });
  const lobby = server.manager.get(lobbyInfo.code);
  players[0]!.socket.disconnect();
  await expect.poll(() => lobby.players.get(players[0]!.playerId)!.sockets.size).toBe(0);
  const stranger = await connect(url);
  expect((await send(stranger.socket, "lobby:join", { code: lobbyInfo.code, name: "P0" })).ok).toBe(
    false,
  );
  const resumed = await connect(url);
  expect(
    (await ok(resumed.socket, "session:resume", { token: players[0]!.playerToken })).playerId,
  ).toBe(players[0]!.playerId);
  now += 15000;
  const due = lobby.sharedDeadlines()[0]!;
  expect(lobby.expireSharedDeadline(lobby.game!, due)).toBe(true);
  await expect
    .poll(() => JSON.stringify(resumed.state.view?.game?.shared).includes("active"))
    .toBe(true);
  const team = (lobby.game!.shared as Session).teams[0]!;
  const target = { teamId: team.id, moduleId: team.bomb!.modules[0]!.id };
  expect(
    (
      await send(resumed.socket, "game:hostAction", {
        type: "bomb:inspect",
        payload: target,
        commandId: "forged",
      })
    ).ok,
  ).toBe(false);
  await ok(host.socket, "game:hostAction", {
    type: "bomb:inspect",
    payload: target,
    commandId: "inspect",
  });
  await expect
    .poll(() => JSON.stringify(host.state.view?.game?.shared).includes("inspection"))
    .toBe(true);
  const publicPayload = JSON.stringify(projector.state.traffic);
  for (const secret of ["priority", "walls", "puzzle", "manual", players[0]!.playerToken])
    expect(publicPayload).not.toContain(secret);
});
