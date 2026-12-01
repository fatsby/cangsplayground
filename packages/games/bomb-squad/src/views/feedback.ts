type Progress = {
  id: string;
  revision: number;
  kind: "wire" | "keypad" | "battery" | "maze" | "mixer";
  progress: { completed?: number; moves?: number };
};
export function progressCue(
  previous: readonly Progress[],
  current: readonly Progress[],
): "cut" | "key" | "toggle" | "move" | null {
  for (const module of current) {
    const before = previous.find(
      (item) => item.id === module.id && item.revision === module.revision,
    );
    if (
      !before ||
      (module.progress.completed ?? module.progress.moves ?? 0) <=
        (before.progress.completed ?? before.progress.moves ?? 0)
    )
      continue;
    return ({ wire: "cut", keypad: "key", battery: "toggle", maze: "move", mixer: null } as const)[
      module.kind
    ];
  }
  return null;
}
