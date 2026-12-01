// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { RoleReveal } from "../../../packages/games/bomb-squad/src/views/phases";

const players = [
  { id: "a", name: "Ada" },
  { id: "b", name: "Bo" },
  { id: "c", name: "Cy" },
];
const base = {
  role: "expert" as const,
  defuser: players[0]!,
  assignments: [],
  moduleCount: 3,
  difficulty: "easy",
  duration: 360,
  maxStrikes: 3,
  viewerId: "b",
  candidates: players.slice(0, 2),
  volunteers: ["a", "c"],
};
let root: ReturnType<typeof createRoot>;
let el: HTMLElement;
beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  el = document.createElement("div");
  document.body.append(el);
  root = createRoot(el);
});
afterEach(async () => {
  await act(async () => root.unmount());
  el.remove();
  vi.useRealTimers();
});

it("cycles a highlight through the candidates for about a second, then shows the chosen Defuser", async () => {
  await act(async () => root.render(<RoleReveal {...base} seconds={5} reduced={false} />));
  expect(el.textContent).toContain("PICKING");
  expect(el.querySelectorAll(".ava").length).toBe(2);
  expect(el.querySelectorAll(".ava.hl").length).toBe(1);
  await act(async () => vi.advanceTimersByTime(1300));
  expect(el.textContent).not.toContain("PICKING");
  expect(el.textContent).toContain("DEFUSER:");
});
it("skips the animation for reduced motion, a single candidate or a late arrival", async () => {
  await act(async () => root.render(<RoleReveal {...base} seconds={5} reduced />));
  expect(el.textContent).toContain("DEFUSER:");
  await act(async () =>
    root.render(
      <RoleReveal key="one" {...base} candidates={[players[0]!]} seconds={5} reduced={false} />,
    ),
  );
  expect(el.textContent).toContain("DEFUSER:");
  await act(async () =>
    root.render(<RoleReveal key="late" {...base} seconds={3} reduced={false} />),
  );
  expect(el.textContent).toContain("DEFUSER:");
});
