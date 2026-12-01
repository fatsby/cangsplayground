// @vitest-environment happy-dom
import { renderToStaticMarkup } from "react-dom/server";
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
