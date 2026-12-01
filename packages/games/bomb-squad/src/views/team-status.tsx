import { HudIcon, type HudIconName } from "./icons";

/** Seconds left on a bomb timer, below which the ring is always drawn in the alarm colour. */
const URGENT_SECONDS = 10;
const AMBER_FRACTION = 0.5;
const RED_FRACTION = 0.25;
const RING_STROKE_OK = "#22C55E";

/**
 * Formats a number of seconds as `MM:SS`. Negative values clamp to zero and fractions are floored,
 * so a timer never shows a minus sign or a half second.
 */
export function clockText(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(whole / 60)).padStart(2, "0")}:${String(whole % 60).padStart(2, "0")}`;
}

const PHASE_LABELS: Record<string, string> = {
  active: "DEFUSING",
  volunteer: "PICKING DEFUSER",
  reveal: "PICKING DEFUSER",
  defused: "DEFUSED",
  exploded: "EXPLODED",
  paused: "PAUSED",
  waiting: "WAITING",
};

/** Upper-case caption of a team phase for the Host and Projector; unknown phases are shouted as-is. */
export function phaseLabel(phase: string): string {
  return PHASE_LABELS[phase] ?? phase.toUpperCase();
}

/** Icon that goes with a team phase caption. */
export function phaseIcon(phase: string): HudIconName {
  switch (phase) {
    case "active":
      return "bomb";
    case "volunteer":
    case "reveal":
      return "hand";
    case "defused":
      return "shield";
    case "exploded":
      return "burst";
    case "paused":
      return "pause";
    default:
      return "glass";
  }
}

/** Chip colour family of a phase: running (act), defused (ok), exploded (ex) or neutral (pz). */
export function phaseTone(phase: string): "act" | "ok" | "ex" | "pz" {
  if (phase === "active") return "act";
  if (phase === "defused") return "ok";
  if (phase === "exploded") return "ex";
  return "pz";
}

/**
 * Phase a team is shown in. A team whose bomb just ended is still in the server's `result` phase;
 * the Host and Projector show how it ended (defused or exploded) instead.
 */
export function displayPhase(team: { phase: string; outcome?: string | null }): string {
  return team.phase === "result" && team.outcome ? team.outcome : team.phase;
}

/** Caption pill showing a team phase with its icon, coloured by `phaseTone`. */
export function PhaseChip({ phase }: { phase: string }) {
  return (
    <span className={`phase-chip ${phaseTone(phase)}`}>
      <HudIcon name={phaseIcon(phase)} />
      {phaseLabel(phase)}
    </span>
  );
}

interface TeamRingProps {
  /** Team name, used in the accessible label. */
  name: string;
  phase: string;
  /** Whole seconds left on the bomb timer; only drawn while the phase is `active` or `paused`. */
  seconds: number;
  /** Full length of the bomb timer in seconds; a non-positive value draws an empty ring. */
  duration: number;
  attempt: number;
  difficulty: string;
  /** `mring` is the compact Host ring, `pring` the large Projector ring that also names the bomb. */
  variant: "mring" | "pring";
}

/**
 * Circular bomb timer of one team. While live it counts down and turns amber below half and red
 * below a quarter (or ten seconds) of the bomb time; otherwise it shows the phase icon, full green
 * for a defused bomb and empty for anything else.
 */
export function TeamRing({
  name,
  phase,
  seconds,
  duration,
  attempt,
  difficulty,
  variant,
}: TeamRingProps) {
  const live = phase === "active" || phase === "paused";
  const radius = variant === "pring" ? 54 : 28;
  const size = 2 * radius + 16;
  const circumference = 2 * Math.PI * radius;
  const fraction = duration > 0 ? Math.max(0, Math.min(1, seconds / duration)) : 0;
  const tone = !live
    ? ""
    : seconds <= URGENT_SECONDS || fraction <= RED_FRACTION
      ? "red"
      : fraction <= AMBER_FRACTION
        ? "amber"
        : "";
  const offset = live ? circumference * (1 - fraction) : phase === "defused" ? 0 : circumference;
  return (
    <div
      className={`${variant} ${tone}`}
      role="img"
      aria-label={`${name} ${live ? `time left ${clockText(seconds)}` : phaseLabel(phase)}`}
    >
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="trk" cx={size / 2} cy={size / 2} r={radius} />
        <circle
          className="val"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={phase === "defused" ? { stroke: RING_STROKE_OK } : undefined}
        />
      </svg>
      <b aria-hidden="true">{live ? clockText(seconds) : <HudIcon name={phaseIcon(phase)} />}</b>
      {variant === "pring" && (
        <small aria-hidden="true">
          {live ? `#${String(attempt).padStart(2, "0")} ${difficulty.toUpperCase()}` : ""}
        </small>
      )}
    </div>
  );
}

/** Row of squares, one per module of the bomb, filled for each solved module. */
export function ModulePips({
  solved,
  total,
  className,
}: {
  solved: number;
  total: number;
  className: "hpips" | "ppip";
}) {
  return (
    <span className={className} role="img" aria-label={`Solved ${solved} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < solved ? "d" : ""} />
      ))}
    </span>
  );
}

/** Row of lamps, one per allowed strike, lit for each strike taken. */
export function StrikeLamps({
  strikes,
  maxStrikes,
  className,
}: {
  strikes: number;
  maxStrikes: number;
  className: "hlamps" | "plamp";
}) {
  return (
    <span className={className} role="img" aria-label={`Strikes ${strikes} of ${maxStrikes}`}>
      {Array.from({ length: maxStrikes }, (_, i) => (
        <i key={i} className={i < strikes ? "u" : ""} />
      ))}
    </span>
  );
}
