import type { GameViews } from "@cangsplayground/ui";
import { PlayerSessionScreen } from "./player-screen";
import { ProjectorScreen } from "./projector-screen";
import { HostSessionPanel } from "./host";
import { HostConfigForm } from "./config";

const views: GameViews = {
  allowUngroupedPlayerScreen: true,
  fullBleedPlayerScreen: true,
  inlinePlayerConnection: true,
  fullBleedProjectorScreen: true,
  PlayerScreen: () => null,
  PlayerSessionScreen,
  ProjectorScreen,
  HostSessionPanel,
  HostConfigForm,
};
export default views;
