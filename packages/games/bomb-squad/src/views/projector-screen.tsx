import { useEffect, useState } from "react";
import type { SessionViewProps } from "@cangsplayground/ui";
import type { projectSession } from "../session-view";
import { ProjectorWall, type ProjectorTeam } from "./projector";

export function ProjectorScreen({ lobby, session, serverNow }: SessionViewProps) {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(serverNow()), 250);
    return () => window.clearInterval(timer);
  }, [serverNow]);
  const view = session.shared as ReturnType<typeof projectSession> | null;
  if (!view) return null;
  const teams: ProjectorTeam[] = view.teams.map((team) => {
    const group = lobby.groups.find((item) => item.id === team.id);
    const defuser = lobby.players.find((player) => player.id === team.defuser);
    return {
      id: team.id,
      name: group?.name ?? team.id,
      rank: team.rank,
      phase: team.phase === "result" && team.outcome ? team.outcome : team.phase,
      seconds:
        team.deadline !== null && team.phase === "active"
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
      elapsed={Math.max(0, Math.floor((now - view.startedAt) / 1000))}
      final={view.ended}
      aggregate={view.aggregate}
    />
  );
}
