import { afterEach, expect, it } from "vitest";
import { io, type Socket } from "socket.io-client";
import {
  applyPatch,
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
it.each([6, 8, 9])(
  "rejects a team of %i before preparing and recovers after splitting it",
  async (count) => {
    registry.set(bombSquad.id, bombSquad);
    server = await createServer({ seed: 9 });
    const url = await server.listen(43517, "127.0.0.1");
    const host = await connect(url);
    const lobbyInfo = await ok(host.socket, "lobby:create", {});
    await ok(host.socket, "host:attach", lobbyInfo);
    for (let i = 0; i < count; i++) {
      const player = await connect(url);
      await ok(player.socket, "lobby:join", { code: lobbyInfo.code, name: `P${i}` });
    }
    await ok(host.socket, "groups:assign", { mode: "count", value: 1, commandId: "groups" });
    await ok(host.socket, "game:select", { gameId: "bomb-squad", commandId: "game" });
    const result = await send(host.socket, "game:control", {
      cmd: "prepare",
      commandId: "prepare",
    });
    expect(result).toEqual({
      ok: false,
      error: {
        code: "GROUPS_TOO_SMALL",
        message:
          "Each Bomb Squad team can have at most 5 players. Split the teams or save a larger maximum team size in game settings.",
      },
    });
    const lobby = server.manager.get(lobbyInfo.code);
    expect(lobby.game!.stage).toBe("CONFIGURING");
    expect(lobby.game!.groups).toEqual([]);
    expect(lobby.game!.shared).toBeNull();
    await ok(host.socket, "groups:assign", { mode: "count", value: 2, commandId: "split" });
    await ok(host.socket, "game:control", { cmd: "prepare", commandId: "retry" });
    expect((lobby.game!.shared as Session).teams.map((team) => team.phase)).toEqual([
      "volunteer",
      "volunteer",
    ]);
  },
);

it("uses saved team size when preparing and preserves other error cases", async () => {
  registry.set(bombSquad.id, bombSquad);
  server = await createServer({ seed: 9 });
  const url = await server.listen(43517, "127.0.0.1");
  const host = await connect(url);
  const lobbyInfo = await ok(host.socket, "lobby:create", {});
  await ok(host.socket, "host:attach", lobbyInfo);
  const players = [];
  for (let i = 0; i < 6; i++) {
    const player = await connect(url);
    await ok(player.socket, "lobby:join", { code: lobbyInfo.code, name: `P${i}` });
    players.push(player);
  }
  await ok(host.socket, "game:select", { gameId: "bomb-squad", commandId: "game" });
  const noGroups = await send(host.socket, "game:control", {
    cmd: "prepare",
    commandId: "no-groups",
  });
  expect(noGroups.ok).toBe(false);
  const unauthorized = await send(players[0]!.socket, "game:control", {
    cmd: "prepare",
    commandId: "forged",
  });
  expect(unauthorized.ok ? null : unauthorized.error.code).toBe("UNAUTHORIZED");
  await ok(host.socket, "groups:assign", { mode: "count", value: 1, commandId: "groups" });
  await ok(host.socket, "game:configure", { config: { maxTeamSize: 6 }, commandId: "config" });
  await ok(host.socket, "game:control", { cmd: "prepare", commandId: "prepare" });
  const lobby = server.manager.get(lobbyInfo.code);
  expect((lobby.game!.shared as Session).teams[0]!.phase).toBe("volunteer");
  const again = await send(host.socket, "game:control", { cmd: "prepare", commandId: "again" });
  expect(again.ok ? null : again.error.code).toBe("INVALID_STATE");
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
