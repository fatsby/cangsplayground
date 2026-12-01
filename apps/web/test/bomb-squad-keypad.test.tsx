// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { KeypadWorkspace } from "../../../packages/games/bomb-squad/src/views/modules/keypad";

it("sends one direct key press and keeps completed identities disabled after shuffle", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const press = vi.fn();
  await act(async () =>
    root.render(
      <KeypadWorkspace
        state={{ layout: ["star", "moon"], completed: [], solved: false }}
        onPress={press}
      />,
    ),
  );
  await act(async () =>
    container.querySelector<HTMLButtonElement>('[aria-label="star key"]')!.click(),
  );
  expect(press).toHaveBeenCalledOnce();
  expect(press).toHaveBeenCalledWith("star");
  await act(async () =>
    root.render(
      <KeypadWorkspace
        reducedMotion
        state={{ layout: ["moon", "star"], completed: ["star"], solved: false }}
        onPress={press}
      />,
    ),
  );
  expect(
    container.querySelector<HTMLButtonElement>('[aria-label="star key, done"]')?.disabled,
  ).toBe(true);
  expect(container.querySelector('[aria-label="Input 1: star"]')).toBeTruthy();
  await act(async () => root.unmount());
  container.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
