import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { Pour } from "../../modules/mixer";
import type { WireColor } from "../../modules/wire";
import { HudIcon } from "../icons";
import { VialArt } from "../vial-art";

export const DOSE_STEP = 10;

export interface RecipeVial {
  id: string;
  color: WireColor;
  shape: number;
}
/**
 * The draft recipe as an ordered ladder (first pour = bottom layer). The picked entry exposes
 * edit tools (earlier/later, +/- one dose step, remove) and every entry has a grip that reorders
 * it by pointer drag, which works for mouse, touch and pen; the up/down tools are the keyboard
 * alternative. The ladder only reports intent, the parent owns the draft.
 */
export function RecipeLadder({
  draft,
  vials,
  picked,
  locked,
  room,
  availableOf,
  onPick,
  onMove,
  onAmount,
  onRemove,
}: {
  draft: Pour[];
  vials: RecipeVial[];
  picked: number | null;
  locked: boolean;
  /** Units still free in the chamber. */
  room: number;
  availableOf: (vialId: string) => number;
  onPick: (index: number) => void;
  onMove: (from: number, to: number) => void;
  onAmount: (index: number, delta: number) => void;
  onRemove: (index: number) => void;
}) {
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const [dragging, setDragging] = useState<{ from: number; offset: number } | null>(null);
  const vialOf = (id: string) => vials.find((item) => item.id === id)!;

  const startDrag = (from: number) => (event: PointerEvent<HTMLElement>) => {
    if (locked) return;
    event.preventDefault();
    event.stopPropagation();
    const grip = event.currentTarget;
    grip.setPointerCapture(event.pointerId);
    let to = from;
    const track = (move: globalThis.PointerEvent) => {
      const centers = rows.current.map((row) => {
        const box = row!.getBoundingClientRect();
        return box.top + box.height / 2;
      });
      const below = centers.filter((y) => move.clientY > y).length;
      to = Math.max(0, Math.min(centers.length - 1, below > from ? below - 1 : below));
      const origin = rows.current[from]!.getBoundingClientRect();
      setDragging({ from, offset: move.clientY - (origin.top + origin.height / 2) });
    };
    const finish = () => {
      grip.removeEventListener("pointermove", track);
      grip.removeEventListener("pointerup", finish);
      grip.removeEventListener("pointercancel", finish);
      setDragging(null);
      if (to !== from) onMove(from, to);
    };
    grip.addEventListener("pointermove", track);
    grip.addEventListener("pointerup", finish);
    grip.addEventListener("pointercancel", finish);
    setDragging({ from, offset: 0 });
  };

  if (!draft.length)
    return (
      <div className="ladder-empty">
        <HudIcon name="layers" />
        ORDER SHOWS HERE
        <br />
        1st pour = bottom layer
      </div>
    );
  return (
    <ol className="ladder" aria-label="Recipe draft, in pour order">
      {draft.map((entry, i) => {
        const vial = vialOf(entry.vialId);
        const isPicked = picked === i;
        const isDragged = dragging?.from === i;
        return (
          <li
            key={i}
            ref={(element) => {
              rows.current[i] = element;
            }}
          >
            <button
              className={`rung${isDragged ? " dragging" : ""}`}
              style={
                isDragged
                  ? ({ transform: `translateY(${dragging.offset}px)` } as CSSProperties)
                  : undefined
              }
              aria-pressed={isPicked}
              aria-label={`Entry ${i + 1}: vial ${vial.id} ${vial.color}, ${entry.units} units. ${isPicked ? "Editing" : "Edit"}`}
              onClick={() => onPick(i)}
            >
              <span className="ord">{i + 1}</span>
              <svg className="glyph" viewBox="0 0 60 120" aria-hidden="true">
                <VialArt
                  clipId={`glyph-${i}-${vial.id}`}
                  color={vial.color}
                  amount={120}
                  shape={vial.shape}
                  mini
                />
              </svg>
              <span>
                {vial.id} · {vial.color.slice(0, 3).toUpperCase()} <b>{entry.units}u</b>
              </span>
              {!locked && (
                <span className="grip" aria-hidden="true" onPointerDown={startDrag(i)}>
                  <HudIcon name="grip" />
                </span>
              )}
            </button>
            {isPicked && !locked && (
              <div className="tools" role="group" aria-label={`Edit entry ${i + 1}`}>
                <button
                  aria-label={`Move entry ${i + 1} earlier`}
                  disabled={i === 0}
                  onClick={() => onMove(i, i - 1)}
                >
                  <HudIcon name="up" />
                </button>
                <button
                  aria-label={`Move entry ${i + 1} later`}
                  disabled={i === draft.length - 1}
                  onClick={() => onMove(i, i + 1)}
                >
                  <HudIcon name="down" />
                </button>
                <button
                  aria-label={`Entry ${i + 1}: ${DOSE_STEP} units less`}
                  disabled={entry.units <= DOSE_STEP}
                  onClick={() => onAmount(i, -DOSE_STEP)}
                >
                  <HudIcon name="minus" />
                </button>
                <button
                  aria-label={`Entry ${i + 1}: ${DOSE_STEP} units more`}
                  disabled={availableOf(entry.vialId) < DOSE_STEP || room < DOSE_STEP}
                  onClick={() => onAmount(i, DOSE_STEP)}
                >
                  <HudIcon name="plus" />
                </button>
                <button
                  className="rm"
                  aria-label={`Remove entry ${i + 1}, returns ${entry.units} units to vial ${entry.vialId}`}
                  onClick={() => onRemove(i)}
                >
                  <HudIcon name="trash" />
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
