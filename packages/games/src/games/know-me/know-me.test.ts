/** Contrato del juego familiar desde el sorteo hasta el marcador. @author Sergio Vargas */
import { expect, it } from "vitest";
import {
  knowMeBlock,
  outcome,
  PASS,
  points,
  seatPlayer,
  type KnowContent,
} from "../../blocks/knowme/block";
import { buildDeriveContent, buildRevealSummary, scoreGame } from "../../runtime/derive";
import { categories } from "./questions";
import { categorySettings } from "../../runtime/category-rounds";
import { buildFamilyGame, knowMe, roundOptions } from "./index";

const players = ["C", "A", "B"].map((id) => ({ id, name: id, joinedAtIndex: 0 }));
const card = knowMeBlock.defaultContent();

/** Cada categoría se puede jugar sola o combinada, con el mismo límite que aplica Doot. */
it("ofrece 530 preguntas distintas y tres opciones por pregunta", () => {
  expect(categories).toHaveLength(23);
  const prompts = new Set<string>();
  for (const { id, subject, cards } of categories) {
    expect(cards).toHaveLength(["bogota", "choconta", "barranquilla"].includes(id) ? 10 : 25);
    const game = buildFamilyGame("ABCD", { categoryIds: [id], rounds: 50 });
    expect(game.rounds).toHaveLength(cards.length);
    for (const { content } of game.rounds) {
      const c = knowMeBlock.contentSchema.parse(content);
      expect(c.subject).toBe(subject);
      expect(new Set(c.options.map((o) => o.label)).size).toBe(3);
      prompts.add(c.prompt);
    }
  }
  expect(prompts.size).toBe(530);
});

it("filtra y reparte las preguntas sin repeticiones en las combinaciones originales y con los 23 temas", () => {
  for (const mask of [
    ...Array.from({ length: 15 }, (_, i) => i + 1),
    (1 << categories.length) - 1,
    0xaaaaa,
    0x88888,
  ]) {
    const chosen = categories.filter((_, i) => mask & (1 << i));
    const categoryIds = chosen.map((c) => c.id);
    const options = { rounds: 100, categoryIds };
    const full = buildFamilyGame("ABCD", options).rounds;
    expect(full).toHaveLength(Math.min(50, chosen.reduce((n, t) => n + t.cards.length, 0)));
    const cards = full.map((round) => knowMeBlock.contentSchema.parse(round.content));
    expect(new Set(cards.map((c) => c.prompt)).size).toBe(full.length);
    for (let i = 0; i < cards.length; i += chosen.length) {
      const cycle = cards.slice(i, i + chosen.length);
      expect(new Set(cycle.map((c) => c.subject)).size).toBe(cycle.length);
      for (const c of cycle) expect(chosen.map((g) => g.subject)).toContain(c.subject);
    }
    expect(buildFamilyGame("ABCD", { categoryIds: [...categoryIds].reverse() }).rounds).toEqual(
      full.slice(0, 8),
    );
    expect(buildFamilyGame("EFGH", { categoryIds }).rounds).not.toEqual(full.slice(0, 8));
    expect(buildFamilyGame("ABCD", { rounds: 0, categoryIds }).rounds).toEqual(full.slice(0, 4));
  }
});

it("ofrece seis modos y empieza en Toda la familia sin confesiones", () => {
  expect(roundOptions.modes.map((mode) => mode.id)).toEqual([
    "family",
    "colombia-trip",
    "laughs",
    "connect",
    "bold",
    "surprise",
  ]);
  const initial = categorySettings(roundOptions);
  expect(initial.mode?.id).toBe("family");
  expect(initial.available).toBe(330);
  for (const id of ["blush", "confessions", "secret", "hidden"])
    expect(initial.selection.categoryIds).not.toContain(id);
  expect(buildFamilyGame("INICIO")).toEqual(buildFamilyGame("INICIO", { modeId: "family" }));
});

it("mantiene cada modo al recargar, mezcla solo sus preguntas y permite editarlo", () => {
  for (const mode of roundOptions.modes) {
    const first = categorySettings(roundOptions, { modeId: mode.id, rounds: 50 }, "JUEG");
    expect(first.selection.categoryIds).toHaveLength(mode.categoryIds?.length ?? 5);
    expect(categorySettings(roundOptions, JSON.parse(JSON.stringify(first.selection)))).toEqual(
      first,
    );
    const drawn = buildFamilyGame("JUEG", first.selection).rounds;
    const subjects = categories
      .filter((g) => first.selection.categoryIds.includes(g.id))
      .map((g) => g.subject);
    expect(new Set(drawn.map((r) => (r.content as KnowContent).subject))).toEqual(
      new Set(subjects),
    );
    expect(new Set(drawn.map((r) => (r.content as KnowContent).prompt)).size).toBe(Math.min(first.available, 50));
    const manual = categorySettings(roundOptions, { categoryIds: ["colombia"], rounds: 50 });
    expect(manual.selection).toEqual({ categoryIds: ["colombia"], rounds: 25 });
  }
});

it("sortea cinco categorías distintas y conserva el sorteo al cambiar la duración", () => {
  const base = { modeId: "surprise", mixSeed: "uno", rounds: 20 };
  const first = categorySettings(roundOptions, base);
  const other = categorySettings(roundOptions, { ...base, mixSeed: "dos" });
  expect(new Set(first.selection.categoryIds).size).toBe(5);
  expect(first.available).toBe(categories.filter((c) => first.selection.categoryIds.includes(c.id)).reduce((n, c) => n + c.cards.length, 0));
  expect(new Set(first.selection.categoryIds)).not.toEqual(new Set(other.selection.categoryIds));
  expect(buildFamilyGame("JUEG", { ...base, rounds: 8 }).rounds).toEqual(
    buildFamilyGame("JUEG", base).rounds.slice(0, 8),
  );
});

it("restaura preferencias antiguas y descarta categorías inválidas o repetidas", () => {
  const defaults = buildFamilyGame("CASA");
  expect(defaults.rounds).toHaveLength(8);
  expect(buildFamilyGame("CASA", { categoryIds: [], rounds: Number.NaN })).toEqual(defaults);
  expect(buildFamilyGame("CASA", { categoryIds: ["missing"] })).toEqual(defaults);
  expect(buildFamilyGame("CASA", { categoryIds: ["humor", "humor", "missing"] })).toEqual(
    buildFamilyGame("CASA", { categoryIds: ["humor"] }),
  );
});

it("asigna un turno estable por id y excluye ingresos tardíos", () => {
  const roster = [...players, { id: "0", name: "0", joinedAtIndex: 5 }];
  expect([0, 1, 2, 3].map((i) => seatPlayer(card, roster, i).focus?.id)).toEqual([
    "A",
    "B",
    "C",
    "A",
  ]);
  expect(seatPlayer(card, [], 0).focus).toBeUndefined();
  expect(card.focus).toBeUndefined();
});

it("permite pasar, descarta selecciones inválidas y no puntúa si falta la respuesta", () => {
  const c = seatPlayer(card, players, 0);
  expect(knowMeBlock.isComplete?.(c, { choice: PASS })).toBe(true);
  for (const choice of [null, -5, 0.5, 3, Number.NaN]) {
    expect(knowMeBlock.isComplete?.(c, { choice })).toBe(false);
  }
  for (const choice of [null, PASS, 9]) {
    const s = outcome(
      c,
      new Map([
        ["A", { choice }],
        ["B", { choice: 1 }],
      ]),
    );
    expect(s).toEqual({ pick: null, counts: [0, 0, 0], matches: 0 });
    expect(points(s, true)).toBe(0);
    expect(points(s, false, { choice: 1 })).toBe(0);
  }
  expect(outcome(c, new Map()).pick).toBeNull();
  const s = outcome(
    c,
    new Map([
      ["A", { choice: 0 }],
      ["B", { choice: PASS }],
      ["C", { choice: 1 }],
    ]),
  );
  expect(s).toEqual({ pick: 0, counts: [0, 1, 0], matches: 0 });
  expect(points(s, true)).toBe(0);
});

it("publica solo la ficha y el turno, revela sin nombres de votantes y acumula puntos", () => {
  const game = buildFamilyGame("ABCD");
  const derive = buildDeriveContent(knowMe, game, "ABCD", () => players);
  const inputs = (i: number) =>
    new Map([
      ["A", { choice: 0 }],
      ["B", { choice: 0 }],
      ["C", { choice: i }],
    ]);
  const rounds = game.rounds.slice(0, 2).map((round, i) => {
    const content = derive(i, inputs)?.publish as KnowContent;
    expect(content).toEqual({
      ...(round.content as KnowContent),
      focus: { id: i ? "B" : "A", name: i ? "B" : "A" },
    });
    return { ...round, content };
  });
  const reveal = buildRevealSummary(
    knowMe,
    game,
    () => players,
    (i) => rounds[i]?.content,
    () => undefined,
  );
  expect(reveal(0, inputs)).toEqual({ pick: 0, counts: [2, 0, 0], matches: 2 });
  expect(reveal(1, inputs)).toEqual({ pick: 0, counts: [1, 1, 0], matches: 1 });
  const results = scoreGame(
    knowMe,
    { ...game, rounds },
    { players, inputsFor: inputs, answerKeys: {} },
  );
  expect(results.leaderboard?.map((p) => [p.id, p.score])).toEqual([
    ["A", 200],
    ["B", 200],
    ["C", 100],
  ]);
});

/** Una revancha usa las preguntas siguientes y una recarga mantiene las cartas de esa partida. */
it("avanza por los tres destinos sin repetir en la misma sala", () => {
  const draw = (roundOffset: number) =>
    buildFamilyGame("CASA", { modeId: "colombia-trip", rounds: 10, roundOffset }).rounds;
  const played = [0, 10, 20].flatMap(draw).map(r => (r.content as KnowContent).prompt);
  expect(new Set(played).size).toBe(30);
  expect(draw(10)).toEqual(draw(10));
  expect(draw(10)).not.toEqual(draw(0));
});
