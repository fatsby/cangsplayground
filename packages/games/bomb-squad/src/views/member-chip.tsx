import { PlayerAvatar } from "@cangsplayground/ui";
import type { PlayerSummary } from "@cangsplayground/core";

/**
 * Pill with a player's avatar, a presence dot and name for the Host's team cards. An offline player
 * is greyed and shown in red with the optional `note` (for example the role) after the name.
 */
export function MemberChip({
  player,
  note = "",
  size = 24,
}: {
  player: PlayerSummary;
  note?: string;
  size?: number;
}) {
  return (
    <span className={`mem${player.connected ? "" : " off"}`}>
      <span className="pav-wrap">
        <PlayerAvatar playerId={player.id} avatar={player.avatar} size={size} />
        <i aria-hidden="true" />
      </span>
      <span className="pname">
        {player.name}
        {note}
      </span>
    </span>
  );
}
