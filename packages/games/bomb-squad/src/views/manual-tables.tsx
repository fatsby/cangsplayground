import { useState } from "react";
import type { WireColor } from "../modules/wire";
import type { SymbolId } from "../modules/keypad";
import { KEYPAD_SYMBOL_NAME, SymbolGlyph, VIAL_GLYPH } from "./symbol-glyph";
import { STRIP_HEX } from "./module-preview";

type Kind = "wire" | "keypad" | "battery" | "mixer";

function ColorSwatch({ color, bar }: { color: WireColor; bar: boolean }) {
  return (
    <svg
      viewBox={bar ? "0 0 60 12" : "0 0 14 14"}
      width={bar ? 60 : 14}
      height={bar ? 12 : 14}
      aria-hidden="true"
    >
      <rect
        width={bar ? 60 : 14}
        height={bar ? 12 : 14}
        rx={bar ? 6 : 3}
        fill={STRIP_HEX[color]}
        stroke={color === "white" ? "#475569" : "none"}
      />
    </svg>
  );
}

/** Ranks stay fixed while the Expert marks rows for their own reference. */
export function PriorityTable({ kind, priority }: { kind: Kind; priority: string[] }) {
  const [marked, setMarked] = useState<string[]>([]);
  return (
    <table className="rtable">
      <thead>
        <tr>
          <th scope="col">RANK</th>
          <th scope="col">{kind === "keypad" ? "SYMBOL" : "COLOR"}</th>
        </tr>
      </thead>
      <tbody>
        {priority.map((item, rank) => {
          const color = item as WireColor;
          return (
            <tr key={item}>
              <th scope="row">{rank + 1}</th>
              <td>
                <button
                  type="button"
                  className="manual-row"
                  aria-pressed={marked.includes(item)}
                  onClick={() =>
                    setMarked((items) =>
                      items.includes(item)
                        ? items.filter((value) => value !== item)
                        : [...items, item],
                    )
                  }
                >
                  {kind === "keypad" ? (
                    <SymbolGlyph id={item as SymbolId} />
                  ) : kind === "mixer" ? (
                    <SymbolGlyph id={VIAL_GLYPH[color]} />
                  ) : (
                    <ColorSwatch color={color} bar={kind === "wire"} />
                  )}
                  {kind === "keypad"
                    ? KEYPAD_SYMBOL_NAME[item as SymbolId].toUpperCase()
                    : item.toUpperCase()}
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
