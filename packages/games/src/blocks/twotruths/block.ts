/** Escritura individual y ronda de deducción por autor. @author Sergio Vargas */
import { defineBlock, promptText, z } from "@doot-games/sdk";
import { seededShuffle } from "../../runtime/derive";
import { blankDraft, complete, prepareTurns, type Ballot, type Draft, type Voting } from "./turns";
import WritePlayer from "./WritePlayer.vue";
import WriteHost from "./WriteHost.vue";
import LieHost from "./LieHost.vue";
import LiePlayer from "./LiePlayer.vue";

const inspiration = "Think of a childhood game, a prank or a favorite toy.";
const writeSchema = z.object({
  prompt: promptText(inspiration),
  timer: z.number().int().nonnegative().nullable().default(90),
});
export const truthWriteBlock = defineBlock<z.infer<typeof writeSchema>, Draft>({
  kind: "truthwrite",
  name: "Three statements",
  contentSchema: writeSchema,
  defaultContent: () => ({ prompt: inspiration, timer: 90 }),
  defaultTimer: 90,
  timerOf: (c) => c.timer,
  requireConfirmation: true,
  emptyInput: blankDraft,
  isComplete: (_, input) => complete(input),
  PlayerInput: WritePlayer,
  HostDisplay: WriteHost,
});

export const findLieBlock = defineBlock<Voting, Ballot>({
  kind: "findlie",
  name: "Spot the lie",
  solo: true,
  scoring: "Spot the lie for 1 point. As the author, earn 1 point for each wrong guess.",
  contentSchema: z.object({ prompt: z.string().trim().min(1) }),
  defaultContent: () => ({ prompt: "Which statement is the lie?" }),
  derivedFields: ["voters", "channel", "ledger"],
  timerOf: () => null,
  emptyInput: () => ({ turnId: "", choice: null }),
  PlayerInput: LiePlayer,
  HostDisplay: LieHost,
  /** Separa el identificador público de la semilla privada del orden de las frases. */
  derive: (ctx) => {
    const [channel, seed] = crypto.getRandomValues(new Uint32Array(2));
    return prepareTurns({ ...ctx, shuffle: seededShuffle(String(seed)) }, `lies-${channel}`);
  },
  /** Acumula puntos cerrados, sin guardar afirmaciones ni claves en el resultado público. */
  aggregate: ({ rounds, players }) => {
    const leaderboard = players.map(({ id, name }) => ({
      id,
      name,
      score: rounds.reduce((sum, r) => sum + (r.content.ledger?.points[id] ?? 0), 0),
    }));
    return {
      leaderboard: leaderboard.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)),
      stats: [
        {
          label: "Lies revealed",
          value: rounds.reduce((sum, r) => sum + (r.content.ledger?.revealed ?? 0), 0),
        },
      ],
    };
  },
});
