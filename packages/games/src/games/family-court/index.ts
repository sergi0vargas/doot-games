/** Casos ficticios de El tribunal familiar. @author Sergio Vargas */
import { defineGame } from "@doot-games/sdk";
import { familyCourtBlock } from "../../blocks/familycourt/block";
import { seededShuffle } from "../../runtime/derive";
import CourtResults from "./CourtResults.vue";

export const cases = [
  {
    subject: "The missing slice",
    prompt: "Who ate the last slice of cake and left the empty plate in the fridge?",
  },
  {
    subject: "The remote heist",
    prompt: "Who hid the remote in a slipper to keep watching cartoons?",
  },
  {
    subject: "Sock island",
    prompt: "Who sent all the left socks on vacation without their partners?",
  },
  {
    subject: "The bean experiment",
    prompt: "Who planted beans in the sugar bowl to grow sweet beans?",
  },
  {
    subject: "The blanket treaty",
    prompt: "Who rolled up in the whole blanket like a burrito during movie night?",
  },
  {
    subject: "The fake rooster",
    prompt: "Who taught the speaker to crow like a rooster at five on Sunday morning?",
  },
  {
    subject: "The sofa toll",
    prompt: "Who started charging one cookie to sit on the couch?",
  },
  {
    subject: "The banana phone",
    prompt: "Who answered a banana and put the phone in the fruit bowl?",
  },
  {
    subject: "The ice emergency",
    prompt: "Who left a single tiny ice cube in the tray for the whole family?",
  },
  {
    subject: "A very hairy portrait",
    prompt: "Who drew a mustache on every face in the family calendar, including the cat?",
  },
  {
    subject: "An undercover dessert",
    prompt: "Who labeled the ice cream container “lentils” to keep it all to themselves?",
  },
  {
    subject: "The pillow fortress",
    prompt: "Who used every pillow in the house to build a castle for a stuffed bear?",
  },
  {
    subject: "The suspicious echo",
    prompt: "Who recorded their own voice saying “I’m coming!” and played it on repeat?",
  },
  {
    subject: "A very short concert",
    prompt: "Who gave a concert with pot lids just as everyone fell asleep?",
  },
  {
    subject: "The tiny parking lot",
    prompt: "Who parked toy cars in every shoe by the front door?",
  },
  {
    subject: "Operation popcorn",
    prompt: "Who sorted the popcorn by size before letting the movie start?",
  },
  {
    subject: "The disguised plant",
    prompt: "Who dressed the living room plant in sunglasses and a hat for the family photo?",
  },
  {
    subject: "The cheese mystery",
    prompt: "Who took the cheese out of every sandwich and made one giant sandwich?",
  },
  {
    subject: "The runaway chair",
    prompt: "Who put a seat belt on the rocking chair and declared it a spaceship?",
  },
  {
    subject: "The secret menu",
    prompt: "Who added a second breakfast and three snack breaks to the family schedule?",
  },
  {
    subject: "The shower encore",
    prompt: "Who kept singing in the shower until someone asked for an autograph?",
  },
  {
    subject: "The nap champion",
    prompt: "Who fell asleep while explaining why they never need a nap?",
  },
  {
    subject: "The great detour",
    prompt: "Who took the whole family on a shortcut that ended at the same ice cream shop twice?",
  },
  {
    subject: "The royal decree",
    prompt: "Who crowned a rubber duck and ordered everyone to bow before taking a bath?",
  },
  {
    subject: "The runaway kite",
    prompt: "Who tied the kite to a picnic basket and sent lunch flying over Bogotá?",
  },
  {
    subject: "The cheese rescue",
    prompt: "Who went fishing for cheese in everyone’s hot chocolate in Bogotá?",
  },
  {
    subject: "The strawberry switch",
    prompt: "Who hid a cherry tomato in the basket of strawberries from Chocontá?",
  },
  {
    subject: "The alien call",
    prompt: "Who pointed a colander at the antennas of Chocontá to order pizza from Mars?",
  },
  {
    subject: "The missing ruana",
    prompt: "Who wrapped the entire car in a ruana because it looked cold in Chocontá?",
  },
  {
    subject: "The tiny float",
    prompt: "Who turned the shopping cart into a float for the Barranquilla Carnival?",
  },
  {
    subject: "The windy excuse",
    prompt: "Who blamed the breeze at Barranquilla’s Malecón for the missing egg arepa?",
  },
  {
    subject: "The surprise parade",
    prompt: "Who organized a Barranquilla Carnival parade in the hallway at nap time?",
  },
];
const title = "Family Court";
const roundOptions = { min: 1, max: 8, default: 4, label: "Cases" };

/** Mantiene los títulos con su caso y continúa el mazo en la revancha. */
export function buildCourt(seed: string, opts?: { rounds?: number; roundOffset?: number }) {
  const deck = seededShuffle(`court:${seed}`)(cases);
  const start = Math.max(0, Math.trunc(opts?.roundOffset ?? 0)) % deck.length;
  const count = Math.min(
    roundOptions.max,
    Math.max(roundOptions.min, Math.trunc(opts?.rounds ?? roundOptions.default)),
  );
  return {
    title,
    rounds: deck
      .concat(deck)
      .slice(start, start + count)
      .map((card) => ({
        block: familyCourtBlock.kind,
        content: { ...card },
        showStandings: false,
      })),
  };
}

export const familyCourt = defineGame({
  manifest: {
    id: "family-court",
    name: title,
    description:
      "Invent an alibi, defend a family member and let the jury decide a silly fictional case. Everyone can pass.",
    version: "0.1.0",
    flagship: true,
    author: "Sergio Vargas",
    minPlayers: 3,
    capabilities: ["timer"],
  },
  blocks: [familyCourtBlock],
  components: { Results: CourtResults },
  roundOptions,
  buildConfig: buildCourt,
  defaultConfig: buildCourt("family"),
});
