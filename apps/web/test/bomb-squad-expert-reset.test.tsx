// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import {
  generateWire,
  projectWireExpert,
} from "../../../packages/games/bomb-squad/src/modules/wire";
import {
  ActiveExpert,
  type ExpertManual,
} from "../../../packages/games/bomb-squad/src/views/active-expert";

it("announces a replaced assigned manual and clears its local pencil marks", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const manual: ExpertManual = {
    id: "m",
    revision: 1,
    number: 1,
    kind: "wire",
    manual: projectWireExpert(generateWire("easy", () => 0.1)),
    progress: { solved: false },
  };
  const render = (revision: number) => (
    <ActiveExpert
      teamName="Alpha"
      attempt={1}
      difficulty="easy"
      seconds={300}
      duration={360}
      strikes={0}
      maxStrikes={3}
      solved={0}
      total={1}
      manuals={[{ ...manual, revision }]}
      onSettings={() => {}}
    />
  );
  await act(async () => root.render(render(1)));
  const node = el.querySelector<HTMLButtonElement>(".manual-row")!;
  await act(async () => node.click());
  expect(node.getAttribute("aria-pressed")).toBe("true");
  await act(async () => root.render(render(2)));
  expect(el.querySelector('[role="status"]')?.textContent).toContain("Manual 01 was replaced");
  expect(el.querySelector(".manual-row")?.getAttribute("aria-pressed")).toBe("false");
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
