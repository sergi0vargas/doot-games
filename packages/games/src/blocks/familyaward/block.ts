/** Votación familiar sin puntos ni clasificación individual. @author Sergio Vargas */
import { defineBlock, promptText, z } from "@doot-games/sdk";
import AwardPlayer from "./AwardPlayer.vue";
import AwardStage from "./AwardStage.vue";

const schema = z.object({
  subject: z.string().trim().min(1),
  prompt: promptText("Who can nap through a birthday party?"),
  timer: z.number().int().nonnegative().nullable().default(25),
});
type Nominee = { id: string; name: string };
export type AwardContent = z.infer<typeof schema> & { nominees?: Nominee[] };
export type AwardInput = { choice: string | null };
export type AwardSummary = { tallies: (Nominee & { votes: number })[] };
export type AwardRecap = {
  awards: { subject: string; prompt: string; winners: AwardSummary["tallies"] }[];
};
export const PASS = "";

/** Solo cuentan votos entre dos personas distintas inscritas al abrir la ronda. */
export function tally(content: AwardContent, inputs: Map<string, AwardInput>): AwardSummary {
  const counts = new Map(
    (content.nominees ?? []).map((person) => [person.id, { ...person, votes: 0 }]),
  );
  for (const [voter, input] of inputs) {
    const pick = input?.choice;
    if (!pick || voter === pick || !counts.has(voter)) continue;
    const person = counts.get(pick);
    if (person) person.votes++;
  }
  return {
    tallies: [...counts.values()]
      .filter((p) => p.votes > 0)
      .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name)),
  };
}

export const familyAwardBlock = defineBlock<AwardContent, AwardInput>({
  kind: "familyaward",
  name: "Family award",
  scoring: "Ties share the award.",
  contentSchema: schema,
  defaultContent: () => ({
    subject: "National Nap Champion",
    prompt: "Who can nap through a birthday party?",
    timer: 25,
  }),
  defaultTimer: 25,
  timerOf: (c) => c.timer,
  /** Conserva los nombres de esta ronda incluso si alguien se desconecta. */
  fromRoster: ({ subject, prompt, timer }, players, index) => ({
    subject,
    prompt,
    timer,
    nominees: players.filter((p) => p.joinedAtIndex <= index).map(({ id, name }) => ({ id, name })),
  }),
  emptyInput: () => ({ choice: null }),
  isComplete: (c, input) =>
    input?.choice === PASS || !!c.nominees?.some((p) => p.id === input?.choice),
  PlayerInput: AwardPlayer,
  HostDisplay: AwardStage,
  PlayerReveal: AwardStage,
  revealSummary: ({ content, inputs }) => tally(content, inputs),
  /** Publica únicamente los títulos otorgados y sus ganadores, incluidos los empates. */
  aggregate: ({ rounds, inputsFor }) => {
    const awards: AwardRecap["awards"] = [];
    for (const { index, content } of rounds) {
      const { tallies } = tally(content, inputsFor(index));
      const max = tallies[0]?.votes;
      if (!max) continue;
      awards.push({
        subject: content.subject,
        prompt: content.prompt,
        winners: tallies.filter((p) => p.votes === max),
      });
    }
    return { recap: { awards } };
  },
});
