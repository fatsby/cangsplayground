import type { WireColor } from "../modules/wire";
import { GlyphShape, VIAL_GLYPH } from "./symbol-glyph";

/** Liquid colours for the fictional mixer materials, shared by the shelf, chamber and manual. */
export const LIQUID: Record<WireColor, string> = {
  red: "#F05252",
  blue: "#4C8DFF",
  yellow: "#F5C431",
  green: "#2FBF71",
  white: "#E5E7EB",
};
/** Four glass silhouettes (tube, flask, cone, bottle); vials cycle through them by shelf position. */
const VIAL_SHAPES = [
  "M16 4H44V12H41V100A11 11 0 0 1 19 100V12H16Z",
  "M23 4H37V12H35V54A28 28 0 1 1 25 54V12H23Z",
  "M23 4H37V12H35V44L54 104A6 6 0 0 1 48 112H12A6 6 0 0 1 6 104L25 44V12H23Z",
  "M24 4H36V12H35V26L48 36V108A4 4 0 0 1 44 112H16A4 4 0 0 1 12 108V36L25 26V12H24Z",
];
/** Chamber outline path and the largest amount it holds, shared with the dose maths. */
export const CHAMBER_OUTLINE =
  "M18 10H152V18H146V186A14 14 0 0 1 132 200H38A14 14 0 0 1 24 186V18H18Z";
export const CHAMBER_CAPACITY = 150;
const CHAMBER_FLOOR = 200;
const CHAMBER_HEIGHT = 160;
const VIAL_FILL_HEIGHT = 78;

/**
 * Glass vial on a 60x120 canvas: the liquid level shows the units still available, a hatched band
 * marks the dose about to be poured, and a plate shows the ID-symbol unless `mini` is set.
 */
export function VialArt({
  clipId,
  color,
  amount,
  dose = 0,
  shape,
  mini = false,
}: {
  clipId: string;
  color: WireColor;
  amount: number;
  dose?: number;
  shape: number;
  mini?: boolean;
}) {
  const path = VIAL_SHAPES[shape % VIAL_SHAPES.length]!;
  const level = Math.max(0, Math.min(1, amount / CHAMBER_CAPACITY));
  const top = 112 - level * VIAL_FILL_HEIGHT;
  const doseHeight =
    dose > 0 && amount > 0 ? (Math.min(dose, amount) / CHAMBER_CAPACITY) * VIAL_FILL_HEIGHT : 0;
  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <path d={path} />
        </clipPath>
      </defs>
      <path d={path} fill="rgba(255,255,255,.06)" />
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y={top} width="60" height={121 - top} fill={LIQUID[color]} />
        <ellipse cx="30" cy={top} rx="30" ry="2.5" fill="rgba(255,255,255,.4)" />
        {doseHeight > 0 && (
          <rect x="0" y={top} width="60" height={doseHeight} fill="url(#bs-hatch)" />
        )}
        <rect x="17" y="8" width="4" height="104" fill="rgba(255,255,255,.2)" />
      </g>
      <path d={path} fill="none" stroke="rgba(226,232,240,.8)" strokeWidth="2" />
      <rect x="21" y="0" width="18" height="8" rx="2" fill="#64748B" />
      {!mini && (
        <>
          <rect x="19" y="62" width="22" height="22" rx="3" fill="#F1F5F9" />
          <svg x="23" y="66" width="14" height="14" viewBox="0 0 100 100" fill="#0F172A">
            <GlyphShape id={VIAL_GLYPH[color]} />
          </svg>
        </>
      )}
      {doseHeight > 0 && (
        <path
          d={`M52 ${top + 1}h5v${doseHeight - 2}h-5`}
          stroke="#FFBF47"
          strokeWidth="2.5"
          fill="none"
        />
      )}
    </>
  );
}

/** Hatch pattern the dose band uses; rendered once per page by any `<svg>` that needs it. */
export function VialDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        <pattern
          id="bs-hatch"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="6" height="6" fill="rgba(255,255,255,.18)" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,.85)" strokeWidth="2.2" />
        </pattern>
      </defs>
    </svg>
  );
}

export interface ChamberLayer {
  color: WireColor;
  units: number;
}
/**
 * Mixing chamber on a 170x205 canvas. Layers stack bottom to top in pour order. `interactive`
 * adds the scale, per-layer order badge and symbol, and lets layers be picked for editing.
 * `fail` tints the mix murky with rising bubbles (a rejected mixture) and `solved` adds a green lid.
 */
export function ChamberArt({
  clipId,
  layers,
  interactive = false,
  picked = null,
  risen = null,
  stream = null,
  fail = false,
  solved = false,
  onPick,
}: {
  clipId: string;
  layers: ChamberLayer[];
  interactive?: boolean;
  picked?: number | null;
  risen?: number | null;
  stream?: WireColor | null;
  fail?: boolean;
  solved?: boolean;
  onPick?: (index: number) => void;
}) {
  let y = CHAMBER_FLOOR;
  const drawn = layers.map((layer, index) => {
    const height = (layer.units / CHAMBER_CAPACITY) * CHAMBER_HEIGHT;
    y -= height;
    return { layer, index, y, height };
  });
  const surface = y;
  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <path d="M24 18H146V186A14 14 0 0 1 132 200H38A14 14 0 0 1 24 186Z" />
        </clipPath>
      </defs>
      <path d={CHAMBER_OUTLINE} fill="rgba(255,255,255,.05)" />
      {stream && (
        <rect className="stream" x="80" y="0" width="10" height={surface} fill={LIQUID[stream]} />
      )}
      <g clipPath={`url(#${clipId})`} className={fail ? "murky" : undefined}>
        {drawn.map(({ layer, index, y: top, height }) => {
          const mid = top + height / 2;
          return (
            <g
              key={index}
              className={`layer${interactive && risen === index ? " rise" : ""}`}
              onClick={interactive && onPick ? () => onPick(index) : undefined}
            >
              <rect x="0" y={top} width="170" height={height} fill={LIQUID[layer.color]} />
              <rect x="0" y={top} width="170" height="1.5" fill="rgba(0,0,0,.45)" />
              {interactive && height >= 12 && (
                <>
                  <circle cx="122" cy={mid} r={Math.min(9, height / 2 - 1)} fill="#F1F5F9" />
                  <text
                    x="122"
                    y={mid + 3.5}
                    textAnchor="middle"
                    fontFamily="monospace"
                    fontWeight="800"
                    fontSize={Math.min(11, height - 3)}
                    fill="#0F172A"
                  >
                    {index + 1}
                  </text>
                  <svg
                    x="88"
                    y={mid - Math.min(7, height / 2 - 2)}
                    width={Math.min(14, height - 4)}
                    height={Math.min(14, height - 4)}
                    viewBox="0 0 100 100"
                    fill="rgba(15,23,42,.75)"
                  >
                    <GlyphShape id={VIAL_GLYPH[layer.color]} />
                  </svg>
                </>
              )}
              {interactive && picked === index && (
                <rect
                  x="28"
                  y={top + 1.5}
                  width="114"
                  height={height - 3}
                  fill="none"
                  stroke="#FFBF47"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                />
              )}
            </g>
          );
        })}
        <rect
          className="liquid-tint"
          x="0"
          y={surface}
          width="170"
          height={CHAMBER_FLOOR - surface}
          fill="#4A3B2E"
        />
        {fail && (
          <>
            <circle className="bubble" cx="60" cy={CHAMBER_FLOOR - 10} r="4" fill="#8B7355" />
            <circle
              className="bubble"
              cx="100"
              cy={CHAMBER_FLOOR - 6}
              r="3"
              fill="#8B7355"
              style={{ animationDelay: ".4s" }}
            />
            <circle
              className="bubble"
              cx="80"
              cy={CHAMBER_FLOOR - 14}
              r="5"
              fill="#8B7355"
              style={{ animationDelay: ".8s" }}
            />
          </>
        )}
        <rect x="30" y="20" width="6" height="176" fill="rgba(255,255,255,.15)" />
      </g>
      {interactive &&
        [50, 100, 150].map((tick) => {
          const ty = CHAMBER_FLOOR - (tick / CHAMBER_CAPACITY) * CHAMBER_HEIGHT;
          return (
            <g key={tick}>
              <path d={`M24 ${ty}h12`} stroke="rgba(226,232,240,.7)" strokeWidth="1.5" />
              <text
                x="14"
                y={ty + 3.5}
                textAnchor="end"
                fontFamily="monospace"
                fontSize="10"
                fill="#94A3B8"
              >
                {tick}
              </text>
            </g>
          );
        })}
      <path d={CHAMBER_OUTLINE} fill="none" stroke="rgba(226,232,240,.85)" strokeWidth="2.5" />
      {solved && (
        <>
          <rect x="14" y="0" width="142" height="12" rx="4" fill="#22C55E" />
          <path d="M76 6l6 4 10-8" stroke="#052E16" strokeWidth="3" fill="none" />
        </>
      )}
    </>
  );
}
