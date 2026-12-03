import { useEffect, useRef, useState } from "react";
import type { projectKeypadDefuser, SymbolId } from "../../modules/keypad";
import { HudIcon } from "../icons";
import { KEYPAD_SYMBOL_NAME, SymbolGlyph } from "../symbol-glyph";
import "../base.css";
import "./keypad.css";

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
          const name = KEYPAD_SYMBOL_NAME[id];
          return (
            <button
              key={id}
              className={`key${done ? " done" : ""}`}
              aria-label={`${name} key${done ? ", done" : ""}`}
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
              <SymbolGlyph id={id} />
              <span className="kname">{name.toUpperCase()}</span>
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
                aria-label={
                  id ? `Input ${index + 1}: ${KEYPAD_SYMBOL_NAME[id]}` : `Input ${index + 1}: empty`
                }
              >
                {id ? <SymbolGlyph id={id} /> : "?"}
              </span>
            </span>
          );
        })}
      </div>
      {state.solved && (
        <div className="solved-plate solved-pop">
          <HudIcon name="lock" />
          MODULE SOLVED
        </div>
      )}
    </div>
  );
}
