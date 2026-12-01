import { bombShape } from "../lifecycle";
import type { Difficulty } from "../scoring";
import { assignModules, type Rng } from "../teams";
import { generateModule, type ModuleKind } from "./registry";
import { shortestMazePath } from "./maze";

export interface BombInput {
  pool: ModuleKind[];
  roster: string[];
  defuser: string;
  difficulty: Difficulty;
  timers: Record<Difficulty | "extra", number>;
  id: string;
}
const complexity: Record<ModuleKind, number> = {
  wire: 2,
  keypad: 2,
  battery: 3,
  maze: 4,
  mixer: 3,
};
export function generateBomb(input: BombInput, rng: Rng) {
  const kinds: ModuleKind[] = ["wire", "keypad", "battery", "maze", "mixer"];
  if (
    !input.id ||
    !input.pool.length ||
    input.pool.some((kind) => !kinds.includes(kind)) ||
    new Set(input.pool).size !== input.pool.length ||
    new Set(input.roster).size !== input.roster.length ||
    !input.roster.includes(input.defuser)
  )
    throw new Error("Invalid bomb configuration");
  const shape = bombShape(input.difficulty, input.roster.length, input.timers);
  const shuffled = [...input.pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.max(0, Math.min(i, Math.floor(rng() * (i + 1))));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  const fingerprints = new Set<string>();
  const generated = Array.from({ length: shape.modules }, (_, index) => {
    const kind = shuffled[index % shuffled.length]!;
    let puzzle = generateModule(kind, input.difficulty, rng);
    for (let retry = 0; retry < 8 && fingerprints.has(JSON.stringify(puzzle)); retry++)
      puzzle = generateModule(kind, input.difficulty, rng);
    if (puzzle.kind === "maze" && shortestMazePath(puzzle.state) === null)
      throw new Error("Invalid generated maze");
    fingerprints.add(JSON.stringify(puzzle));
    return {
      id: `${input.id}:${index + 1}`,
      revision: 1,
      difficulty: input.difficulty,
      errors: 0,
      puzzle,
      complexity: complexity[kind],
    };
  });
  const assignments = assignModules(
    input.roster.filter((id) => id !== input.defuser),
    generated,
    rng,
  );
  return {
    duration: shape.seconds,
    modules: generated.map((module) => ({
      ...module,
      owner: assignments.find((a) => a.moduleId === module.id)!.expertId,
    })),
  };
}
