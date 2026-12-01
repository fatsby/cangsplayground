import type { GameModule } from "@cangsplayground/core";
import { z } from "zod";
import { configSchema, type Config } from "./config";
import { projectSession } from "./session-view";
import {
  inspectModule,
  forceNext,
  setTeamPaused,
  setGlobalPaused,
  endSession,
  manageTeam,
  sessionAction,
  sessionDeadlines,
  settleSession,
  startSession,
  type Session,
} from "./session";

export function teamSizeError(maxTeamSize: number, sizes: number[]): string | null {
  return sizes.some((size) => size > maxTeamSize)
    ? `Each Bomb Squad team can have at most ${maxTeamSize} players. Split the teams or save a larger maximum team size in game settings.`
    : null;
}

const bombSquad: GameModule<Config, null, Session> = {
  id: "bomb-squad",
  name: "Bomb Squad",
  description: "Work together on fictional puzzles.",
  minPlayersPerGroup: 2,
  maxPlayersPerGroup: 8,
  recommended: "3–5 per team",
  allowUngroupedSharedActions: true,
  requireTokenReclaim: true,
  configSchema,
  validateGroup: ({ config, group }) => teamSizeError(config.maxTeamSize, [group.playerIds.length]),
  defaultConfig: configSchema.parse({}),
  configFields: [],
  turnDurationMs: () => null,
  unsupportedControls: ["pause", "resume", "skip", "extend", "endRound", "reveal", "nextRound"],
  prepare: () => null,
  prepareShared: ({ config, groups, now }) =>
    startSession(
      config,
      groups.map((group) => ({ id: group.groupId, roster: group.playerIds })),
      now,
    ),
  publicInfo: () => ({}),
  viewFor: () => null,
  sharedViewFor: ({ shared, viewer }) => projectSession(shared, viewer),
  sharedDeadlines: ({ shared }) => sessionDeadlines(shared),
  onSharedUngroupedPlayerJoined: ({ shared, playerId }) =>
    shared.waiting.includes(playerId)
      ? shared
      : { ...shared, waiting: [...shared.waiting, playerId] },
  onSharedPlayerLeft: ({ shared, playerId }) => ({
    ...shared,
    waiting: shared.waiting.filter((id) => id !== playerId),
    teams: shared.teams.map(team => ({ ...team, roster: team.roster.filter(id => id !== playerId), volunteers: team.volunteers.filter(id => id !== playerId) })),
  }),
  onSharedDeadline: ({ shared, deadline, now, rng }) => {
    if (
      !sessionDeadlines(shared).some(
        (item) =>
          item.key === deadline.key && item.endsAt === deadline.endsAt && item.endsAt <= now,
      )
    )
      return null;
    return settleSession(shared, now, () => rng.next());
  },
  onSharedAction: ({ shared, action, actor, now, rng }) => {
    if (actor.kind === "host" && action.type === "bomb:manage") {
      const parsed = z.object({ kind: z.enum(["admit", "override", "replace", "reassign", "disband"]), teamId: z.string().min(1), actionId: z.string().min(1).max(128), playerId: z.string().min(1).optional(), moduleId: z.string().min(1).optional() }).strict().safeParse(action.payload);
      if (!parsed.success) return null;
      if (shared.audit.some(item => item.actionId === parsed.data.actionId)) return shared;
      const result = manageTeam(shared, parsed.data, now);
      return result === shared ? null : result;
    }
    if (actor.kind === "host" && action.type === "bomb:end-session") {
      const parsed = z.object({ actionId: z.string().min(1).max(128) }).strict().safeParse(action.payload);
      if (!parsed.success) return null;
      if (shared.audit.some(item => item.actionId === parsed.data.actionId)) return shared;
      const result = endSession(shared, now, parsed.data.actionId);
      return result === shared ? null : result;
    }
    if (actor.kind === "host" && action.type === "bomb:global-pause") {
      const parsed = z.object({ pause: z.boolean(), actionId: z.string().min(1).max(128) }).strict().safeParse(action.payload);
      if (!parsed.success) return null;
      if (shared.audit.some(item => item.actionId === parsed.data.actionId)) return shared;
      const result = setGlobalPaused(shared, parsed.data.pause, parsed.data.actionId, now);
      return result === shared ? null : result;
    }
    if (actor.kind === "host" && action.type === "bomb:team-pause") {
      const parsed = z
        .object({
          teamId: z.string().min(1),
          pause: z.boolean(),
          actionId: z.string().min(1).max(128),
        })
        .strict()
        .safeParse(action.payload);
      if (!parsed.success) return null;
      if (
        shared.audit.some(
          (item) => item.actionId === parsed.data.actionId && item.teamId === parsed.data.teamId,
        )
      )
        return shared;
      const result = setTeamPaused(
        shared,
        parsed.data.teamId,
        parsed.data.pause,
        parsed.data.actionId,
        now,
      );
      return result === shared ? null : result;
    }
    if (actor.kind === "host" && action.type === "bomb:inspect") {
      const parsed = z
        .object({ teamId: z.string().min(1), moduleId: z.string().min(1) })
        .strict()
        .safeParse(action.payload);
      if (!parsed.success) return null;
      const result = inspectModule(shared, parsed.data.teamId, parsed.data.moduleId);
      return result === shared ? null : result;
    }
    if (actor.kind === "host" && action.type === "bomb:inspect-close")
      return shared.inspection ? { ...shared, inspection: null } : null;
    if (actor.kind === "host" && action.type === "bomb:force-next") {
      const parsed = z
        .object({
          teamId: z.string().min(1),
          attempt: z.number().int().positive(),
          actionId: z.string().min(1).max(100),
        })
        .strict()
        .safeParse(action.payload);
      if (!parsed.success) return null;
      if (
        shared.audit.some(
          (item) =>
            item.action === "force-next" &&
            item.teamId === parsed.data.teamId &&
            item.actionId === parsed.data.actionId,
        )
      )
        return shared;
      const result = forceNext(
        shared,
        parsed.data.teamId,
        parsed.data.attempt,
        parsed.data.actionId,
        now,
      );
      return result === shared ? null : result;
    }
    if (actor.kind !== "player") return null;
    let command: Parameters<typeof sessionAction>[2];
    if (action.type === "bomb:volunteer") {
      const parsed = z
        .object({
          actionId: z.string().min(1).max(128),
          attempt: z.number().int().nonnegative(),
          willing: z.boolean(),
        })
        .strict()
        .safeParse(action.payload);
      if (!parsed.success) return null;
      command = { type: "volunteer", ...parsed.data };
    } else if (action.type === "bomb:module") command = { type: "module", payload: action.payload };
    else if (action.type === "bomb:next") {
      const parsed = z
        .object({ actionId: z.string().min(1).max(128), attempt: z.number().int().positive() })
        .strict()
        .safeParse(action.payload);
      if (!parsed.success) return null;
      command = { type: "next", ...parsed.data };
    } else return null;
    const team = shared.teams.find((item) => item.roster.includes(actor.playerId));
    if (team) {
      const raw =
        command.type === "module"
          ? z
              .object({ actionId: z.string().min(1).max(128), bombId: z.string().min(1) })
              .passthrough()
              .safeParse(command.payload)
          : null;
      const id =
        command.type === "module" ? (raw?.success ? raw.data.actionId : null) : command.actionId;
      const authorized =
        command.type === "module"
          ? team.defuser === actor.playerId && raw?.success && team.bomb?.id === raw.data.bombId
          : command.attempt === team.attempt;
      if (id && authorized && team.actionIds.includes(`${actor.playerId}:${id}`)) return shared;
    }
    const result = sessionAction(shared, actor.playerId, command, now, () => rng.next());
    return result === shared ? null : result;
  },
};
export default bombSquad;
