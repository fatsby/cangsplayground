import { describe, expect, it } from "vitest";
import { timerCue } from "../src/views/timer-cues";

describe("timer cues", () => {
  it("emits 60, 30, the last ten seconds and expiry only when each threshold is reached", () => {
    expect(timerCue(61, 60)).toBe("warning");
    expect(timerCue(31, 30)).toBe("warning");
    for (let second = 10; second >= 1; second--)
      expect(timerCue(second + 1, second)).toBe("countdown");
    expect(timerCue(1, 0)).toBe("expiry");
    expect(timerCue(null, 9)).toBeNull();
    expect(timerCue(61, 29)).toBeNull();
    expect(timerCue(10, 10)).toBeNull();
  });
});
