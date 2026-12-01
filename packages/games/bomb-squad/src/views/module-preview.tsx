import { useId } from "react";
import type { projectWireDefuser, WireColor } from "../modules/wire";
import type { projectKeypadDefuser } from "../modules/keypad";
import type { projectBatteryDefuser } from "../modules/battery";
import type { projectMazeDefuser } from "../modules/maze";
import type { Pour, projectMixerDefuser } from "../modules/mixer";
import { GlyphShape } from "./symbol-glyph";
import { ChamberArt, VialArt, VialDefs } from "./vial-art";

type Puzzle =
  | ReturnType<typeof projectWireDefuser>
  | ReturnType<typeof projectKeypadDefuser>
  | ReturnType<typeof projectBatteryDefuser>
  | ReturnType<typeof projectMazeDefuser>
  | ReturnType<typeof projectMixerDefuser>;
type PreviewKind = "wire" | "keypad" | "battery" | "maze" | "mixer";

/** Strip colours shared by the wire and battery artwork. */
export const STRIP_HEX: Record<WireColor, string> = {
  red: "#EF4444",
  blue: "#3B82F6",
  yellow: "#FACC15",
  green: "#22C55E",
  white: "#E5E7EB",
};
const BATTERY_LED_SLOTS = 3;
const MAZE_PREVIEW_CELL = 13;

function WirePreview({ state }: { state: ReturnType<typeof projectWireDefuser> }) {
  const height = state.strips.length * 13.5 + 4.5;
  return (
    <svg viewBox={`0 0 140 ${height}`} width="140" height={height}>
      {state.strips.map((strip, i) => {
        const y = 9 + i * 13.5;
        const color = STRIP_HEX[strip.color];
        return (
          <g key={strip.id}>
            <rect x="2" y={y - 4} width="6" height="8" rx="1" fill="#4B5563" />
            <rect x="132" y={y - 4} width="6" height="8" rx="1" fill="#4B5563" />
            {strip.cut ? (
              <path
                d={`M8 ${y}H58q6 0 8 -5M82 ${y + 5}q2 -5 8 -5H132`}
                stroke={color}
                strokeWidth="5"
                fill="none"
                strokeLinecap="round"
                opacity=".55"
              />
            ) : (
              <>
                <path d={`M8 ${y}H132`} stroke={color} strokeWidth="5" strokeLinecap="round" />
                {strip.color === "white" && (
                  <path d={`M8 ${y}H132`} stroke="#111" strokeWidth="1.5" />
                )}
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function KeypadPreview({ state }: { state: ReturnType<typeof projectKeypadDefuser> }) {
  const height = Math.ceil(state.layout.length / 2) * 34 + 2;
  return (
    <svg viewBox={`0 0 92 ${height}`} width="92" height={height}>
      {state.layout.map((id, i) => {
        const x = 4 + (i % 2) * 46;
        const y = 2 + Math.floor(i / 2) * 34;
        const done = state.completed.includes(id);
        return (
          <g key={id}>
            <rect
              x={x}
              y={y}
              width="40"
              height="30"
              rx="6"
              fill={done ? "#14532D" : "#323842"}
              stroke={done ? "#22C55E" : "#4B5563"}
            />
            <svg
              x={x + 12}
              y={y + 7}
              width="16"
              height="16"
              viewBox="0 0 100 100"
              fill={done ? "#86EFAC" : "#E2E8F0"}
            >
              <GlyphShape id={id} />
            </svg>
            {done && <circle cx={x + 34} cy={y + 6} r="3" fill="#22C55E" />}
          </g>
        );
      })}
    </svg>
  );
}

function BatteryPreview({ state }: { state: ReturnType<typeof projectBatteryDefuser> }) {
  const height = state.units.length * 21 + 3;
  return (
    <svg viewBox={`0 0 120 ${height}`} width="120" height={height}>
      {state.units.map((unit, i) => {
        const y = 4 + i * 21;
        return (
          <g key={unit.id}>
            <text
              x="4"
              y={y + 12}
              fontFamily="monospace"
              fontSize="11"
              fontWeight="700"
              fill="#CBD5E1"
            >
              {unit.id}
            </text>
            <rect x="16" y={y + 3} width="12" height="10" rx="2" fill={STRIP_HEX[unit.color]} />
            {Array.from({ length: BATTERY_LED_SLOTS }, (_, j) => (
              <circle
                key={j}
                cx={40 + j * 12}
                cy={y + 8}
                r="4"
                fill={j < unit.lights ? "#FFBF47" : "#1F2937"}
              />
            ))}
            <rect
              x="82"
              y={y + 1}
              width="30"
              height="14"
              rx="7"
              fill={unit.active ? "#14532D" : "#2A2E36"}
              stroke={unit.active ? "#22C55E" : "#4B5563"}
            />
            <circle
              cx={unit.active ? 104 : 90}
              cy={y + 8}
              r="5"
              fill={unit.active ? "#fff" : "#CBD5E1"}
            />
          </g>
        );
      })}
    </svg>
  );
}

function MazePreview({ state }: { state: ReturnType<typeof projectMazeDefuser> }) {
  const cell = MAZE_PREVIEW_CELL;
  const offset = 2;
  const width = offset + state.width * cell + 2;
  const height = offset + state.height * cell + 2;
  const center = (n: number) => offset + n * cell + cell / 2;
  const route = state.trail.map((point) => `${center(point.x)},${center(point.y)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width * 1.5} height={height * 1.5}>
      {Array.from({ length: state.width * state.height }, (_, i) => (
        <rect
          key={i}
          x={offset + (i % state.width) * cell + 1}
          y={offset + Math.floor(i / state.width) * cell + 1}
          width={cell - 2}
          height={cell - 2}
          rx={cell * 0.15}
          fill="#1B1E24"
        />
      ))}
      {state.trail.length > 1 && (
        <polyline
          points={route}
          fill="none"
          stroke="rgba(255,191,71,.5)"
          strokeWidth={cell * 0.14}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={`${cell * 0.2} ${cell * 0.14}`}
        />
      )}
      {state.trail.slice(0, -1).map((point, i) => (
        <circle
          key={i}
          cx={center(point.x)}
          cy={center(point.y)}
          r={cell * 0.09}
          fill="#FFBF47"
          opacity=".7"
        />
      ))}
      {state.forbiddenCells.map((value) => {
        const [x, y] = value.split(",").map(Number) as [number, number];
        const left = offset + x * cell;
        const top = offset + y * cell;
        return (
          <g key={value}>
            <rect
              x={left + 3}
              y={top + 3}
              width={cell - 6}
              height={cell - 6}
              rx="3"
              fill="rgba(239,68,68,.12)"
              stroke="#EF4444"
              strokeWidth="1"
            />
            <path
              d={`M${left + cell * 0.3} ${top + cell * 0.3}l${cell * 0.4} ${cell * 0.4}M${left + cell * 0.7} ${top + cell * 0.3}l-${cell * 0.4} ${cell * 0.4}`}
              stroke="#EF4444"
              strokeWidth="1.5"
            />
          </g>
        );
      })}
      <rect
        x={offset + state.goal.x * cell + 3}
        y={offset + state.goal.y * cell + 3}
        width={cell - 6}
        height={cell - 6}
        rx="4"
        fill="none"
        stroke="#22C55E"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
      <circle
        cx={center(state.position.x)}
        cy={center(state.position.y)}
        r={cell * 0.3}
        fill="#FFBF47"
        stroke="#0B0C0F"
        strokeWidth="2"
      />
      <circle
        cx={center(state.position.x)}
        cy={center(state.position.y)}
        r={cell * 0.1}
        fill="#0B0C0F"
      />
    </svg>
  );
}

function MixerPreview({
  state,
  draft,
  wide,
}: {
  state: ReturnType<typeof projectMixerDefuser>;
  draft: Pour[];
  wide: boolean;
}) {
  const id = useId();
  const shelf = state.vials.length * 30;
  const width = Math.max(wide ? 210 : 180, shelf + 56);
  const layers = draft.flatMap((pour) => {
    const vial = state.vials.find((item) => item.id === pour.vialId);
    return vial ? [{ color: vial.color, units: pour.units }] : [];
  });
  return (
    <svg viewBox={`0 0 ${width} 64`} width={width} height="64">
      {state.vials.map((vial, i) => {
        const used = draft
          .filter((pour) => pour.vialId === vial.id)
          .reduce((sum, pour) => sum + pour.units, 0);
        return (
          <svg key={vial.id} x={i * 30} y="2" width="28" height="56" viewBox="0 0 60 120">
            <VialArt
              clipId={`${id}-v${i}`}
              color={vial.color}
              amount={vial.inventory - used}
              shape={i}
              mini
            />
          </svg>
        );
      })}
      <svg x={shelf + 4} y="0" width="52" height="64" viewBox="0 0 170 210">
        <ChamberArt clipId={`${id}-c`} layers={layers} solved={state.solved} />
      </svg>
    </svg>
  );
}

/**
 * Read-only miniature of a module for the Defuser's bomb overview. It draws the same visible
 * state as the full workspace and nothing more (no hidden walls, answers or next step).
 */
export function ModulePreview({
  kind,
  puzzle,
  draft = [],
  wide = false,
}: {
  kind: PreviewKind;
  puzzle: Puzzle;
  draft?: Pour[];
  wide?: boolean;
}) {
  switch (kind) {
    case "wire":
      return <WirePreview state={puzzle as ReturnType<typeof projectWireDefuser>} />;
    case "keypad":
      return <KeypadPreview state={puzzle as ReturnType<typeof projectKeypadDefuser>} />;
    case "battery":
      return <BatteryPreview state={puzzle as ReturnType<typeof projectBatteryDefuser>} />;
    case "maze":
      return <MazePreview state={puzzle as ReturnType<typeof projectMazeDefuser>} />;
    case "mixer":
      return (
        <>
          <VialDefs />
          <MixerPreview
            state={puzzle as ReturnType<typeof projectMixerDefuser>}
            draft={draft}
            wide={wide}
          />
        </>
      );
  }
}
