/** Una respuesta personal y varias predicciones simultáneas. @author Sergio Vargas */
import { defineBlock, promptText, z, type ScorePlayer } from "@doot-games/sdk";
import KnowHost from "./KnowHost.vue";
import KnowPlayer from "./KnowPlayer.vue";
import KnowReveal from "./KnowReveal.vue";

const schema = z.object({
  subject: z.string().trim().min(1),
  prompt: promptText("What would I bring to a picnic?"),
  options: z
    .array(z.object({ label: z.string().trim().min(1) }))
    .min(2)
    .max(4),
  timer: z.number().int().nonnegative().nullable().default(25),
});

export type KnowContent = z.infer<typeof schema> & { focus?: { id: string; name: string } };
export interface KnowInput {
  choice: number | null;
}
export const PASS = -1;

/** Fija el turno al abrir la ronda. Los ingresos tardíos no cambian el turno en curso. */
export function seatPlayer(
  content: KnowContent,
  players: ScorePlayer[],
  index: number,
): KnowContent {
  const eligible = players
    .filter((p) => p.joinedAtIndex <= index)
    .sort((a, b) => a.joinedAtIndex - b.joinedAtIndex || a.id.localeCompare(b.id));
  const player = eligible[index % eligible.length];
  const { subject, prompt, options, timer } = content;
  const card = { subject, prompt, options, timer };
  return player ? { ...card, focus: { id: player.id, name: player.name } } : card;
}

/** Solo cuentan índices enteros de las opciones visibles. */
function valid(content: KnowContent, choice: unknown): choice is number {
  return (
    typeof choice === "number" &&
    Number.isInteger(choice) &&
    choice >= 0 &&
    choice < content.options.length
  );
}

/** El conteo excluye al protagonista. Sin su respuesta se anula toda la ronda. */
export function outcome(content: KnowContent, inputs: Map<string, KnowInput>) {
  const focus = content.focus?.id;
  const pick = focus ? inputs.get(focus)?.choice : null;
  const counts = content.options.map(() => 0);
  if (!valid(content, pick)) return { pick: null, counts, matches: 0 };
  for (const [id, input] of inputs) {
    if (id !== focus && valid(content, input?.choice)) {
      counts[input.choice] = (counts[input.choice] ?? 0) + 1;
    }
  }
  return { pick, counts, matches: counts[pick] ?? 0 };
}

export type KnowSummary = ReturnType<typeof outcome>;

/** Cada acierto vale 100. La persona del turno recibe 100 si alguien acertó. */
export function points(summary: KnowSummary, isFocus: boolean, input?: KnowInput | null) {
  return summary.pick !== null && (isFocus ? summary.matches > 0 : input?.choice === summary.pick)
    ? 100
    : 0;
}

export const knowMeBlock = defineBlock<KnowContent, KnowInput>({
  kind: "knowme",
  name: "Know Me?",
  scoring: "Guess right for 100 points. If someone guesses you, you get 100 too.",
  contentSchema: schema,
  defaultContent: () => ({
    subject: "Family ties",
    prompt: "What would I bring to a picnic?",
    options: [{ label: "A kite" }, { label: "A homemade cake" }, { label: "A speaker" }],
    timer: 25,
  }),
  defaultTimer: 25,
  timerOf: (c) => c.timer,
  fromRoster: seatPlayer,
  emptyInput: () => ({ choice: null }),
  isComplete: (c, input) => input?.choice === PASS || (!!c.focus && valid(c, input?.choice)),
  HostDisplay: KnowHost,
  PlayerInput: KnowPlayer,
  PlayerReveal: KnowReveal,
  revealSummary: ({ content, inputs }) => outcome(content, inputs),
  /** Usa el turno que se publicó en cada ronda, incluso si la sala cambió después. */
  aggregate: ({ rounds, players, inputsFor }) => {
    const leaderboard = players.map(({ id, name }) => ({ id, name, score: 0 }));
    for (const { index, content } of rounds) {
      const inputs = inputsFor(index);
      const result = outcome(content, inputs);
      for (const player of leaderboard) {
        player.score += points(result, player.id === content.focus?.id, inputs.get(player.id));
      }
    }
    return {
      leaderboard: leaderboard.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)),
    };
  },
});
