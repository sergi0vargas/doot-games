/** Nominaciones familiares y entrega colectiva de premios. @author Sergio Vargas */
import { defineGame } from "@doot-games/sdk";
import { familyAwardBlock } from "../../blocks/familyaward/block";
import { seededShuffle } from "../../runtime/derive";
import FamilyAwardsResults from "./FamilyAwardsResults.vue";
import { nominations } from "./nominations";

const title = "The Family Awards";
const roundOptions = { min: 3, max: 12, default: 6, label: "Nominations" };

/** Recorre una baraja estable por sala y vuelve al inicio solo al agotar el banco. */
export function buildAwards(seed: string, opts?: { rounds?: number; roundOffset?: number }) {
  const deck = seededShuffle(`family-awards:${seed}`)(nominations);
  const count = Math.min(
    roundOptions.max,
    Math.max(roundOptions.min, Math.trunc(opts?.rounds ?? roundOptions.default)),
  );
  const start = Math.max(0, Math.trunc(opts?.roundOffset ?? 0)) % deck.length;
  return {
    title,
    rounds: deck
      .concat(deck)
      .slice(start, start + count)
      .map((card) => ({
        block: familyAwardBlock.kind,
        content: { ...card, timer: 25 },
      })),
  };
}

export const familyAwards = defineGame({
  manifest: {
    id: "family-awards",
    name: title,
    version: "0.1.0",
    author: "Sergio Vargas",
    description:
      "Vote for someone else or pass. Share tied awards and celebrate together at the final ceremony.",
    capabilities: ["timer"],
    minPlayers: 3,
    flagship: true,
  },
  blocks: [familyAwardBlock],
  components: { Results: FamilyAwardsResults },
  defaultConfig: buildAwards("family"),
  buildConfig: buildAwards,
  roundOptions,
});
