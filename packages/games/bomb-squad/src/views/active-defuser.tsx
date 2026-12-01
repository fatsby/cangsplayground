import { useEffect, useRef, useState } from "react";
import type { projectWireDefuser } from "../modules/wire";
import type { projectKeypadDefuser } from "../modules/keypad";
import type { projectBatteryDefuser } from "../modules/battery";
import type { projectMazeDefuser } from "../modules/maze";
import type { projectMixerDefuser, Pour } from "../modules/mixer";
import { BombHud } from "./hud";
import { HudIcon } from "./icons";
import { BombCase } from "./bomb-case";
import { ModuleDock } from "./module-dock";
import { ModulePreview } from "./module-preview";
import { MODULE_META, type ModuleKind, type ModuleProgress } from "./module-meta";
import { WireWorkspace } from "./modules/wire";
import { KeypadWorkspace } from "./modules/keypad";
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
export interface DefuserModule {
  id: string;
  revision: number;
  number: number;
  kind: ModuleKind;
  puzzle: Puzzle;
  progress: ModuleProgress;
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
  paused?: boolean | "team" | "global";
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
  const lastAction = useRef<{ id: string; kind: ModuleKind } | null>(null);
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
        pending={pending || !!paused || connection !== "online"}
        onCut={(id) => action({ kind: "wire", id })}
      />
    );
  else if (module?.kind === "keypad")
    workspace = (
      <KeypadWorkspace
        key={draftKey}
        state={module.puzzle as ReturnType<typeof projectKeypadDefuser>}
        pending={pending || !!paused || connection !== "online"}
        reducedMotion={reducedMotion}
        onPress={(symbol) => action({ kind: "keypad", symbol })}
      />
    );
  else if (module?.kind === "battery")
    workspace = (
      <BatteryWorkspace
        key={draftKey}
        state={module.puzzle as ReturnType<typeof projectBatteryDefuser>}
        pending={pending || !!paused || connection !== "online"}
        onToggle={(id) => action({ kind: "battery", id })}
      />
    );
  else if (module?.kind === "maze")
    workspace = (
      <MazeWorkspace
        key={draftKey}
        state={module.puzzle as ReturnType<typeof projectMazeDefuser>}
        pending={pending || !!paused || connection !== "online"}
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
        pending={pending || !!paused || connection !== "online"}
        reducedMotion={reducedMotion}
        rejected={feedback?.id === module.id && feedback.kind === "mixer"}
      />
    );
  return (
    <div className="bs-game bs-shell">
      <BombHud
        team={teamName}
        index={attempt}
        difficulty={difficulty}
        seconds={seconds}
        duration={duration}
        strikes={strikes}
        maxStrikes={maxStrikes}
        paused={paused === "global" ? "global" : paused ? "team" : undefined}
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
                <b>{MODULE_META[module.kind].name.toUpperCase()}</b>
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
              <summary aria-label={`How ${MODULE_META[module.kind].name} works`}>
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
              <HudIcon name="x" />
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
        <BombCase
          attempt={attempt}
          team={teamName}
          onOpen={setSelected}
          bays={modules.map((item) => {
            const draft = drafts[`${item.id}:${item.revision}`] ?? [];
            return {
              id: item.id,
              number: item.number,
              kind: item.kind,
              progress: item.progress,
              draft: draft.length,
              preview: (
                <ModulePreview
                  kind={item.kind}
                  puzzle={item.puzzle}
                  draft={draft}
                  wide={modules.length % 2 === 1 && item === modules[modules.length - 1]}
                />
              ),
            };
          })}
        />
      )}
      <ModuleDock
        label="Module switcher"
        home={{ icon: "bomb", text: "BOMB", name: "Bomb overview" }}
        current={module?.id ?? null}
        items={modules.map((item) => ({
          id: item.id,
          number: item.number,
          kind: item.kind,
          progress: item.progress,
          draft: (drafts[`${item.id}:${item.revision}`] ?? []).length,
        }))}
        onHome={() => setSelected(null)}
        onSelect={setSelected}
      />
    </div>
  );
}
