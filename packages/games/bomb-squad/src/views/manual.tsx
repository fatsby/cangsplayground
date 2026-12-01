import { useState } from "react";
import { HudIcon } from "./icons";
import { Symbol } from "./modules/keypad";
import type { SymbolId } from "../modules/keypad";
import "./base.css";
import "./manual.css";

export type Kind = "wire" | "keypad" | "battery" | "maze" | "mixer";
export type Manual =
  | { width: number; height: number; walls: string[] }
  | { priority: string[]; rule: string; required?: number; units?: number };
export type Progress = { solved: boolean; completed?: number; total?: number; moves?: number };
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
export function ManualReader({
  number,
  kind,
  revision,
  manual,
  progress,
}: {
  number: number;
  kind: Kind;
  revision: number;
  manual: Manual;
  progress: Progress;
}) {
  const [mark, setMark] = useState<{ revision: number; value: boolean }>({
    revision,
    value: false,
  });
  const [zoom, setZoom] = useState(1);
  const activeMark = mark.revision === revision && mark.value;
  return (
    <div className="bs-game">
      <div className="paper-body">
        <div className="rd-h">
          <span className="dn">{String(number).padStart(2, "0")}</span>
          <div className="ttl">
            <h2>
              <b>{labels[kind]}</b>
            </h2>
            <span className={`pstat ${progress.solved ? "d" : "p"}`}>
              {progress.solved
                ? "SOLVED"
                : progress.moves !== undefined
                  ? `${String(progress.moves).padStart(2, "0")} VALID MOVES`
                  : progress.completed !== undefined
                    ? `${progress.completed}/${progress.total} STEPS`
                    : "NOT SOLVED · DRAFT IS PRIVATE"}
            </span>
          </div>
          <div className="zoom">
            <button
              aria-label="Zoom out"
              onClick={() => setZoom((value) => Math.max(1, value - 0.25))}
            >
              −
            </button>
            <button
              aria-label="Zoom in"
              onClick={() => setZoom((value) => Math.min(2, value + 0.25))}
            >
              +
            </button>
          </div>
        </div>
        {"walls" in manual ? (
          <div className="sheet">
            <h3>
              <HudIcon name="maze" /> WALL MAP · UP = SCREEN TOP
            </h3>
            <svg
              viewBox={`0 0 ${manual.width * 44 + 30} ${manual.height * 44 + 30}`}
              style={{ width: `${zoom * 100}%`, minWidth: 220 }}
              role="img"
              aria-label="Wall map with coordinates"
            >
              <rect
                x="24"
                y="18"
                width={manual.width * 44}
                height={manual.height * 44}
                fill="#FBFAF7"
                stroke="#1E293B"
                strokeWidth="3"
              />
              {Array.from({ length: manual.width * manual.height }, (_, index) => (
                <circle
                  key={index}
                  cx={46 + (index % manual.width) * 44}
                  cy={40 + Math.floor(index / manual.width) * 44}
                  r="2"
                  fill="#94A3B8"
                />
              ))}
              {Array.from({ length: manual.width }, (_, x) => (
                <text key={`x${x}`} x={46 + x * 44} y="12" textAnchor="middle" fontSize="10">
                  {String.fromCharCode(65 + x)}
                </text>
              ))}
              {Array.from({ length: manual.height }, (_, y) => (
                <text key={`y${y}`} x="12" y={45 + y * 44} textAnchor="middle" fontSize="10">
                  {y + 1}
                </text>
              ))}
              {manual.walls.map((edge) => {
                const [a, b] = edge.split(":").map((point) => point.split(",").map(Number));
                if (!a || !b) return null;
                const [ax, ay] = a,
                  [bx, by] = b;
                if (ax === undefined || ay === undefined || bx === undefined || by === undefined)
                  return null;
                return ax !== bx ? (
                  <line
                    key={edge}
                    x1={24 + Math.max(ax, bx) * 44}
                    x2={24 + Math.max(ax, bx) * 44}
                    y1={18 + ay * 44}
                    y2={18 + (ay + 1) * 44}
                    stroke="#1E293B"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                ) : (
                  <line
                    key={edge}
                    x1={24 + ax * 44}
                    x2={24 + (ax + 1) * 44}
                    y1={18 + Math.max(ay, by) * 44}
                    y2={18 + Math.max(ay, by) * 44}
                    stroke="#1E293B"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                );
              })}
            </svg>
            <p className="hint">━ wall · · open cell. Ask for the Defuser's position and exit.</p>
          </div>
        ) : (
          <>
            <div className="sheet">
              <h3>DECISION TREE</h3>
              <button
                className="manual-node"
                aria-pressed={activeMark}
                onClick={() => setMark({ revision, value: !activeMark })}
              >
                {manual.rule}
              </button>
              <p className="hint">Mark a branch locally as you discuss it.</p>
            </div>
            <div className="sheet">
              <h3>PRIORITY TABLE</h3>
              {kind === "keypad" ? (
                <div className="symcols">
                  <div
                    className="symcol"
                    role="img"
                    aria-label={`Priority from top to bottom: ${manual.priority.join(", ")}`}
                  >
                    <b>PRIORITY</b>
                    {manual.priority.map((item) => (
                      <Symbol key={item} id={item as SymbolId} />
                    ))}
                  </div>
                </div>
              ) : (
                <table className="rtable">
                  <tbody>
                    {manual.priority.map((item, i) => (
                      <tr key={item}>
                        <th>{i + 1}</th>
                        <td>{item.toUpperCase()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {manual.units !== undefined && (
                <p className="hint">{manual.units} fictional units per entry.</p>
              )}
            </div>
          </>
        )}
        <details className="phrases">
          <summary>
            <HudIcon name="book" /> USEFUL PHRASES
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
