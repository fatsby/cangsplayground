import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { Pour, projectMixerDefuser } from "../../modules/mixer";
import type { WireColor } from "../../modules/wire";
import "../base.css";
import "./mixer.css";

const colors: Record<WireColor, string> = {
  red: "#F05252",
  blue: "#4C8DFF",
  yellow: "#F5C431",
  green: "#2FBF71",
  white: "#E5E7EB",
};
const shapes = [
  "M16 4H44V12H41V100A11 11 0 0 1 19 100V12H16Z",
  "M23 4H37V12H35V54A28 28 0 1 1 25 54V12H23Z",
  "M23 4H37V12H35V44L54 104A6 6 0 0 1 48 112H12A6 6 0 0 1 6 104L25 44V12H23Z",
  "M24 4H36V12H35V26L48 36V108A4 4 0 0 1 44 112H16A4 4 0 0 1 12 108V36L25 26V12H24Z",
];
type MixerView = ReturnType<typeof projectMixerDefuser>;
export function MixerWorkspace({
  state,
  draft,
  onDraftChange,
  onSubmit,
  pending = false,
  reducedMotion = false,
}: {
  state: MixerView;
  draft: Pour[];
  onDraftChange: (draft: Pour[]) => void;
  onSubmit: (draft: Pour[]) => void;
  pending?: boolean;
  reducedMotion?: boolean;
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
  const drag = useRef<number | null>(null);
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
  const room = 150 - total;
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
      setDose((value) => Math.max(10, Math.min(max, value + delta)));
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
    setDose((value) => Math.max(10, Math.min(max, value + delta)));
  };
  const change = (next: Pour[]) => onDraftChange(next);
  const pour = () => {
    if (!vial || dose > max || dose < 10 || locked) return;
    const next = [...draft, { vialId: vial.id, units: dose }];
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
  return (
    <div className="bs-game">
      <div className="shelf" style={{ "--n": state.vials.length } as CSSProperties}>
        {state.vials.map((item, i) => {
          const availableUnits = item.inventory - used(item.id),
            path = shapes[i % shapes.length]!;
          const top = 112 - (Math.max(0, availableUnits) / 150) * 78;
          const clip = `${uid}-${i}`;
          return (
            <button
              className="vial"
              ref={(element) => {
                if (element) vialElements.current.set(item.id, element);
                else vialElements.current.delete(item.id);
              }}
              key={item.id}
              disabled={locked}
              aria-pressed={selected === item.id}
              aria-label={`Vial ${item.id}, ${item.color.toUpperCase()}, ${availableUnits} units left`}
              onClick={() => {
                setSelected(item.id);
                setDose(10);
              }}
              onKeyDown={(event) => {
                if (selected !== item.id || locked) return;
                if (event.key === "ArrowUp" || event.key === "ArrowRight") {
                  event.preventDefault();
                  setDose((value) => Math.min(max, value + 10));
                }
                if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
                  event.preventDefault();
                  setDose((value) => Math.max(10, value - 10));
                }
              }}
            >
              <svg viewBox="0 0 60 120" aria-hidden="true">
                <defs>
                  <clipPath id={clip}>
                    <path d={path} />
                  </clipPath>
                </defs>
                <path d={path} fill="rgba(255,255,255,.06)" />
                <g clipPath={`url(#${clip})`}>
                  <rect x="0" y={top} width="60" height={121 - top} fill={colors[item.color]} />
                  <ellipse cx="30" cy={top} rx="30" ry="2.5" fill="rgba(255,255,255,.4)" />
                  <rect x="17" y="8" width="4" height="104" fill="rgba(255,255,255,.2)" />
                </g>
                <path d={path} fill="none" stroke="rgba(226,232,240,.8)" strokeWidth="2" />
                <rect x="21" y="0" width="18" height="8" rx="2" fill="#64748B" />
              </svg>
              <span className="vtag">
                <span className="id">{item.id}</span>
                {item.color.toUpperCase()}
              </span>
              <span className="vamt">
                <b>{availableUnits}</b>u
              </span>
            </button>
          );
        })}
      </div>
      <div className="dose" role="group" aria-label="Dose">
        <button
          className="sbtn"
          aria-label="Less, minus 10 units"
          disabled={!vial || dose <= 10 || locked}
          onPointerDown={() => startHold(-10)}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onClick={() => clickDose(-10)}
        >
          −
        </button>
        <div className="dose-read" aria-live="polite">
          <b>
            {vial ? dose : "—"}
            <small style={{ fontSize: 14 }}>u</small>
          </b>
          <small>{vial ? `DOSE OF ${vial.id} · ${vial.color.toUpperCase()}` : "TAP A VIAL"}</small>
        </div>
        <button
          className="sbtn"
          aria-label="More, plus 10 units"
          disabled={!vial || dose + 10 > max || locked}
          onPointerDown={() => startHold(10)}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onClick={() => clickDose(10)}
        >
          +
        </button>
      </div>
      <button className="pbtn pour-btn" disabled={!vial || dose > max || locked} onClick={pour}>
        {vial ? `POUR ${dose}u OF ${vial.id}` : "POUR"}
      </button>
      <div className={`bench${pouring ? " pouring" : ""}`}>
        <div className="beaker" ref={beakerElement}>
          <svg viewBox="0 0 170 205" aria-label="Mixing chamber" role="img">
            <defs>
              <clipPath id={`${uid}-chamber`}>
                <path d="M24 18H146V186A14 14 0 0 1 132 200H38A14 14 0 0 1 24 186Z" />
              </clipPath>
            </defs>
            <path
              d="M18 10H152V18H146V186A14 14 0 0 1 132 200H38A14 14 0 0 1 24 186V18H18Z"
              fill="rgba(255,255,255,.05)"
            />
            {pouring && vial && (
              <rect
                className="stream"
                x="80"
                y="0"
                width="10"
                height={200 - (total / 150) * 160}
                fill={colors[vial.color]}
              />
            )}
            <g clipPath={`url(#${uid}-chamber)`}>
              {draft.map((entry, i) => {
                const item = state.vials.find((v) => v.id === entry.vialId);
                const y =
                  200 -
                  (draft.slice(0, i + 1).reduce((sum, layer) => sum + layer.units, 0) / 150) * 160;
                return (
                  <g className="layer" key={i} onClick={() => setPick(i)}>
                    <rect
                      x="0"
                      y={y}
                      width="170"
                      height={(entry.units / 150) * 160}
                      fill={item ? colors[item.color] : "transparent"}
                    />
                    <rect x="0" y={y} width="170" height="1.5" fill="rgba(0,0,0,.45)" />
                  </g>
                );
              })}
              <rect x="30" y="20" width="6" height="176" fill="rgba(255,255,255,.15)" />
            </g>
            <path
              d="M18 10H152V18H146V186A14 14 0 0 1 132 200H38A14 14 0 0 1 24 186V18H18Z"
              fill="none"
              stroke="rgba(226,232,240,.85)"
              strokeWidth="2.5"
            />
          </svg>
          <span className="total">
            <b>{total}</b> / 150u
          </span>
        </div>
        <div>
          {draft.length ? (
            <ol className="ladder" aria-label="Recipe draft, in pour order">
              {draft.map((entry, i) => (
                <li
                  key={i}
                  data-layer-index={i}
                  draggable={!locked}
                  onDragStart={() => {
                    drag.current = i;
                  }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (drag.current !== null) reorder(drag.current, i);
                    drag.current = null;
                  }}
                >
                  <button className="rung" aria-pressed={pick === i} onClick={() => setPick(i)}>
                    <span className="ord">{i + 1}</span>
                    <span
                      className="grip"
                      role="img"
                      aria-label={`Drag layer ${i + 1}`}
                      style={{ touchAction: "none" }}
                      onPointerDown={(event) => {
                        if (locked || event.pointerType === "mouse") return;
                        event.preventDefault();
                        event.stopPropagation();
                        drag.current = i;
                        event.currentTarget.setPointerCapture?.(event.pointerId);
                      }}
                      onPointerUp={(event) => {
                        if (drag.current === null || event.pointerType === "mouse") return;
                        event.preventDefault();
                        event.stopPropagation();
                        const target = document
                          .elementFromPoint(event.clientX, event.clientY)
                          ?.closest<HTMLElement>("[data-layer-index]");
                        const destination = Number(target?.dataset.layerIndex);
                        if (target && Number.isInteger(destination) && destination !== drag.current)
                          reorder(drag.current, destination);
                        drag.current = null;
                      }}
                      onPointerCancel={() => {
                        drag.current = null;
                      }}
                    >
                      ⋮⋮
                    </span>
                    <span>{entry.vialId}</span>
                    <b>{entry.units}u</b>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <div className="ladder-empty">
              ORDER SHOWS HERE
              <br />
              1st pour = bottom layer
            </div>
          )}
          {pick !== null && draft[pick] && (
            <div className="tools">
              <button
                aria-label="Move layer up"
                disabled={pick === 0 || locked}
                onClick={() => reorder(pick, pick - 1)}
              >
                ↑
              </button>
              <button
                aria-label="Move layer down"
                disabled={pick === draft.length - 1 || locked}
                onClick={() => reorder(pick, pick + 1)}
              >
                ↓
              </button>
              <button
                aria-label="Decrease layer"
                disabled={draft[pick]!.units <= 10 || locked}
                onClick={() =>
                  change(
                    draft.map((entry, i) =>
                      i === pick ? { ...entry, units: entry.units - 10 } : entry,
                    ),
                  )
                }
              >
                −
              </button>
              <button
                aria-label="Increase layer"
                disabled={
                  room < 10 ||
                  state.vials.find((v) => v.id === draft[pick]!.vialId)!.inventory -
                    used(draft[pick]!.vialId) <
                    10 ||
                  locked
                }
                onClick={() =>
                  change(
                    draft.map((entry, i) =>
                      i === pick ? { ...entry, units: entry.units + 10 } : entry,
                    ),
                  )
                }
              >
                +
              </button>
              <button
                aria-label="Remove layer"
                disabled={locked}
                onClick={() => {
                  change(draft.filter((_, i) => i !== pick));
                  setPick(null);
                }}
              >
                ×
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="mix-actions">
        <button
          disabled={!draft.length || locked}
          onClick={() => {
            change([]);
            setPick(null);
          }}
        >
          CLEAR
        </button>
        <button className="pbtn" disabled={!draft.length || locked} onClick={() => onSubmit(draft)}>
          SUBMIT
        </button>
      </div>
    </div>
  );
}
