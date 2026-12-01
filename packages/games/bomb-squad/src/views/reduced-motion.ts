import type { Preferences } from "./settings";

/**
 * Whether animation should be skipped: the player's explicit choice wins, otherwise the system
 * `prefers-reduced-motion` setting decides. Phase deadlines never depend on this.
 */
export function prefersReducedMotion(motion: Preferences["motion"]): boolean {
  if (motion !== "system") return motion === "reduce";
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
