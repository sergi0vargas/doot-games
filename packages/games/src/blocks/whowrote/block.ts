/** Escritura privada y deducción de autoría por turnos. @author Sergio Vargas */
import { defineBlock, z, type DeriveContext } from "@doot-games/sdk";
import { quipContentSchema, type QuipInput } from "../quip/block";
import QuipHost from "../quip/QuipHost.vue";
import WriteStory from "./WriteStory.vue";
import StoryHost from "./StoryHost.vue";
import StoryPlayer from "./StoryPlayer.vue";

const writing = quipContentSchema.pick({
  prompt: true,
  maxLength: true,
  timer: true,
  placeholder: true,
});
export type Writing = z.infer<typeof writing>;
export type Draft = QuipInput & { pass: boolean };

export const anecdoteBlock = defineBlock<Writing, Draft>({
  kind: "anecdote",
  name: "Write",
  contentSchema: writing,
  defaultContent: () => ({
    prompt: "What was your cleverest childhood prank?",
    maxLength: 180,
    timer: 60,
    placeholder: "A short memory, without your name…",
  }),
  defaultTimer: 60,
  timerOf: (c) => c.timer,
  emptyInput: () => ({ text: "", pass: false }),
  requireConfirmation: true,
  isComplete: (c, input) =>
    input?.pass === true ||
    (typeof input?.text === "string" && !!input.text.trim() && input.text.length <= c.maxLength),
  toVoteText: (_, input) => (input?.pass ? "" : input?.text),
  PlayerInput: WriteStory,
  HostDisplay: QuipHost,
});

type Person = { id: string; name: string };
export type Story = { id: string; text: string; author: Person };
export type Guess = { id: string; choice: string };
export type Scene = { id: string; text: string; number: number; author?: Person; hits?: number };
const schema = z.object({ prompt: z.string().trim().min(1) });
export type Reading = z.infer<typeof schema> & {
  topic?: string;
  channel?: string;
  people?: Person[];
  backstage?: { stories: Story[]; points: Record<string, number>; revealed: number };
};

/** Mantiene la lista de textos y respuestas en el anfitrión. Cada celular recibe solo sus propios identificadores. */
export function prepareStories(
  { content, sources, players, shuffle }: DeriveContext<Reading>,
  channel: string,
) {
  const source = sources[0];
  const people = players
    .filter((p) => source && p.joinedAtIndex <= source.index)
    .map(({ id, name }) => ({ id, name }));
  const entries: { text: string; author: Person }[] = [];
  const owners: Record<string, string[]> = Object.fromEntries(people.map((p) => [p.id, []]));
  const maxLength = (source?.content as Writing | undefined)?.maxLength ?? 180;
  for (const [id, input] of source?.inputs ?? []) {
    const author = people.find((p) => p.id === id);
    const value = source?.render(input);
    if (!author || typeof value !== "string" || !value.trim() || value.length > maxLength) continue;
    entries.push({ text: value.trim(), author });
  }
  const stories = shuffle(entries).map(({ text, author }, i) => {
    const id = `${channel}-${i}`;
    owners[author.id] = [id];
    return { text, author, id };
  });
  const topic = (source?.content as Writing | undefined)?.prompt ?? "";
  const publish = { prompt: content.prompt, topic, people, channel };
  const local: Reading = { ...publish, backstage: { stories, points: {}, revealed: 0 } };
  return { publish, local, owners };
}

/** Descarta envíos ajenos al turno, votos del autor y nombres fuera de la lista. Un pase cuenta como respuesta. */
export function guessesFor(content: Reading, story: Story, inputs: Map<string, Guess>) {
  const ids = new Set(content.people?.map((p) => p.id));
  const valid = new Map<string, string>();
  for (const [pid, v] of inputs) {
    if (
      pid !== story.author.id &&
      ids.has(pid) &&
      v?.id === story.id &&
      (v.choice === "" || (v.choice !== pid && ids.has(v.choice)))
    )
      valid.set(pid, v.choice);
  }
  return valid;
}

/** Cierra el turno antes de anunciar al autor. Los envíos posteriores no reescriben los puntos. */
export function settleStory(content: Reading, story: Story, inputs: Map<string, Guess>) {
  const ledger = content.backstage;
  if (!ledger || ledger.stories[0]?.id !== story.id) return 0;
  ledger.stories.shift();
  ledger.revealed++;
  let hits = 0;
  for (const [pid, choice] of guessesFor(content, story, inputs)) {
    if (choice !== story.author.id) continue;
    ledger.points[pid] = (ledger.points[pid] ?? 0) + 1;
    hits++;
  }
  return hits;
}

export const whoWroteBlock = defineBlock<Reading, Guess>({
  kind: "whowrote",
  name: "Who Wrote That?",
  solo: true,
  scoring: "One point per correct guess. Sit out your own story.",
  contentSchema: schema,
  derivedFields: ["people", "topic", "channel", "backstage"],
  defaultContent: () => ({ prompt: "Who Wrote That?" }),
  timerOf: () => null,
  emptyInput: () => ({ id: "", choice: "" }),
  HostDisplay: StoryHost,
  PlayerInput: StoryPlayer,
  /** Cada lectura abre un canal nuevo para no recuperar una pista de la partida anterior. */
  derive: (ctx) =>
    prepareStories(ctx, `story-${crypto.getRandomValues(new Uint32Array(3)).join("-")}`),
  /** Suma exclusivamente aciertos cerrados. Nunca incluye borradores, pistas ni votos en los resultados. */
  aggregate: ({ rounds, players }) => {
    const leaderboard = players.map(({ id, name }) => ({
      id,
      name,
      score: rounds.reduce((sum, r) => sum + (r.content.backstage?.points[id] ?? 0), 0),
    }));
    return {
      leaderboard: leaderboard.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)),
      stats: [
        {
          label: "Stories revealed",
          value: rounds.reduce((sum, r) => sum + (r.content.backstage?.revealed ?? 0), 0),
        },
      ],
    };
  },
});
