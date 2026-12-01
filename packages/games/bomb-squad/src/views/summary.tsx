import { PlayerAvatar } from "@cangsplayground/ui";
import { useEffect, useRef } from "react";
import type { LobbyView } from "@cangsplayground/core";
import { HudIcon } from "./icons";
import "./summary.css";

export function TeamSummary({
  name,
  rank,
  final,
  points,
  history,
  contributions,
  players,
}: {
  name: string;
  rank: number;
  final: boolean;
  points: number;
  history: {
    attempt: number;
    difficulty: string;
    outcome: "defused" | "exploded" | "incomplete";
    points: number;
    solved: number;
  }[];
  contributions: { id: string; defuser: number; expert: number }[];
  players: LobbyView["players"];
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [final]);
  return (
    <div className="phase">
      <span className="chip">
        <HudIcon name="trophy" />
        {final ? "SESSION FINISHED" : "TEAM FINISHED"}
      </span>
      <h2 ref={heading} tabIndex={-1}>
        {name.toUpperCase()}
      </h2>
      <div className="sess" style={{ fontSize: 15 }}>
        TOTAL <b style={{ fontSize: 30, color: "var(--accent)" }}>{points}</b>
        <span className="rank">
          #{rank}
          {final ? "" : "*"}
        </span>
      </div>
      <span style={{ font: "700 11px var(--mono)", color: "var(--tx2)", letterSpacing: ".1em" }}>
        {final ? "FINAL RANK" : "PROVISIONAL RANK · OTHER TEAMS STILL PLAYING"}
      </span>
      <div className="res-stats">
        <div>
          <b>{history.length}</b>
          <small>BOMBS</small>
        </div>
        <div>
          <b>{history.filter((item) => item.outcome === "defused").length}</b>
          <small>DEFUSED</small>
        </div>
        <div>
          <b>{history.reduce((sum, item) => sum + item.solved, 0)}</b>
          <small>MODULES</small>
        </div>
      </div>
      <div className="history" aria-label="Mission history">
        {history.map((item) => (
          <span className={`hbomb ${item.outcome === "defused" ? "d" : "x"}`} key={item.attempt}>
            <span className="b">
              <HudIcon name={item.outcome === "defused" ? "shield" : "burst"} />
            </span>
            <b>#{String(item.attempt).padStart(2, "0")}</b>
            {item.difficulty.toUpperCase()}
            <b style={{ color: "var(--accent)" }}>+{item.points}</b>
          </span>
        ))}
      </div>
      <div className="contrib" aria-label="Contributions">
        <div
          style={{ background: "none", color: "var(--tx2)", fontSize: 11, letterSpacing: ".1em" }}
        >
          <span>PLAYER</span>
          <span>
            <HudIcon name="bomb" />
            DEF
          </span>
          <span>
            <HudIcon name="book" />
            EXP
          </span>
        </div>
        {contributions.map((item) => {
          const player = players.find((p) => p.id === item.id);
          return (
            <div key={item.id}>
              <b className="pid">
                <PlayerAvatar playerId={item.id} avatar={player?.avatar} size={26} />
                {player?.name ?? item.id}
              </b>
              <span>×{item.defuser}</span>
              <span>×{item.expert}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
