/** Pruebas del banco de preferencias y las bases comparables. @author Sergio Vargas */
import { expect, it } from "vitest";
import { familyDnaBlock as block } from "../../blocks/familydna/block";
import { board, type DnaRecap, PASS } from "../../blocks/familydna/matches";
import { buildRevealSummary, scoreGame } from "../../runtime/derive";
import { buildDna, familyDna, roundOptions } from "./index";

/** Simula el motor con un renglón por pregunta. Los índices de llegada corresponden a rondas del juego. */
function play(votes: (number | null)[][], arrivals: number[] = []) {
  const game = buildDna("CASA", { rounds: votes.length, categoryIds: ["screen", "leisure"] });
  const players = (votes[0] ?? []).map((_, i) => ({
    id: String(i),
    name: i < 2 ? "Alex" : "Sol",
    joinedAtIndex: arrivals[i] ?? 0,
  }));
  const inputsFor = (index: number) =>
    new Map((votes[index] ?? []).map((choice, i) => [String(i), { choice }]));
  const result = scoreGame(familyDna, game, { players, inputsFor, answerKeys: {} });
  return {
    recap: result.recap as DnaRecap,
    reveal: buildRevealSummary(
      familyDna,
      game,
      () => players,
      () => undefined,
      () => undefined,
    )(0, inputsFor),
  };
}

/** Las mezclas se pueden personalizar sin cambiar el banco original. */
it("baraja 330 preguntas sin repetir, rota temas y conserva los ajustes al repetir", () => {
  expect(roundOptions.categories).toHaveLength(15);
  expect(buildDna("CASA").rounds).toHaveLength(10);
  expect(buildDna("CASA", { rounds: 0 }).rounds).toHaveLength(5);
  const questions = new Set<string>();
  for (const { id, count, label } of roundOptions.categories) {
    expect([10, 25]).toContain(count);
    const settings = { categoryIds: [id], rounds: 99 };
    const first = buildDna("CASA", settings).rounds;
    expect(first).toHaveLength(Math.min(count, 20));
    const next = count <= 20 ? [] : buildDna("CASA", { ...settings, rounds: 5, roundOffset: 20 }).rounds;
    for (const round of [...first, ...next]) {
      const card = block.contentSchema.parse(round.content);
      expect(card.subject).toBe(label);
      expect(new Set(card.options.map((o) => o.label)).size).toBe(3);
      questions.add(card.prompt);
    }
    expect(buildDna("CASA", { ...settings, roundOffset: count }).rounds).toEqual(first);
  }
  expect(questions.size).toBe(330);
  for (const mode of roundOptions.modes) {
    const size = mode.categoryIds.length;
    const batch = buildDna("CASA", { modeId: mode.id, rounds: 20 }).rounds;
    const subjects = new Set(batch.slice(0, size).map((r) => r.content.subject));
    expect(subjects.size).toBe(size);
    expect(new Set(batch.map((r) => r.content.subject))).toEqual(subjects);
  }
});

/** La suma de una pregunta no incluye votos inválidos y la revelación no expone identidades. */
it("distingue un pase, una entrada vacía y opciones fuera de rango", () => {
  const content = block.defaultContent();
  expect(block.isComplete?.(content, { choice: PASS })).toBe(true);
  for (const choice of [null, -2, 3, 1.2, Number.NaN])
    expect(block.isComplete?.(content, { choice })).toBe(false);
  const { reveal, recap } = play([[1, 1, 2, PASS, 4, 0.2, null]]);
  expect(reveal).toEqual({ counts: [0, 2, 1] });
  expect(board(recap).ranked).toEqual([]);
  expect(JSON.stringify(recap)).not.toMatch(/"choice"|"picks"|"prompt"/);
});

/** Los pases simultáneos nunca se tratan como coincidencias. */
it("calcula el 100% y el 0% sobre las respuestas comunes y marca temas exclusivos", () => {
  const { recap } = play([...Array.from({ length: 5 }, () => [0, 0, 2]), [PASS, PASS, 2]]);
  const { ranked, pending } = board(recap);
  expect(pending).toEqual([]);
  expect(ranked.map((p) => [p.matches, p.shared, p.percent, p.rank])).toEqual([
    [5, 5, 100, 1],
    [0, 5, 0, 2],
    [0, 5, 0, 2],
  ]);
  expect(ranked[0]?.topics.map((t) => t.rare)).toEqual([3, 2]);
  expect(board(recap, "1").ranked.map((p) => [p.a, p.b])).toEqual([
    [0, 1],
    [1, 2],
  ]);
  expect(
    board(play(Array.from({ length: 5 }, () => [0, 0])).recap).ranked[0]?.topics.every(
      (t) => !t.rare,
    ),
  ).toBe(true);
});

/** Una persona que llega tarde solo cuenta desde la ronda habilitada. */
it("omite porcentajes y puestos si faltan datos, incluso sin ninguna pregunta compartida", () => {
  const { recap } = play(
    Array.from({ length: 6 }, () => [0, 0, 0, PASS]),
    [0, 1, 2, 0],
  );
  const { ranked, pending } = board(recap);
  expect(ranked).toHaveLength(1);
  expect(ranked[0]?.shared).toBe(5);
  expect(pending.map((p) => p.shared).sort()).toEqual([0, 0, 0, 4, 4]);
  for (const pair of pending) {
    expect(pair).not.toHaveProperty("percent");
    expect(pair).not.toHaveProperty("rank");
    expect(pair.topics).toEqual([]);
  }
  expect(board(recap, "3").ranked).toHaveLength(0);
});

/** La comparación se hace con la fracción exacta aunque se muestre redondeada. */
it("reconoce el empate entre 3 de 5 y 6 de 10", () => {
  const { recap } = play(
    Array.from({ length: 10 }, (_, i) => [0, i < 5 ? (i < 3 ? 0 : 1) : PASS, i < 6 ? 0 : 1]),
  );
  const { ranked } = board(recap, "0");
  expect(ranked.map((p) => [p.percent, p.rank])).toEqual([
    [60, 1],
    [60, 1],
  ]);
});

/** El cambio de vista no altera el puesto de las parejas. */
it("mantiene el puesto de la sala al mostrar mis coincidencias", () => {
  const { recap } = play([
    [1, 1, 1],
    [0, 0, 1],
    [0, 0, 1],
    [0, 0, 1],
    [0, 0, 1],
  ]);
  expect(board(recap, "2").ranked.map((p) => p.rank)).toEqual([2, 2]);
});

/** En una partida sin elecciones válidas el resultado solo enumera las bases vacías. */
it("deja todas las parejas pendientes si nadie responde", () => {
  const { recap } = play(Array.from({ length: 5 }, () => [null, PASS, PASS]));
  const { ranked, pending } = board(recap);
  expect(ranked).toHaveLength(0);
  expect(pending.map((p) => p.shared)).toEqual([0, 0, 0]);
});
