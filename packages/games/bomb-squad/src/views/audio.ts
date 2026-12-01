import type { Preferences } from "./settings";

type Note = readonly [number, number, OscillatorType?];
const cues = {
  warning: [[880, .12]], countdown: [[1000, .08]],
  exploded: [[300, .25, "sawtooth"], [200, .25, "sawtooth"], [110, .5, "sawtooth"]],
  defused: [[523, .2], [659, .2], [784, .2], [1047, .9]],
  wrong: [[180, .2, "square"]], solved: [[660, .12], [990, .38]],
} satisfies Record<string, readonly Note[]>;

export class GameAudio {
  private context: AudioContext | null = null;
  get ready() { return this.context?.state === "running"; }
  unlock(prefs: Preferences) {
    if (!prefs.sfx && !prefs.timerAudio) return;
    try {
      this.context ??= new AudioContext();
      if (this.context.state === "suspended") void this.context.resume().catch(() => {});
    } catch { this.context = null; }
  }
  play(name: keyof typeof cues, prefs: Preferences, timer = false) {
    const context = this.context;
    if (!context || context.state !== "running" || !(timer ? prefs.timerAudio : prefs.sfx)) return;
    try {
      let time = context.currentTime;
      for (const [frequency, duration, type] of cues[name] as readonly Note[]) {
        const oscillator = context.createOscillator(), gain = context.createGain();
        oscillator.type = type ?? "triangle";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(Math.max(.0001, prefs.volume / 100 * .15), time);
        gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
        oscillator.connect(gain); gain.connect(context.destination);
        oscillator.start(time); oscillator.stop(time + duration + .02); time += duration * .9;
      }
    } catch { /* Audio is optional and must never interrupt gameplay. */ }
  }
  close() { if (this.context) void this.context.close().catch(() => {}); this.context = null; }
}
