import { useState, type ReactNode } from "react";
import { HudIcon } from "./icons";
import type { projectModuleExpert } from "../modules/registry";
import { MazeWallMap } from "./maze-wall-map";
import { PriorityTable } from "./manual-tables";
import type { ModuleKind as Kind, ModuleProgress as Progress } from "./module-meta";
import "./base.css";
import "./manual.css";

export type Manual = ReturnType<typeof projectModuleExpert>;
const labels: Record<Kind, string> = {
  wire: "WIRE CUTTING",
  keypad: "KEYPAD",
  battery: "BATTERY SEQUENCE",
  maze: "MAZE NAVIGATION",
  mixer: "CHEMICAL MIXER",
};
const phrases: Record<Kind, string[]> = {
  wire: ["Read me the wires from top to bottom.", "Where are the wires of that color?"],
  keypad: ["Read me the symbol names.", "Did that symbol get a check mark?"],
  battery: ["Read me each switch letter and color.", "Which switch did you flip first?"],
  maze: [
    "Where are you? Give me the letter and number.",
    "Move right twice, then down.",
    "Stop — that way is blocked.",
  ],
  mixer: ["Read me the bottle letters and colors.", "Read me the POUR button before tapping."],
};
const mixerOrder = {
  first: "Read from top to bottom.",
  last: "Read from bottom to top.",
  alternate: "Pick the highest remaining color, then the lowest remaining color. Repeat.",
};
const wireOrder = {
  first: "Read down from the top. Choose the highest-priority color still intact.",
  last: "Read up from the bottom. Choose the lowest-priority color still intact.",
  bottom: "Read down from the top. Choose the highest-priority color still intact.",
};

const batteryOrder = {
  priority: "Flip the highest-priority colors first. Read from top to bottom.",
  reverse: "Flip the lowest-priority colors first. Read from bottom to top.",
  lights: "Most lights first. If tied, choose the higher color in the table.",
};
const keypadOrder = {
  first: "Read from top to bottom.",
  last: "Read from bottom to top.",
  alternate: "Start with the highest remaining symbol, then the lowest remaining symbol. Repeat.",
};
const ZOOM_MIN = 1;
const ZOOM_MAX = 2;
const ZOOM_STEP = 0.25;
function StepPips({ progress }: { progress: Progress }) {
  if (progress.total === undefined) return null;
  const done = progress.completed ?? 0;
  return (
    <span className="ppips" role="img" aria-label={`${done} of ${progress.total} steps done`}>
      {Array.from({ length: progress.total }, (_, i) => (
        <i key={i} className={i < done ? "d" : i === done && !progress.solved ? "c" : ""} />
      ))}
    </span>
  );
}
/**
 * Fullscreen manual reader for one assigned instance. It shows only what the Expert may know:
 * public shared progress (step count or Maze move count, never concrete inputs) and the
 * authorised rules. Zoom and pencil marks are local reading aids; the reader is keyed by the
 * instance revision so a reset starts from a clean page.
 */
export function ManualReader({
  number,
  revision,
  manual,
  progress,
}: {
  number: number;
  revision: number;
  manual: Manual;
  progress: Progress;
}) {
  const [zoom, setZoom] = useState(ZOOM_MIN);
  const kind = "walls" in manual ? "maze" : manual.kind;
  const canZoom = kind === "maze" || kind === "mixer" || kind === "wire";
  return (
    <div className="bs-game">
      <div className="paper-body">
        <div className="rd-h">
          <span className="dn">{String(number).padStart(2, "0")}</span>
          <div className="ttl">
            <h2>
              <b>{labels[kind]}</b>
            </h2>
            <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {kind !== "mixer" && <StepPips progress={progress} />}
              {progress.solved ? (
                <span className="pstat d">
                  <HudIcon name="check" />
                  SOLVED
                </span>
              ) : kind === "mixer" ? (
                <span className="pstat n">NOT SOLVED · DRAFT IS PRIVATE</span>
              ) : progress.moves !== undefined ? (
                <span className="pstat p">{progress.moves} VALID MOVES</span>
              ) : null}
            </span>
          </div>
          {canZoom && (
            <div className="zoom" role="group" aria-label="Zoom">
              <button
                aria-label="Zoom out"
                onClick={() => setZoom((value) => Math.max(ZOOM_MIN, value - ZOOM_STEP))}
              >
                −
              </button>
              <button
                aria-label="Zoom in"
                onClick={() => setZoom((value) => Math.min(ZOOM_MAX, value + ZOOM_STEP))}
              >
                +
              </button>
            </div>
          )}
        </div>
        {"walls" in manual ? (
          <div className="sheet manual-map">
            <h3>
              <HudIcon name="maze" /> WALL MAP · UP = SCREEN TOP
            </h3>
            <p className="map-prompt">
              <b>Read me NOW and EXIT.</b>
            </p>
            <MazeWallMap
              width={manual.width}
              height={manual.height}
              walls={manual.walls}
              zoom={zoom}
            />
            <p className="hint">━ wall · · open cell</p>
            <p className="map-check">
              Report any red bar or blocked cell. Confirm your coordinates after each group of
              moves.
            </p>
          </div>
        ) : (
          <RuleSheets key={revision} manual={manual} zoom={zoom} />
        )}
        <details className="phrases">
          <summary>
            <HudIcon name="users" /> USEFUL PHRASES
          </summary>
          <ul>
            {phrases[kind].map((phrase) => (
              <li key={phrase}>{phrase}</li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  );
}

type PriorityManual = Exclude<Manual, { walls: string[] }>;

interface ManualInstructions {
  target?: string;
  ask: string;
  title: string;
  direction: string;
  beforeOrder?: string;
  afterOrder?: ReactNode;
  finish?: ReactNode;
}

function getInstructions(manual: PriorityManual): ManualInstructions {
  switch (manual.kind) {
    case "mixer":
      return {
        target: `MAKE EXACTLY ${manual.required} POURS · ${manual.units}u EACH`,
        ask: "Read me each bottle's letter and color.",
        title: "POUR ORDER",
        beforeOrder: "Use only the colors on the shelf, once each.",
        direction: mixerOrder[manual.variant],
        finish: (
          <>
            <p>
              Set <b>{manual.units}u</b> and tap <b>POUR</b> once per bottle.
            </p>
            <p>
              After <b>{manual.required} pours</b>, tap <b>SEAL &amp; SUBMIT</b>.
            </p>
          </>
        ),
      };
    case "wire":
      return {
        target: `CUT EXACTLY ${manual.required} WIRES`,
        ask: "Read me the wire colors from top to bottom.",
        title: "CUT ORDER",
        direction: wireOrder[manual.variant],
        afterOrder: (
          <>
            <b>SAME COLOR</b> · Cut the {manual.variant === "bottom" ? "bottommost" : "topmost"}{" "}
            intact wire of that color.
          </>
        ),
        finish: (
          <p>
            Stop after <b>{manual.required} cuts</b>, even if wires remain.
          </p>
        ),
      };
    case "battery":
      return {
        target: `MAKE ${manual.required} SWITCH FLIPS`,
        ask:
          manual.variant === "lights"
            ? "Read me each switch letter, color, and how many lights are on."
            : "Read me each switch letter and color.",
        title: "SWITCH ORDER",
        direction: batteryOrder[manual.variant],
        afterOrder: "Flip each switch once in that order.",
        finish: manual.repeatFirst && (
          <p>
            <b>LAST STEP</b> · Flip the first switch again.
          </p>
        ),
      };
    case "keypad":
      return {
        ask: "Ask which symbols are visible.",
        title: "KEY ORDER",
        direction: keypadOrder[manual.variant],
        beforeOrder: "Press each visible symbol once.",
        afterOrder: "Call by symbol. Keys may move after a correct press.",
      };
  }
}

function RuleSheets({ manual, zoom }: { manual: PriorityManual; zoom: number }) {
  const { kind, priority } = manual;
  const { target, ask, title, direction, beforeOrder, afterOrder, finish } =
    getInstructions(manual);
  return (
    <>
      <section className="sheet manual-brief">
        {target && <p className="manual-target">{target}</p>}
        <h3>1 · ASK</h3>
        <p>{ask}</p>
      </section>
      <section className="sheet manual-lookup" style={{ fontSize: `${zoom}rem` }}>
        <h3>
          <HudIcon name="layers" />2 · {title} · TOP = HIGHEST
        </h3>
        {beforeOrder && <p>{beforeOrder}</p>}
        <p className="manual-direction">{direction}</p>
        {afterOrder && <p className="manual-callout">{afterOrder}</p>}
        <PriorityTable kind={kind} priority={priority} />
        <p className="hint">Tap a row to pencil-mark it.</p>
      </section>
      {finish && <div className="sheet manual-finish">{finish}</div>}
    </>
  );
}
