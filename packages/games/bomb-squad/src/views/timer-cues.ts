/** Call with null after reconnect, pause or an initial render to avoid replaying skipped cues. */
export function timerCue(
  previous: number | null,
  current: number,
): "warning" | "countdown" | "expiry" | null {
  if (previous === null || !Number.isFinite(previous) || !Number.isFinite(current)) return null;
  const before = Math.max(0, Math.ceil(previous)),
    now = Math.max(0, Math.ceil(current));
  if (before - now !== 1) return null;
  if (now === 60 || now === 30) return "warning";
  if (now >= 1 && now <= 10) return "countdown";
  if (now === 0) return "expiry";
  return null;
}
