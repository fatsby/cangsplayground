import { PlayerAvatar } from "@cangsplayground/ui";
import type { AvatarConfig } from "@cangsplayground/core";
import "./volunteer.css";
import "./base.css";
import { HudIcon } from "./icons";
type Player = { id: string; name: string; avatar?: AvatarConfig };
export function VolunteerPhase({
  index,
  difficulty,
  seconds,
  me,
  roster,
  volunteers,
  onVolunteer,
  pending = false,
}: {
  index: number;
  difficulty: "easy" | "medium" | "hard";
  seconds: number;
  me: string;
  roster: Player[];
  volunteers: string[];
  onVolunteer: (willing: boolean) => void;
  pending?: boolean;
}) {
  const left = Math.max(0, Math.min(10, Math.ceil(seconds)));
  const circumference = 2 * Math.PI * 64;
  const selected = volunteers.includes(me);
  return (
    <div className="bs-game">
      <div className="phase">
        <div className="chips">
          <span className="chip">BOMB #{String(index).padStart(2, "0")}</span>
          <span className="chip">{difficulty.toUpperCase()}</span>
        </div>
        <h2>NEXT DEFUSER?</h2>
        <div className="ring" role="timer" aria-label={`Volunteer time left: ${left} seconds`}>
          <svg viewBox="0 0 150 150" aria-hidden="true">
            <circle className="trk" cx="75" cy="75" r="64" />
            <circle
              className="val"
              cx="75"
              cy="75"
              r="64"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - left / 10)}
            />
          </svg>
          <span className="rn" aria-hidden="true">
            {left}
          </span>
          <span className="rl" aria-hidden="true">
            SEC
          </span>
        </div>
        <div className="roster" aria-label="Team roster">
          {roster.map((player) => (
            <span
              key={player.id}
              className={`ava${volunteers.includes(player.id) ? " vol" : ""}${player.id === me ? " me" : ""}`}
            >
              <span className="face">
                <PlayerAvatar playerId={player.id} avatar={player.avatar} size={48} />
                {volunteers.includes(player.id) && (
                  <span className="hand" aria-hidden="true">
                    <HudIcon name="hand" />
                  </span>
                )}
              </span>
              <b>
                {player.id === me ? (
                  <>
                    YOU<span className="sr"> ({player.name})</span>
                  </>
                ) : (
                  player.name
                )}
              </b>
            </span>
          ))}
        </div>
        <p className="sub" aria-live="polite">
          <HudIcon name="hand" /> <b style={{ color: "var(--tx)" }}>{volunteers.length}</b>{" "}
          volunteer
          {volunteers.length === 1 ? "" : "s"} ·{" "}
          {volunteers.length ? "random pick among them" : "random pick among everyone"}
        </p>
        <button
          className="pbtn"
          disabled={pending || left === 0}
          aria-pressed={selected}
          style={
            selected ? { background: "#3A3F49", color: "var(--tx)", boxShadow: "none" } : undefined
          }
          onClick={() => onVolunteer(!selected)}
        >
          <HudIcon name="hand" />
          {selected ? "WITHDRAW" : "I'LL BE THE DEFUSER"}
        </button>
      </div>
    </div>
  );
}
