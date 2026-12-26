/** Contrato de publicación y puntajes del juego de historias. @author Sergio Vargas */
import { expect, it } from "vitest";
import {
  anecdoteBlock,
  guessesFor,
  settleStory,
  type Reading,
  type Story,
} from "../../blocks/whowrote/block";
import { buildDeriveContent, buildRevealSummary, scoreGame } from "../../runtime/derive";
import { buildStories, whoWroteThat } from "./index";

const players = ["Ana", "Paco", "Hugo", "Sara", "Mía"].map((name, i) => ({
  id: String(i),
  name,
  joinedAtIndex: 0,
}));
const game = buildStories("CASA");
const inputs = new Map([
  ["0", { text: "  ¡Hice una nave!  " }],
  ["1", { text: "¡Hice una nave!" }],
  ["2", { text: "    " }],
  ["3", { text: "Borrador", pass: true }],
  ["4", { text: "Bogotá y café" }],
  ["5", { text: "Fuera de la sala" }],
]);

/** Deriva como una sala real que ya terminó la escritura. */
function reading(index = 1) {
  const result = buildDeriveContent(whoWroteThat, game, "CASA", () => players)(index, () => inputs);
  const content = result?.local as Reading;
  if (!content?.backstage) throw Error("No se generó el mazo privado");
  return { result, content, stories: content.backstage.stories };
}

/** Cada pregunta de la sala corresponde a dos fases del motor. */
it("limita la cantidad y consume las siguientes preguntas al repetir", () => {
  expect(game.rounds.map((r) => r.block)).toEqual(["anecdote", "whowrote", "anecdote", "whowrote"]);
  expect(buildStories("CASA", { rounds: 0 }).rounds).toHaveLength(2);
  expect(buildStories("CASA", { rounds: 20 }).rounds).toHaveLength(10);
  const repeated = buildStories("CASA", { roundOffset: 2 });
  expect(repeated.rounds[0]?.content).not.toEqual(game.rounds[0]?.content);
  expect(repeated.rounds[0]?.content).not.toEqual(game.rounds[2]?.content);
});

/** Los borradores y pases no generan historias y las tildes se conservan. */
it("requiere confirmar una entrada válida o pasar", () => {
  const c = anecdoteBlock.defaultContent();
  expect(anecdoteBlock.requireConfirmation).toBe(true);
  expect(anecdoteBlock.isComplete?.(c, { text: "  ", pass: false })).toBe(false);
  expect(anecdoteBlock.isComplete?.(c, { text: "", pass: true })).toBe(true);
  expect(anecdoteBlock.isComplete?.(c, { text: "a".repeat(181), pass: false })).toBe(false);
  expect(anecdoteBlock.isComplete?.(c, { text: "Érase una vez", pass: false })).toBe(true);
  expect(
    reading()
      .stories.map((s) => s.text)
      .sort(),
  ).toEqual(["Bogotá y café", "¡Hice una nave!", "¡Hice una nave!"]);
});

/** Ningún texto o vínculo de autoría se difunde al comenzar o terminar la fase de lectura. */
it("separa los textos iguales por identificador y entrega a cada participante solo el suyo", () => {
  const { result, content, stories } = reading();
  expect(result?.publish).toEqual({
    prompt: "Who Wrote That?",
    topic: (game.rounds[0]?.content as { prompt: string }).prompt,
    people: players.map(({ id, name }) => ({ id, name })),
    channel: content.channel,
  });
  expect(result?.answer).toBeUndefined();
  expect(
    buildRevealSummary(
      whoWroteThat,
      game,
      () => players,
      () => content,
      () => undefined,
    )(1, () => new Map()),
  ).toBeUndefined();
  expect(new Set(stories.map((s) => s.id)).size).toBe(3);
  for (const s of stories) expect(result?.owners?.[s.author.id]).toEqual([s.id]);
  expect(result?.owners?.["2"]).toEqual([]);
  expect(result?.owners?.["3"]).toEqual([]);
  expect(reading().content.channel).not.toBe(content.channel);
});

/** Los votos de otra pista, del propio autor y de terceros no suman. */
it("cierra cada turno una sola vez y acumula los aciertos de distintas preguntas", () => {
  const sessions = [reading(), reading(3)];
  for (const { content, stories } of sessions) {
    const story = stories[0] as Story;
    const id = story.id;
    const choice = story.author.id;
    const votes = new Map([
      [choice, { id, choice }],
      ["2", { id, choice }],
      ["3", { id, choice: "" }],
      ["intruso", { id, choice }],
      [choice === "0" ? "1" : "0", { id: "anterior", choice }],
    ]);
    expect([...guessesFor(content, story, votes)]).toEqual([
      ["2", choice],
      ["3", ""],
    ]);
    expect(settleStory(content, story, votes)).toBe(1);
    votes.set("3", { id, choice });
    expect(settleStory(content, story, votes)).toBe(0);
  }
  const rounds = game.rounds.map((round, i) =>
    i % 2 ? { ...round, content: sessions[(i - 1) / 2]?.content } : round,
  );
  const results = scoreGame(
    whoWroteThat,
    { ...game, rounds },
    { players, answerKeys: {}, inputsFor: () => new Map() },
  );
  expect(results.leaderboard?.[0]).toEqual({ id: "2", name: "Hugo", score: 2 });
  expect(results.leaderboard?.slice(1).every((p) => p.score === 0)).toBe(true);
  expect(JSON.stringify(results)).not.toMatch(/backstage|nave|Bogotá|Borrador/);
});
