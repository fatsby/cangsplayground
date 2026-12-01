import { useEffect, useRef, useState } from "react";
import { BombHud } from "./hud";
import { ManualLibrary } from "./manual-library";
import { ModuleDock } from "./module-dock";
import { ManualReader, type Manual } from "./manual";
import { MODULE_META, type ModuleKind, type ModuleProgress } from "./module-meta";
import "./active-defuser.css";
import "./manual.css";
export interface ExpertManual {
  id: string;
  revision: number;
  number: number;
  kind: ModuleKind;
  manual: Manual;
  progress: ModuleProgress;
}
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
  paused?: boolean | "team" | "global";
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
        bays={Array.from({ length: total }, (_, i) => ({ done: i < solved }))}
        onSettings={onSettings}
        expert
        onBack={active && manuals.length > 1 ? () => setSelected(null) : undefined}
        backLabel="Back to manual library"
      />
      {reset && (
        <div className="reset-note" role="status">
          Manual {String(reset.number).padStart(2, "0")} was replaced (new{" "}
          {MODULE_META[reset.kind].name.toLowerCase()} setup). Reading marks were cleared.
        </div>
      )}
      {!active && <ManualLibrary manuals={manuals} onOpen={setSelected} />}
      {manuals.map((manual) => (
        <div
          className="reader-slot"
          key={`${manual.id}:${manual.revision}`}
          hidden={manual.id !== active?.id}
        >
          <ManualReader
            number={manual.number}
            kind={manual.kind}
            revision={manual.revision}
            manual={manual.manual}
            progress={manual.progress}
          />
        </div>
      ))}
      <ModuleDock
        label="Manual switcher"
        home={{ icon: "book", text: "LIB", name: "Manual library" }}
        current={active?.id ?? null}
        items={manuals}
        expert
        onHome={() => setSelected(null)}
        onSelect={setSelected}
      />
    </div>
  );
}
