import { useEffect, useRef, useState } from "react";
import type { projectKeypadDefuser, SymbolId } from "../../modules/keypad";
import "../base.css";
import "./keypad.css";

export function Symbol({ id }: { id: SymbolId }) {
  return (
    <svg className="sym" viewBox="0 0 100 100" aria-hidden="true">
      {id === "star" ? (
        <polygon points="50,6 62,38 95,38 68,58 78,92 50,72 22,92 32,58 5,38 38,38" />
      ) : id === "moon" ? (
        <path d="M66 8A44 44 0 1 0 66 92A36 36 0 1 1 66 8Z" />
      ) : id === "diamond" ? (
        <polygon points="50,5 88,50 50,95 12,50" />
      ) : id === "spade" ? (
        <path d="M50 6C30 34 9 44 13 64c4 16 25 17 33 6l-6 24h20l-6-24c8 11 29 10 33-6 4-20-17-30-37-58z" />
      ) : id === "tri" ? (
        <polygon points="50,8 94,90 6,90" />
      ) : (
        <path d="M38 6h24v32h32v24H62v32H38V62H6V38h32z" />
      )}
    </svg>
  );
}
export function KeypadWorkspace({
  state,
  onPress,
  pending = false,
  reducedMotion = false,
}: {
  state: ReturnType<typeof projectKeypadDefuser>;
  onPress: (id: SymbolId) => void;
  pending?: boolean;
  reducedMotion?: boolean;
}) {
  const layout = state.layout.join("|");
  const prior = useRef(layout);
  const [shuffling, setShuffling] = useState(false);
  useEffect(() => {
    if (prior.current === layout) return;
    prior.current = layout;
    if (reducedMotion) {
      setShuffling(false);
      return;
    }
    setShuffling(true);
    const timer = window.setTimeout(() => setShuffling(false), 300);
    return () => window.clearTimeout(timer);
  }, [layout, reducedMotion]);
  return (
    <div className="bs-game">
      <div className="keys" role="group" aria-label="Symbol keys">
        {state.layout.map((id) => {
          const done = state.completed.includes(id);
          return (
            <button
              key={id}
              className={`key${done ? " done" : ""}`}
              aria-label={`${id} key${done ? ", done" : ""}`}
              disabled={done || state.solved || pending || shuffling}
              onClick={() => onPress(id)}
            >
              <span className="kled" />
              {done && (
                <svg
                  className="kchk"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M5 12.5l4.5 4.5L19.5 7" />
                </svg>
              )}
              <Symbol id={id} />
              <span className="kname">{id.toUpperCase()}</span>
            </button>
          );
        })}
      </div>
      <div className="hist" aria-label="Your confirmed inputs">
        {state.layout.map((_, index) => {
          const id = state.completed[index];
          return (
            <span key={index} style={{ display: "contents" }}>
              {index > 0 && (
                <span className="arrow" aria-hidden="true">
                  ›
                </span>
              )}
              <span
                className={`slot${id ? " d" : ""}`}
                role="img"
                aria-label={id ? `Input ${index + 1}: ${id}` : `Input ${index + 1}: empty`}
              >
                {id ? <Symbol id={id} /> : "?"}
              </span>
            </span>
          );
        })}
      </div>
      {state.solved && <div className="solved-plate solved-pop">MODULE SOLVED</div>}
    </div>
  );
}
