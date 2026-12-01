// @vitest-environment happy-dom
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { BombHud } from "../../../packages/games/bomb-squad/src/views/hud";

it("shows accessible timer and gauges while changing severity without changing the digit layout", () => {
  const props = {
    team: "ALPHA",
    index: 2,
    difficulty: "medium" as const,
    duration: 400,
    strikes: 1,
    maxStrikes: 3,
    bays: [{ done: true }, { done: false }],
  };
  const render = (seconds: number) => {
    const el = document.createElement("div");
    el.innerHTML = renderToStaticMarkup(
      <BombHud {...props} seconds={seconds} onSettings={() => {}} />,
    );
    return el;
  };
  expect(render(300).querySelector(".hud")?.classList.contains("t-ok")).toBe(true);
  expect(render(100).querySelector(".hud")?.classList.contains("t-red")).toBe(true);
  const critical = render(10);
  expect(critical.querySelector(".hud")?.classList.contains("t-crit")).toBe(true);
  expect(critical.querySelectorAll(".seg")).toHaveLength(30);
  expect(critical.querySelector('[aria-label="Strikes 1 of 3"]')).toBeTruthy();
  expect(critical.querySelector('[aria-label="Solved 1 of 2 modules"]')).toBeTruthy();
  expect(
    renderToStaticMarkup(<BombHud {...props} seconds={100} pending onSettings={() => {}} />),
  ).toContain("VALIDATING");
});
