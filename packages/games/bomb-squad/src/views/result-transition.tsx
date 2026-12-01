import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { HudIcon } from "./icons";
import "./result-transition.css";

/** Debris flung out of an explosion: deterministic so every phone and test sees the same burst. */
const SHARD_COUNT = 16;
const SHARDS = Array.from({ length: SHARD_COUNT }, (_, i) => {
  const angle = (i / SHARD_COUNT) * Math.PI * 2 + (i % 3) * 0.2;
  const distance = 140 + (i % 4) * 45;
  return {
    key: i,
    hot: i % 3 === 0,
    style: {
      "--dx": `${Math.round(Math.cos(angle) * distance)}px`,
      "--dy": `${Math.round(Math.sin(angle) * distance)}px`,
      "--r": `${(i * 67) % 360}deg`,
      "--s": `${9 + ((i * 7) % 15)}px`,
      animationDelay: `${(i % 5) * 18}ms`,
    } as CSSProperties,
  };
});
const CRACK_PATH =
  "M50 45L34 26L26 4M34 26L18 22M50 45L76 33L97 25M76 33L84 12M50 45L58 72L54 99M58 72L78 80M50 45L22 58L2 64M50 45L70 58L92 86";

/**
 * Plays the short end-of-bomb scene over the bomb (cause card, blast with debris and cracks, then a
 * DEFUSED or EXPLODED stamp) and calls `onDone` when it ends or when SKIP TO RESULT is pressed.
 * With `reduced` motion the blast is replaced by a still scorch and the stamp, with the same
 * timing the approved design uses (2.8s for a failure, 2.3s for a success). It only decorates:
 * the server outcome and score are already final when it starts.
 */
export function ResultTransition({
  reason,
  maxStrikes,
  reduced,
  haptic = false,
  onDone,
  children,
}: {
  reason: "time" | "strikes" | "defused";
  maxStrikes: number;
  reduced: boolean;
  haptic?: boolean;
  onDone: () => void;
  children: ReactNode;
}) {
  const [stage, setStage] = useState(reason === "defused" ? "success" : "cause");
  const skip = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    skip.current?.focus({ preventScroll: true });
    const timers: number[] = [];
    if (reason === "defused") {
      timers.push(window.setTimeout(() => setStage("stamp"), reduced ? 0 : 450));
      timers.push(window.setTimeout(onDone, 2300));
    } else if (reduced) {
      timers.push(window.setTimeout(() => setStage("stamp"), 1200));
      timers.push(window.setTimeout(onDone, 2800));
    } else {
      timers.push(window.setTimeout(() => setStage("impact"), 1100));
      timers.push(window.setTimeout(() => setStage("scorch"), 1650));
      timers.push(window.setTimeout(() => setStage("stamp"), 2250));
      timers.push(window.setTimeout(onDone, 3600));
    }
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [reason, reduced, onDone]);
  const success = reason === "defused";
  return (
    <div className={`bs-game${reduced ? " bs-reduced" : ""}${haptic ? " bs-haptic" : ""}`}>
      <div
        className={`bs-transition ${reduced ? "rm" : ""} ${success ? "fx-ok" : "fx-arm"} ${stage === "impact" ? "fx-boom fx-quake" : ""} ${stage === "scorch" || (!success && stage === "stamp") ? "fx-scorch" : ""} ${stage === "stamp" ? "fx-end" : ""}`}
      >
        <div inert>{children}</div>
        <div className="fx-layer" aria-live="assertive">
          {stage === "cause" && (
            <div className="fx-cause">
              <HudIcon name={reason === "time" ? "glass" : "x"} />
              {reason === "time" ? "TIME UP" : `STRIKE ${maxStrikes}/${maxStrikes}`}
              <small>{reason === "time" ? "00:00 — FUSE BURNT OUT" : "STRIKE LIMIT REACHED"}</small>
            </div>
          )}
          {!success && !reduced && stage === "impact" && (
            <>
              <div className="fx-glow" />
              <div className="fx-wave" />
              <div className="fx-wave" style={{ animationDelay: ".12s" }} />
              {SHARDS.map((shard) => (
                <span
                  key={shard.key}
                  className={`fx-shard${shard.hot ? " hot" : ""}`}
                  style={shard.style}
                />
              ))}
            </>
          )}
          {!success && (stage === "scorch" || stage === "stamp") && (
            <>
              <svg
                className="fx-crack"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d={CRACK_PATH}
                  stroke="rgba(0,0,0,.9)"
                  strokeWidth="3"
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <div className="fx-smoke" />
            </>
          )}
          {stage === "stamp" && (
            <div className={`fx-stamp${success ? " ok" : ""}`}>
              <HudIcon name={success ? "shield" : "burst"} />
              {success ? "DEFUSED" : "EXPLODED"}
              <small>
                {success
                  ? "ALL MODULES SOLVED"
                  : reason === "time"
                    ? "TIME RAN OUT"
                    : "STRIKE LIMIT"}
              </small>
            </div>
          )}
        </div>
        <button className="fx-skip" ref={skip} onClick={onDone}>
          SKIP TO RESULT ›
        </button>
      </div>
    </div>
  );
}
