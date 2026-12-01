import type { PlayerSummary } from "@cangsplayground/core";
import { HudIcon } from "./icons";
import { MemberChip } from "./member-chip";

/** One line of the Attention list: an icon, text and a severity label. */
export interface HostAlert {
  key: string;
  level: "hi" | "md" | "in";
  icon: "wifioff" | "glass" | "pause" | "users";
  text: string;
  /** Player named inside the text, drawn with the avatar after it. */
  player?: PlayerSummary;
  /** Text that follows the player, such as `offline`. */
  after?: string;
}
const LEVEL_TEXT = { hi: "HIGH", md: "MED", in: "INFO" } as const;

/** Things that need the Host's eye now, most important first; renders an empty list when quiet. */
export function AttentionPanel({ alerts }: { alerts: HostAlert[] }) {
  return (
    <div className="panel">
      <h2>
        <HudIcon name="flag" />
        Attention
      </h2>
      <div className="alert-g">
        {alerts.map((alert) => (
          <div className={`alert-i ${alert.level}`} key={alert.key}>
            <HudIcon name={alert.icon} />
            <span>
              {alert.text}
              {alert.player && (
                <>
                  {" "}
                  <MemberChip player={alert.player} size={18} />
                  {alert.after && ` ${alert.after}`}
                </>
              )}
            </span>
            <span className="lvl">{LEVEL_TEXT[alert.level]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Players who joined after the teams were formed. Auto and Assign are shown disabled because the
 * server has no action to place a waiting player yet.
 */
export function WaitingPanel({ players, onAuto, onAssign }: { players: PlayerSummary[]; onAuto?: (id: string) => void; onAssign?: (id: string) => void }) {
  return (
    <div className="panel">
      <h2>
        <HudIcon name="users" />
        Waiting queue
      </h2>
      {players.map((player) => (
        <div className="queue" key={player.id}>
          <MemberChip player={player} />
          <span className="acts">
            <button className="hb" disabled={!onAuto} onClick={() => onAuto?.(player.id)}>
              Auto
            </button>
            <button className="hb" disabled={!onAssign} onClick={() => onAssign?.(player.id)}>
              Assign…
            </button>
          </span>
        </div>
      ))}
    </div>
  );
}
