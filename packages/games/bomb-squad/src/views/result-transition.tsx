import { useEffect, useRef, useState, type ReactNode } from "react";
import { HudIcon } from "./icons";
import "./result-transition.css";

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
    <div
      className={`bs-game bs-transition ${reduced ? "rm bs-reduced" : ""} ${haptic ? "bs-haptic" : ""} ${success ? "fx-ok" : "fx-arm"} ${stage === "impact" ? "fx-boom fx-quake" : ""} ${stage === "scorch" || (!success && stage === "stamp") ? "fx-scorch" : ""} ${stage === "stamp" ? "fx-end" : ""}`}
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
                d="M15 5L40 38L22 56L48 52L60 80L70 58L92 86"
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
              {success ? "ALL MODULES SOLVED" : reason === "time" ? "TIME RAN OUT" : "STRIKE LIMIT"}
            </small>
          </div>
        )}
      </div>
      <button className="fx-skip" ref={skip} onClick={onDone}>
        SKIP TO RESULT ›
      </button>
    </div>
  );
}
