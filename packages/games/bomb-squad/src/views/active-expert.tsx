import { useState } from "react";
import { BombHud } from "./hud";
import { ManualLibrary } from "./manual-library";
import { ModuleDock } from "./module-dock";
import { ManualReader, type Manual } from "./manual";
import type { ModuleKind, ModuleProgress } from "./module-meta";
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
  offline = false,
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
  /** The browser is offline; the bomb timer keeps running on the server. */
  offline?: boolean;
  onSettings: () => void;
}) {
  const [selected, setSelected] = useState<string | null>(() =>
    manuals.length === 1 ? manuals[0]!.id : null,
  );
  const active = manuals.find((manual) => manual.id === selected);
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
        bays={Array.from({ length: total }, (_, i) => ({ done: i < solved }))}
        onSettings={onSettings}
        offline={offline}
        expert
        onBack={active && manuals.length > 1 ? () => setSelected(null) : undefined}
        backLabel="Back to manual library"
      />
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
