import { PlayerAvatar } from "@cangsplayground/ui";
import type { AvatarConfig } from "@cangsplayground/core";
import { HudIcon } from "./icons";
import "./volunteer.css";

export interface RosterPlayer {
  id: string;
  name: string;
  avatar?: AvatarConfig;
}
/**
 * A team member in the volunteer and role-reveal rosters: lobby avatar with the name beneath.
 * The viewer sees "YOU" (their name stays available to screen readers), a raised hand marks a
 * volunteer, and `highlighted` outlines the candidate the random pick is currently on.
 */
export function RosterAvatar({
  player,
  viewerId,
  volunteer,
  highlighted = false,
}: {
  player: RosterPlayer;
  viewerId: string;
  volunteer: boolean;
  highlighted?: boolean;
}) {
  const isViewer = player.id === viewerId;
  return (
    <span
      className={`ava${volunteer ? " vol" : ""}${isViewer ? " me" : ""}${highlighted ? " hl" : ""}`}
    >
      <span className="face">
        <PlayerAvatar playerId={player.id} avatar={player.avatar} size={48} />
        {volunteer && (
          <span className="hand" aria-hidden="true">
            <HudIcon name="hand" />
          </span>
        )}
      </span>
      <b>
        {isViewer ? (
          <>
            YOU<span className="sr"> ({player.name})</span>
          </>
        ) : (
          player.name
        )}
      </b>
    </span>
  );
}
