/** Una audiencia oral seguida de una votación controlada por el anfitrión. @author Sergio Vargas */
import { defineBlock, promptText, z } from "@doot-games/sdk";
import { seatCourt, type CaseFile, type Ballot } from "./court";
import CourtHost from "./CourtHost.vue";
import CourtPlayer from "./CourtPlayer.vue";

export const familyCourtBlock = defineBlock<CaseFile, Ballot>({
  kind: "familycourt",
  name: "Court case",
  solo: true,
  scoring: "Only the jury votes. A tie is settled with a joke. No points or penalties.",
  contentSchema: z.object({
    subject: z.string().trim().min(1),
    prompt: promptText("Who ate the last slice of cake and left the empty plate in the fridge?"),
  }),
  defaultContent: () => ({
    subject: "The missing slice",
    prompt: "Who ate the last slice of cake and left the empty plate in the fridge?",
  }),
  fromRoster: seatCourt,
  timerOf: () => null,
  emptyInput: () => ({ id: "", choice: "pass" }),
  HostDisplay: CourtHost,
  PlayerInput: CourtPlayer,
  /** El acta final solo conserva los títulos y el resultado colectivo, sin votos individuales. */
  aggregate: ({ rounds }) => ({
    recap: {
      cases: rounds.flatMap(({ content }) =>
        content.decision ? [{ subject: content.subject, decision: content.decision }] : [],
      ),
    },
  }),
});
