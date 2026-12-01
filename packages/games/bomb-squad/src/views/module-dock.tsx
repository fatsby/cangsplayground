import { HudIcon, type HudIconName } from "./icons";
import {
  MODULE_META,
  moduleStatus,
  moduleStatusText,
  type ModuleKind,
  type ModuleProgress,
} from "./module-meta";

export interface DockModule {
  id: string;
  number: number;
  kind: ModuleKind;
  progress: ModuleProgress;
  /** Entries in the Defuser's private Mixer draft; always 0 for Experts. */
  draft?: number;
}

function MiniProgress({ item, expert }: { item: DockModule; expert: boolean }) {
  const { progress } = item;
  if (expert) return <i className={progress.solved ? "d" : ""} />;
  if (progress.total !== undefined)
    return (
      <>
        {Array.from({ length: progress.total }, (_, i) => (
          <i key={i} className={i < (progress.completed ?? 0) ? "d" : ""} />
        ))}
      </>
    );
  if (progress.solved)
    return (
      <>
        <i className="d" />
        <i className="d" />
      </>
    );
  return (
    <>
      <i className={moduleStatus(progress, item.draft) === "prog" ? "a" : ""} />
      <i />
    </>
  );
}

/**
 * Bottom switcher shared by both roles: a home button (bomb overview / manual library) followed by
 * one button per module showing its number, status tick and a tiny progress strip.
 */
export function ModuleDock({
  label,
  home,
  items,
  current,
  expert = false,
  onHome,
  onSelect,
}: {
  label: string;
  home: { icon: HudIconName; text: string; name: string };
  items: DockModule[];
  current: string | null;
  expert?: boolean;
  onHome: () => void;
  onSelect: (id: string) => void;
}) {
  return (
    <nav className="dock" aria-label={label}>
      <button aria-current={current === null} aria-label={home.name} onClick={onHome}>
        <HudIcon name={home.icon} />
        <span>{home.text}</span>
        <span className="mini" />
      </button>
      {items.map((item) => {
        const number = String(item.number).padStart(2, "0");
        return (
          <button
            key={item.id}
            className={item.progress.solved ? "solved" : undefined}
            aria-current={current === item.id}
            aria-label={`${expert ? "Manual" : "Module"} ${number}, ${MODULE_META[item.kind].name}, ${moduleStatusText(item.kind, item.progress, item.draft, expert)}`}
            onClick={() => onSelect(item.id)}
          >
            <HudIcon name={MODULE_META[item.kind].icon} />
            <span>
              {number}
              {item.progress.solved ? " ✓" : ""}
            </span>
            <span className="mini">
              <MiniProgress item={item} expert={expert} />
            </span>
          </button>
        );
      })}
    </nav>
  );
}
