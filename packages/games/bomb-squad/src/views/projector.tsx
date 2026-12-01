import { PlayerAvatar } from "@cangsplayground/ui";
import type { AvatarConfig } from "@cangsplayground/core";
import "./base.css";
import "./projector.css";
import { HudIcon } from "./icons";
import { clockText, ModulePips, phaseIcon, phaseLabel, StrikeLamps, TeamRing } from "./team-status";

/** Large Projector ring of a team; thin wrapper that fixes the variant. */
function Ring({ team }: { team: ProjectorTeam }) {
  return (
    <TeamRing
      name={team.name}
      phase={team.phase}
      seconds={team.seconds}
      duration={team.duration}
      attempt={team.attempt}
      difficulty={team.difficulty}
      variant="pring"
    />
  );
}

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
                SESSION <b>{clockText(elapsed)}</b>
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
              SESSION <b>{clockText(elapsed)}</b>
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
                    <ModulePips solved={team.solved} total={team.total} className="ppip" />
                    <StrikeLamps
                      strikes={team.strikes}
                      maxStrikes={team.maxStrikes}
                      className="plamp"
                    />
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
                      <ModulePips solved={team.solved} total={team.total} className="ppip" />
                      <span>
                        {team.solved}/{team.total}
                      </span>
                    </div>
                    <div className="r">
                      <StrikeLamps
                        strikes={team.strikes}
                        maxStrikes={team.maxStrikes}
                        className="plamp"
                      />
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
