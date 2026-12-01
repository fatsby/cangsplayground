// @vitest-environment happy-dom
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ProjectorScreen } from "../../../packages/games/bomb-squad/src/views/projector-screen";
import { validateConfig } from "../../../packages/games/bomb-squad/src/config";
import { startSession, settleSession } from "../../../packages/games/bomb-squad/src/session";
import { projectSession } from "../../../packages/games/bomb-squad/src/session-view";
import type { SessionViewProps } from "@cangsplayground/ui";

it("renders server-projected team status and the saved lobby avatar", () => {
  const config = validateConfig({}).data!;
  const state = settleSession(
    startSession(config, [{ id: "g", roster: ["a", "b", "c"] }], 0),
    15000,
    () => 0,
  );
  const shared = projectSession(state, { kind: "projector" });
  const props = {
    session: { shared },
    lobby: {
      groups: [{ id: "g", name: "Team Alpha" }],
      players: [{ id: "a", name: "Ada", avatar: { seed: "ada" } }],
    },
    serverNow: () => 15000,
  } as unknown as SessionViewProps;
  const html = renderToStaticMarkup(<ProjectorScreen {...props} />);
  expect(html).toContain("Team Alpha");
  expect(html).toContain("Ada");
  expect(html).toContain('data-player-id="a"');
  expect(html).toContain("06:00");
  expect(html).not.toContain("manual");
});
