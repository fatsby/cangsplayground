// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import {
  ActiveDefuser,
  type DefuserModule,
} from "../../../packages/games/bomb-squad/src/views/active-defuser";

it("does not carry a draft wire selection into another module of the same type", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const modules: DefuserModule[] = [1, 2].map((number) => ({
    id: `m${number}`,
    revision: 1,
    kind: "wire",
    number,
    progress: { solved: false, completed: 0, total: 2 },
    puzzle: {
      strips: [
        { id: "1", color: "red", cut: false },
        { id: "2", color: "blue", cut: false },
      ],
      required: 2,
      solved: false,
    },
  }));
  await act(async () =>
    root.render(
      <ActiveDefuser
        teamName="Alpha"
        attempt={1}
        difficulty="easy"
        seconds={300}
        duration={360}
        strikes={0}
        maxStrikes={3}
        modules={modules}
        pending={false}
        reducedMotion
        onSettings={() => {}}
        onAction={() => {}}
      />,
    ),
  );
  await act(async () =>
    el.querySelector<HTMLButtonElement>('[aria-label^="Module 01, Wire Cutting,"]')!.click(),
  );
  await act(async () =>
    el.querySelector<HTMLButtonElement>('[aria-label="Strip 01, RED"]')!.click(),
  );
  expect(el.textContent).toContain("CUT WIRE #01");
  await act(async () =>
    el.querySelector<HTMLButtonElement>('nav [aria-label^="Module 02, Wire Cutting,"]')!.click(),
  );
  expect(el.textContent).toContain("SELECT A STRIP");
  expect(el.querySelector('[aria-label*="selected"]')).toBeNull();
  await act(async () =>
    el.querySelector<HTMLButtonElement>('nav [aria-label^="Module 01, Wire Cutting,"]')!.click(),
  );
  expect(el.querySelector('[aria-label="Strip 01, RED, selected"]')).toBeTruthy();
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
