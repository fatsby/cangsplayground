// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { VolunteerPhase } from "../../../packages/games/bomb-squad/src/views/volunteer";

it("renders the real roster identities and toggles volunteer intent once", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const onVolunteer = vi.fn();
  await act(async () =>
    root.render(
      <VolunteerPhase
        index={1}
        difficulty="easy"
        seconds={8}
        me="a"
        roster={[
          { id: "a", name: "Alex", avatar: { seed: "saved-a" } },
          { id: "b", name: "A long name", avatar: { seed: "saved-b" } },
        ]}
        volunteers={["b"]}
        onVolunteer={onVolunteer}
      />,
    ),
  );
  expect(container.textContent).toContain("NEXT DEFUSER?");
  expect(container.textContent).toContain("1 volunteer");
  expect(container.querySelector('[data-player-id="a"]')).toBeTruthy();
  expect(container.querySelector('[data-player-id="b"]')).toBeTruthy();
  await act(async () => container.querySelector<HTMLButtonElement>("button")!.click());
  expect(onVolunteer).toHaveBeenCalledWith(true);
  await act(async () => root.unmount());
  container.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
