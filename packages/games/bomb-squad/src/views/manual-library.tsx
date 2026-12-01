import { HudIcon } from "./icons";
import { MODULE_META, moduleStatus, type ModuleKind, type ModuleProgress } from "./module-meta";
import "./base.css";
import "./manual.css";

export interface LibraryManual {
  id: string;
  number: number;
  kind: ModuleKind;
  progress: ModuleProgress;
}

function ManualStatus({ manual }: { manual: LibraryManual }) {
  const { progress, kind } = manual;
  if (progress.solved)
    return (
      <span className="pstat d">
        <HudIcon name="check" />
        SOLVED
      </span>
    );
  // The Mixer draft is private to the Defuser, so its card never says "in progress".
  if (kind === "mixer") return <span className="pstat n">NOT SOLVED</span>;
  if (moduleStatus(progress) === "prog")
    return (
      <span className="pstat p">{kind === "maze" ? `${progress.moves} MOVES` : "IN PROGRESS"}</span>
    );
  return <span className="pstat n">NOT STARTED</span>;
}

/**
 * The Expert's manual library: one paper card per assigned instance with its public shared
 * progress. Only assigned manuals are listed, and the note says other Experts' manuals stay locked.
 */
export function ManualLibrary({
  manuals,
  onOpen,
}: {
  manuals: LibraryManual[];
  onOpen: (id: string) => void;
}) {
  return (
    <div className="paper-body">
      <h2 className="lib-h">
        <HudIcon name="book" />
        YOUR MANUALS · {manuals.length}
      </h2>
      {manuals.map((manual) => {
        const { progress, kind } = manual;
        const status = moduleStatus(progress);
        const number = String(manual.number).padStart(2, "0");
        const started = status === "prog" && kind !== "mixer";
        return (
          <button
            key={manual.id}
            className={`doc${progress.solved ? " d" : started ? " p" : ""}`}
            aria-label={`Manual ${number}, ${MODULE_META[kind].name}. Open`}
            onClick={() => onOpen(manual.id)}
          >
            <span className="dn">{number}</span>
            <span className="dt">
              {MODULE_META[kind].name.toUpperCase()}
              {progress.total !== undefined && kind !== "mixer" && (
                <span
                  className="ppips"
                  role="img"
                  aria-label={`${progress.completed ?? 0} of ${progress.total} steps done`}
                >
                  {Array.from({ length: progress.total }, (_, i) => (
                    <i key={i} className={i < (progress.completed ?? 0) ? "d" : ""} />
                  ))}
                </span>
              )}
              <ManualStatus manual={manual} />
            </span>
            <HudIcon name={MODULE_META[kind].icon} />
          </button>
        );
      })}
      <p className="lib-note">
        <HudIcon name="lock" />
        Other Experts' manuals are locked.
      </p>
    </div>
  );
}
