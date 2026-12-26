/** Reglas de privacidad, turnos y puntuación familiar. @author Sergio Vargas */
import { expect, it } from "vitest";
import { truthWriteBlock } from "../../blocks/twotruths/block";
import {
  blankDraft,
  complete,
  finishTurn,
  prepareTurns,
  publicTurn,
  votesFor,
  PASS,
  LIMIT,
  type Voting,
  type Ballot,
} from "../../blocks/twotruths/turns";
import { buildDeriveContent, buildRevealSummary, scoreGame } from "../../runtime/derive";
import { buildTruths, twoTruths } from "./index";

const players = Array.from({ length: 20 }, (_, n) => ({
  id: String(n),
  name: `Persona ${n}`,
  joinedAtIndex: 0,
}));
const lines = ["  Navegué por el río  ", "Conozco Bogotá", "Tengo tres gatos"];
const draft = { lines, lie: 0, pass: false };
const game = buildTruths("CASA");

/** Simula la ronda de escritura con un orden de mezcla conocido. */
function arrange(inputs: Map<string, unknown>) {
  return prepareTurns(
    {
      content: { prompt: "¿Cuál es mentira?" },
      players,
      sources: [{ index: 0, content: {}, inputs, render: String }],
      shuffle: (items) => [...items].reverse(),
    },
    "test",
  ).local;
}

/** Las rondas agrupan escritura y votación. Las revanchas avanzan por el mazo. */
it("ofrece de una a tres rondas y cambia de idea al repetir", () => {
  expect(game.rounds.map((r) => r.block)).toEqual(["truthwrite", "findlie"]);
  expect(buildTruths("CASA", { rounds: 0 }).rounds).toHaveLength(2);
  expect(buildTruths("CASA", { rounds: 9 }).rounds).toHaveLength(6);
  expect(buildTruths("CASA", { roundOffset: 1 }).rounds[0]).not.toEqual(game.rounds[0]);
});

/** No se aceptan duplicados, borradores, exceso de texto ni índices inválidos. */
it("exige confirmación, tres frases únicas y una mentira o un pase", () => {
  expect(truthWriteBlock.requireConfirmation).toBe(true);
  expect(complete(draft)).toBe(true);
  expect(complete({ ...blankDraft(), pass: true })).toBe(true);
  for (const lie of [null, -1, 0.5, 3]) expect(complete({ ...draft, lie })).toBe(false);
  for (const bad of [
    ["a", "b"],
    [" ", "b", "c"],
    ["café", " CAFE\u0301 ", "té"],
    ["a", "b", "a", "c"],
    ["a", "b", "x".repeat(LIMIT + 1)],
  ])
    expect(complete({ ...draft, lines: bad })).toBe(false);
  const empty = arrange(
    new Map([
      ["0", blankDraft()],
      ["1", { ...draft, pass: true }],
      ["otro", draft],
    ]),
  );
  expect(publicTurn(empty, "off")).toBeUndefined();
});

/** Los demás reciben solo el turno abierto. Las soluciones están fuera del contenido público. */
it("protege las soluciones y no incorpora a quien llegó después de escribir", () => {
  const roster = [...players, { id: "late", name: "Después", joinedAtIndex: 1 }];
  const result = buildDeriveContent(
    twoTruths,
    game,
    "CASA",
    () => roster,
  )(
    1,
    () =>
      new Map([
        ["0", draft],
        ["late", draft],
      ]),
  );
  const local = result?.local as Voting;
  expect(result?.publish).toEqual({
    prompt: "Which statement is the lie?",
    channel: local.channel,
    voters: players.map((p) => p.id),
  });
  expect(result?.answer).toBeUndefined();
  expect(
    buildRevealSummary(
      twoTruths,
      game,
      () => roster,
      () => local,
      () => undefined,
    )(1, () => new Map()),
  ).toBeUndefined();
  const turn = publicTurn(local, "off");
  expect(turn).toEqual({
    turnId: `${local.channel}-0`,
    author: { id: "0", name: "Persona 0" },
    number: 1,
    total: 1,
    items: expect.arrayContaining(lines.map((label) => ({ label: label.trim() }))),
  });
});

/** Aplica el filtro del anfitrión antes de publicar sin alterar la posición de la mentira. */
it("filtra las frases de la pantalla y de los celulares", () => {
  const content = arrange(new Map([["0", { ...draft, lines: ["damn", "b", "c"] }]]));
  const turn = publicTurn(content, "strict");
  if (!turn) throw Error("Falta el turno");
  expect(turn.items[2]?.label).toBe("••••");
  expect(finishTurn(content, turn, new Map())?.outcome?.lie).toBe(2);
});

/** Verifica las tres permutaciones posibles de la clave. */
it.each([0, 1, 2])(
  "mantiene la clave original %i al mezclar, puntúa una sola vez y valida votos",
  (lie) => {
    const content = arrange(new Map([["0", { ...draft, lie }]]));
    const turn = publicTurn(content, "off");
    if (!turn) throw Error("Falta el turno");
    const { turnId } = turn;
    const choice = 2 - lie;
    const ballots = new Map<string, Ballot>([
      ["0", { turnId, choice }],
      ["1", { turnId, choice }],
      ["2", { turnId, choice: (choice + 1) % 3 }],
      ["3", { turnId, choice: PASS }],
      ["4", { turnId: "previo", choice }],
      ["5", { turnId, choice: 3 }],
      ["6", { turnId, choice: 0.5 }],
      ["7", { turnId, choice: null }],
      ["fuera", { turnId, choice }],
    ]);
    expect([...votesFor(content, turn, ballots).keys()]).toEqual(["1", "2", "3"]);
    const result = finishTurn(content, turn, ballots);
    expect(result?.outcome).toMatchObject({ lie: choice, hits: 1, fooled: 1 });
    expect(result?.items[choice]?.label).toBe(lines[lie]?.trim());
    expect(finishTurn(content, turn, ballots)).toBeUndefined();
    expect(content.ledger?.points).toEqual({ "0": 1, "1": 1 });
    expect(publicTurn(content, "off")).toBeUndefined();
  },
);

/** Un pase del anfitrión elimina incluso los votos válidos y la solución del turno. */
it("permite omitir un turno abierto y revelar el siguiente sin votos", () => {
  const content = arrange(
    new Map([
      ["0", draft],
      ["1", draft],
    ]),
  );
  const first = publicTurn(content, "off");
  if (!first) throw Error("Falta el primer turno");
  const votes = new Map([["2", { turnId: first.turnId, choice: 2 }]]);
  expect(finishTurn(content, first, votes, true)).toBeUndefined();
  const next = publicTurn(content, "off");
  if (!next) throw Error("Falta el segundo turno");
  expect(finishTurn(content, next, votes)?.outcome).toEqual({
    counts: [0, 0, 0],
    hits: 0,
    fooled: 0,
    lie: 2,
  });
  expect(content.ledger).toMatchObject({ revealed: 1, points: {} });
});

/** Con veinte personas, cada voto concede exactamente un punto y el máximo individual es 38 por ronda. */
it("acumula dos rondas grandes sin duplicar puntos ni incluir las frases en el cierre", () => {
  const config = buildTruths("CASA", { rounds: 2 });
  const rounds = config.rounds.map((round) => {
    if (round.block !== "findlie") return round;
    const content = arrange(new Map(players.map((p) => [p.id, draft])));
    for (let i = 0; i < players.length; i++) {
      const turn = publicTurn(content, "off");
      if (!turn) throw Error("Se perdió un turno");
      const choice = turn.author.id === "0" ? 1 : 2;
      const votes = new Map(players.map((p) => [p.id, { turnId: turn.turnId, choice }]));
      finishTurn(content, turn, votes);
    }
    return { ...round, content };
  });
  const result = scoreGame(
    twoTruths,
    { ...config, rounds },
    { players, answerKeys: {}, inputsFor: () => new Map() },
  );
  expect(result.leaderboard?.[0]?.score).toBe(76);
  expect(result.leaderboard?.slice(1).every((p) => p.score === 36)).toBe(true);
  expect(result.leaderboard?.reduce((n, p) => n + p.score, 0)).toBe(760);
  expect(JSON.stringify(result)).not.toMatch(/ledger|gatos|Bogotá|Navegué/);
});
