/** Pruebas de la plantilla para el editor de Doot.
 * @author Sergio Vargas
 */
import { getBlock, getPlugin, guessBlock, parseMarkdownGame, redactGameConfig } from "@doot-games/games";
import { expect, it } from "vitest";
import triviaColombia from "../templates/trivia-colombia.md?raw";
import { colombiaGame, colombiaGames, drawColombia, levels } from "./trivia-colombia";
import triviaEs from "../templates/trivia-es.md?raw";

/** Comprueba el formato, los acentos y la respuesta de cada ronda. */
it("importa las ocho rondas de trivia en español sin correcciones automáticas", () => {
  const game = parseMarkdownGame(triviaEs);
  expect(game.warnings).toEqual([]);
  expect(game.title).toBe("¿Quién se la sabe?");
  expect(game.rounds).toHaveLength(8);
  const answers = [];
  for (const round of game.rounds) {
    expect(round.block).toBe("guess");
    const data = guessBlock.contentSchema.parse(round.content);
    answers.push(data.options[data.correct]?.label);
  }
  expect(answers).toEqual([
    "Medellín",
    "Tres",
    "Acordeón",
    "Mercurio",
    "Radar",
    "Una taza y media",
    "Magdalena",
    "Segundo",
  ]);
});

/** Contrasta cada clave sorteada con el original antes de publicarla. */
it("reparte 120 preguntas únicas en tres niveles y conserva las respuestas al barajar", () => {
  const game = parseMarkdownGame(triviaColombia);
  expect(game.warnings).toEqual([]);
  const keys = new Map<string, string>();
  for (const round of game.rounds) {
    const card = guessBlock.contentSchema.parse(round.content);
    expect(new Set(card.options.map(o => o.label)).size).toBe(4);
    expect(card.prompt).toMatch(/^¿.+[?]$/);
    expect(card.prompt).not.toMatch(/de est[oa]s /i);
    keys.set(card.prompt, card.options[card.correct]!.label);
  }
  expect(keys.size).toBe(120);
  for (const level of levels) {
    const cards = drawColombia("CASA", level, 40);
    expect(new Set(cards.map(card => card.prompt)).size).toBe(40);
    for (const card of cards) {
      expect(card.subject.endsWith(level)).toBe(true);
      expect(card.options[card.correct]?.label).toBe(keys.get(card.prompt));
    }
  }
  const short = drawColombia("CASA", "mixed", 3);
  expect(new Set(short.map(card => card.subject.split(" · ")[0])).size).toBe(3);
  const original = drawColombia("CASA", "mixed", 12);
  expect(drawColombia("CASA", "mixed", 12)).toEqual(original);
  expect(drawColombia("OTRA", "mixed", 12)).not.toEqual(original);
  for (const level of levels) expect(original.filter(c => c.subject.endsWith(level))).toHaveLength(4);
  for (const place of ["Bogotá", "Chocontá", "Barranquilla", "Colombia"])
    expect(original.some(c => c.subject.startsWith(place))).toBe(true);
  const cycle = Array.from({ length: 10 }, (_, i) => drawColombia("CASA", "mixed", 12, i * 12)).flat();
  expect(new Set(cycle.map(c => c.prompt)).size).toBe(120);
  expect(drawColombia("CASA", "mixed", 12, 120)).not.toEqual(original);
  const wrap = drawColombia("CASA", "Fácil", 15, 36);
  expect(new Set(wrap.map(c => c.prompt)).size).toBe(15);
});

/** Cada formato admite el banco y retira las soluciones antes de enviarlo a la sala. */
it.each([...colombiaGames, "custom"])("adapta la trivia a %s sin divulgar la clave", (id) => {
  const plugin = getPlugin(id)!;
  const cards = drawColombia("BOGO", "mixed", 12);
  const game = colombiaGame(id, cards, plugin.defaultConfig);
  const publicGame = redactGameConfig(plugin, game);
  for (const [i, round] of game.rounds.entries()) {
    const block = getBlock(plugin, round.block)!;
    expect(block.contentSchema.safeParse(round.content).success).toBe(true);
    const shown = publicGame.rounds[i]!.content;
    if (round.block === "cellar") {
      expect(shown).toMatchObject({ qPerGame: 12, questions: cards.map(c => ({ q: c.prompt, c: -1 })) });
    } else if (round.block === "answer") {
      expect(shown).toMatchObject({ answers: [] });
      const c = cards[i]!;
      expect(round.content).toMatchObject({ answers: expect.arrayContaining([c.options[c.correct]!.label]) });
    } else {
      expect(shown).toMatchObject({ correct: -1 });
      expect(round.content).toMatchObject({ correct: cards[i]!.correct });
    }
  }
});
