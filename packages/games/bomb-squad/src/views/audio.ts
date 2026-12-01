import type { Preferences } from "./settings";

type Note = readonly [number, number, OscillatorType?];
const cues = {
  cut: [[520, 0.15, "sawtooth"]],
  key: [[660, 0.1]],
  toggle: [[440, 0.1]],
  move: [[520, 0.1]],
  warning: [[880, 0.12]],
  countdown: [[1000, 0.08]],
  exploded: [
    [300, 0.25, "sawtooth"],
    [200, 0.25, "sawtooth"],
    [110, 0.5, "sawtooth"],
  ],
  defused: [
    [523, 0.2],
    [659, 0.2],
    [784, 0.2],
    [1047, 0.9],
  ],
  wrong: [[180, 0.2, "square"]],
  solved: [
    [660, 0.12],
    [990, 0.38],
  ],
} satisfies Record<string, readonly Note[]>;

export class GameAudio {
  private context: AudioContext | null = null;
  get ready() {
    return this.context?.state === "running";
  }
  unlock(prefs: Preferences) {
    if (!prefs.sfx && !prefs.timerAudio) return;
    try {
      const AudioConstructor =
        globalThis.AudioContext ??
        (globalThis as typeof globalThis & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioConstructor) return;
      this.context ??= new AudioConstructor();
      if (this.context.state === "suspended") void this.context.resume().catch(() => {});
    } catch {
      this.context = null;
    }
  }
  play(name: keyof typeof cues, prefs: Preferences, timer = false) {
    const context = this.context;
    if (!context || context.state !== "running" || !(timer ? prefs.timerAudio : prefs.sfx)) return;
    try {
      let time = context.currentTime;
      for (const [frequency, duration, type] of cues[name] as readonly Note[]) {
        const oscillator = context.createOscillator(),
          gain = context.createGain();
        oscillator.type = type ?? "triangle";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(Math.max(0.0001, (prefs.volume / 100) * 0.15), time);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(time);
        oscillator.stop(time + duration + 0.02);
        time += duration * 0.9;
      }
    } catch {
      /* Audio is optional and must never interrupt gameplay. */
    }
  }
  close() {
    if (this.context) void this.context.close().catch(() => {});
    this.context = null;
  }
}
