// @vitest-environment happy-dom
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { RoleReveal, WaitingPhase } from "../../../packages/games/bomb-squad/src/views/phases";

it("shows assigned labels and lobby identity during reveal without manual content", () => {
  const markup = renderToStaticMarkup(
    <RoleReveal
      role="expert"
      defuser={{ id: "p1", name: "Ada", avatar: { seed: "ada" } }}
      assignments={[{ id: "m1", kind: "maze", number: 3 }]}
      moduleCount={3}
      difficulty="easy"
      duration={360}
      maxStrikes={3}
      seconds={4}
      viewerId="p2"
      candidates={[{ id: "p1", name: "Ada" }]}
      volunteers={["p1"]}
      reduced={false}
    />,
  );
  expect(markup).toContain("EXPERT");
  expect(markup).toContain("MAZE");
  expect(markup).toContain('data-player-id="p1"');
  expect(markup).not.toContain("walls");
  expect(markup).not.toContain("priority");
});
it("shows the queue message without invented reservations", () => {
  const markup = renderToStaticMarkup(<WaitingPhase />);
  expect(markup).toContain("WAITING TO JOIN");
  expect(markup).not.toContain("RESERVED");
});
