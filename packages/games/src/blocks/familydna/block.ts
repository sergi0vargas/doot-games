/** Cada participante responde por sí mismo. @author Sergio Vargas */
import { defineBlock, promptText, z } from "@doot-games/sdk";
import DnaPlayer from "./DnaPlayer.vue";
import DnaStage from "./DnaStage.vue";
import { buildRecap, countsFor, PASS, validChoice } from "./matches";

const schema = z.object({
  subject: z.string().trim().min(1),
  prompt: promptText("What would I bring to a movie marathon?"),
  options: z
    .array(z.object({ label: z.string().trim().min(1) }))
    .min(2)
    .max(4),
  timer: z.number().int().nonnegative().nullable().default(20),
});
export type DnaContent = z.infer<typeof schema>;
export type DnaInput = { choice: number | null };

export const familyDnaBlock = defineBlock<DnaContent, DnaInput>({
  kind: "familydna",
  name: "Family DNA",
  scoring: "Answer for yourself. Each pair needs five questions answered by both to compare.",
  contentSchema: schema,
  defaultContent: () => ({
    subject: "Music and movies",
    prompt: "What would I bring to a movie marathon?",
    options: [{ label: "Caramel popcorn" }, { label: "A huge blanket" }, { label: "A projector" }],
    timer: 20,
  }),
  defaultTimer: 20,
  timerOf: (c) => c.timer,
  emptyInput: () => ({ choice: null }),
  isComplete: (c, input) => input?.choice === PASS || validChoice(c, input?.choice),
  PlayerInput: DnaPlayer,
  HostDisplay: DnaStage,
  PlayerReveal: DnaStage,
  revealSummary: ({ content, inputs }) => ({ counts: countsFor(content, inputs) }),
  aggregate: (ctx) => ({ recap: buildRecap(ctx) }),
});
