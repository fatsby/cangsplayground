import { PlayerAvatar } from "@cangsplayground/ui";
import type { AvatarConfig } from "@cangsplayground/core";
import { HudIcon } from "./icons";
import "./base.css";
import "./volunteer.css";
import "./phases.css";
type Kind = "wire" | "keypad" | "battery" | "maze" | "mixer";
const info = {
  wire: ["WIRES", "wires"],
  keypad: ["KEYS", "keys"],
  battery: ["BATT", "batt"],
  maze: ["MAZE", "maze"],
  mixer: ["MIX", "mix"],
} as const;
function Ring({ seconds }: { seconds: number }) {
  const left = Math.max(0, Math.min(5, Math.ceil(seconds))),
    length = 2 * Math.PI * 64;
  return (
    <div className="ring" role="timer" aria-label={`Bomb starts in: ${left} seconds`}>
      <svg viewBox="0 0 150 150" aria-hidden="true">
        <circle className="trk" cx="75" cy="75" r="64" />
        <circle
          className="val"
          cx="75"
          cy="75"
          r="64"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - left / 5)}
        />
      </svg>
      <span className="rn" aria-hidden="true">
        {left}
      </span>
      <span className="rl" aria-hidden="true">
        SEC
      </span>
    </div>
  );
}
export function WaitingPhase({ connected = true }: { connected?: boolean }) {
  return (
    <div className="bs-game">
      <div className="phase">
        <div className="emblem">
          <HudIcon name="glass" />
        </div>
        <h2>WAITING TO JOIN</h2>
        <p className="sub">You'll enter at the next safe break.</p>
        <div className="chips">
          <span className="chip">
            <HudIcon name="wifi" />
            {connected ? "CONNECTED" : "RECONNECTING"}
          </span>
        </div>
        <details className="phrases">
          <summary>
            <HudIcon name="help" />
            WHEN CAN I JOIN?
          </summary>
          <p>
            Teams accept newcomers between bombs, during the volunteer call. No exact time can be
            promised.
          </p>
        </details>
      </div>
    </div>
  );
}
export function InsufficientPhase({ count, minimum }: { count: number; minimum: number }) {
  return (
    <div className="bs-game">
      <div className="phase">
        <div className="emblem">
          <HudIcon name="users" />
        </div>
        <h2>WAITING FOR PLAYERS</h2>
        <div className="headcount" role="img" aria-label={`${count} of minimum ${minimum} players`}>
          {Array.from({ length: minimum }, (_, i) => (
            <i key={i} className={i < count ? "f" : ""} />
          ))}
        </div>
        <p className="sub">
          <b style={{ color: "var(--tx)" }}>
            {count} / {minimum}
          </b>{" "}
          minimum. The host can add a player or let you continue.
        </p>
      </div>
    </div>
  );
}
export function RoleReveal({
  role,
  defuser,
  assignments,
  moduleCount,
  difficulty,
  duration,
  maxStrikes,
  seconds,
}: {
  role: "defuser" | "expert";
  defuser: { id: string; name: string; avatar?: AvatarConfig };
  assignments: { id: string; kind: Kind; number: number }[];
  moduleCount: number;
  difficulty: string;
  duration: number;
  maxStrikes: number;
  seconds: number;
}) {
  const minutes = String(Math.floor(duration / 60)).padStart(2, "0"),
    remainder = String(duration % 60).padStart(2, "0");
  return (
    <div className="bs-game">
      <div className="phase">
        <span className="chip">
          <HudIcon name="bomb" />
          DEFUSER:{" "}
          <b className="pid">
            <PlayerAvatar playerId={defuser.id} avatar={defuser.avatar} size={22} />
            {defuser.name.toUpperCase()}
          </b>
        </span>
        <div className={`rolecard${role === "expert" ? " exp" : ""}`}>
          <span className="big">
            <HudIcon name={role === "defuser" ? "bomb" : "book"} />
          </span>
          <span className="rname">{role.toUpperCase()}</span>
          <span style={{ color: role === "defuser" ? "var(--tx2)" : "var(--ink2)" }}>
            {role === "defuser"
              ? "You hold the bomb. Describe it out loud."
              : `You hold the manuals. Guide ${defuser.name}.`}
          </span>
          <div className="chips">
            {role === "defuser" ? (
              <>
                <span className="chip">{moduleCount} MODULES</span>
                <span className="chip">{difficulty.toUpperCase()}</span>
                <span className="chip">
                  <HudIcon name="glass" />
                  {minutes}:{remainder}
                </span>
                <span className="chip">
                  <HudIcon name="x" />
                  {maxStrikes} STRIKES
                </span>
              </>
            ) : (
              assignments.map((module) => (
                <span
                  className="chip"
                  key={module.id}
                  style={{ background: "#fff", color: "var(--ink)", borderColor: "#CBD5E1" }}
                >
                  <HudIcon name={info[module.kind][1]} />
                  {String(module.number).padStart(2, "0")} {info[module.kind][0]}
                </span>
              ))
            )}
          </div>
        </div>
        <Ring seconds={seconds} />
        <p className="sub">Starts automatically.</p>
      </div>
    </div>
  );
}
