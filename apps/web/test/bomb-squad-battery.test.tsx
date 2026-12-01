// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { BatteryWorkspace } from "../../../packages/games/bomb-squad/src/views/modules/battery";

it("sends one toggle for a tap, cancels a short drag and commits a completed drag", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const toggle = vi.fn();
  await act(async () =>
    root.render(
      <BatteryWorkspace
        state={{
          units: [{ id: "A", color: "red", active: false, lights: 2 }],
          history: [],
          required: 2,
          solved: false,
        }}
        onToggle={toggle}
      />,
    ),
  );
  const button = el.querySelector<HTMLButtonElement>('[role="switch"]')!;
  await act(async () => button.click());
  expect(toggle).toHaveBeenCalledTimes(1);
  await act(async () => {
    button.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, clientX: 0, pointerId: 1 }),
    );
    button.dispatchEvent(
      new PointerEvent("pointerup", { bubbles: true, clientX: 10, pointerId: 1 }),
    );
  });
  expect(toggle).toHaveBeenCalledTimes(1);
  await act(async () => {
    button.dispatchEvent(
      new PointerEvent("pointerdown", { bubbles: true, clientX: 0, pointerId: 2 }),
    );
    button.dispatchEvent(
      new PointerEvent("pointerup", { bubbles: true, clientX: 40, pointerId: 2 }),
    );
  });
  expect(toggle).toHaveBeenCalledTimes(2);
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
