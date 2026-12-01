import { PlayerAvatar } from "@cangsplayground/ui";
import type { AvatarConfig } from "@cangsplayground/core";
import "./base.css";
import "./projector.css";
import { HudIcon } from "./icons";

export interface ProjectorTeam {
  id: string;
  name: string;
  rank: number;
  phase: string;
  seconds: number;
  duration: number;
  attempt: number;
  difficulty: string;
  solved: number;
  total: number;
  strikes: number;
  maxStrikes: number;
  points: number;
  defuser?: { id: string; name: string; avatar?: AvatarConfig };
}
const clock = (seconds: number) =>
  `${String(Math.floor(Math.max(0, seconds) / 60)).padStart(2, "0")}:${String(Math.max(0, Math.floor(seconds)) % 60).padStart(2, "0")}`;
const phaseLabel = (phase: string) =>
  (
    ({
      active: "DEFUSING",
      volunteer: "PICKING DEFUSER",
      reveal: "PICKING DEFUSER",
      defused: "DEFUSED",
      exploded: "EXPLODED",
      paused: "PAUSED",
      waiting: "WAITING",
    }) as Record<string, string>
  )[phase] ?? phase.toUpperCase();
const phaseIcon = (phase: string) =>
  phase === "active"
    ? "bomb"
    : phase === "volunteer" || phase === "reveal"
      ? "hand"
      : phase === "defused"
        ? "shield"
        : phase === "exploded"
          ? "burst"
          : phase === "paused"
            ? "pause"
            : "glass";
function Ring({ team }: { team: ProjectorTeam }) {
  const live = team.phase === "active" || team.phase === "paused";
  const fraction = Math.max(0, Math.min(1, team.seconds / team.duration));
  const circumference = 2 * Math.PI * 54;
  return (
    <div
      className={`pring ${live && fraction <= 0.25 ? "red" : live && fraction <= 0.5 ? "amber" : ""}`}
      role="img"
      aria-label={`${team.name} ${live ? `time left ${clock(team.seconds)}` : team.phase}`}
    >
      <svg viewBox="0 0 124 124" aria-hidden="true">
        <circle className="trk" cx="62" cy="62" r="54" />
        <circle
          className="val"
          cx="62"
          cy="62"
          r="54"
          strokeDasharray={circumference}
          strokeDashoffset={live ? circumference * (1 - fraction) : circumference}
        />
      </svg>
      <b aria-hidden="true">
        {live ? clock(team.seconds) : <HudIcon name={phaseIcon(team.phase)} />}
      </b>
      <small aria-hidden="true">
        {live ? `#${String(team.attempt).padStart(2, "0")} ${team.difficulty.toUpperCase()}` : ""}
      </small>
    </div>
  );
}
function Pips({ team }: { team: ProjectorTeam }) {
  return (
    <span className="ppip" role="img" aria-label={`Solved ${team.solved} of ${team.total}`}>
      {Array.from({ length: team.total }, (_, i) => (
        <i key={i} className={i < team.solved ? "d" : ""} />
      ))}
    </span>
  );
}
function Lamps({ team }: { team: ProjectorTeam }) {
  return (
    <span className="plamp" role="img" aria-label={`Strikes ${team.strikes} of ${team.maxStrikes}`}>
      {Array.from({ length: team.maxStrikes }, (_, i) => (
        <i key={i} className={i < team.strikes ? "u" : ""} />
      ))}
    </span>
  );
}
export function ProjectorWall({
  teams,
  elapsed,
  banner,
  final = false,
  aggregate,
}: {
  teams: ProjectorTeam[];
  elapsed: number;
  banner?: string;
  final?: boolean;
  aggregate?: { defused: number; modules: number; players: number };
}) {
  if (final) {
    const ordered = [...teams].sort((a, b) => a.rank - b.rank);
    const top = ordered.slice(0, 3);
    return (
      <div className="bs-game">
        <div className="proj-wrap">
          <div className="proj" role="region" aria-label="Projector: final leaderboard">
            <div className="pj-h">
              <span>BOMB SQUAD</span>
              <span className="acc">FINAL RESULTS</span>
              <span className="el">
                SESSION <b>{clock(elapsed)}</b>
              </span>
            </div>
            <div style={{ display: "grid", alignContent: "center", gap: "2cqw" }}>
              <div className="podium">
                {[1, 0, 2]
                  .filter((i) => top[i])
                  .map((i) => {
                    const team = top[i]!;
                    return (
                      <div key={team.id} className={`pod p${Math.min(team.rank, 3)}`}>
                        <b>{team.name}</b>
                        <span>{team.points} PTS</span>
                        <div className="blk">{team.rank}</div>
                      </div>
                    );
                  })}
              </div>
              <div className="final-list">
                {ordered.slice(3).map((team) => (
                  <span key={team.id}>
                    #{team.rank} {team.name} · {team.points}
                  </span>
                ))}
              </div>
            </div>
            <div className="pj-foot">
              {aggregate &&
                `${aggregate.defused} BOMBS DEFUSED · ${aggregate.modules} MODULES SOLVED · ${aggregate.players} PLAYERS`}
            </div>
          </div>
        </div>
      </div>
    );
  }
  const count = teams.length,
    board = count >= 7,
    grid = count === 1 ? "n1" : count === 2 ? "n2" : count <= 4 ? "n4" : "n6";
  return (
    <div className="bs-game">
      <div className="proj-wrap">
        <div className="proj" role="region" aria-label="Projector: live operations">
          <div className="pj-h">
            <span>BOMB SQUAD</span>
            <span className="acc">LIVE OPS</span>
            <span className="el">
              SESSION <b>{clock(elapsed)}</b>
            </span>
          </div>
          {board ? (
            <div className="pj-board">
              <div className="pj-row hdr">
                <span>RANK</span>
                <span>TEAM</span>
                <span>TIME</span>
                <span>MODULES</span>
                <span>STRIKES</span>
                <span>PHASE</span>
                <span>SCORE</span>
              </div>
              {[...teams]
                .sort((a, b) => a.rank - b.rank)
                .map((team) => (
                  <div key={team.id} className="pj-row">
                    <span className="rank">#{team.rank}</span>
                    <b>{team.name}</b>
                    <Ring team={team} />
                    <Pips team={team} />
                    <Lamps team={team} />
                    <span>{phaseLabel(team.phase)}</span>
                    <span className="tp-score">{team.points}</span>
                  </div>
                ))}
            </div>
          ) : (
            <div className={`pj-grid ${grid}`}>
              {teams.map((team) => (
                <div
                  className={`tp ${team.phase === "exploded" ? "ex" : team.phase === "defused" ? "ok" : ""}`}
                  key={team.id}
                >
                  <div className="tp-h">
                    <b>{team.name}</b>
                    <span className="rank">#{team.rank}*</span>
                    <span className="ph">
                      <HudIcon name={phaseIcon(team.phase)} />
                      {phaseLabel(team.phase)}
                    </span>
                  </div>
                  <Ring team={team} />
                  <div className="tp-st">
                    <div className="r">
                      <Pips team={team} />
                      <span>
                        {team.solved}/{team.total}
                      </span>
                    </div>
                    <div className="r">
                      <Lamps team={team} />
                      <span>
                        {team.strikes}/{team.maxStrikes}
                      </span>
                    </div>
                    <div className="tp-def">
                      <HudIcon name="bomb" />{" "}
                      {team.defuser && (
                        <span className="pid">
                          <PlayerAvatar
                            playerId={team.defuser.id}
                            avatar={team.defuser.avatar}
                            size={26}
                          />
                          <span>{team.defuser.name}</span>
                        </span>
                      )}
                    </div>
                    <div className="tp-score">
                      {team.points}
                      <small> PTS</small>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="pj-foot">
            {banner ? (
              <div className={`announce${banner.includes("EXPLODED") ? " ex" : ""}`} role="status">
                <HudIcon name={banner.includes("EXPLODED") ? "burst" : "shield"} />
                {banner}
              </div>
            ) : (
              <span>* RANKS PROVISIONAL UNTIL SESSION ENDS · NO PUZZLE CONTENT</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
