import { afterEach, expect, it, vi } from "vitest";
import { GameAudio } from "../src/views/audio";
import { defaultPreferences } from "../src/views/settings";

afterEach(() => vi.unstubAllGlobals());
it("unlocks only when audio is enabled and does not play muted channels", () => {
  const start = vi.fn();
  const oscillator = { frequency: { value: 0 }, type: "", connect: vi.fn(), start, stop: vi.fn() };
  const gain = {
    gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
  };
  const constructor = vi.fn(function () {
    return {
      state: "running",
      currentTime: 0,
      destination: {},
      createOscillator: () => oscillator,
      createGain: () => gain,
      close: async () => {},
    };
  });
  vi.stubGlobal("AudioContext", constructor);
  const audio = new GameAudio();
  audio.unlock(defaultPreferences);
  expect(constructor).not.toHaveBeenCalled();
  audio.unlock({ ...defaultPreferences, timerAudio: true });
  audio.play("warning", { ...defaultPreferences, timerAudio: true }, true);
  audio.play("wrong", { ...defaultPreferences, timerAudio: true });
  expect(start).toHaveBeenCalledTimes(1);
  audio.close();
});

it("uses the prefixed audio constructor when the standard one is unavailable", () => {
  const constructor = vi.fn(function () {
    return { state: "running", close: async () => {} };
  });
  vi.stubGlobal("AudioContext", undefined);
  vi.stubGlobal("webkitAudioContext", constructor);
  const audio = new GameAudio();
  audio.unlock({ ...defaultPreferences, sfx: true });
  expect(constructor).toHaveBeenCalledOnce();
  expect(audio.ready).toBe(true);
  audio.close();
});
