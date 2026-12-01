import { expect, it } from "vitest";
import { gameViews } from "../src/games/registry";
it("registers all Bomb Squad session views through the existing game registry", () => {
  expect(gameViews["bomb-squad"]).toMatchObject({
    PlayerSessionScreen: expect.any(Function),
    HostSessionPanel: expect.any(Function),
    HostConfigForm: expect.any(Function),
    ProjectorScreen: expect.any(Function),
  });
});
