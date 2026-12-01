// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ResultTransition } from "../../../packages/games/bomb-squad/src/views/result-transition";

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});

async function mount(reason: "time" | "strikes" | "defused", reduced: boolean, onDone = vi.fn()) {
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  await act(async () =>
    root.render(
      <ResultTransition reason={reason} maxStrikes={3} reduced={reduced} onDone={onDone}>
        <p>bomb</p>
      </ResultTransition>,
    ),
  );
  const advance = (ms: number) => act(async () => void vi.advanceTimersByTime(ms));
  return { el, advance, onDone, unmount: () => act(async () => root.unmount()) };
}

it("keeps the stage classes below a .bs-game ancestor so the blast and scorch styles can match", async () => {
  const { el, advance, unmount } = await mount("time", false);
  expect(el.querySelector(".bs-game .fx-cause")).not.toBeNull();
  await advance(1150);
  expect(el.querySelector(".bs-game .bs-transition.fx-boom .fx-glow")).not.toBeNull();
  expect(el.querySelectorAll(".bs-game .fx-boom .fx-shard").length).toBe(16);
  await advance(1200);
  expect(
    el.querySelector(".bs-game .bs-transition.fx-scorch.fx-end .fx-stamp")?.textContent,
  ).toContain("EXPLODED");
  await unmount();
});

it("skips the blast for reduced motion and still ends with the stamp, then calls onDone", async () => {
  const { el, advance, onDone, unmount } = await mount("strikes", true);
  await advance(1300);
  expect(el.querySelector(".fx-glow")).toBeNull();
  expect(el.querySelector(".fx-shard")).toBeNull();
  expect(el.querySelector(".fx-stamp")?.textContent).toContain("STRIKE LIMIT");
  await advance(1600);
  expect(onDone).toHaveBeenCalledTimes(1);
  await unmount();
});

it("lets the Skip button end the scene at once", async () => {
  const { el, onDone, unmount } = await mount("defused", false);
  await act(async () => el.querySelector<HTMLButtonElement>(".fx-skip")!.click());
  expect(onDone).toHaveBeenCalledTimes(1);
  await unmount();
});
