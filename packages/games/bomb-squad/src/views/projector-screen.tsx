import { useEffect, useRef, useState } from "react";
import type { SessionViewProps } from "@cangsplayground/ui";
import type { projectSession } from "../session-view";
import { ProjectorWall, type ProjectorTeam } from "./projector";
import { displayPhase } from "./team-status";

export function ProjectorScreen({ lobby, session, serverNow }: SessionViewProps) {
  const [now, setNow] = useState(serverNow);
  const [events, setEvents] = useState<string[]>([]);
  const previous = useRef<Map<string, { phase: string; attempt: number }> | null>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(serverNow()), 250);
    return () => window.clearInterval(timer);
  }, [serverNow]);
  const view = session.shared as ReturnType<typeof projectSession> | null;
  useEffect(() => {
    if (!view) {
      previous.current = null;
      return;
    }
    const next = new Map(
      view.teams.map((team) => [team.id, { phase: team.phase, attempt: team.attempt }]),
    );
    if (previous.current && !view.ended) {
      const arrivals = view.teams.flatMap((team) => {
        const before = previous.current!.get(team.id);
        if (
          !before ||
          before.phase !== "active" ||
          before.attempt !== team.attempt ||
          !team.outcome
        )
          return [];
        const name = lobby.groups.find((group) => group.id === team.id)?.name ?? team.id;
        return [
          `${name.toUpperCase()} · BOMB #${String(team.attempt).padStart(2, "0")} ${team.outcome.toUpperCase()}${team.outcome === "defused" ? ` · +${team.lastScore ?? 0} PTS` : ""}`,
        ];
      });
      if (arrivals.length) setEvents((queue) => [...queue, ...arrivals].slice(0, 3));
    }
    previous.current = next;
  }, [view, lobby.groups]);
  useEffect(() => {
    if (!events.length) return;
    const timer = window.setTimeout(() => setEvents((queue) => queue.slice(1)), 3000);
    return () => window.clearTimeout(timer);
  }, [events]);
  if (!view) return null;
  const teams: ProjectorTeam[] = view.teams.map((team) => {
    const group = lobby.groups.find((item) => item.id === team.id);
    const defuser = lobby.players.find((player) => player.id === team.defuser);
    return {
      id: team.id,
      name: group?.name ?? team.id,
      rank: team.rank,
      phase:
        team.pausedRemaining !== null || view.globalPaused
          ? "paused"
          : team.phase === "result" && team.outcome
            ? team.outcome
            : team.phase,
      seconds:
        team.pausedRemaining !== null
          ? Math.ceil(team.pausedRemaining / 1000)
          : team.globalRemaining !== null ? Math.ceil(team.globalRemaining / 1000) : team.deadline !== null && team.phase === "active"
            ? Math.max(0, Math.ceil((team.deadline - now) / 1000))
            : 0,
      duration: team.duration,
      attempt: team.attempt,
      difficulty: team.difficulty,
      solved: team.solved,
      total: team.total,
      strikes: team.strikes,
      maxStrikes: team.maxStrikes,
      points: team.points,
      ...(defuser
        ? { defuser: { id: defuser.id, name: defuser.name, avatar: defuser.avatar } }
        : {}),
    };
  });
  return (
    <ProjectorWall
      teams={teams}
      elapsed={Math.max(0, Math.floor(((view.globalPausedAt ?? now) - view.startedAt) / 1000))}
      final={view.ended}
      aggregate={view.aggregate}
      banner={events[0]}
    />
  );
}
