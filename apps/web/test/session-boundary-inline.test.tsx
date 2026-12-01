// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { SessionBoundary } from "../src/components/session";
import { useLobbyStore } from "../src/store";

it("keeps an opted-in live game visible during a prolonged disconnect without changing the default boundary", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const initial = useLobbyStore.getState();
  useLobbyStore.setState({
    connection: "reconnecting",
    disconnectedAt: Date.now() - 31000,
    terminal: null,
  });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const render = (inlineConnection: boolean) => (
    <SessionBoundary code="ABCDEF" inlineConnection={inlineConnection}>
      <span>LIVE GAME</span>
    </SessionBoundary>
  );
  await act(async () => root.render(render(true)));
  expect(el.textContent).toContain("LIVE GAME");
  await act(async () => root.render(render(false)));
  expect(el.textContent).toContain("We cannot connect right now");
  expect(el.textContent).not.toContain("LIVE GAME");
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
  useLobbyStore.setState(initial);
});
