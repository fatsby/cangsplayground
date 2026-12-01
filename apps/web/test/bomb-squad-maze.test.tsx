// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { MazeWorkspace } from "../../../packages/games/bomb-squad/src/views/modules/maze";

it("disables outward directions and sends neither click nor keyboard move at the grid edge", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const move = vi.fn();
  await act(async () =>
    root.render(
      <MazeWorkspace
        state={{
          width: 4,
          height: 4,
          position: { x: 0, y: 0 },
          goal: { x: 3, y: 3 },
          trail: [{ x: 0, y: 0 }],
          blockedEdges: ["0,0:1,0"],
          forbiddenCells: [],
          solved: false,
        }}
        onMove={move}
      />,
    ),
  );
  const up = container.querySelector<HTMLButtonElement>('[aria-label="Move up"]')!;
  const left = container.querySelector<HTMLButtonElement>('[aria-label="Move left"]')!;
  expect(up.disabled).toBe(true);
  expect(left.disabled).toBe(true);
  expect(container.querySelector(".maze")?.getAttribute("aria-label")).toContain(
    "Blocked edge A1 to B1",
  );
  expect(container.querySelector<HTMLButtonElement>('[aria-label="Move right"]')?.disabled).toBe(
    false,
  );
  await act(async () => {
    up.click();
    container
      .querySelector<HTMLElement>(".maze")!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
  });
  expect(move).not.toHaveBeenCalled();
  await act(async () => {
    container.querySelector<HTMLButtonElement>('[aria-label="Move right"]')!.click();
  });
  expect(move).toHaveBeenCalledOnce();
  expect(move).toHaveBeenCalledWith("right");
  await act(async () =>
    root.render(
      <MazeWorkspace
        state={{
          width: 4,
          height: 4,
          position: { x: 3, y: 3 },
          goal: { x: 0, y: 0 },
          trail: [{ x: 3, y: 3 }],
          blockedEdges: [],
          forbiddenCells: [],
          solved: false,
        }}
        onMove={move}
      />,
    ),
  );
  expect(container.querySelector<HTMLButtonElement>('[aria-label="Move down"]')?.disabled).toBe(
    true,
  );
  expect(container.querySelector<HTMLButtonElement>('[aria-label="Move right"]')?.disabled).toBe(
    true,
  );
  await act(async () => {
    container
      .querySelector<HTMLElement>(".maze")!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    container
      .querySelector<HTMLElement>(".maze")!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  });
  expect(move).toHaveBeenCalledOnce();
  await act(async () => root.unmount());
  container.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
