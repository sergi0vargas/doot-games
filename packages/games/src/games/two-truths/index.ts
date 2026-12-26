/** Dos verdades y una mentira. Cada tema propone ideas libres para escribir. @author Sergio Vargas */
import { defineGame, type RoundInstance } from "@doot-games/sdk";
import { truthWriteBlock, findLieBlock } from "../../blocks/twotruths/block";
import { seededShuffle } from "../../runtime/derive";

export const ideas = [
  "Think of a childhood game, a prank or a favorite toy.",
  "Think of a food you love, a recipe you tried or a strange combination.",
  "Think of a trip, a detour or something you forgot to pack.",
  "Think of a song, a concert or a dance you learned.",
  "Think of something you can do, something you taught yourself or a hidden talent.",
  "Think of a school memory, a field trip or a class you enjoyed.",
  "Think of a pet, an animal encounter or a surprising fear.",
  "Think of a birthday, a surprise or an unusual gift.",
  "Think of a hobby, a collection or a project you started.",
  "Think of a family tradition, a celebration or a Sunday lunch.",
  "Think of a sport you tried, a race or a game you won.",
  "Think of a movie, a series or a book you know by heart.",
  "Think of a nickname, a funny mix-up or a word you used to mispronounce.",
  "Think of a place you dream of visiting or a plan for the future.",
  "Think of a habit you have in the morning or before bed.",
  "Think of a joke you played, a costume or a funny photo.",
  "Think of a day at the beach, in the mountains or by a river.",
  "Think of a prize, a contest or a small victory you celebrated.",
  "Think of something you built, fixed or made with your hands.",
  "Think of a first time you remember especially well.",
  "Think of a language, a phrase or a skill you would like to learn.",
  "Think of a lost object, a lucky find or an unexpected coincidence.",
  "Think of a challenge, a daring adventure or something you finally tried.",
  "Think of a family outing, a long drive or an unforgettable stop.",
  "Think of rainy days, bus rides or places you want to see in Bogotá.",
  "Think of strawberries from Chocontá, warm clothes or your favorite road trip snacks.",
  "Think of Barranquilla Carnival costumes, dances you know or celebrations you love.",
];
const title = "Two Truths and a Lie";
const roundOptions = { min: 1, max: 3, default: 1, label: "Rounds" };

/** Cada ronda reúne los tríos de toda la sala y abre una votación por autor. */
export function buildTruths(seed: string, opts?: { rounds?: number; roundOffset?: number }) {
  const deck = seededShuffle(`two-truths:${seed}`)(ideas);
  const count = Math.min(
    roundOptions.max,
    Math.max(roundOptions.min, Math.trunc(opts?.rounds ?? roundOptions.default)),
  );
  const start = Math.max(0, Math.trunc(opts?.roundOffset ?? 0)) % deck.length;
  const rounds: RoundInstance[] = deck
    .concat(deck)
    .slice(start, start + count)
    .flatMap((prompt) => [
      {
        block: truthWriteBlock.kind,
        content: { ...truthWriteBlock.defaultContent(), prompt },
        showStandings: false,
      },
      { block: findLieBlock.kind, content: findLieBlock.defaultContent() },
    ]);
  return { title, rounds };
}
export const twoTruths = defineGame({
  manifest: {
    id: "two-truths",
    name: title,
    version: "0.1.0",
    author: "Sergio Vargas",
    description:
      "Write two true things about yourself and one lie. Can you spot the lie when it’s someone else’s turn?",
    capabilities: ["timer"],
    minPlayers: 3,
    flagship: true,
  },
  blocks: [truthWriteBlock, findLieBlock],
  defaultConfig: buildTruths("family"),
  buildConfig: buildTruths,
  roundOptions,
});
