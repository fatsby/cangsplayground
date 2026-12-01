const CELL = 44;
const LEFT = 24;
const TOP = 18;

/**
 * The Expert's wall map: coordinates and walls only. It never shows the Defuser's position, the
 * exit or any route, and "up" is always the top of the screen. `zoom` scales the drawing; the
 * surrounding sheet scrolls so zooming never pushes the HUD off screen.
 */
export function MazeWallMap({
  width,
  height,
  walls,
  zoom,
}: {
  width: number;
  height: number;
  walls: string[];
  zoom: number;
}) {
  return (
    <svg
      viewBox={`0 0 ${width * CELL + 30} ${height * CELL + 30}`}
      style={{ width: `${zoom * 100}%`, minWidth: 220 }}
      role="img"
      aria-label={`Wall map, ${width} by ${height} grid, columns A to ${String.fromCharCode(64 + width)}, rows 1 to ${height}`}
    >
      <rect
        x={LEFT}
        y={TOP}
        width={width * CELL}
        height={height * CELL}
        fill="#FBFAF7"
        stroke="#1E293B"
        strokeWidth="3"
      />
      {Array.from({ length: width * height }, (_, index) => (
        <circle
          key={index}
          cx={LEFT + (index % width) * CELL + CELL / 2}
          cy={TOP + Math.floor(index / width) * CELL + CELL / 2}
          r="2"
          fill="#94A3B8"
        />
      ))}
      {Array.from({ length: width }, (_, x) => (
        <text
          key={`x${x}`}
          x={LEFT + x * CELL + CELL / 2}
          y="12"
          textAnchor="middle"
          fontFamily="monospace"
          fontWeight="800"
          fontSize="11"
          fill="#475569"
        >
          {String.fromCharCode(65 + x)}
        </text>
      ))}
      {Array.from({ length: height }, (_, y) => (
        <text
          key={`y${y}`}
          x="10"
          y={TOP + y * CELL + CELL / 2 + 4}
          textAnchor="middle"
          fontFamily="monospace"
          fontWeight="800"
          fontSize="11"
          fill="#475569"
        >
          {y + 1}
        </text>
      ))}
      {walls.map((edge) => {
        const [from, to] = edge.split(":").map((point) => point.split(",").map(Number));
        const [ax, ay] = from ?? [];
        const [bx, by] = to ?? [];
        if (ax === undefined || ay === undefined || bx === undefined || by === undefined)
          return null;
        // A wall between horizontal neighbours is a vertical line, and the other way round.
        const vertical = ax !== bx;
        return (
          <line
            key={edge}
            x1={LEFT + (vertical ? Math.max(ax, bx) : ax) * CELL}
            x2={LEFT + (vertical ? Math.max(ax, bx) : ax + 1) * CELL}
            y1={TOP + (vertical ? ay : Math.max(ay, by)) * CELL}
            y2={TOP + (vertical ? ay + 1 : Math.max(ay, by)) * CELL}
            stroke="#1E293B"
            strokeWidth="5"
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}
