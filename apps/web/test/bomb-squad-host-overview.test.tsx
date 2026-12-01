// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import type { SessionViewProps } from "@cangsplayground/ui";
import { HostSessionPanel } from "../../../packages/games/bomb-squad/src/views/host";
import { validateConfig } from "../../../packages/games/bomb-squad/src/config";
import { settleSession, startSession } from "../../../packages/games/bomb-squad/src/session";
import { projectSession } from "../../../packages/games/bomb-squad/src/session-view";

const ROSTER = ["a", "b", "c"];

async function renderHost(offlineId: string | null) {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const state = settleSession(
    startSession(validateConfig({}).data!, [{ id: "g", roster: ROSTER }], 0),
    15000,
    () => 0,
  );
  const props = {
    lobby: {
      groups: [{ id: "g", name: "Alpha", playerIds: ROSTER }],
      players: ROSTER.map((id) => ({ id, name: id, connected: id !== offlineId })),
    },
    session: { shared: projectSession(state, { kind: "host" }) },
    serverNow: () => 15000,
  } as unknown as SessionViewProps;
  await act(async () => root.render(<HostSessionPanel {...props} />));
  return {
    el,
    done: async () => {
      await act(async () => root.unmount());
      el.remove();
      Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
    },
  };
}

it("shows the team card with phase, counters and the defused total, and keeps unsupported controls disabled", async () => {
  const { el, done } = await renderHost(null);
  const card = el.querySelector('[aria-label="Team Alpha"]')!;
  expect(card.textContent).toContain("DEFUSING");
  expect(card.querySelector('[aria-label^="Solved 0 of"]')).not.toBeNull();
  expect(card.querySelector('[aria-label^="Strikes 0 of"]')).not.toBeNull();
  expect(el.textContent).toContain("Bombs defused");
  const disabled = (label: string) =>
    [...el.querySelectorAll("button")].find((button) => button.textContent === label)!.disabled;
  expect(disabled("Pause all")).toBe(true);
  expect(disabled("End session")).toBe(true);
  expect(disabled("Pause")).toBe(true);
  expect(el.querySelector(".tcard.alert")).toBeNull();
  await done();
});

it("raises an Attention line and marks the card when a member is offline", async () => {
  const { el, done } = await renderHost("b");
  expect(el.querySelector(".tcard.alert")).not.toBeNull();
  const alert = el.querySelector(".alert-i")!;
  expect(alert.textContent).toContain("ALPHA · Expert");
  expect(alert.textContent).toContain("offline");
  expect(alert.textContent).toContain("MED");
  await done();
});
