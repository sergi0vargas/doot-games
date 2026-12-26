/** Historias familiares en dos fases, escritura y deducción. @author Sergio Vargas */
import { defineGame, type RoundInstance } from "@doot-games/sdk";
import { anecdoteBlock, whoWroteBlock } from "../../blocks/whowrote/block";
import { seededShuffle } from "../../runtime/derive";

export const prompts = [
  "What was your cleverest childhood prank?",
  "What did you think was true as a child that makes you laugh now?",
  "What is the funniest thing you have ever packed for a trip?",
  "What did you once try to cook, and how did it turn out?",
  "What mixed-up song lyric did you sing for years?",
  "What was the most unusual trade you made at school?",
  "What nickname did you give a toy, and why?",
  "What happened the last time you got the giggles at the wrong moment?",
  "What did you once hide so well you could not find it again?",
  "What was the strangest thing you collected as a kid?",
  "How did you find out a surprise was meant for you?",
  "What tiny victory made you feel like a champion?",
  "What did a pet do that still makes you laugh?",
  "What silly excuse did you once make up to stay awake longer?",
  "What was the first thing you bought with your savings?",
  "What improvised costume did you once put together?",
  "What happened on a trip that nobody had planned for?",
  "What made you laugh the most during a family meal?",
  "What did you once build out of cardboard or blankets?",
  "What was your funniest mix-up with a word or a name?",
  "What was the most unexpected gift you ever received?",
  "What game did you invent and what was its strangest rule?",
  "What did you do the first time you saw the ocean or a huge river?",
  "What did you wish you could do when you grew up?",
  "What silly thing did you do to make someone smile?",
  "What is the most creative way you have fixed something at home?",
  "What was the funniest part of a birthday you remember?",
  "When did you surprise yourself by learning something quickly?",
  "What did you do when you got caught in a downpour?",
  "What is the weirdest food combination you have actually enjoyed?",
  "What excuse would you give if you arrived soaking wet on a sunny day in Bogotá?",
  "What family story would you tell during a traffic jam in Bogotá?",
  "What would you write on a postcard sent from Chocontá without signing it?",
  "What would you name a secret recipe made with strawberries from Chocontá and why?",
  "What would be the funniest rule of your family’s Barranquilla Carnival troupe?",
];
const title = "Who Wrote That?";
const roundOptions = { min: 1, max: 5, default: 2, label: "Questions" };

/** Cada pregunta recoge una anécdota por persona y da paso a tantas pistas como textos válidos. */
export function buildStories(seed: string, opts?: { rounds?: number; roundOffset?: number }) {
  const deck = seededShuffle(`who-wrote-that:${seed}`)(prompts);
  const count = Math.max(
    1,
    Math.min(roundOptions.max, Math.trunc(opts?.rounds ?? roundOptions.default)),
  );
  const start = Math.max(0, Math.trunc(opts?.roundOffset ?? 0)) % deck.length;
  const rounds: RoundInstance[] = deck
    .concat(deck)
    .slice(start, start + count)
    .flatMap((prompt) => [
      { block: anecdoteBlock.kind, content: { ...anecdoteBlock.defaultContent(), prompt } },
      { block: whoWroteBlock.kind, content: whoWroteBlock.defaultContent() },
    ]);
  return { title, rounds };
}
export const whoWroteThat = defineGame({
  manifest: {
    id: "who-wrote-that",
    name: title,
    version: "0.1.0",
    author: "Sergio Vargas",
    description:
      "Write a short memory without signing it. Guess who wrote each story and earn one point for every correct guess.",
    capabilities: ["timer"],
    minPlayers: 3,
    flagship: true,
  },
  blocks: [anecdoteBlock, whoWroteBlock],
  defaultConfig: buildStories("family"),
  buildConfig: buildStories,
  roundOptions,
});
