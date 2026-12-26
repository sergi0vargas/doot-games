/** Pruebas del tribunal y la colección Noche en familia. @author Sergio Vargas */
import { it, expect } from "vitest";
import { familyGames, familySession } from "../../catalog";
import { familyCourtBlock } from "../../blocks/familycourt/block";
import { decide, seatCourt, jury, type Ballot } from "../../blocks/familycourt/court";
import { scoreGame } from "../../runtime/derive";
import { cases, buildCourt, familyCourt } from "./index";

const players = ["Lina", "Mateo", "Camila", "Nico"].map((name, i) => ({
  name,
  id: String(i),
  joinedAtIndex: 0,
}));
const card = familyCourtBlock.defaultContent();
const roles = { accused: "0", defense: "1" };
const hearing = { roles, ballot: "case1" };

/** La sesión incluye únicamente títulos de la colección. */
it("reserva seis títulos distintos para la categoría y tres para la sesión", () => {
  const ids = familyGames.map((g) => g.id);
  expect(ids).toEqual([
    "know-me",
    "family-awards",
    "who-wrote-that",
    "family-dna",
    "two-truths",
    "family-court",
  ]);
  expect(familySession).toEqual(["know-me", "who-wrote-that", "family-awards"]);
  expect(familySession.every((id) => ids.includes(id))).toBe(true);
});

/** La revancha continúa el mazo sin cambiar el texto correspondiente a un título. */
it("reparte los 32 casos completos y respeta los límites de duración", () => {
  const deck = [0, 8, 16, 24].flatMap(
    (roundOffset) => buildCourt("CASA", { roundOffset, rounds: 99 }).rounds,
  );
  expect(buildCourt("CASA").rounds).toHaveLength(4);
  expect(buildCourt("CASA", { rounds: 0 }).rounds).toHaveLength(1);
  expect(deck).toHaveLength(32);
  expect(new Set(deck.map((r) => r.content.subject)).size).toBe(32);
  expect(new Set(deck.map((r) => r.content.prompt)).size).toBe(32);
  for (const round of deck)
    expect(cases).toContainEqual(familyCourtBlock.contentSchema.parse(round.content));
  expect(buildCourt("CASA", { roundOffset: 30 }).rounds).toEqual([
    ...deck.slice(-2),
    ...deck.slice(0, 2),
  ]);
});

/** El orden se determina por id y momento de entrada, no por orden de mensajes. */
it("rota acusado y defensa sin asignar papeles a quienes llegan tarde", () => {
  const roster = [...players, { name: "Lina", id: "otro", joinedAtIndex: 5 }];
  const rounds = players.map((_, i) => seatCourt(card, [...roster].reverse(), i));
  expect(rounds.map((f) => f.roles?.accused)).toEqual(["0", "1", "2", "3"]);
  expect(rounds.map((f) => f.roles?.defense)).toEqual(["1", "2", "3", "0"]);
  expect(new Set(rounds.map((f) => f.channel)).size).toBe(4);
  for (const file of rounds) expect(file.people).toHaveLength(4);
});

/** Una petición de relevo es distinta de una abstención y los actores no votan. */
it("acepta solo al jurado vigente de la audiencia y protege el empate", () => {
  const file = seatCourt(card, players, 0);
  const inputs = new Map<string, Ballot>([
    ["0", { id: "case1", choice: "guilty" }],
    ["1", { id: "case1", choice: "guilty" }],
    ["2", { id: "case1", choice: "innocent" }],
    ["3", { id: "case1", choice: "guilty" }],
    ["fuera", { id: "case1", choice: "innocent" }],
  ]);
  expect(decide(file, hearing, inputs)).toEqual({ guilty: 1, innocent: 1, pass: 0, ruling: "tie" });
  const changed = { ...hearing, roles: { ...roles, defense: "2" } };
  expect(jury(file, changed.roles).map((p) => p.id)).toEqual(["1", "3"]);
  inputs.set("1", { id: "case1", choice: "withdraw" });
  expect(decide(file, changed, inputs)).toEqual({
    guilty: 1,
    innocent: 0,
    pass: 0,
    ruling: "guilty",
  });
  inputs.set("1", { id: "case1", choice: "pass" });
  inputs.set("3", { id: "other", choice: "guilty" });
  expect(decide(file, changed, inputs)).toEqual({
    guilty: 0,
    innocent: 0,
    pass: 1,
    ruling: "empty",
  });
  expect(decide(file, { roles }, inputs)).toEqual({
    guilty: 0,
    innocent: 0,
    pass: 0,
    ruling: "skipped",
  });
});

/** Solo se publica el recuento cerrado, incluso si llegan votos después. */
it("el acta no incluye votantes ni recalcula los casos al cerrar la partida", () => {
  const file = seatCourt(card, players, 0);
  const inputs = new Map<string, Ballot>([["2", { id: "case1", choice: "innocent" }]]);
  file.decision = decide(file, hearing, inputs);
  inputs.clear();
  const result = scoreGame(
    familyCourt,
    { title: "Tribunal", rounds: [{ block: "familycourt", content: file }] },
    { players, inputsFor: () => inputs, answerKeys: {} },
  );
  expect(result.recap).toEqual({
    cases: [
      { subject: file.subject, decision: { guilty: 0, innocent: 1, pass: 0, ruling: "innocent" } },
    ],
  });
  expect(JSON.stringify(result.recap)).not.toMatch(/Camila|Lina|case1|channel/);
});
