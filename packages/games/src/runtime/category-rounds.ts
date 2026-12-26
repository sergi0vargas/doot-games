/** Reglas comunes para el selector y el sorteo de preguntas. @author Sergio Vargas */
import type { CategorySelection, QuestionCategory, RoundOptions } from "@doot-games/sdk";
import { seededShuffle } from "./derive";

export type CategoryOptions = RoundOptions & { categories: QuestionCategory[] };

/** Recupera el modo guardado o la selección manual, incluidas salas de versiones anteriores. */
export function categorySettings(
  options: CategoryOptions,
  selection?: Partial<CategorySelection>,
  roomSeed = "",
) {
  const { categories, modes = [] } = options;
  const requested = selection?.categoryIds;
  const valid = categories.filter(
    (item) => Array.isArray(requested) && requested.includes(item.id),
  );
  const mode =
    modes.find((item) => item.id === selection?.modeId) ?? (valid.length ? undefined : modes[0]);
  const mixSeed = mode && "sample" in mode ? selection?.mixSeed || roomSeed : undefined;
  let selected = valid.length ? valid : categories;
  if (mode) {
    selected =
      "sample" in mode
        ? seededShuffle(`topics:${mixSeed}`)(categories).slice(0, mode.sample)
        : categories.filter((item) => mode.categoryIds.includes(item.id));
  }
  const available = selected.reduce((sum, item) => sum + item.count, 0);
  const max = Math.min(available, options.max);
  const input = selection?.rounds;
  const rounds =
    typeof input === "number" && Number.isFinite(input) ? Math.floor(input) : options.default;
  return {
    available,
    max,
    mode,
    selection: {
      ...(mode && { modeId: mode.id }),
      ...(mixSeed && { mixSeed }),
      categoryIds: selected.map((item) => item.id),
      rounds: Math.min(max, Math.max(options.min, rounds)),
    },
  };
}
