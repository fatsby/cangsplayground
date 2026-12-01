// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import type { SessionViewProps } from "@cangsplayground/ui";
import { HostSessionPanel } from "../../../packages/games/bomb-squad/src/views/host";
import { validateConfig } from "../../../packages/games/bomb-squad/src/config";
import {
  startSession,
  settleSession,
  inspectModule,
} from "../../../packages/games/bomb-squad/src/session";
import { projectSession } from "../../../packages/games/bomb-squad/src/session-view";

it("opens a team drawer and sends authorized Inspect for the selected actual instance", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const hostAct = vi.fn().mockResolvedValue(true);
  const state = settleSession(
    startSession(validateConfig({}).data!, [{ id: "g", roster: ["a", "b", "c"] }], 0),
    15000,
    () => 0,
  );
  const lobby = {
    groups: [{ id: "g", name: "Alpha", playerIds: ["a", "b", "c"] }],
    players: ["a", "b", "c"].map((id) => ({ id, name: id, connected: true })),
  };
  const props = {
    lobby,
    session: { shared: projectSession(state, { kind: "host" }) },
    hostAct,
    serverNow: () => 15000,
  } as unknown as SessionViewProps;
  await act(async () => root.render(<HostSessionPanel {...props} />));
  expect(el.textContent).toContain("Mission Control");
  await act(async () =>
    [...el.querySelectorAll("button")].find((button) => button.textContent === "Manage")!.click(),
  );
  await act(async () => el.querySelector<HTMLButtonElement>("[data-inspect]")!.click());
  expect(hostAct).toHaveBeenCalledWith({
    type: "bomb:inspect",
    payload: { teamId: "g", moduleId: state.teams[0]!.bomb!.modules[0]!.id },
  });
  const inspected = inspectModule(state, "g", state.teams[0]!.bomb!.modules[0]!.id);
  await act(async () =>
    root.render(
      <HostSessionPanel
        {...props}
        session={{ ...props.session, shared: projectSession(inspected, { kind: "host" }) }}
      />,
    ),
  );
  expect(el.textContent).toContain("PRIVATE · HOST ONLY");
  expect(el.textContent).not.toContain('"kind":');
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
it("sends an audited Force Next action for a completed non-final bomb", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const hostAct = vi.fn().mockResolvedValue(true);
  const state = settleSession(
    startSession(validateConfig({}).data!, [{ id: "g", roster: ["a", "b", "c"] }], 0),
    375000,
    () => 0,
  );
  const lobby = {
    groups: [{ id: "g", name: "Alpha", playerIds: ["a", "b", "c"] }],
    players: ["a", "b", "c"].map((id) => ({ id, name: id, connected: true })),
  };
  const props = {
    lobby,
    session: { shared: projectSession(state, { kind: "host" }) },
    hostAct,
    serverNow: () => 375000,
  } as unknown as SessionViewProps;
  await act(async () => root.render(<HostSessionPanel {...props} />));
  await act(async () =>
    [...el.querySelectorAll("button")].find((button) => button.textContent === "Manage")!.click(),
  );
  await act(async () =>
    [...el.querySelectorAll("button")]
      .find((button) => button.textContent === "Force next bomb")!
      .click(),
  );
  expect(hostAct).toHaveBeenCalledWith(
    expect.objectContaining({
      type: "bomb:force-next",
      payload: expect.objectContaining({ teamId: "g", attempt: 1, actionId: expect.any(String) }),
    }),
  );
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
