import { useRef } from "react";
import type { projectBatteryDefuser } from "../../modules/battery";
import type { WireColor } from "../../modules/wire";
import "../base.css";
import "./battery.css";
const colors: Record<WireColor, string> = {
  red: "#EF4444",
  blue: "#3B82F6",
  yellow: "#FACC15",
  green: "#22C55E",
  white: "#E5E7EB",
};
export function BatteryWorkspace({
  state,
  onToggle,
  pending = false,
}: {
  state: ReturnType<typeof projectBatteryDefuser>;
  onToggle: (id: string) => void;
  pending?: boolean;
}) {
  const gesture = useRef<{ x: number; id: string; on: boolean } | null>(null);
  const suppressClick = useRef(false);
  return (
    <div className="bs-game">
      <div className="units">
        {state.units.map((unit) => (
          <div className="unit" key={unit.id}>
            <h4>
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 3,
                  background: colors[unit.color],
                  display: "inline-block",
                }}
              />
              {unit.id} · {unit.color.toUpperCase()}
            </h4>
            <div className="ledrow" role="img" aria-label={`${unit.lights} lights on`}>
              {Array.from({ length: 3 }, (_, i) => (
                <i key={i} className={i < unit.lights ? "on" : ""} />
              ))}
              <b style={{ marginLeft: "auto", font: "800 12px var(--mono)" }}>{unit.lights}</b>
            </div>
            <button
              className={`sw${unit.active ? " on" : ""}`}
              role="switch"
              aria-checked={unit.active}
              aria-label={`Unit ${unit.id} ${unit.color.toUpperCase()}, ${unit.lights} lights`}
              disabled={state.solved || pending}
              onPointerDown={(event) => {
                gesture.current = { x: event.clientX, id: unit.id, on: unit.active };
              }}
              onPointerCancel={() => {
                gesture.current = null;
                suppressClick.current = true;
              }}
              onPointerUp={(event) => {
                const start = gesture.current;
                gesture.current = null;
                if (!start || start.id !== unit.id) return;
                const dx = event.clientX - start.x;
                suppressClick.current = true;
                if (Math.abs(dx) <= 6 || (start.on ? -dx : dx) > 13) onToggle(unit.id);
              }}
              onClick={(event) => {
                if (suppressClick.current && event.detail !== 0) {
                  suppressClick.current = false;
                  return;
                }
                suppressClick.current = false;
                if (event.detail === 0 || !gesture.current) onToggle(unit.id);
              }}
            >
              <span>OFF</span>
              <span className="track">
                <span className="knob" />
              </span>
              <span>ON</span>
            </button>
          </div>
        ))}
      </div>
      <div className="chips" aria-label="Confirmed actions">
        {Array.from({ length: state.required }, (_, i) => (
          <span className="chip" key={i}>
            {state.history[i] ?? "?"}
          </span>
        ))}
      </div>
      {state.solved && <div className="solved-plate solved-pop">SYSTEM STABLE</div>}
    </div>
  );
}
