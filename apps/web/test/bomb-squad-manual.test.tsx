// @vitest-environment happy-dom
import { renderToStaticMarkup } from "react-dom/server";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { ManualReader } from "../../../packages/games/bomb-squad/src/views/manual";

it("renders an assigned maze wall map without position or goal", () => {
  const markup = renderToStaticMarkup(
    <ManualReader
      number={3}
      kind="maze"
      revision={1}
      manual={{ width: 4, height: 4, walls: ["0,0:1,0"] }}
      progress={{ solved: false, moves: 2 }}
    />,
  );
  expect(markup).toContain("WALL MAP");
  expect(markup).toContain("02 VALID MOVES");
  expect(markup).toContain("USEFUL PHRASES");
  expect(markup).not.toContain("You are at");
  expect(markup).not.toContain("exit at");
});

it("renders the wire decision tree in manual priority order with private mark controls", () => {
  const markup = renderToStaticMarkup(
    <ManualReader
      number={1}
      kind="wire"
      revision={1}
      manual={{
        priority: ["red", "blue"],
        rule: "Cut the lowest-priority remaining color each time; if colors match, choose the bottommost strip.",
      }}
      progress={{ solved: false, completed: 0, total: 2 }}
    />,
  );
  expect(markup).toContain("FOR EACH STEP · DECISION TREE");
  expect(markup).toContain("BLUE strip intact?");
  expect(markup).toContain("Cut bottommost BLUE");
  expect(markup).toContain("Toggle pencil mark");
});

it("keeps pencil marks local and clears them on a new manual revision", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const render = (revision: number) => (
    <ManualReader
      number={1}
      kind="wire"
      revision={revision}
      manual={{ priority: ["red", "blue"], rule: "highest-priority uppermost" }}
      progress={{ solved: false }}
    />
  );
  await act(async () => root.render(render(1)));
  const first = el.querySelector<SVGGElement>('[role="button"]')!;
  await act(async () => first.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(first.getAttribute("aria-pressed")).toBe("true");
  await act(async () => root.render(render(2)));
  expect(el.querySelector('[role="button"]')?.getAttribute("aria-pressed")).toBe("false");
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
