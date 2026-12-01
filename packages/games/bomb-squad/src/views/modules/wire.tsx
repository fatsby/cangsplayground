import { useId, useState } from "react";
import type { projectWireDefuser, WireColor } from "../../modules/wire";
import "../base.css";
import "./wire.css";

const hex: Record<WireColor, string> = {
  red: "#EF4444",
  blue: "#3B82F6",
  yellow: "#FACC15",
  green: "#22C55E",
  white: "#E5E7EB",
};
type State = ReturnType<typeof projectWireDefuser>;
export function WireWorkspace({
  state,
  revision,
  onCut,
  pending = false,
  selection,
  onSelectionChange,
}: {
  state: State;
  revision: number;
  onCut: (id: string) => void;
  pending?: boolean;
  selection?: string | null;
  onSelectionChange?: (id: string) => void;
}) {
  const [selected, setSelected] = useState<{ id: string; revision: number } | null>(null);
  const patternId = useId();
  const selectedId = onSelectionChange
    ? selection
    : selected?.revision === revision
      ? selected.id
      : null;
  const current = state.strips.find((strip) => strip.id === selectedId && !strip.cut);
  return (
    <div className="bs-game">
      <div className="wires" role="group" aria-label="Strips, top to bottom">
        {state.strips.map((strip, index) => {
          const number = String(index + 1).padStart(2, "0");
          const chosen = current?.id === strip.id;
          const color = strip.color.toUpperCase();
          const pattern =
            strip.color === "blue"
              ? "dash"
              : strip.color === "yellow"
                ? "dot"
                : strip.color === "green"
                  ? "stripe"
                  : null;
          return (
            <button
              key={strip.id}
              className={`wire${strip.cut ? " cut" : ""}`}
              aria-pressed={chosen}
              aria-label={`Strip ${number}, ${color}${strip.cut ? ", cut" : chosen ? ", selected" : ""}`}
              disabled={strip.cut || state.solved || pending}
              onClick={() =>
                onSelectionChange
                  ? onSelectionChange(strip.id)
                  : setSelected({ id: strip.id, revision })
              }
            >
              <span className="num">{number}</span>
              <svg viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <pattern
                    id={`${patternId}-${index}-dash`}
                    width="14"
                    height="10"
                    patternUnits="userSpaceOnUse"
                  >
                    <rect width="8" height="10" fill="rgba(0,0,0,.45)" />
                  </pattern>
                  <pattern
                    id={`${patternId}-${index}-dot`}
                    width="10"
                    height="10"
                    patternUnits="userSpaceOnUse"
                  >
                    <circle cx="5" cy="5" r="2.2" fill="rgba(0,0,0,.5)" />
                  </pattern>
                  <pattern
                    id={`${patternId}-${index}-stripe`}
                    width="8"
                    height="8"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(45)"
                  >
                    <rect width="3" height="8" fill="rgba(0,0,0,.4)" />
                  </pattern>
                </defs>
                {strip.cut ? (
                  <>
                    <path
                      d="M0 15H125q12 0 16 -9M162 24q4 -9 16 -9H300"
                      stroke={hex[strip.color]}
                      strokeWidth="10"
                      fill="none"
                      strokeLinecap="round"
                      opacity=".6"
                    />
                    <path d="M141 6l3 -4M159 26l-3 3" stroke="#FFBF47" strokeWidth="2" />
                  </>
                ) : (
                  <>
                    <path
                      d="M0 15H300"
                      stroke={hex[strip.color]}
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    {pattern && (
                      <path
                        d="M0 15H300"
                        stroke={`url(#${patternId}-${index}-${pattern})`}
                        strokeWidth="10"
                      />
                    )}
                    {strip.color === "white" && (
                      <path d="M0 15H300" stroke="#0B0C0F" strokeWidth="2" />
                    )}
                  </>
                )}
              </svg>
              <span className="lab">
                {color}
                {strip.cut ? (
                  <em>✓ CUT</em>
                ) : chosen ? (
                  <em style={{ color: "var(--accent)" }}>SELECTED</em>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      {state.solved ? (
        <div className="solved-plate solved-pop">MODULE SOLVED</div>
      ) : (
        <button
          className="pbtn"
          disabled={!current || pending}
          onClick={() => {
            if (current) onCut(current.id);
          }}
        >
          {current
            ? `CUT WIRE #${String(state.strips.indexOf(current) + 1).padStart(2, "0")}`
            : "SELECT A STRIP"}
        </button>
      )}
    </div>
  );
}
