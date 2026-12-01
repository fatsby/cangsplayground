// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { MixerWorkspace } from "../../../packages/games/bomb-squad/src/views/modules/mixer";

it("reorders a draft using a touch drag from the layer grip", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el),
    change = vi.fn();
  const state = {
    vials: [
      { id: "A", color: "red" as const, inventory: 100 },
      { id: "B", color: "blue" as const, inventory: 100 },
    ],
    solved: false,
  };
  const draft = [
    { vialId: "A", units: 10 },
    { vialId: "B", units: 20 },
  ];
  await act(async () =>
    root.render(
      <MixerWorkspace
        state={state}
        draft={draft}
        onDraftChange={change}
        onSubmit={() => {}}
        reducedMotion
      />,
    ),
  );
  const grip = el.querySelector<HTMLElement>(".ladder .grip")!;
  const rows = [...el.querySelectorAll<HTMLElement>(".ladder li")];
  rows.forEach((row, index) => {
    vi.spyOn(row, "getBoundingClientRect").mockReturnValue({
      top: index * 40,
      height: 40,
    } as DOMRect);
  });
  await act(async () => {
    grip.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        pointerId: 1,
        pointerType: "touch",
        clientY: 20,
      }),
    );
    grip.dispatchEvent(
      new PointerEvent("pointermove", {
        bubbles: true,
        pointerId: 1,
        pointerType: "touch",
        clientY: 90,
      }),
    );
    grip.dispatchEvent(
      new PointerEvent("pointerup", {
        bubbles: true,
        pointerId: 1,
        pointerType: "touch",
        clientY: 90,
      }),
    );
  });
  expect(change).toHaveBeenCalledWith([draft[1], draft[0]]);
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});

it("repeats a held dose control without exceeding available inventory or duplicating the release click", async () => {
  vi.useFakeTimers();
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const state = { vials: [{ id: "A", color: "red" as const, inventory: 40 }], solved: false };
  await act(async () =>
    root.render(
      <MixerWorkspace
        state={state}
        draft={[]}
        onDraftChange={() => {}}
        onSubmit={() => {}}
        reducedMotion
      />,
    ),
  );
  await act(async () => el.querySelector<HTMLButtonElement>('[aria-label^="Vial A"]')!.click());
  const plus = el.querySelector<HTMLButtonElement>('[aria-label="More, plus 10 units"]')!;
  await act(async () => {
    plus.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    vi.advanceTimersByTime(1200);
    plus.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    plus.click();
  });
  expect(el.textContent).toContain("POUR 40u OF A");
  await act(async () => root.unmount());
  el.remove();
  vi.useRealTimers();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});

it("pours a selected dose into a visible ordered layer without submitting", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const change = vi.fn();
  const submit = vi.fn();
  const state = {
    vials: [
      { id: "A", color: "red" as const, inventory: 100 },
      { id: "B", color: "blue" as const, inventory: 100 },
    ],
    solved: false,
  };
  await act(async () =>
    root.render(
      <MixerWorkspace
        state={state}
        draft={[]}
        onDraftChange={change}
        onSubmit={submit}
        reducedMotion
      />,
    ),
  );
  await act(async () => el.querySelector<HTMLButtonElement>('[aria-label^="Vial A"]')!.click());
  await act(async () =>
    el
      .querySelector<HTMLButtonElement>('[aria-label^="Vial A"]')!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })),
  );
  expect(el.textContent).toContain("POUR 20u OF A");
  await act(async () =>
    el
      .querySelector<HTMLButtonElement>('[aria-label^="Vial A"]')!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })),
  );
  await act(async () =>
    [...el.querySelectorAll("button")]
      .find((button) => button.textContent?.includes("POUR 10u OF A"))!
      .click(),
  );
  expect(change).toHaveBeenCalledWith([{ vialId: "A", units: 10 }]);
  expect(submit).not.toHaveBeenCalled();
  await act(async () =>
    root.render(
      <MixerWorkspace
        state={state}
        draft={[{ vialId: "A", units: 10 }]}
        onDraftChange={change}
        onSubmit={submit}
        reducedMotion
      />,
    ),
  );
  expect(el.querySelector(".layer")).toBeTruthy();
  await act(async () =>
    [...el.querySelectorAll("button")]
      .find((button) => button.textContent?.includes("SUBMIT"))!
      .click(),
  );
  expect(submit).toHaveBeenCalledWith([{ vialId: "A", units: 10 }]);
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
it("shows a pouring stream and commits the draft after the 380ms animation", async () => {
  vi.useFakeTimers();
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const change = vi.fn();
  const state = { vials: [{ id: "A", color: "red" as const, inventory: 100 }], solved: false };
  await act(async () =>
    root.render(
      <MixerWorkspace state={state} draft={[]} onDraftChange={change} onSubmit={() => {}} />,
    ),
  );
  await act(async () => el.querySelector<HTMLButtonElement>('[aria-label^="Vial A"]')!.click());
  await act(async () =>
    [...el.querySelectorAll("button")]
      .find((button) => button.textContent?.includes("POUR 10u"))!
      .click(),
  );
  expect(el.querySelector(".stream")).toBeTruthy();
  expect(change).not.toHaveBeenCalled();
  await act(async () => vi.advanceTimersByTime(380));
  expect(change).toHaveBeenCalledTimes(1);
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
  vi.useRealTimers();
});
