// @vitest-environment happy-dom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { WireWorkspace } from "../../../packages/games/bomb-squad/src/views/modules/wire";

it("selects without a command and sends a cut only on explicit confirmation", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const cut = vi.fn();
  await act(async () =>
    root.render(
      <WireWorkspace
        state={{
          strips: [
            { id: "1", color: "red", cut: false },
            { id: "2", color: "blue", cut: true },
          ],
          required: 2,
          solved: false,
        }}
        revision={1}
        onCut={cut}
      />,
    ),
  );
  const button = container.querySelector<HTMLButtonElement>('[aria-label="Strip 01, RED"]')!;
  await act(async () => button.click());
  expect(cut).not.toHaveBeenCalled();
  expect(button.getAttribute("aria-pressed")).toBe("true");
  await act(async () =>
    [...container.querySelectorAll("button")]
      .find((item) => item.textContent?.includes("CUT WIRE"))!
      .click(),
  );
  expect(cut).toHaveBeenCalledOnce();
  expect(cut).toHaveBeenCalledWith("1");
  expect(
    container.querySelector<HTMLButtonElement>('[aria-label="Strip 02, BLUE, cut"]')?.disabled,
  ).toBe(true);
  await act(async () =>
    root.render(
      <WireWorkspace
        revision={2}
        state={{ strips: [{ id: "1", color: "red", cut: false }], required: 1, solved: false }}
        onCut={cut}
      />,
    ),
  );
  expect(container.querySelector<HTMLButtonElement>(".pbtn")?.disabled).toBe(true);
  await act(async () => root.unmount());
  container.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
