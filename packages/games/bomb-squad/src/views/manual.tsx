import { useState } from "react";
import { HudIcon } from "./icons";
import { DecisionTree } from "./manual-tree";
import { MazeWallMap } from "./maze-wall-map";
import { PriorityTable } from "./manual-tables";
import type { ModuleKind as Kind, ModuleProgress as Progress } from "./module-meta";
import "./base.css";
import "./manual.css";

export type Manual =
  | { width: number; height: number; walls: string[] }
  | { priority: string[]; rule: string; required?: number; units?: number };
const labels: Record<Kind, string> = {
  wire: "WIRE CUTTING",
  keypad: "KEYPAD",
  battery: "BATTERY SEQUENCE",
  maze: "MAZE NAVIGATION",
  mixer: "CHEMICAL MIXER",
};
const phrases: Record<Kind, string[]> = {
  wire: ["Which color is highest?", "Is that the uppermost strip?"],
  keypad: ["Which symbols can you see?", "Which key is next?"],
  battery: ["Is the unit on or off?", "Which color has priority?"],
  maze: [
    "Where are you? Give me the letter and number.",
    "Move right twice, then down.",
    "Stop — that way is blocked.",
  ],
  mixer: ["Which vial has priority?", "How many units should I pour?"],
};
/** Wording of the generic decision diagram for each module type; the rule itself is server-authored. */
const flow: Record<Exclude<Kind, "maze">, { question: string; done: string }> = {
  wire: { question: "Any strip still intact?", done: "Module done" },
  keypad: { question: "Any key left to press?", done: "Module done" },
  battery: { question: "Any toggle left to do?", done: "Module done" },
  mixer: { question: "Layers still to pour?", done: "Seal and submit" },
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
  kind,
  manual,
  progress,
}: {
  number: number;
  kind: Kind;
  revision: number;
  manual: Manual;
  progress: Progress;
}) {
  const [zoom, setZoom] = useState(ZOOM_MIN);
  const ruled = kind === "maze" ? null : kind;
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
          {kind !== "keypad" && kind !== "battery" && (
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
          <div className="sheet">
            <h3>
              <HudIcon name="maze" /> WALL MAP · UP = SCREEN TOP
            </h3>
            <MazeWallMap
              width={manual.width}
              height={manual.height}
              walls={manual.walls}
              zoom={zoom}
            />
            <p className="hint">━ wall · · open cell. Ask for the Defuser's position and exit.</p>
          </div>
        ) : ruled ? (
          <>
            <div className="sheet">
              <h3>
                <HudIcon
                  name={
                    kind === "wire"
                      ? "wires"
                      : kind === "keypad"
                        ? "keys"
                        : kind === "battery"
                          ? "batt"
                          : "mix"
                  }
                />
                DECISION TREE
              </h3>
              <DecisionTree
                question={flow[ruled].question}
                rule={manual.rule}
                done={flow[ruled].done}
                zoom={zoom}
              />
              <p className="hint">Tap a box to pencil-mark it. Marks are yours only.</p>
            </div>
            <div className="sheet">
              <h3>
                <HudIcon name="layers" />
                PRIORITY TABLE · HIGHEST FIRST
              </h3>
              <PriorityTable kind={ruled} priority={manual.priority} units={manual.units} />
              {manual.required !== undefined && (
                <p className="hint">
                  {kind === "mixer"
                    ? `${manual.required} pours of ${manual.units}u each (fictional units).`
                    : `${manual.required} steps in total.`}
                </p>
              )}
            </div>
          </>
        ) : null}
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
