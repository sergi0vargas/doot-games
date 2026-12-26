/** Juego familiar con 23 categorías y turnos rotativos. @author Sergio Vargas */
import { defineGame, type CategorySelection, type RoundInstance } from "@doot-games/sdk";
import { knowMeBlock } from "../../blocks/knowme/block";
import { categorySettings } from "../../runtime/category-rounds";
import { MAX_ROUNDS } from "../../runtime/decks";
import { seededShuffle } from "../../runtime/derive";
import { categories, colombiaMode } from "./questions";

const title = "Know Me?";
export const roundOptions = {
  min: 4,
  max: MAX_ROUNDS,
  default: 8,
  label: "Questions",
  modes: [
    {
      id: "family",
      label: "Whole family",
      description: "Easy choices for all ages.",
      categoryIds: [
        "relationships",
        "humor",
        "childhood",
        "food",
        "colombia",
        ...colombiaMode.categoryIds,
        "if-i-were",
        "stories",
        "travel",
        "powers",
        "impossible",
        "dreams",
        "older",
      ],
    },
    colombiaMode,
    {
      id: "laughs",
      label: "Just laughs",
      description: "Absurd situations and everyday comedy.",
      categoryIds: ["humor", "impossible", "quirks", "powers", "if-i-were", "older"],
    },
    {
      id: "connect",
      label: "Let's connect",
      description: "Memories, feelings and dreams to share.",
      categoryIds: ["relationships", "psychology", "childhood", "stories", "dreams", "unsaid"],
    },
    {
      id: "bold",
      label: "No shame",
      description: "Funny confessions. You can always pass.",
      categoryIds: ["blush", "confessions", "secret", "quirks", "hidden", "million"],
    },
    {
      id: "surprise",
      label: "Surprise me",
      description: "Five random topics from the full bank.",
      sample: 5,
    },
  ],
  categories: categories.map(({ id, subject, cards }) => ({
    id,
    label: subject,
    count: cards.length,
  })),
};

/** Alterna las categorías elegidas y baraja sus preguntas sin repetir dentro de la partida. */
export function buildFamilyGame(seed: string, opts?: Partial<CategorySelection> & { roundOffset?: number }) {
  const { selection } = categorySettings(roundOptions, opts, seed);
  const drawSeed = selection.mixSeed ? `${seed}:${selection.mixSeed}` : seed;
  const count = selection.rounds;
  const chosen = categories.filter((group) => selection.categoryIds.includes(group.id));
  const groups = seededShuffle(`family:${drawSeed}`)(chosen).map(({ subject, cards }) => ({
    subject,
    cards: seededShuffle(`${drawSeed}:${subject}`)(cards),
  }));
  // Intercala también los temas cortos y avanza por el banco en cada revancha.
  const deck = groups
    .flatMap(({ subject, cards }) => cards.map((card, i) => ({ subject, card, i })))
    .sort((a, b) => a.i - b.i);
  const offset = Math.max(0, Math.trunc(opts?.roundOffset ?? 0));
  const start = offset % deck.length;
  const hand = deck.concat(deck).slice(start, start + count);
  const draw = offset && count === deck.length ? seededShuffle(drawSeed + offset)(hand) : hand;
  const rounds: RoundInstance[] = draw.map(({ subject, card: [prompt, ...labels] }) => ({
    block: knowMeBlock.kind,
    content: { subject, prompt, options: labels.map((label) => ({ label })), timer: 25 },
  }));
  return { title, rounds };
}

export const knowMe = defineGame({
  manifest: {
    id: "know-me",
    name: title,
    version: "0.1.0",
    author: "Sergio Vargas",
    description:
      "One player answers in secret. Everyone else guesses. Pick a mode or mix 23 topics and 530 questions.",
    capabilities: ["timer"],
    minPlayers: 2,
    flagship: true,
  },
  blocks: [knowMeBlock],
  defaultConfig: buildFamilyGame("family"),
  buildConfig: buildFamilyGame,
  roundOptions,
});
