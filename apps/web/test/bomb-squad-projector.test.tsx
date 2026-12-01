// @vitest-environment happy-dom
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import {
  ProjectorWall,
  type ProjectorTeam,
} from "../../../packages/games/bomb-squad/src/views/projector";

it.each([
  [1, "n1"],
  [2, "n2"],
  [4, "n4"],
  [6, "n6"],
  [7, "pj-board"],
] as const)("selects the %s-team projector layout", (count, layout) => {
  const teams: ProjectorTeam[] = Array.from({ length: count }, (_, i) => ({
    id: `t${i}`,
    name: `Team ${i}`,
    rank: count - i,
    phase: "active",
    seconds: 200,
    duration: 360,
    attempt: 1,
    difficulty: "easy",
    solved: 1,
    total: 3,
    strikes: 0,
    maxStrikes: 3,
    points: 25,
    defuser: { id: `p${i}`, name: `Player ${i}` },
  }));
  const el = document.createElement("div");
  el.innerHTML = renderToStaticMarkup(<ProjectorWall teams={teams} elapsed={20} />);
  expect(el.querySelector(`.${layout}`)).toBeTruthy();
  expect(el.textContent).toContain("LIVE OPS");
  expect(el.textContent).toContain("DEFUSING");
  if (count < 7)
    expect([...el.querySelectorAll(".tp-h b")].map((node) => node.textContent)).toEqual(
      teams.map((team) => team.name),
    );
  expect(el.innerHTML).not.toContain("manual");
});
it("shows official tied ranks without inventing a unique winner in final results", () => {
  const teams: ProjectorTeam[] = ["Alpha", "Bravo"].map((name, index) => ({
    id: String(index),
    name,
    rank: 1,
    phase: "finished",
    seconds: 0,
    duration: 360,
    attempt: 1,
    difficulty: "easy",
    solved: 3,
    total: 3,
    strikes: 0,
    maxStrikes: 3,
    points: 200,
  }));
  const el = document.createElement("div");
  el.innerHTML = renderToStaticMarkup(
    <ProjectorWall
      teams={teams}
      elapsed={20}
      final
      aggregate={{ defused: 2, modules: 6, players: 6 }}
    />,
  );
  expect(el.textContent).toContain("FINAL RESULTS");
  expect(el.textContent).toContain("Alpha");
  expect(el.textContent).toContain("Bravo");
  expect([...el.querySelectorAll(".pod .blk")].map((node) => node.textContent)).toEqual(["1", "1"]);
});
