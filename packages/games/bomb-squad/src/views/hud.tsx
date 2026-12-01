import type { CSSProperties } from "react";
import "./hud.css";
import "./base.css";
import { HudIcon } from "./icons";

const segments = {
  a: "4,1 18,1 15.5,4 6.5,4",
  b: "19,2 19,19 16,17 16,5",
  c: "19,21 19,38 16,35 16,23",
  d: "4,39 18,39 15.5,36 6.5,36",
  e: "3,21 3,38 6,35 6,23",
  f: "3,2 3,19 6,17 6,5",
  g: "4.5,20 7,18 15,18 17.5,20 15,22 7,22",
};
const digits = [
  "abcdef",
  "bc",
  "abged",
  "abgcd",
  "fgbc",
  "afgcd",
  "afgedc",
  "abc",
  "abcdefg",
  "abcdfg",
];
export interface HudProps {
  team: string;
  index: number;
  difficulty: "easy" | "medium" | "hard";
  seconds: number;
  duration: number;
  strikes: number;
  maxStrikes: number;
  bays: { done: boolean; progress?: number }[];
  paused?: "team" | "global";
  pending?: boolean;
  connection?: "connecting" | "online" | "reconnecting";
  onRetry?: () => void;
  onSettings: () => void;
  onBack?: () => void;
  backLabel?: string;
  expert?: boolean;
}
export function BombHud(props: HudProps) {
  const seconds = Math.max(0, Math.ceil(props.seconds));
  const fraction = Math.max(0, Math.min(1, seconds / props.duration));
  const cls = props.paused
    ? "t-paused"
    : seconds <= 0
      ? "t-out"
      : seconds <= 10
        ? "t-crit"
        : fraction <= 0.25
          ? "t-red"
          : fraction <= 0.5
            ? "t-amber"
            : "t-ok";
  const tag: Record<string, string> = {
    "t-paused": "PAUSED",
    "t-out": "TIME UP",
    "t-crit": "CRITICAL",
    "t-red": "LOW",
  };
  const text = `${String(Math.floor(seconds / 60))
    .padStart(2, "0")
    .slice(-2)}${String(seconds % 60).padStart(2, "0")}`;
  const solved = props.bays.filter((bay) => bay.done).length;
  return (
    <div className="bs-game">
      <div className={`hud ${cls}`}>
        <div className="hud-top">
          {props.onBack ? (
            <button
              className="hbtn"
              onClick={props.onBack}
              aria-label={props.backLabel ?? "Back to bomb overview"}
            >
              <HudIcon name="back" />
            </button>
          ) : (
            <span
              className="hbtn"
              aria-hidden="true"
              style={{ background: "none", borderColor: "transparent" }}
            >
              <HudIcon name={props.expert ? "book" : "bomb"} />
            </span>
          )}
          <div className="hud-id">
            <span>{props.team}</span>
            <b>#{String(props.index).padStart(2, "0")}</b>
            <span className={`diff ${props.difficulty}`}>{props.difficulty.toUpperCase()}</span>
            {props.expert && <span>· MANUAL</span>}
          </div>
          <button
            className="hbtn"
            onClick={props.onSettings}
            aria-label="Settings"
            aria-haspopup="dialog"
          >
            <HudIcon name="gear" />
          </button>
        </div>
        <div className="hud-main">
          <div className="led" role="timer" aria-label="Bomb time remaining">
            <span className="led-tag" hidden={!tag[cls]}>
              {tag[cls]}
            </span>
            <svg viewBox="0 0 108 40" aria-hidden="true">
              {text.split("").map((digit, i) => (
                <g key={i} transform={`translate(${i * 25 + (i >= 2 ? 10 : 0)} 0)`}>
                  {Object.entries(segments).map(([name, points]) => (
                    <polygon
                      key={name}
                      className={`seg${digits[Number(digit)]!.includes(name) ? " on" : ""}`}
                      points={points}
                    />
                  ))}
                </g>
              ))}
              <rect className="seg on" x="53" y="11" width="4" height="4" />
              <rect className="seg on" x="53" y="25" width="4" height="4" />
            </svg>
            <span className="sr">
              {Math.floor(seconds / 60)} minutes {seconds % 60} seconds
              {props.paused ? ", paused" : ""}
            </span>
          </div>
          <div className="gauges">
            <div
              className="gauge"
              role="img"
              aria-label={`Strikes ${props.strikes} of ${props.maxStrikes}`}
            >
              <span className="lamps">
                {Array.from({ length: props.maxStrikes }, (_, i) => (
                  <span key={i} className={`lamp${i < props.strikes ? " used" : ""}`}>
                    {i < props.strikes && (
                      <svg viewBox="0 0 24 24">
                        <path d="M7 7l10 10M17 7L7 17" />
                      </svg>
                    )}
                  </span>
                ))}
              </span>
              <b>
                {props.strikes}/{props.maxStrikes}
              </b>
            </div>
            <div
              className="gauge"
              role="img"
              aria-label={`Solved ${solved} of ${props.bays.length} modules`}
            >
              <span className="bays">
                {props.bays.map((bay, i) => (
                  <span
                    key={i}
                    className={`bay-pip${bay.done ? " done" : bay.progress ? " prog" : ""}`}
                    style={{ "--p": `${Math.round((bay.progress ?? 0) * 100)}%` } as CSSProperties}
                  >
                    {bay.done && (
                      <svg viewBox="0 0 24 24">
                        <path d="M5 12.5l4.5 4.5L19.5 7" />
                      </svg>
                    )}
                  </span>
                ))}
              </span>
              <b>
                {solved}/{props.bays.length}
              </b>
            </div>
          </div>
        </div>
        <div className="fuse" aria-hidden="true">
          <div className="fuse-track" />
          <div className="fuse-burnt" style={{ width: `${100 - fraction * 100}%` }} />
          <div className="fuse-left" style={{ width: `${fraction * 100}%` }} />
          <div className="spark" style={{ left: `${fraction * 100}%` }} />
          <div className="fuse-cap" />
        </div>
        {props.paused && (
          <div className="hud-banner paused" role="status">
            {props.paused === "global" ? "HOST PAUSED THE SESSION" : "HOST PAUSED YOUR TEAM"} ·
            TIMER FROZEN
          </div>
        )}
        {!props.paused && props.connection && props.connection !== "online" && (
          <div className="hud-banner off" role="status">
            <HudIcon name="wifi" />
            <span className="dots">RECONNECTING</span>
            <button onClick={props.onRetry}>RETRY</button>
          </div>
        )}
        {props.pending && (
          <div className="hud-pending" role="status">
            <span className="dots">VALIDATING</span>
          </div>
        )}
      </div>
    </div>
  );
}
