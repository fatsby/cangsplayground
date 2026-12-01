import { describe, expect, it } from "vitest";
import {
  applyModuleAction,
  generateModule,
  projectModuleDefuser,
  projectModuleExpert,
} from "../src/modules/registry";

describe("module contract", () => {
  it("generates each module with separate role projections and rejects wrong action types", () => {
    for (const kind of ["wire", "keypad", "battery", "maze", "mixer"] as const) {
      const module = generateModule(kind, "easy", () => 0.4);
      expect(projectModuleDefuser(module)).toBeDefined();
      expect(projectModuleExpert(module)).toBeDefined();
      expect(applyModuleAction(module, { kind: "unknown" }).status).toBe("rejected");
    }
  });
  it("rejects malformed actions rather than converting them into strikes", () => {
    const wire = generateModule("wire", "easy", () => 0.4);
    expect(applyModuleAction(wire, { kind: "wire", id: 23 }).status).toBe("rejected");
    const maze = generateModule("maze", "easy", () => 0.4);
    expect(applyModuleAction(maze, { kind: "maze", direction: "teleport" }).status).toBe(
      "rejected",
    );
  });
});
