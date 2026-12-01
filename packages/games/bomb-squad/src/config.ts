import { z } from "zod";

export const moduleTypes = ["wire", "keypad", "battery", "maze", "mixer"] as const;
export const configSchema = z
  .object({
    minTeamSize: z.number().int().min(2).max(8).default(3),
    maxTeamSize: z.number().int().min(2).max(8).default(5),
    difficulty: z.enum(["progressive", "easy", "medium", "hard"]).default("progressive"),
    sessionMode: z.enum(["count", "duration", "endless"]).default("count"),
    bombCount: z.number().int().positive().default(5),
    sessionMinutes: z.number().positive().default(30),
    penalty: z.enum(["strike-only", "strike-reset", "adaptive"]).default("strike-only"),
    maxStrikes: z.number().int().positive().default(3),
    modulePool: z
      .array(z.enum(moduleTypes))
      .min(1)
      .default([...moduleTypes]),
    easySeconds: z.number().positive().default(360),
    mediumSeconds: z.number().positive().default(420),
    hardSeconds: z.number().positive().default(480),
    extraSeconds: z.number().nonnegative().default(60),
  })
  .refine((config) => config.minTeamSize <= config.maxTeamSize, {
    path: ["minTeamSize"],
    message: "Minimum exceeds maximum",
  });
export type Config = z.infer<typeof configSchema>;
export function validateConfig(input: unknown) {
  return configSchema.safeParse(input);
}
