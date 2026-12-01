import { PlayerAvatar } from "@cangsplayground/ui";
import { useEffect, useRef } from "react";
import type { AvatarConfig } from "@cangsplayground/core";
import type { scoreBomb } from "../scoring";
import type { ModuleKind as Kind } from "./module-meta";
import { HudIcon } from "./icons";
import "./base.css";
import "./volunteer.css";
import "./result.css";
const icons = {
  wire: "wires",
  keypad: "keys",
  battery: "batt",
  maze: "maze",
  mixer: "mix",
} as const;
export function ResultPhase({
  outcome,
  reason,
  score,
  modules,
  remaining,
  strikes,
  maxStrikes,
  attempt,
  difficulty,
  points,
  rank,
  canNext,
  defuser,
  pending,
  onNext,
  onSummary,
}: {
  outcome: "defused" | "exploded" | "incomplete";
  reason: "time" | "strikes" | "defused" | "session";
  score: ReturnType<typeof scoreBomb>;
  modules: { number: number; kind: Kind; solved: boolean }[];
  remaining: number;
  strikes: number;
  maxStrikes: number;
  attempt: number;
  difficulty: string;
  points: number;
  rank: number;
  canNext: boolean;
  defuser?: { id: string; name: string; avatar?: AvatarConfig };
  pending: boolean;
  onNext: () => void;
  /** Final bomb only: opens the team summary locally (no server action) once the result was read. */
  onSummary?: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  const success = outcome === "defused";
  const solved = modules.filter((module) => module.solved).length;
  const seconds = Math.max(0, Math.ceil(remaining));
  return (
    <div className="bs-game">
      <div className="phase" style={{ gap: 14, paddingBottom: 6 }}>
        <div className={`res-hero ${success ? "ok" : "ex"}`}>
          <div
            className="emblem"
            style={{
              width: 76,
              height: 76,
              borderColor: "transparent",
              background: "rgba(0,0,0,.35)",
            }}
          >
            <HudIcon name={success ? "shield" : "burst"} />
          </div>
          <h2 ref={heading} tabIndex={-1}>
            {success ? "BOMB DEFUSED" : outcome === "incomplete" ? "BOMB INCOMPLETE" : "BOMB EXPLODED"}
          </h2>
          <span className="reason">
            <HudIcon name={reason === "time" || reason === "session" ? "glass" : reason === "strikes" ? "x" : "check"} />
            {reason === "session" ? "SESSION ENDED" : reason === "time"
              ? "TIME RAN OUT"
              : reason === "strikes"
                ? `STRIKE LIMIT ${maxStrikes}/${maxStrikes}`
                : "ALL MODULES SOLVED"}
          </span>
          <span className="pts">+{score.total} PTS</span>
          <span
            style={{ font: "700 11px var(--mono)", color: "var(--tx2)", letterSpacing: ".1em" }}
          >
            BOMB #{String(attempt).padStart(2, "0")} · {difficulty.toUpperCase()}
          </span>
        </div>
        <div className="res-bays" aria-label="Modules">
          {modules.map((module) => (
            <span
              className={`res-bay ${module.solved ? "d" : "x"}`}
              key={module.number}
              role="img"
              aria-label={`Module ${String(module.number).padStart(2, "0")} ${module.kind}: ${module.solved ? "solved" : "not solved"}`}
            >
              <HudIcon name={icons[module.kind]} />
              {String(module.number).padStart(2, "0")}
              <HudIcon name={module.solved ? "check" : "x"} />
            </span>
          ))}
        </div>
        <div className="res-stats">
          <div>
            <b>
              {solved}/{modules.length}
            </b>
            <small>SOLVED</small>
          </div>
          <div>
            <b>
              {String(Math.floor(seconds / 60)).padStart(2, "0")}:
              {String(seconds % 60).padStart(2, "0")}
            </b>
            <small>TIME LEFT</small>
          </div>
          <div>
            <b>
              {strikes}/{maxStrikes}
            </b>
            <small>STRIKES</small>
          </div>
        </div>
        <table className="ledger" aria-label="Score breakdown">
          <tbody>
            {(
              [
                ["Module points", score.modules],
                ["Completion bonus", score.completion],
                ["Time bonus", score.time],
                ["Strike penalty", -score.penalty],
              ] as const
            ).map(([label, value]) => (
              <tr key={label} className={value === 0 ? "zero" : value < 0 ? "neg" : ""}>
                <td>{label}</td>
                <td>{value < 0 ? `−${Math.abs(value)}` : `+${value}`}</td>
              </tr>
            ))}
            <tr className="tot">
              <td>BOMB SCORE</td>
              <td>{score.total}</td>
            </tr>
          </tbody>
        </table>
        {!success && outcome !== "incomplete" && solved > 0 && (
          <p className="sub" style={{ maxWidth: "none" }}>
            Solved modules keep their points.
          </p>
        )}
        <div className="sess">
          SESSION <b>{points}</b>
          <span className="rank" aria-label={`Provisional rank ${rank}`}>
            #{rank}*
          </span>
        </div>
      </div>
      <div className="foot">
        {onSummary ? (
          <button className="pbtn" onClick={onSummary}>
            TEAM SUMMARY <HudIcon name="chev" />
          </button>
        ) : canNext ? (
          <button className="pbtn" disabled={pending} onClick={onNext}>
            NEXT BOMB <HudIcon name="chev" />
          </button>
        ) : defuser ? (
          <div className="waitnote">
            <HudIcon name="glass" />
            WAITING FOR{" "}
            <span className="pid">
              <PlayerAvatar playerId={defuser.id} avatar={defuser.avatar} size={24} />
              {defuser.name.toUpperCase()}
            </span>{" "}
            TO CONTINUE
          </div>
        ) : null}
      </div>
    </div>
  );
}
