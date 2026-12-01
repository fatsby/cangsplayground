// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { HostConfigForm } from "../../../packages/games/bomb-squad/src/views/config";
import { configSchema } from "../../../packages/games/bomb-squad/src/config";

it("exposes agreed defaults and saves a changed module pool", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const save = vi.fn().mockResolvedValue(true);
  await act(async () =>
    root.render(<HostConfigForm config={configSchema.parse({})} onSave={save} />),
  );
  expect(el.textContent).toContain("Module pool");
  expect(el.textContent).toContain("Advanced settings");
  const maze = el.querySelector<HTMLInputElement>('input[value="maze"]')!;
  expect(maze.checked).toBe(true);
  await act(async () => maze.click());
  await act(async () =>
    el
      .querySelector<HTMLFormElement>("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })),
  );
  expect(save).toHaveBeenCalledWith(
    expect.objectContaining({
      minTeamSize: 3,
      maxTeamSize: 5,
      modulePool: ["wire", "keypad", "battery", "mixer"],
    }),
  );
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
