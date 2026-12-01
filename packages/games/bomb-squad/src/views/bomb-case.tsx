import type { CSSProperties, ReactNode } from "react";
import { HudIcon } from "./icons";
import {
  MODULE_META,
  moduleStatus,
  moduleStatusText,
  type ModuleKind,
  type ModuleProgress,
} from "./module-meta";

export interface CaseBay {
  id: string;
  number: number;
  kind: ModuleKind;
  progress: ModuleProgress;
  draft: number;
  preview: ReactNode;
}

function StatusLamp({ bay }: { bay: CaseBay }) {
  const status = moduleStatus(bay.progress, bay.draft);
  if (status === "done")
    return (
      <span className="st done">
        <HudIcon name="check" />
      </span>
    );
  if (status === "prog") {
    const { completed = 0, total } = bay.progress;
    // Maze and Mixer have no fixed step count, so their "started" lamp shows a fixed partial arc.
    const percent = total ? Math.round((completed / total) * 100) : 30;
    return <span className="st prog" style={{ "--p": `${percent}%` } as CSSProperties} />;
  }
  return <span className="st pend" />;
}

function BayFooter({ bay }: { bay: CaseBay }) {
  const { progress, kind } = bay;
  let readout: ReactNode;
  if (progress.total !== undefined)
    readout = (
      <>
        <span className="pips">
          {Array.from({ length: progress.total }, (_, i) => (
            <i key={i} className={i < (progress.completed ?? 0) ? "d" : ""} />
          ))}
        </span>
        <span>
          {progress.completed ?? 0}/{progress.total}
        </span>
      </>
    );
  else if (kind === "maze")
    readout = (
      <>
        <HudIcon name="maze" />
        <span>{progress.moves ?? 0} MOVES</span>
      </>
    );
  else
    readout = (
      <>
        <HudIcon name="layers" />
        <span>{bay.draft} IN DRAFT</span>
      </>
    );
  return (
    <span className="bay-foot" aria-hidden="true">
      {readout}
      {progress.solved ? (
        <span className="lockbadge" style={{ marginLeft: "auto" }}>
          <HudIcon name="lock" />
          LOCKED
        </span>
      ) : (
        <span className="go">
          <HudIcon name="chev" />
        </span>
      )}
    </span>
  );
}

/**
 * The physical bomb case: a two-column grid of module bays. Each bay shows its stencil number,
 * type, a status lamp, a read-only preview and its progress. A bay that is last in an odd-sized
 * grid spans both columns.
 */
export function BombCase({
  attempt,
  team,
  bays,
  onOpen,
}: {
  attempt: number;
  team: string;
  bays: CaseBay[];
  onOpen: (id: string) => void;
}) {
  const index = String(attempt).padStart(2, "0");
  return (
    <div className="case">
      <div className="case-head">
        <span>
          BOMB #{index} · {bays.length} BAYS
        </span>
        <span className="serial">
          SN {team.toUpperCase()}-{index}
        </span>
      </div>
      <div className="bay-grid">
        {bays.map((bay, i) => {
          const number = String(bay.number).padStart(2, "0");
          const wide = i === bays.length - 1 && bays.length % 2 === 1;
          return (
            <button
              key={bay.id}
              className={`bay${wide ? " wide" : ""}${bay.progress.solved ? " solved" : ""}`}
              aria-label={`Module ${number}, ${MODULE_META[bay.kind].name}, ${moduleStatusText(bay.kind, bay.progress, bay.draft)}. Open`}
              onClick={() => onOpen(bay.id)}
            >
              <span className="bay-h">
                <span className="stencil">{number}</span>
                <HudIcon name={MODULE_META[bay.kind].icon} />
                <span className="nm">{MODULE_META[bay.kind].short}</span>
                <StatusLamp bay={bay} />
              </span>
              <span className="bay-prev" aria-hidden="true">
                {bay.preview}
              </span>
              <BayFooter bay={bay} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
