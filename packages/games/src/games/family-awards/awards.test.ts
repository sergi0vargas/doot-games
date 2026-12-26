/** Pruebas de la baraja, la votación y la ceremonia. @author Sergio Vargas */
import { expect, it } from "vitest";
import {
  familyAwardBlock as block,
  PASS,
  tally,
  type AwardContent,
} from "../../blocks/familyaward/block";
import { buildDeriveContent, buildRevealSummary, scoreGame } from "../../runtime/derive";
import { buildAwards, familyAwards } from "./index";
import { nominations } from "./nominations";

const players = ["Lina", "Mateo", "Camila", "Nico"].map((name, id) => ({
  name,
  id: String(id),
  joinedAtIndex: 0,
}));

/** Barajar no rompe parejas y una revancha consume las siguientes cartas incluso al dar la vuelta. */
it("reparte 42 nominaciones sin repetir antes de agotar el banco", () => {
  expect(buildAwards("CASA").rounds).toHaveLength(6);
  expect(buildAwards("CASA", { rounds: 0 }).rounds).toHaveLength(3);
  const deck = [0, 12, 24, 36].flatMap(
    (roundOffset) => buildAwards("CASA", { roundOffset, rounds: roundOffset === 36 ? 6 : 50 }).rounds,
  );
  expect(deck).toHaveLength(42);
  expect(new Set(deck.map((r) => r.content.prompt)).size).toBe(42);
  expect(new Set(deck.map((r) => r.content.subject)).size).toBe(42);
  for (const { content } of deck) {
    const { prompt, subject } = block.contentSchema.parse(content);
    expect(nominations).toContainEqual({ prompt, subject });
  }
  expect(buildAwards("CASA", { roundOffset: 39 }).rounds).toEqual([
    ...deck.slice(-3),
    ...deck.slice(0, 3),
  ]);
  expect(buildAwards("OTRA")).not.toEqual(buildAwards("CASA"));
});

/** Una papeleta modificada no puede añadir votantes, nominados ni votos propios. */
it("distingue pasar de no responder y descarta votos inválidos", () => {
  const content = block.fromRoster?.(
    block.defaultContent(),
    [...players, { id: "4", name: "Eva", joinedAtIndex: 1 }],
    0,
  );
  if (!content) throw Error("Falta la lista de nominados");
  expect(content.nominees).toHaveLength(4);
  expect(block.isComplete?.(content, block.emptyInput())).toBe(false);
  expect(block.isComplete?.(content, { choice: PASS })).toBe(true);
  expect(block.isComplete?.(content, { choice: "4" })).toBe(false);
  expect(
    tally(
      content,
      new Map([
        ["0", { choice: "0" }],
        ["1", { choice: "4" }],
        ["2", { choice: PASS }],
        ["3", { choice: null }],
        ["4", { choice: "1" }],
      ]),
    ),
  ).toEqual({ tallies: [] });
});

/** La ceremonia debe sobrevivir a una baja y usar exclusivamente nombres del listado original. */
it("revela totales, comparte empates y omite rondas vacías del cierre", () => {
  const game = buildAwards("CASA", { rounds: 3 });
  const derive = buildDeriveContent(familyAwards, game, "CASA", () => players);
  /** Simula un empate, abstenciones y una victoria antes de perder conexión. */
  const inputsFor = (index: number) =>
    new Map(
      (index === 0
        ? ["1", "0", "0", "1"]
        : index === 1
          ? [PASS, PASS, PASS, PASS]
          : ["3", "3", "3", "1"]
      ).map((choice, i) => [String(i), { choice, name: "Falso" }]),
    );
  const rounds = game.rounds.map((round, i) => ({
    ...round,
    content: derive(i, inputsFor)?.publish as AwardContent,
  }));
  const connected = players.slice(0, 3);
  const reveal = buildRevealSummary(
    familyAwards,
    game,
    () => connected,
    (i) => rounds[i]?.content,
    () => undefined,
  );
  const tied = [
    { id: "0", name: "Lina", votes: 2 },
    { id: "1", name: "Mateo", votes: 2 },
  ];
  const solo = { id: "3", name: "Nico", votes: 3 };
  expect(reveal(0, inputsFor)).toEqual({ tallies: tied });
  expect(reveal(1, inputsFor)).toEqual({ tallies: [] });
  expect(reveal(2, inputsFor)).toEqual({ tallies: [solo, { id: "1", name: "Mateo", votes: 1 }] });
  const results = scoreGame(
    familyAwards,
    { ...game, rounds },
    { players: connected, inputsFor, answerKeys: {} },
  );
  expect(results.recap).toEqual({
    awards: [
      { subject: rounds[0]?.content.subject, prompt: rounds[0]?.content.prompt, winners: tied },
      { subject: rounds[2]?.content.subject, prompt: rounds[2]?.content.prompt, winners: [solo] },
    ],
  });
  expect(
    scoreGame(
      familyAwards,
      { ...game, rounds },
      { players, inputsFor: () => new Map(), answerKeys: {} },
    ).recap,
  ).toEqual({ awards: [] });
});
