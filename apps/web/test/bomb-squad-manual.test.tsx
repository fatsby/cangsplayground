// @vitest-environment happy-dom
import { renderToStaticMarkup } from "react-dom/server";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import {
  generateBattery,
  projectBatteryExpert,
} from "../../../packages/games/bomb-squad/src/modules/battery";
import {
  generateKeypad,
  projectKeypadExpert,
} from "../../../packages/games/bomb-squad/src/modules/keypad";
import {
  generateMixer,
  projectMixerExpert,
} from "../../../packages/games/bomb-squad/src/modules/mixer";
import {
  generateWire,
  projectWireExpert,
} from "../../../packages/games/bomb-squad/src/modules/wire";
import { ManualReader, type Manual } from "../../../packages/games/bomb-squad/src/views/manual";

function reader(manual: Manual, revision = 1) {
  return (
    <ManualReader number={1} revision={revision} manual={manual} progress={{ solved: false }} />
  );
}

function renderManual(manual: Manual) {
  const template = document.createElement("template");
  template.innerHTML = renderToStaticMarkup(reader(manual));
  return template.content;
}

it("shows Maze callouts with a wall-only map", () => {
  const page = renderManual({ width: 4, height: 4, walls: ["0,0:1,0"] });
  const map = page.querySelector(".manual-map")!;
  expect(map.textContent).toContain("WALL MAP");
  expect(map.textContent).toContain("Read me NOW and EXIT.");
  expect(map.textContent).toContain("Report any red bar or blocked cell.");
  expect(map.textContent).toContain("Confirm your coordinates");
  expect(map.querySelector("svg[role=img]")?.getAttribute("aria-label")).toContain(
    "Wall map, 4 by 4",
  );
  expect(map.querySelector("svg[role=img]")?.textContent).toBe("ABCD1234");
});

it.each([
  ["easy", 0.1, 2, "Read from top to bottom."],
  ["medium", 0.6, 3, "Read from bottom to top."],
  ["hard", 0.9, 4, "Pick the highest remaining color, then the lowest remaining color. Repeat."],
] as const)(
  "shows Mixer instructions for %s and variant roll %s",
  (difficulty, roll, count, order) => {
    const state = generateMixer(difficulty, () => roll);
    const page = renderManual(projectMixerExpert(state));
    expect(page.querySelector(".manual-brief")?.textContent).toContain(
      `MAKE EXACTLY ${count} POURS · 20u EACH`,
    );
    expect(page.textContent).toContain("Read me each bottle's letter and color.");
    expect(page.querySelector(".manual-lookup")?.textContent).toContain(order);
    expect(page.textContent).toContain("Use only the colors on the shelf, once each.");
    expect(page.querySelector(".manual-finish")?.textContent).toContain(
      "Set 20u and tap POUR once per bottle.",
    );
    expect(page.querySelector(".manual-finish")?.textContent).toContain(
      `After ${count} pours, tap SEAL & SUBMIT.`,
    );
    expect(
      Array.from(page.querySelectorAll(".rtable tbody button"), (row) => row.textContent),
    ).toEqual(state.priority.map((color) => color.toUpperCase()));
    expect(page.querySelector(".ppips")).toBeNull();
  },
);

it.each([
  [0.1, "highest-priority", "topmost"],
  [0.6, "lowest-priority", "topmost"],
  [0.9, "highest-priority", "bottommost"],
] as const)("shows Wire order and duplicate rule for variant roll %s", (roll, order, tie) => {
  const state = generateWire("easy", () => roll);
  const page = renderManual(projectWireExpert(state));
  expect(page.querySelector(".manual-target")?.textContent).toBe("CUT EXACTLY 2 WIRES");
  expect(page.textContent).toContain("Read me the wire colors from top to bottom.");
  expect(page.querySelector(".manual-direction")?.textContent).toContain(order);
  expect(page.querySelector(".manual-callout")?.textContent).toContain(
    `Cut the ${tie} intact wire of that color.`,
  );
  expect(page.querySelector(".manual-finish")?.textContent).toContain(
    "Stop after 2 cuts, even if wires remain.",
  );
});

it.each([
  ["easy", 0.1, 3, "highest-priority colors first"],
  ["medium", 0.6, 4, "lowest-priority colors first"],
  ["hard", 0.9, 6, "Most lights first. If tied, choose the higher color in the table."],
] as const)(
  "shows Battery instructions for %s and variant roll %s",
  (difficulty, roll, count, order) => {
    const page = renderManual(projectBatteryExpert(generateBattery(difficulty, () => roll)));
    expect(page.querySelector(".manual-target")?.textContent).toBe(`MAKE ${count} SWITCH FLIPS`);
    expect(page.querySelector(".manual-direction")?.textContent).toContain(order);
    const ask = page.querySelector(".manual-brief")?.textContent;
    const finish = page.querySelector(".manual-finish")?.textContent;
    if (difficulty === "hard") {
      expect(ask).toContain("how many lights are on");
      expect(finish).toContain("LAST STEP");
      expect(finish).toContain("Flip the first switch again.");
    } else {
      expect(ask).toContain("each switch letter and color");
      expect(finish).toBeUndefined();
    }
  },
);

it.each([
  [0.1, "Read from top to bottom."],
  [0.6, "Read from bottom to top."],
  [0.9, "Start with the highest remaining symbol, then the lowest remaining symbol. Repeat."],
] as const)("shows Keypad names and order for variant roll %s", (roll, order) => {
  const page = renderManual(projectKeypadExpert(generateKeypad("hard", () => roll)));
  expect(page.querySelector(".manual-brief")?.textContent).toContain(
    "Ask which symbols are visible.",
  );
  expect(page.querySelector(".manual-direction")?.textContent).toBe(order);
  expect(page.textContent).toContain("Press each visible symbol once.");
  expect(page.textContent).toContain("Call by symbol. Keys may move after a correct press.");
  expect(page.querySelector(".rtable")?.textContent).toContain("TRIANGLE");
});

it("keeps pencil marks local and clears them on a new manual revision", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  const manual = projectWireExpert(generateWire("easy", () => 0.1));
  await act(async () => root.render(reader(manual)));
  const first = el.querySelector<HTMLButtonElement>(".manual-row")!;
  await act(async () => first.click());
  expect(first.getAttribute("aria-pressed")).toBe("true");
  await act(async () => root.render(reader(manual, 2)));
  expect(el.querySelector(".manual-row")?.getAttribute("aria-pressed")).toBe("false");
  await act(async () => root.unmount());
  el.remove();
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
});
