export type Difficulty = "easy" | "medium" | "hard";

export interface ScoreInput {
  difficulty: Difficulty;
  solved: number;
  total: number;
  defused: boolean;
  remaining: number;
  duration: number;
  strikes: number;
}

const weights: Record<Difficulty, readonly [number, number, number]> = {
  easy: [100, 50, 50],
  medium: [200, 100, 100],
  hard: [300, 150, 150],
};

export function scoreBomb(input: ScoreInput) {
  if (
    !Number.isInteger(input.total) ||
    input.total <= 0 ||
    !Number.isInteger(input.solved) ||
    input.solved < 0 ||
    input.solved > input.total ||
    !Number.isInteger(input.strikes) ||
    input.strikes < 0 ||
    !Number.isFinite(input.duration) ||
    input.duration <= 0 ||
    !Number.isFinite(input.remaining)
  )
    throw new Error("Invalid score input");
  const [moduleWeight, completionWeight, timeWeight] = weights[input.difficulty];
  const modules = Math.floor((moduleWeight * input.solved) / input.total);
  const completion = input.defused ? completionWeight : 0;
  const time = input.defused
    ? Math.floor(
        (timeWeight * Math.max(0, Math.min(input.remaining, input.duration))) / input.duration,
      )
    : 0;
  const penalty = 25 * input.strikes;
  return {
    modules,
    completion,
    time,
    penalty,
    total: Math.max(0, modules + completion + time - penalty),
  };
}

export interface TeamTotal {
  id: string;
  points: number;
  defused: number;
  activeTime: number;
}
export function rankTeams(teams: TeamTotal[]) {
  const sorted = [...teams].sort(
    (a, b) => b.points - a.points || b.defused - a.defused || a.activeTime - b.activeTime,
  );
  return sorted.map((team, index) => {
    const first = sorted.findIndex(
      (candidate) =>
        candidate.points === team.points &&
        candidate.defused === team.defused &&
        candidate.activeTime === team.activeTime,
    );
    return { ...team, rank: first <= index ? first + 1 : index + 1 };
  });
}
