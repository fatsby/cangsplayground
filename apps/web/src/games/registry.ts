import freeTalkViews from "@cangsplayground/game-free-talk/views";
import bombSquadViews from "@cangsplayground/game-bomb-squad/views";
import guessTheCharacterViews from "@cangsplayground/game-guess-the-character/views";
import murderMysteryViews from "@cangsplayground/game-murder-mystery/views";
import secretWordViews from "@cangsplayground/game-secret-word/views";
import sharkTankViews from "@cangsplayground/game-shark-tank/views";
import type { GameViews } from "@cangsplayground/ui";
import werewolfViews from "@cangsplayground/game-werewolf/views";
import whosTheSpyViews from "@cangsplayground/game-whos-the-spy/views";
export const gameViews: Record<string, GameViews> = {
  "bomb-squad": bombSquadViews,
  "free-talk": freeTalkViews,
  "guess-the-character": guessTheCharacterViews,
  "murder-mystery": murderMysteryViews,
  "secret-word": secretWordViews,
  "shark-tank": sharkTankViews,
  werewolf: werewolfViews,
  "whos-the-spy": whosTheSpyViews,
};
