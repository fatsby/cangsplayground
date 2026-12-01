import { useEffect, useRef, useState } from "react";
import type { projectWireDefuser } from "../modules/wire";
import type { projectKeypadDefuser } from "../modules/keypad";
import type { projectBatteryDefuser } from "../modules/battery";
import type { projectMazeDefuser } from "../modules/maze";
import type { projectMixerDefuser, Pour } from "../modules/mixer";
import { BombHud } from "./hud";
import { HudIcon } from "./icons";
import { WireWorkspace } from "./modules/wire";
import { KeypadWorkspace, Symbol } from "./modules/keypad";
import { BatteryWorkspace } from "./modules/battery";
import { MazeWorkspace } from "./modules/maze";
import { MixerWorkspace } from "./modules/mixer";
import "./active-defuser.css";

type Puzzle =
  | ReturnType<typeof projectWireDefuser>
  | ReturnType<typeof projectKeypadDefuser>
  | ReturnType<typeof projectBatteryDefuser>
  | ReturnType<typeof projectMazeDefuser>
  | ReturnType<typeof projectMixerDefuser>;
type Kind = "wire" | "keypad" | "battery" | "maze" | "mixer";
export interface DefuserModule {
  id: string;
  revision: number;
  number: number;
  kind: Kind;
  puzzle: Puzzle;
  progress: { solved: boolean; completed?: number; total?: number; moves?: number };
}
const labels = {
  wire: ["Wire Cutting", "WIRES", "wires"],
  keypad: ["Keypad", "KEYS", "keys"],
  battery: ["Battery Sequence", "BATT", "batt"],
  maze: ["Maze Navigation", "MAZE", "maze"],
  mixer: ["Chemical Mixer", "MIX", "mix"],
} as const;
const colors: Record<string, string> = {
  red: "#EF4444",
  blue: "#3B82F6",
  yellow: "#FACC15",
  green: "#22C55E",
  white: "#E5E7EB",
};
function Preview({ module }: { module: DefuserModule }) {
  const puzzle = module.puzzle;
  if (module.kind === "wire") {
    const wire = puzzle as ReturnType<typeof projectWireDefuser>;
    return (
      <svg viewBox="0 0 140 90" width="140" height="72">
        {wire.strips.map((strip, i) => (
          <path
            key={strip.id}
            d={strip.cut ? `M8 ${9 + i * 13.5}H58m24 0h50` : `M8 ${9 + i * 13.5}H132`}
            stroke={colors[strip.color]}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
            opacity={strip.cut ? 0.55 : 1}
          />
        ))}
      </svg>
    );
  }
  if (module.kind === "keypad") {
    const keys = puzzle as ReturnType<typeof projectKeypadDefuser>;
    return (
      <svg viewBox="0 0 92 106" width="92" height="70">
        {keys.layout.map((key, i) => {
          const x = 4 + (i % 2) * 46,
            y = 2 + Math.floor(i / 2) * 34,
            done = keys.completed.includes(key);
          return (
            <g key={key}>
              <rect
                x={x}
                y={y}
                width="40"
                height="30"
                rx="6"
                fill={done ? "#14532D" : "#323842"}
                stroke={done ? "#22C55E" : "#4B5563"}
              />
              <svg
                x={x + 12}
                y={y + 7}
                width="16"
                height="16"
                viewBox="0 0 100 100"
                color={done ? "#86EFAC" : "#E2E8F0"}
              >
                <Symbol id={key} />
              </svg>
            </g>
          );
        })}
      </svg>
    );
  }
  if (module.kind === "battery") {
    const batt = puzzle as ReturnType<typeof projectBatteryDefuser>;
    return (
      <svg viewBox="0 0 120 110" width="120" height="66">
        {batt.units.map((unit, i) => (
          <g key={unit.id} transform={`translate(0 ${4 + i * 21})`}>
            <text x="4" y="12" fill="#CBD5E1" fontSize="11">
              {unit.id}
            </text>
            <rect x="16" y="3" width="12" height="10" rx="2" fill={colors[unit.color]} />
            {Array.from({ length: 3 }, (_, j) => (
              <circle
                key={j}
                cx={40 + j * 12}
                cy="8"
                r="4"
                fill={j < unit.lights ? "#FFBF47" : "#1F2937"}
              />
            ))}
            <rect
              x="82"
              y="1"
              width="30"
              height="14"
              rx="7"
              fill={unit.active ? "#14532D" : "#2A2E36"}
              stroke="#4B5563"
            />
            <circle cx={unit.active ? 104 : 90} cy="8" r="5" fill="#E2E8F0" />
          </g>
        ))}
      </svg>
    );
  }
  if (module.kind === "maze") {
    const maze = puzzle as ReturnType<typeof projectMazeDefuser>;
    return (
      <svg viewBox={`0 0 ${maze.width * 14} ${maze.height * 14}`} height="70">
        {Array.from({ length: maze.width * maze.height }, (_, i) => (
          <rect
            key={i}
            x={(i % maze.width) * 14 + 1}
            y={Math.floor(i / maze.width) * 14 + 1}
            width="12"
            height="12"
            rx="2"
            fill="#1B1E24"
          />
        ))}
        {maze.forbiddenCells.map((cell) => {
          const [x, y] = cell.split(",").map(Number);
          return (
            <rect
              key={cell}
              x={x! * 14 + 2}
              y={y! * 14 + 2}
              width="10"
              height="10"
              stroke="#EF4444"
              fill="none"
            />
          );
        })}
        <rect
          x={maze.goal.x * 14 + 2}
          y={maze.goal.y * 14 + 2}
          width="10"
          height="10"
          stroke="#22C55E"
          fill="none"
        />
        <circle cx={maze.position.x * 14 + 7} cy={maze.position.y * 14 + 7} r="4" fill="#FFBF47" />
      </svg>
    );
  }
  const mix = puzzle as ReturnType<typeof projectMixerDefuser>;
  return (
    <svg viewBox="0 0 180 64" width="180" height="64">
      {mix.vials.map((vial, i) => (
        <g key={vial.id} transform={`translate(${i * 25} 3)`}>
          <rect
            x="3"
            y="3"
            width="16"
            height="54"
            rx="7"
            fill={colors[vial.color]}
            stroke="#CBD5E1"
          />
          <text x="11" y="38" textAnchor="middle" fontSize="8" fill="#0B0C0F">
            {vial.id}
          </text>
        </g>
      ))}
      <path d="M132 5h34v48q0 6-6 6h-22q-6 0-6-6z" fill="none" stroke="#CBD5E1" />
    </svg>
  );
}
export function ActiveDefuser({
  teamName,
  attempt,
  difficulty,
  seconds,
  duration,
  strikes,
  maxStrikes,
  modules,
  pending,
  paused = false,
  connection = "online",
  onRetry,
  reducedMotion,
  onSettings,
  onAction,
}: {
  teamName: string;
  attempt: number;
  difficulty: "easy" | "medium" | "hard";
  seconds: number;
  duration: number;
  strikes: number;
  maxStrikes: number;
  modules: DefuserModule[];
  pending: boolean;
  paused?: boolean;
  connection?: "connecting" | "online" | "reconnecting";
  onRetry?: () => void;
  reducedMotion: boolean;
  onSettings: () => void;
  onAction: (module: DefuserModule, input: unknown) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Pour[]>>({});
  const [wireSelections, setWireSelections] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ id: string; kind: DefuserModule["kind"] } | null>(
    null,
  );
  const previousStrikes = useRef(strikes);
  const lastAction = useRef<{ id: string; kind: DefuserModule["kind"] } | null>(null);
  useEffect(() => {
    if (strikes > previousStrikes.current && lastAction.current) setFeedback(lastAction.current);
    previousStrikes.current = strikes;
  }, [strikes]);
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 1400);
    return () => window.clearTimeout(timer);
  }, [feedback]);
  const module = modules.find((item) => item.id === selected);
  const draftKey = module ? `${module.id}:${module.revision}` : "";
  const action = (input: unknown) => {
    if (module && !pending && !paused && connection === "online") {
      lastAction.current = { id: module.id, kind: module.kind };
      onAction(module, input);
    }
  };
  let workspace = null;
  if (module?.kind === "wire")
    workspace = (
      <WireWorkspace
        key={draftKey}
        state={module.puzzle as ReturnType<typeof projectWireDefuser>}
        revision={module.revision}
        selection={wireSelections[draftKey] ?? null}
        onSelectionChange={(id) =>
          setWireSelections((previous) => ({ ...previous, [draftKey]: id }))
        }
        pending={pending || paused || connection !== "online"}
        onCut={(id) => action({ kind: "wire", id })}
      />
    );
  else if (module?.kind === "keypad")
    workspace = (
      <KeypadWorkspace
        key={draftKey}
        state={module.puzzle as ReturnType<typeof projectKeypadDefuser>}
        pending={pending || paused || connection !== "online"}
        reducedMotion={reducedMotion}
        onPress={(symbol) => action({ kind: "keypad", symbol })}
      />
    );
  else if (module?.kind === "battery")
    workspace = (
      <BatteryWorkspace
        key={draftKey}
        state={module.puzzle as ReturnType<typeof projectBatteryDefuser>}
        pending={pending || paused || connection !== "online"}
        onToggle={(id) => action({ kind: "battery", id })}
      />
    );
  else if (module?.kind === "maze")
    workspace = (
      <MazeWorkspace
        key={draftKey}
        state={module.puzzle as ReturnType<typeof projectMazeDefuser>}
        pending={pending || paused || connection !== "online"}
        onMove={(direction) => action({ kind: "maze", direction })}
      />
    );
  else if (module?.kind === "mixer")
    workspace = (
      <MixerWorkspace
        key={draftKey}
        state={module.puzzle as ReturnType<typeof projectMixerDefuser>}
        draft={drafts[draftKey] ?? []}
        onDraftChange={(draft) => setDrafts((previous) => ({ ...previous, [draftKey]: draft }))}
        onSubmit={(draft) => action({ kind: "mixer", draft })}
        pending={pending || paused || connection !== "online"}
        reducedMotion={reducedMotion}
      />
    );
  return (
    <div className="bs-game">
      <BombHud
        team={teamName}
        index={attempt}
        difficulty={difficulty}
        seconds={seconds}
        duration={duration}
        strikes={strikes}
        maxStrikes={maxStrikes}
        paused={paused ? "team" : undefined}
        connection={connection}
        onRetry={onRetry}
        pending={pending}
        bays={modules.map((item) => ({
          done: item.progress.solved,
          progress: item.progress.total ? (item.progress.completed ?? 0) / item.progress.total : 0,
        }))}
        onSettings={onSettings}
        onBack={module ? () => setSelected(null) : undefined}
      />
      {module ? (
        <div className="mod">
          <div className="mod-h">
            <span className="stencil">{String(module.number).padStart(2, "0")}</span>
            <div className="ttl">
              <h2>
                <b>{labels[module.kind][0].toUpperCase()}</b>
              </h2>
              {module.progress.total !== undefined ? (
                <span
                  className="steps"
                  role="img"
                  aria-label={`Step ${Math.min((module.progress.completed ?? 0) + 1, module.progress.total)} of ${module.progress.total}`}
                >
                  {Array.from({ length: module.progress.total }, (_, index) => (
                    <i
                      key={index}
                      className={
                        index < (module.progress.completed ?? 0)
                          ? "d"
                          : index === (module.progress.completed ?? 0) && !module.progress.solved
                            ? "c"
                            : ""
                      }
                    />
                  ))}
                </span>
              ) : module.kind === "maze" ? (
                <span className="lockbadge" style={{ color: "var(--tx2)" }}>
                  {module.progress.moves ?? 0} VALID MOVES
                </span>
              ) : null}
            </div>
            <details className="help">
              <summary aria-label={`How ${labels[module.kind][0]} works`}>
                <HudIcon name="help" />
              </summary>
              <div className="pop">
                {
                  {
                    wire: (
                      <>
                        <p>
                          Tap a strip to select it — free to change. Only <b>Cut</b> commits.
                        </p>
                        <p>A wrong cut costs one strike; correct cuts stay cut.</p>
                      </>
                    ),
                    keypad: (
                      <>
                        <p>Press keys directly — each press is checked at once.</p>
                        <p>Keys may swap places after a correct press; done keys stay marked.</p>
                      </>
                    ),
                    battery: (
                      <>
                        <p>
                          Tap, press Space, or drag a toggle — all send the same single action. Let
                          go before halfway to cancel.
                        </p>
                        <p>A wrong toggle snaps back. A unit can be toggled more than once.</p>
                      </>
                    ),
                    maze: (
                      <>
                        <p>
                          One tap = one move. Hidden walls block some moves (your Expert has the
                          wall map).
                        </p>
                        <p>Bumping a wall costs a strike; your position and trail stay.</p>
                        <p>Arrow keys work when the maze is focused.</p>
                      </>
                    ),
                    mixer: (
                      <>
                        <p>
                          <b>Tap a vial</b>, set the dose with − / +, then <b>Pour</b>. Each pour
                          adds a layer: order = bottom to top.
                        </p>
                        <p>
                          Tap a layer (or its row) to move, resize or remove it. Drag the ⋮⋮ grip to
                          reorder.
                        </p>
                        <p>
                          Only <b>Seal &amp; submit</b> can cost a strike; a wrong mix keeps your
                          draft.
                        </p>
                      </>
                    ),
                  }[module.kind]
                }
              </div>
            </details>
          </div>
          {feedback?.id === module.id && (
            <div className="flag bad" role="status">
              {feedback.kind === "maze"
                ? "Blocked — position kept"
                : feedback.kind === "mixer"
                  ? "Incorrect Mixture — Retry"
                  : "Incorrect — try again"}
            </div>
          )}
          {workspace}
        </div>
      ) : (
        <div className="case">
          <div className="case-head">
            <span>
              BOMB #{String(attempt).padStart(2, "0")} · {modules.length} BAYS
            </span>
            <span className="serial">
              SN {teamName.toUpperCase()}-{String(attempt).padStart(2, "0")}
            </span>
          </div>
          <div className="bay-grid">
            {modules.map((item, i) => (
              <button
                className={`bay${i === modules.length - 1 && modules.length % 2 ? " wide" : ""}${item.progress.solved ? " solved" : ""}`}
                key={item.id}
                aria-label={`Module ${String(item.number).padStart(2, "0")}, ${labels[item.kind][0]}. Open`}
                onClick={() => setSelected(item.id)}
              >
                <span className="bay-h">
                  <span className="stencil">{String(item.number).padStart(2, "0")}</span>
                  <HudIcon name={labels[item.kind][2]} />
                  <span className="nm">{labels[item.kind][1]}</span>
                  <span className={`st ${item.progress.solved ? "done" : "pend"}`} />
                </span>
                <span className="bay-prev" aria-hidden="true">
                  <Preview module={item} />
                </span>
                <span className="bay-foot" aria-hidden="true">
                  {item.progress.moves !== undefined
                    ? `${item.progress.moves} MOVES`
                    : item.progress.total
                      ? `${item.progress.completed ?? 0}/${item.progress.total}`
                      : "NOT SOLVED"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      <nav className="dock" aria-label="Module switcher">
        <button aria-current={!module} onClick={() => setSelected(null)}>
          <HudIcon name="bomb" />
          <span>BOMB</span>
        </button>
        {modules.map((item) => (
          <button
            key={item.id}
            aria-current={module?.id === item.id}
            aria-label={`Module ${String(item.number).padStart(2, "0")}, ${labels[item.kind][0]}`}
            onClick={() => setSelected(item.id)}
          >
            <HudIcon name={labels[item.kind][2]} />
            <span>
              {String(item.number).padStart(2, "0")}
              {item.progress.solved ? " ✓" : ""}
            </span>
          </button>
        ))}
      </nav>
    </div>
  );
}
