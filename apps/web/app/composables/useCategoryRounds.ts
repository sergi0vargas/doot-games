/** Preferencias por juego en la pestaña del anfitrión. @author Sergio Vargas */
import { categorySettings, type CategoryOptions } from "@doot-games/games";
import type { CategorySelection, GamePlugin } from "@doot-games/sdk";
import { reactive, watch } from "vue";
import { persistHostLobby, type HostLobby } from "./useHostSession";

export interface CategoryPicker {
  options: CategoryOptions;
  selection: CategorySelection;
}

/** Restaura solo categorías vigentes. Los demás juegos conservan sus controles originales. */
export function useCategoryRounds(games: GamePlugin[], context: string, lobby?: HostLobby) {
  const pickers = reactive<Record<string, CategoryPicker>>({});
  for (const game of games) {
    const categories = game.roundOptions?.categories;
    if (!game.roundOptions || !categories?.length) continue;
    const id = game.manifest.id;
    const options = { ...game.roundOptions, categories };
    const saved = lobby?.categoryRounds?.[id] ?? { rounds: lobby?.roundCount };
    pickers[id] = { options, selection: categorySettings(options, saved).selection };
  }
  if (Object.keys(pickers).length) {
    watch(
      () =>
        Object.fromEntries(Object.entries(pickers).map(([id, picker]) => [id, picker.selection])),
      (categoryRounds) => persistHostLobby(context, { categoryRounds }),
    );
  }
  return pickers;
}
