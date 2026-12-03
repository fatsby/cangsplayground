import { expect, it } from "vitest";
import bombSquad from "../../../packages/games/bomb-squad/src/index";
import { projectSession } from "../../../packages/games/bomb-squad/src/session-view";
import type {
  projectWireDefuser,
  projectWireExpert,
} from "../../../packages/games/bomb-squad/src/modules/wire";
import type {
  projectKeypadDefuser,
  projectKeypadExpert,
} from "../../../packages/games/bomb-squad/src/modules/keypad";
import type {
  projectBatteryDefuser,
  projectBatteryExpert,
} from "../../../packages/games/bomb-squad/src/modules/battery";
import type {
  projectMixerDefuser,
  projectMixerExpert,
} from "../../../packages/games/bomb-squad/src/modules/mixer";
import type {
  projectMazeDefuser,
  projectMazeExpert,
} from "../../../packages/games/bomb-squad/src/modules/maze";
import { LobbyManager } from "../src/lobby/LobbyManager.js";
import { registry } from "../src/games/registry.js";
import { buildView } from "../src/broadcast.js";

function mazeMove(
  puzzle: ReturnType<typeof projectMazeDefuser>,
  manual: ReturnType<typeof projectMazeExpert>,
) {
  const key = (p: { x: number; y: number }) => `${p.x},${p.y}`;
  const blocked = new Set([...manual.walls, ...puzzle.blockedEdges]);
  const directions = [
    ["up", 0, -1],
    ["down", 0, 1],
    ["left", -1, 0],
    ["right", 1, 0],
  ] as const;
  const queue: { x: number; y: number; first: string }[] = [{ ...puzzle.position, first: "" }];
  const seen = new Set([key(puzzle.position)]);
  for (let i = 0; i < queue.length; i++) {
    const point = queue[i]!;
    for (const [direction, dx, dy] of directions) {
      const next = { x: point.x + dx, y: point.y + dy };
      if (
        next.x < 0 ||
        next.y < 0 ||
        next.x >= puzzle.width ||
        next.y >= puzzle.height ||
        seen.has(key(next)) ||
        puzzle.forbiddenCells.includes(key(next)) ||
        blocked.has(`${key(point)}:${key(next)}`) ||
        blocked.has(`${key(next)}:${key(point)}`)
      )
        continue;
      const first = point.first || direction;
      if (key(next) === key(puzzle.goal)) return first;
      seen.add(key(next));
      queue.push({ ...next, first });
    }
  }
  throw new Error("No safe path in the two authorized views");
}

it.each(
  (["wire", "keypad", "battery", "maze", "mixer"] as const).flatMap((kind) =>
    [1, 7, 21].map((seed) => ({ kind, seed })),
  ),
)(
  "completes a real $kind-only lobby at seed $seed using only role-scoped views",
  ({ kind, seed }) => {
    let now = 0,
      serial = 0;
    const manager = new LobbyManager({ seed, now: () => now });
    const lobby = manager.create();
    const players = Array.from(
      { length: 3 },
      (_, i) => manager.join(lobby.code, `Player ${i}`).player,
    );
    registry.set(bombSquad.id, bombSquad);
    try {
      lobby.assign("count", 1);
      lobby.selectGame(bombSquad.id);
      lobby.configure({ modulePool: [kind], bombCount: 1 });
      lobby.control("prepare");
      now = 15000;
      for (const deadline of lobby.sharedDeadlines())
        lobby.expireSharedDeadline(lobby.game!, deadline);
      const view = (viewer: Parameters<typeof buildView>[1]) =>
        buildView(lobby, viewer).game!.shared as ReturnType<typeof projectSession>;
      const defuser = view({ kind: "host" }).teams[0]!.defuser!;
      const defuserView = JSON.stringify(view({ kind: "player", playerId: defuser }));
      expect(defuserView).not.toContain('"priority"');
      expect(defuserView).not.toContain('"variant"');
      let commands = 0;
      while (!view({ kind: "projector" }).ended && commands++ < 100) {
        const team = view({ kind: "player", playerId: defuser }).teams[0]!;
        if (!("modules" in team) || !team.modules || !("bombId" in team))
          throw new Error("Defuser view unavailable");
        const module = team.modules.find((item) => !item.progress.solved)!;
        const manual = players
          .filter((player) => player.id !== defuser)
          .flatMap((player) => {
            const expert = view({ kind: "player", playerId: player.id }).teams[0]!;
            return "manuals" in expert && expert.manuals
              ? expert.manuals.filter((item) => item.id === module.id)
              : [];
          })[0];
        if (!manual) throw new Error("Assigned Expert manual unavailable");
        let input: unknown;
        if (kind === "wire") {
          const puzzle = module.puzzle as ReturnType<typeof projectWireDefuser>,
            rule = manual.manual as ReturnType<typeof projectWireExpert>;
          const available = puzzle.strips
            .map((strip, index) => ({ strip, index }))
            .filter((item) => !item.strip.cut)
            .sort((a, b) => {
              const diff =
                rule.priority.indexOf(a.strip.color) - rule.priority.indexOf(b.strip.color);
              return (
                (rule.variant === "last" ? -diff : diff) ||
                (rule.variant === "bottom" ? b.index - a.index : a.index - b.index)
              );
            });
          input = { kind, id: available[0]!.strip.id };
        } else if (kind === "keypad") {
          const puzzle = module.puzzle as ReturnType<typeof projectKeypadDefuser>,
            rule = manual.manual as ReturnType<typeof projectKeypadExpert>;
          const reverse =
            rule.variant === "last" ||
            (rule.variant === "alternate" && puzzle.completed.length % 2 === 1);
          const symbol = puzzle.layout
            .filter((item) => !puzzle.completed.includes(item))
            .sort(
              (a, b) => (rule.priority.indexOf(a) - rule.priority.indexOf(b)) * (reverse ? -1 : 1),
            )[0]!;
          input = { kind, symbol };
        } else if (kind === "battery") {
          const puzzle = module.puzzle as ReturnType<typeof projectBatteryDefuser>,
            rule = manual.manual as ReturnType<typeof projectBatteryExpert>;
          const ordered = [...puzzle.units].sort((a, b) => {
            const diff = rule.priority.indexOf(a.color) - rule.priority.indexOf(b.color);
            return rule.variant === "reverse"
              ? -diff
              : rule.variant === "lights"
                ? b.lights - a.lights || diff
                : diff;
          });
          expect(rule.required).toBe(ordered.length + Number(rule.repeatFirst));
          const index =
            rule.repeatFirst && puzzle.history.length === ordered.length
              ? 0
              : puzzle.history.length;
          input = { kind, id: ordered[index]!.id };
        } else if (kind === "mixer") {
          const puzzle = module.puzzle as ReturnType<typeof projectMixerDefuser>,
            rule = manual.manual as ReturnType<typeof projectMixerExpert>;
          expect(Object.keys(rule).sort()).toEqual([
            "kind",
            "priority",
            "required",
            "rule",
            "units",
            "variant",
          ]);
          expect(manual.progress).toEqual({ solved: false });
          const vials = [...puzzle.vials].sort(
            (a, b) => rule.priority.indexOf(a.color) - rule.priority.indexOf(b.color),
          );
          if (rule.variant === "last") vials.reverse();
          if (rule.variant === "alternate") {
            const rest = [...vials];
            vials.length = 0;
            while (rest.length) {
              vials.push(rest.shift()!);
              if (rest.length) vials.push(rest.pop()!);
            }
          }
          input = {
            kind,
            draft: vials
              .slice(0, rule.required)
              .map((vial) => ({ vialId: vial.id, units: rule.units })),
          };
        } else
          input = {
            kind,
            direction: mazeMove(
              module.puzzle as ReturnType<typeof projectMazeDefuser>,
              manual.manual as ReturnType<typeof projectMazeExpert>,
            ),
          };
        lobby.action(defuser, {
          type: "bomb:module",
          payload: {
            actionId: `action-${serial++}`,
            bombId: team.bombId,
            moduleId: module.id,
            revision: module.revision,
            input,
          },
        });
        expect(view({ kind: "projector" }).teams[0]!.strikes).toBe(0);
      }
      const final = view({ kind: "projector" });
      expect(final.ended).toBe(true);
      expect(final.teams[0]).toMatchObject({
        phase: "finished",
        points: 200,
        summary: { attempts: 1, defused: 1 },
      });
      expect(commands).toBeLessThan(100);
    } finally {
      registry.delete(bombSquad.id);
    }
  },
);
