import { useId } from "react";
import type { WireColor } from "../modules/wire";
import type { SymbolId } from "../modules/keypad";
import { SymbolGlyph, GlyphShape, VIAL_GLYPH } from "./symbol-glyph";
import { VialArt } from "./vial-art";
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

/**
 * Priority table of a manual, ranked from highest to lowest. Every row names its colour or symbol
 * in text as well as drawing it, so nothing relies on colour alone. Mixer rows show the vial
 * glyph and the units to pour for that colour.
 */
export function PriorityTable({
  kind,
  priority,
  units,
}: {
  kind: Kind;
  priority: string[];
  units?: number;
}) {
  const id = useId();
  if (kind === "keypad")
    return (
      <div className="symcols">
        <div
          className="symcol"
          role="img"
          aria-label={`Priority from top to bottom: ${priority.join(", ")}`}
        >
          <b>PRIORITY</b>
          {priority.map((symbol) => (
            <span key={symbol} className="symname">
              <SymbolGlyph id={symbol as SymbolId} className="" />
              {symbol.toUpperCase()}
            </span>
          ))}
        </div>
      </div>
    );
  return (
    <table className="rtable">
      <thead>
        <tr>
          <th scope="col">RANK</th>
          <th scope="col">{kind === "mixer" ? "POUR" : "COLOR"}</th>
        </tr>
      </thead>
      <tbody>
        {priority.map((item, rank) => {
          const color = item as WireColor;
          return (
            <tr key={item}>
              <th scope="row">{rank + 1}</th>
              <td>
                {kind === "mixer" ? (
                  <span className="ing" role="img" aria-label={`${units ?? 0} units of ${color}`}>
                    <svg viewBox="0 0 60 120" aria-hidden="true">
                      <VialArt
                        clipId={`${id}-${rank}`}
                        color={color}
                        amount={120}
                        shape={rank}
                        mini
                      />
                    </svg>
                    <svg className="ic fill" viewBox="0 0 100 100" aria-hidden="true">
                      <GlyphShape id={VIAL_GLYPH[color]} />
                    </svg>
                    {color.toUpperCase()}
                    {units !== undefined && <b>{units}u</b>}
                  </span>
                ) : (
                  <span className="seq">
                    <ColorSwatch color={color} bar={kind === "wire"} />
                    {color.toUpperCase()}
                  </span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
