import type { PlayerSummary } from "@cangsplayground/core";
import { HudIcon } from "./icons";
import { MemberChip } from "./member-chip";
import { ModulePips, PhaseChip, StrikeLamps, TeamRing } from "./team-status";

/** What one Mission Control team card shows; every value comes from the Host projection and lobby. */
export interface HostTeamCardData {
  id: string;
  name: string;
  rank: number;
  /** Phase as the Host sees it (see `displayPhase`). */
  phase: string;
  /** Whole seconds left on the bomb timer; 0 unless the bomb is live. */
  remaining: number;
  duration: number;
  attempt: number;
  difficulty: string;
  solved: number;
  total: number;
  strikes: number;
  maxStrikes: number;
  points: number;
  defuserId?: string | undefined;
  members: PlayerSummary[];
}

/**
 * One team of Mission Control: name and rank, phase chip, timer ring, module and strike counters,
 * member chips and the per-team controls. A team with an offline member gets the amber alert edge.
 * Pause is always disabled because the server has no pause action yet; Manage opens the drawer.
 */
export function HostTeamCard({ team, onManage, onPause, individuallyPaused = false }: { team: HostTeamCardData; onManage: () => void; onPause?: () => void; individuallyPaused?: boolean }) {
  const hasOffline = team.members.some((member) => !member.connected);
  return (
    <article className={`tcard${hasOffline ? " alert" : ""}`} aria-label={`Team ${team.name}`}>
      <div className="tc-h">
        <b>{team.name}</b>
        <span className="rank">#{team.rank}*</span>
        <PhaseChip phase={team.phase} />
      </div>
      <div className="tc-body">
        <TeamRing
          name={team.name}
          phase={team.phase}
          seconds={team.remaining}
          duration={team.duration}
          attempt={team.attempt}
          difficulty={team.difficulty}
          variant="mring"
        />
        <div className="tc-stats">
          <div className="row">
            BOMB #{String(team.attempt).padStart(2, "0")} · {team.difficulty.toUpperCase()}
          </div>
          <div className="row">
            <ModulePips solved={team.solved} total={team.total} className="hpips" /> {team.solved}/
            {team.total}
          </div>
          <div className="row">
            <StrikeLamps strikes={team.strikes} maxStrikes={team.maxStrikes} className="hlamps" />{" "}
            {team.strikes}/{team.maxStrikes} · <b>{team.points}</b> pts
          </div>
        </div>
      </div>
      <div className="members">
        {team.members.map((member) => (
          <MemberChip
            key={member.id}
            player={member}
            note={`${member.id === team.defuserId ? " · D" : ""}${member.connected ? "" : " · OFFLINE"}`}
          />
        ))}
      </div>
      <div className="tc-acts">
        <button className="hb" disabled={!onPause} onClick={onPause}>
          <HudIcon name="pause" />
          {individuallyPaused ? "Resume" : "Pause"}
        </button>
        <button className="hb" onClick={onManage}>
          Manage
        </button>
      </div>
    </article>
  );
}
