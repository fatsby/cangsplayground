import { shuffle } from "@cangsplayground/core";

export type Rng = () => number;
export interface ModuleSummary {
  id: string;
  complexity: number;
}
export interface Assignment {
  moduleId: string;
  expertId: string;
}

export function partitionTeams(playerIds: string[], min: number, max: number) {
  if (
    !Number.isInteger(min) ||
    !Number.isInteger(max) ||
    min < 2 ||
    max > 8 ||
    min > max ||
    new Set(playerIds).size !== playerIds.length
  )
    throw new Error("Invalid team partition");
  const count = Math.ceil(playerIds.length / max);
  const eligible = Math.min(playerIds.length, Math.floor(playerIds.length / min) * max);
  const actualTeams = Math.min(count, Math.floor(eligible / min));
  if (!actualTeams) return { teams: [] as string[][], waiting: [...playerIds] };
  const assigned = Math.min(playerIds.length, actualTeams * max);
  const size = Math.floor(assigned / actualTeams);
  const extra = assigned % actualTeams;
  let offset = 0;
  const teams = Array.from({ length: actualTeams }, (_, i) => {
    const end = offset + size + (i < extra ? 1 : 0);
    const team = playerIds.slice(offset, end);
    offset = end;
    return team;
  });
  return { teams, waiting: playerIds.slice(offset) };
}

export function assignModules(experts: string[], modules: ModuleSummary[], rng: Rng): Assignment[] {
  if (
    !experts.length ||
    modules.length < experts.length ||
    new Set(experts).size !== experts.length ||
    new Set(modules.map((m) => m.id)).size !== modules.length ||
    modules.some((m) => !Number.isFinite(m.complexity) || m.complexity < 0)
  )
    throw new Error("Invalid assignment");
  // With one module per Expert, every matching has the same load distribution.
  if (modules.length === experts.length) {
    const owners = shuffle(experts, { next: rng, int: (max) => Math.floor(rng() * max) });
    return modules.map((module, index) => ({ moduleId: module.id, expertId: owners[index]! }));
  }
  const low = Math.floor(modules.length / experts.length);
  const high = Math.ceil(modules.length / experts.length);
  const counts = experts.map(() => 0);
  const loads = experts.map(() => 0);
  const choices: number[][] = [];
  let bestRange = Infinity;
  let bestVariance = Infinity;
  const current: number[] = [];
  function visit(index: number): void {
    if (index === modules.length) {
      if (counts.some((count) => count < low)) return;
      const range = Math.max(...loads) - Math.min(...loads);
      const sum = loads.reduce((a, b) => a + b, 0);
      const variance = loads.reduce((a, b) => a + (b * experts.length - sum) ** 2, 0);
      if (range < bestRange || (range === bestRange && variance < bestVariance)) {
        bestRange = range;
        bestVariance = variance;
        choices.length = 0;
      }
      if (range === bestRange && variance === bestVariance) choices.push([...current]);
      return;
    }
    for (let i = 0; i < experts.length; i++) {
      if (counts[i]! >= high) continue;
      counts[i] = counts[i]! + 1;
      loads[i] = loads[i]! + modules[index]!.complexity;
      current.push(i);
      visit(index + 1);
      current.pop();
      loads[i] = loads[i]! - modules[index]!.complexity;
      counts[i] = counts[i]! - 1;
    }
  }
  visit(0);
  const choice =
    choices[Math.min(choices.length - 1, Math.max(0, Math.floor(rng() * choices.length)))];
  if (!choice) throw new Error("No balanced assignment");
  return modules.map((module, index) => ({
    moduleId: module.id,
    expertId: experts[choice[index]!]!,
  }));
}
