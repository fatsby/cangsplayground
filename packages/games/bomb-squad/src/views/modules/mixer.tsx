import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { Pour, projectMixerDefuser } from "../../modules/mixer";
import { HudIcon } from "../icons";
import { CHAMBER_CAPACITY, ChamberArt, VialArt, VialDefs } from "../vial-art";
import { VIAL_GLYPH } from "../symbol-glyph";
import { DOSE_STEP, RecipeLadder } from "./mixer-recipe";
import "../base.css";
import "./mixer.css";

type MixerView = ReturnType<typeof projectMixerDefuser>;
export function MixerWorkspace({
  state,
  draft,
  onDraftChange,
  onSubmit,
  pending = false,
  reducedMotion = false,
  rejected = false,
}: {
  state: MixerView;
  draft: Pour[];
  onDraftChange: (draft: Pour[]) => void;
  onSubmit: (draft: Pour[]) => void;
  pending?: boolean;
  reducedMotion?: boolean;
  /** The server just rejected a submitted mixture; the chamber stays murky until the draft changes. */
  rejected?: boolean;
}) {
  const uid = useId();
  const [selected, setSelected] = useState<string | null>(null);
  const [dose, setDose] = useState(10);
  const [pick, setPick] = useState<number | null>(null);
  const [pouring, setPouring] = useState(false);
  const timer = useRef<number | null>(null);
  const hold = useRef<{ timer: number | null; started: number; repeated: boolean }>({
    timer: null,
    started: 0,
    repeated: false,
  });
  const [murky, setMurky] = useState(false);
  const [risen, setRisen] = useState<number | null>(null);
  const vialElements = useRef(new Map<string, HTMLButtonElement>());
  const beakerElement = useRef<HTMLDivElement>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      if (hold.current.timer !== null) window.clearTimeout(hold.current.timer);
    },
    [],
  );
  useEffect(() => {
    const release = () => {
      if (hold.current.timer !== null) window.clearTimeout(hold.current.timer);
      hold.current.timer = null;
      if (hold.current.repeated)
        window.setTimeout(() => {
          hold.current.repeated = false;
        }, 0);
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, []);
  const total = draft.reduce((sum, item) => sum + item.units, 0);
  const vial = state.vials.find((item) => item.id === selected);
  const used = (id: string) =>
    draft.filter((item) => item.vialId === id).reduce((sum, item) => sum + item.units, 0);
  const room = CHAMBER_CAPACITY - total;
  const available = vial ? vial.inventory - used(vial.id) : 0;
  const max = Math.min(available, room);
  const locked = pending || state.solved || pouring;
  const stopHold = () => {
    if (hold.current.timer !== null) window.clearTimeout(hold.current.timer);
    hold.current.timer = null;
  };
  const startHold = (delta: number) => {
    stopHold();
    hold.current.started = Date.now();
    hold.current.repeated = false;
    const repeat = () => {
      hold.current.repeated = true;
      setDose((value) => Math.max(DOSE_STEP, Math.min(max, value + delta)));
      hold.current.timer = window.setTimeout(
        repeat,
        Date.now() - hold.current.started >= 1000 ? 70 : 150,
      );
    };
    hold.current.timer = window.setTimeout(repeat, 450);
  };
  const clickDose = (delta: number) => {
    if (hold.current.repeated) {
      hold.current.repeated = false;
      return;
    }
    setDose((value) => Math.max(DOSE_STEP, Math.min(max, value + delta)));
  };
  useEffect(() => {
    if (rejected) setMurky(true);
  }, [rejected]);
  const change = (next: Pour[]) => {
    setMurky(false);
    onDraftChange(next);
  };
  const pour = () => {
    if (!vial || dose > max || dose < DOSE_STEP || locked) return;
    const next = [...draft, { vialId: vial.id, units: dose }];
    setRisen(next.length - 1);
    if (reducedMotion) change(next);
    else {
      const element = vialElements.current.get(vial.id);
      const beaker = beakerElement.current;
      if (element && beaker && typeof element.animate === "function") {
        const from = element.getBoundingClientRect(),
          to = beaker.getBoundingClientRect();
        const dx = to.left + to.width / 2 - (from.left + from.width / 2),
          dy = to.top - from.top;
        element.animate(
          [
            { transform: "translateY(-10px)" },
            { transform: `translate(${dx}px,${dy}px) rotate(-60deg)`, offset: 0.3 },
            { transform: `translate(${dx}px,${dy}px) rotate(-105deg)`, offset: 0.72 },
            { transform: "translateY(-10px)" },
          ],
          { duration: 380, easing: "ease-in-out" },
        );
      }
      setPouring(true);
      timer.current = window.setTimeout(() => {
        change(next);
        setPouring(false);
        timer.current = null;
      }, 380);
    }
  };
  const reorder = (from: number, to: number) => {
    if (to < 0 || to >= draft.length || locked) return;
    const next = [...draft];
    const [entry] = next.splice(from, 1);
    next.splice(to, 0, entry!);
    change(next);
    setPick(to);
  };
  const layers = draft.flatMap((entry) => {
    const item = state.vials.find((v) => v.id === entry.vialId);
    return item ? [{ color: item.color, units: entry.units }] : [];
  });
  const canPour = !!vial && !locked && dose >= DOSE_STEP && dose <= max;
  let pourLabel = "POUR";
  if (vial)
    pourLabel =
      room < DOSE_STEP
        ? "CHAMBER FULL"
        : max < DOSE_STEP
          ? `VIAL ${vial.id} EMPTY`
          : `POUR ${dose}u OF ${vial.id}`;
  return (
    <div className="bs-game">
      <VialDefs />
      <div
        className="shelf"
        style={{ "--n": state.vials.length } as CSSProperties}
        role="group"
        aria-label="Vials"
      >
        {state.vials.map((item, i) => {
          const availableUnits = item.inventory - used(item.id);
          const isSelected = selected === item.id;
          return (
            <button
              className="vial"
              ref={(element) => {
                if (element) vialElements.current.set(item.id, element);
                else vialElements.current.delete(item.id);
              }}
              key={item.id}
              disabled={locked}
              aria-pressed={isSelected}
              aria-label={`Vial ${item.id}, ${item.color} ${VIAL_GLYPH[item.color]} symbol, ${availableUnits} units left${isSelected ? `, selected, dose ${dose} units. Arrow keys change dose` : ""}`}
              onClick={() => {
                setSelected(item.id);
                setDose(DOSE_STEP);
              }}
              onKeyDown={(event) => {
                if (!isSelected || locked) return;
                if (event.key === "ArrowUp" || event.key === "ArrowRight") {
                  event.preventDefault();
                  setDose((value) => Math.min(max, value + DOSE_STEP));
                }
                if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
                  event.preventDefault();
                  setDose((value) => Math.max(DOSE_STEP, value - DOSE_STEP));
                }
              }}
            >
              <svg viewBox="0 0 60 120" aria-hidden="true">
                <VialArt
                  clipId={`${uid}-v${i}`}
                  color={item.color}
                  amount={availableUnits}
                  dose={isSelected ? dose : 0}
                  shape={i}
                />
              </svg>
              <span className="vtag">
                <span className="id">{item.id}</span>
                {item.color.toUpperCase()}
              </span>
              <span className={`vamt${availableUnits === 0 ? " zero" : ""}`}>
                <b>{availableUnits}</b>u
              </span>
            </button>
          );
        })}
      </div>
      {!state.solved && (
        <>
          <div className="dose" role="group" aria-label="Dose">
            <button
              className="sbtn"
              aria-label={`Less, minus ${DOSE_STEP} units`}
              disabled={!vial || dose <= DOSE_STEP || locked}
              onPointerDown={() => startHold(-DOSE_STEP)}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              onClick={() => clickDose(-DOSE_STEP)}
            >
              −
            </button>
            <div className="dose-read" aria-live="polite">
              <b>
                {vial ? dose : "—"}
                <small style={{ fontSize: 14 }}>u</small>
              </b>
              <small>
                {vial ? `DOSE OF ${vial.id} · ${vial.color.toUpperCase()}` : "TAP A VIAL"}
              </small>
            </div>
            <button
              className="sbtn"
              aria-label={`More, plus ${DOSE_STEP} units`}
              disabled={!vial || dose + DOSE_STEP > max || locked}
              onPointerDown={() => startHold(DOSE_STEP)}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              onClick={() => clickDose(DOSE_STEP)}
            >
              +
            </button>
          </div>
          <button className="pbtn pour-btn" disabled={!canPour} onClick={pour}>
            <HudIcon name="pour" />
            {pourLabel}
          </button>
        </>
      )}
      <div className={`bench${pouring ? " pouring" : ""}`}>
        <div className="beaker" ref={beakerElement}>
          <svg viewBox="-2 -2 174 206" aria-label="Mixing chamber" role="img">
            <ChamberArt
              clipId={`${uid}-chamber`}
              layers={layers}
              interactive
              picked={pick}
              risen={reducedMotion ? null : risen}
              stream={pouring && vial ? vial.color : null}
              fail={murky}
              solved={state.solved}
              onPick={setPick}
            />
          </svg>
          <span className="total" aria-live="polite">
            TOTAL <b>{total}</b> / {CHAMBER_CAPACITY}u
          </span>
        </div>
        <RecipeLadder
          draft={draft}
          vials={state.vials.map((item, i) => ({ id: item.id, color: item.color, shape: i }))}
          picked={pick}
          locked={locked}
          room={room}
          availableOf={(id) => state.vials.find((v) => v.id === id)!.inventory - used(id)}
          onPick={setPick}
          onMove={reorder}
          onAmount={(index, delta) =>
            change(
              draft.map((entry, i) =>
                i === index ? { ...entry, units: entry.units + delta } : entry,
              ),
            )
          }
          onRemove={(index) => {
            change(draft.filter((_, i) => i !== index));
            setPick(null);
          }}
        />
      </div>
      {state.solved ? (
        <div className="solved-plate solved-pop">
          <HudIcon name="lock" />
          MIXTURE STABILIZED
        </div>
      ) : (
        <div className="mix-actions">
          <button
            className="gbtn"
            disabled={!draft.length || locked}
            onClick={() => {
              change([]);
              setPick(null);
            }}
          >
            <HudIcon name="trash" />
            CLEAR
          </button>
          <button
            className="pbtn"
            disabled={!draft.length || locked}
            onClick={() => onSubmit(draft)}
          >
            <HudIcon name="lock" />
            SEAL &amp; SUBMIT
          </button>
        </div>
      )}
    </div>
  );
}
