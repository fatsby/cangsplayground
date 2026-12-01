import { useId, type KeyboardEvent } from "react";
import type { Direction, projectMazeDefuser } from "../../modules/maze";
import "./maze.css";
import "../base.css";

type MazeView = ReturnType<typeof projectMazeDefuser>;
export function MazeWorkspace({
  state,
  onMove,
  pending = false,
}: {
  state: MazeView;
  onMove: (direction: Direction) => void;
  pending?: boolean;
}) {
  const pattern = useId();
  const { position, goal, width, height, trail } = state;
  const disabled = (direction: Direction) =>
    pending ||
    state.solved ||
    (direction === "up" && position.y === 0) ||
    (direction === "down" && position.y === height - 1) ||
    (direction === "left" && position.x === 0) ||
    (direction === "right" && position.x === width - 1);
  const move = (direction: Direction) => {
    if (!disabled(direction)) onMove(direction);
  };
  const keyboard = (event: KeyboardEvent) => {
    const direction = (
      { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" } as const
    )[event.key as "ArrowUp"];
    if (direction) {
      event.preventDefault();
      move(direction);
    }
  };
  const coord = (p: { x: number; y: number }) => `${String.fromCharCode(65 + p.x)}${p.y + 1}`;
  const cell = 52,
    offset = 18,
    cx = (n: number) => offset + n * cell + cell / 2;
  return (
    <div className="maze-wrap">
      <div className="maze-meta">
        <span>
          <Icon path="M3 3h18v18H3zM3 9h12M9 15h12M9 9v6" /> NOW <b>{coord(position)}</b>
        </span>
        <span>
          <Icon path="M5 21V4M5 4h11l-2 4 2 4H5" /> EXIT <b>{coord(goal)}</b>
        </span>
      </div>
      <div
        className="maze"
        tabIndex={0}
        onKeyDown={keyboard}
        role="img"
        aria-label={`Maze grid. You are at ${coord(position)}, exit at ${coord(goal)}. ${state.forbiddenCells
          .map((value) => {
            const [x, y] = value.split(",").map(Number);
            return `Blocked cell ${coord({ x: x!, y: y! })}.`;
          })
          .join(" ")} ${state.blockedEdges
          .map((value) => {
            const points = value.split(":").map((part) => {
              const [x, y] = part.split(",").map(Number);
              return coord({ x: x!, y: y! });
            });
            return `Blocked edge ${points.join(" to ")}.`;
          })
          .join(" ")} ${trail.length - 1} valid moves.`}
      >
        <svg
          viewBox={`0 0 ${offset + width * cell + 2} ${offset + height * cell + 2}`}
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={pattern}
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="3" height="8" fill="rgba(0,0,0,.4)" />
            </pattern>
          </defs>
          {Array.from({ length: width }, (_, x) => (
            <text
              key={`x${x}`}
              x={cx(x)}
              y="12"
              textAnchor="middle"
              fontFamily="monospace"
              fontSize="10"
              fontWeight="700"
              fill="#94A3B8"
            >
              {String.fromCharCode(65 + x)}
            </text>
          ))}
          {Array.from({ length: height }, (_, y) => (
            <text
              key={`y${y}`}
              x="8"
              y={cx(y) + 4}
              textAnchor="middle"
              fontFamily="monospace"
              fontSize="10"
              fontWeight="700"
              fill="#94A3B8"
            >
              {y + 1}
            </text>
          ))}
          {Array.from({ length: width * height }, (_, i) => (
            <rect
              key={i}
              x={offset + (i % width) * cell + 1}
              y={offset + Math.floor(i / width) * cell + 1}
              width={cell - 2}
              height={cell - 2}
              rx={cell * 0.15}
              fill="#1B1E24"
            />
          ))}
          {trail.length > 1 && (
            <polyline
              points={trail.map((p) => `${cx(p.x)},${cx(p.y)}`).join(" ")}
              fill="none"
              stroke="rgba(255,191,71,.5)"
              strokeWidth={cell * 0.14}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={`${cell * 0.2} ${cell * 0.14}`}
            />
          )}
          {trail.slice(0, -1).map((p, i) => (
            <circle key={i} cx={cx(p.x)} cy={cx(p.y)} r={cell * 0.09} fill="#FFBF47" opacity=".7" />
          ))}
          {state.blockedEdges.map((edge) => {
            const [a, b] = edge.split(":").map((part) => part!.split(",").map(Number));
            if (!a || !b) return null;
            const x = (cx(a[0]!) + cx(b[0]!)) / 2;
            const y = (cx(a[1]!) + cx(b[1]!)) / 2;
            const horizontal = a[1] === b[1];
            return (
              <line
                key={edge}
                x1={horizontal ? x : x - cell * 0.32}
                y1={horizontal ? y - cell * 0.32 : y}
                x2={horizontal ? x : x + cell * 0.32}
                y2={horizontal ? y + cell * 0.32 : y}
                stroke="#EF4444"
                strokeWidth="4"
                strokeLinecap="round"
              />
            );
          })}
          {state.forbiddenCells.map((value) => {
            const [x, y] = value.split(",").map(Number);
            return (
              <g key={value}>
                <rect
                  x={offset + x! * cell + 3}
                  y={offset + y! * cell + 3}
                  width={cell - 6}
                  height={cell - 6}
                  rx="3"
                  fill={`url(#${pattern})`}
                  stroke="#EF4444"
                  strokeWidth="2"
                />
                <path
                  d={`M${offset + x! * cell + cell * 0.3} ${offset + y! * cell + cell * 0.3}l${cell * 0.4} ${cell * 0.4}m0 -${cell * 0.4}l-${cell * 0.4} ${cell * 0.4}`}
                  stroke="#EF4444"
                  strokeWidth="3"
                />
              </g>
            );
          })}
          <rect
            x={offset + goal.x * cell + 3}
            y={offset + goal.y * cell + 3}
            width={cell - 6}
            height={cell - 6}
            rx="4"
            fill="none"
            stroke="#22C55E"
            strokeWidth="3"
            strokeDasharray="4 3"
          />
          <svg
            x={offset + goal.x * cell + cell * 0.22}
            y={offset + goal.y * cell + cell * 0.2}
            width={cell * 0.56}
            height={cell * 0.56}
            viewBox="0 0 24 24"
          >
            <path d="M5 21V4M5 4h11l-2 4 2 4H5" stroke="#22C55E" strokeWidth="2.5" fill="none" />
          </svg>
          <g className="mz-p" transform={`translate(${cx(position.x)},${cx(position.y)})`}>
            <circle r={cell * 0.3} fill="#FFBF47" stroke="#0B0C0F" strokeWidth="2" />
            <circle r={cell * 0.1} fill="#0B0C0F" />
          </g>
        </svg>
      </div>
      {state.solved ? (
        <div className="solved-plate solved-pop">
          <Icon path="M5 21V4M5 4h11l-2 4 2 4H5" /> NAVIGATION COMPLETE
        </div>
      ) : (
        <div className="dpad" role="group" aria-label="Direction pad">
          {(
            [
              ["up", "u", "M12 19V5M5 12l7-7 7 7"],
              ["left", "l", "M19 12H5M12 5l-7 7 7 7"],
              ["right", "r", "M5 12h14M12 5l7 7-7 7"],
              ["down", "d", "M12 5v14M5 12l7 7 7-7"],
            ] as const
          ).map(([direction, cls, path]) => (
            <button
              key={direction}
              className={cls}
              aria-label={`Move ${direction}`}
              disabled={disabled(direction)}
              onClick={() => move(direction)}
            >
              <Icon path={path} />
            </button>
          ))}
          <span className="hub" aria-hidden="true">
            {trail.length - 1}
          </span>
        </div>
      )}
    </div>
  );
}
function Icon({ path }: { path: string }) {
  return (
    <svg
      className="bs-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}
