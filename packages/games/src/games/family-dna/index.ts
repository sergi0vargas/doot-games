/** Preferencias simultáneas y coincidencias de la partida. @author Sergio Vargas */
import { defineGame, type CategorySelection } from "@doot-games/sdk";
import { familyDnaBlock } from "../../blocks/familydna/block";
import { MIN_SHARED } from "../../blocks/familydna/matches";
import { categorySettings } from "../../runtime/category-rounds";
import { seededShuffle } from "../../runtime/derive";
import { categories, colombiaMode } from "../know-me/questions";
import { extraTopics } from "./questions";

import DnaResults from "./DnaResults.vue";

const title = "Family DNA";
const mixes = [
  colombiaMode,
  {
    id: "plans",
    label: "Weekend plans",
    description: "Food, trips, music and free time.",
    categoryIds: ["food", "travel", "screen", "leisure"],
  },
  {
    id: "roots",
    label: "Family memories",
    description: "Childhood, family ties, stories and Colombia.",
    categoryIds: ["childhood", "relationships", "stories", "colombia"],
  },
  {
    id: "imagine",
    label: "What if…?",
    description: "Dreams, superpowers, humor and a million ideas.",
    categoryIds: ["dreams", "powers", "humor", "million"],
  },
];
const ids = mixes.flatMap((m) => m.categoryIds);
const topics = [...categories, ...extraTopics].filter((t) => ids.includes(t.id));
export const roundOptions = {
  min: MIN_SHARED,
  max: 20,
  default: 10,
  label: "Questions",
  categories: topics.map(({ id, subject, cards }) => ({ id, label: subject, count: cards.length })),
  modes: [
    {
      id: "all",
      label: "A bit of everything",
      description: "Mix all 15 topics and 330 questions.",
      categoryIds: ids,
    },
    ...mixes,
  ],
};

/** Intercala las categorías elegidas y recorre el mazo circular sin repetir preguntas antes de agotarlo. */
export function buildDna(
  seed: string,
  opts?: Partial<CategorySelection> & { roundOffset?: number },
) {
  const { selection } = categorySettings(roundOptions, opts, seed);
  const chosen = seededShuffle(`dna:${seed}`)(
    topics.filter((t) => selection.categoryIds.includes(t.id)),
  );
  const piles = chosen.map((t) => ({
    subject: t.subject,
    cards: seededShuffle(`dna:${seed}:${t.id}`)(t.cards),
  }));
  const deck = piles
    .flatMap((p) => p.cards.map((card, i) => ({ card, subject: p.subject, i })))
    .sort((a, b) => a.i - b.i);
  const start = Math.max(0, Math.trunc(opts?.roundOffset ?? 0)) % deck.length;
  return {
    title,
    rounds: deck
      .concat(deck)
      .slice(start, start + selection.rounds)
      .map(({ card: [prompt, ...labels], subject }) => ({
        block: familyDnaBlock.kind,
        showStandings: false,
        content: { subject, prompt, options: labels.map((label) => ({ label })), timer: 20 },
      })),
  };
}
export const familyDna = defineGame({
  manifest: {
    id: "family-dna",
    name: title,
    description:
      "Answer for yourself, then discover which pairs made the same choices across 15 topics. Compare only questions you both answered.",
    version: "0.1.0",
    author: "Sergio Vargas",
    capabilities: ["timer"],
    minPlayers: 2,
    flagship: true,
  },
  blocks: [familyDnaBlock],
  defaultConfig: buildDna("family"),
  buildConfig: buildDna,
  roundOptions,
  components: { Results: DnaResults },
});
