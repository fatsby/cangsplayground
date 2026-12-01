import { useEffect, useRef, useState } from "react";
import { BombHud } from "./hud";
import { HudIcon } from "./icons";
import { ManualReader, type Kind, type Manual, type Progress } from "./manual";
import "./active-defuser.css";
import "./manual.css";
export interface ExpertManual {
  id: string;
  revision: number;
  number: number;
  kind: Kind;
  manual: Manual;
  progress: Progress;
}
const names = {
  wire: ["WIRE CUTTING", "wires"],
  keypad: ["KEYPAD", "keys"],
  battery: ["BATTERY SEQUENCE", "batt"],
  maze: ["MAZE NAVIGATION", "maze"],
  mixer: ["CHEMICAL MIXER", "mix"],
} as const;
export function ActiveExpert({
  teamName,
  attempt,
  difficulty,
  seconds,
  duration,
  strikes,
  maxStrikes,
  solved,
  total,
  manuals,
  paused = false,
  connection = "online",
  onRetry,
  onSettings,
}: {
  teamName: string;
  attempt: number;
  difficulty: "easy" | "medium" | "hard";
  seconds: number;
  duration: number;
  strikes: number;
  maxStrikes: number;
  solved: number;
  total: number;
  manuals: ExpertManual[];
  paused?: boolean;
  connection?: "connecting" | "online" | "reconnecting";
  onRetry?: () => void;
  onSettings: () => void;
}) {
  const [selected, setSelected] = useState<string | null>(() =>
    manuals.length === 1 ? manuals[0]!.id : null,
  );
  const active = manuals.find((manual) => manual.id === selected);
  const revisions = useRef(new Map(manuals.map((manual) => [manual.id, manual.revision])));
  const [reset, setReset] = useState<Pick<ExpertManual, "id" | "number" | "kind"> | null>(null);
  useEffect(() => {
    const changed = manuals.find(
      (manual) =>
        revisions.current.has(manual.id) && revisions.current.get(manual.id) !== manual.revision,
    );
    revisions.current = new Map(manuals.map((manual) => [manual.id, manual.revision]));
    if (changed) setReset({ id: changed.id, number: changed.number, kind: changed.kind });
  }, [manuals]);
  useEffect(() => {
    if (!reset) return;
    const timer = window.setTimeout(() => setReset(null), 5000);
    return () => window.clearTimeout(timer);
  }, [reset]);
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
        bays={Array.from({ length: total }, (_, i) => ({ done: i < solved }))}
        onSettings={onSettings}
        expert
        onBack={active && manuals.length > 1 ? () => setSelected(null) : undefined}
        backLabel="Back to manual library"
      />
      {reset && (
        <div className="reset-note" role="status">
          Manual {String(reset.number).padStart(2, "0")} was replaced (new{" "}
          {names[reset.kind][0].toLowerCase()} setup). Reading marks were cleared.
        </div>
      )}
      {!active && (
        <div className="paper-body">
          <div className="lib-h">
            <HudIcon name="book" /> YOUR MANUALS · {manuals.length}
          </div>
          {manuals.map((manual) => (
            <button
              key={manual.id}
              className={`doc${manual.progress.solved ? " d" : manual.progress.completed || manual.progress.moves ? " p" : ""}`}
              onClick={() => setSelected(manual.id)}
            >
              <span className="dn">{String(manual.number).padStart(2, "0")}</span>
              <span className="dt">
                <span>
                  <HudIcon name={names[manual.kind][1]} /> {names[manual.kind][0]}
                </span>
                <span className={`pstat ${manual.progress.solved ? "d" : "n"}`}>
                  {manual.progress.solved ? "SOLVED" : "NOT SOLVED"}
                </span>
              </span>
              <span>›</span>
            </button>
          ))}
        </div>
      )}
      {manuals.map((manual) => (
        <div key={`${manual.id}:${manual.revision}`} hidden={manual.id !== active?.id}>
          <ManualReader
            number={manual.number}
            kind={manual.kind}
            revision={manual.revision}
            manual={manual.manual}
            progress={manual.progress}
          />
        </div>
      ))}
      <nav className="dock" aria-label="Manual switcher">
        <button aria-current={!active} onClick={() => setSelected(null)}>
          <HudIcon name="book" />
          <span>LIBRARY</span>
        </button>
        {manuals.map((manual) => (
          <button
            key={manual.id}
            aria-current={manual.id === active?.id}
            onClick={() => setSelected(manual.id)}
          >
            <HudIcon name={names[manual.kind][1]} />
            <span>{String(manual.number).padStart(2, "0")}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
