// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import {
  SettingsSheet,
  defaultPreferences,
  loadPreferences,
  savePreferences,
} from "../../../packages/games/bomb-squad/src/views/settings";

it("uses the exact approved timer label and emits individual preference changes", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const update = vi.fn();
  await act(async () =>
    root.render(<SettingsSheet value={defaultPreferences} onChange={update} onClose={() => {}} />),
  );
  expect(container.textContent).toContain("Timer audio (last 10 s)");
  const timer = [...container.querySelectorAll<HTMLButtonElement>('[role="switch"]')].find(
    (button) => button.getAttribute("aria-label") === "Timer audio (last 10 s)",
  )!;
  expect(timer.getAttribute("aria-checked")).toBe("false");
  await act(async () => timer.click());
  expect(update).toHaveBeenCalledWith({ ...defaultPreferences, timerAudio: true });
  await act(async () => root.unmount());
  container.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
it("persists personal preferences and safely handles malformed saved data", () => {
  localStorage.clear();
  expect(loadPreferences(localStorage)).toEqual(defaultPreferences);
  savePreferences(localStorage, { ...defaultPreferences, timerAudio: true, volume: 30 });
  expect(loadPreferences(localStorage)).toEqual({
    ...defaultPreferences,
    timerAudio: true,
    volume: 30,
  });
  localStorage.setItem("bomb-squad-preferences", "{bad");
  expect(loadPreferences(localStorage)).toEqual(defaultPreferences);
});

it("moves focus into settings, traps keyboard focus and restores it on close", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const opener = document.createElement("button");
  document.body.append(opener);
  opener.focus();
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const close = vi.fn();
  await act(async () =>
    root.render(<SettingsSheet value={defaultPreferences} onChange={() => {}} onClose={close} />),
  );
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Close settings");
  const event = new KeyboardEvent("keydown", {
    key: "Tab",
    shiftKey: true,
    bubbles: true,
    cancelable: true,
  });
  document.activeElement!.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  expect(document.activeElement?.getAttribute("type")).toBe("range");
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  expect(close).toHaveBeenCalledOnce();
  await act(async () => root.unmount());
  expect(document.activeElement).toBe(opener);
  container.remove();
  opener.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
