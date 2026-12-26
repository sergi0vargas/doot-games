import { existsSync } from "node:fs";
/** Verifica ambos idiomas y los contratos de los juegos. @author Sergio Vargas */
import { builtinPlugins, getBlock } from "@doot-games/games";
import { gameCatalog } from "@doot-games/games/catalog";
import { FLAGSHIP_COVERS, localizedCover } from "@doot-games/ui";
import { formatMessage, scoreText } from "@doot-games/ui/locale";
import { expect, it } from "vitest";
import { builtinGame, languageOf, translate } from "../i18n";
import messages from "../i18n/es-CO.json";

/** Busca respuestas, opciones e identificadores que no pueden cambiar al traducir. */
function checkContent(before: unknown, after: unknown, field = ""): void {
  if (Array.isArray(before)) {
    expect(after).toHaveLength(before.length);
    before.forEach((v, i) => checkContent(v, (after as unknown[])[i], field));
  } else if (before && typeof before === "object") {
    const content = after as Record<string, unknown>;
    expect(Object.keys(content)).toEqual(Object.keys(before));
    for (const [key, item] of Object.entries(before)) checkContent(item, content[key], key);
    if (typeof content.lead === "string" && content.rhymeWith) {
      expect(content.lead.endsWith(`${String(content.rhymeWith)},`)).toBe(true);
    }
  } else if (
    typeof before !== "string" ||
    ["id", "mode", "key", "phase", "letter", "color", "tier", "kind"].includes(field)
  ) {
    expect(after).toEqual(before);
  } else if (field === "template") {
    expect(
      String(after)
        .match(/\{\w+\}/g)
        ?.sort(),
    ).toEqual(before.match(/\{\w+\}/g)?.sort());
  }
}

/** El primer acceso y las cookies inválidas usan español de Colombia. */
it("elige español salvo que se haya escogido inglés", () => {
  for (const cookie of [undefined, null, "fr", "es-CO", "constructor"])
    expect(languageOf(cookie)).toBe("es-CO");
  expect(languageOf("en")).toBe("en");
  expect(translate("en", "Home")).toBe("Home");
  expect(translate("es-CO", "Home")).toBe("Inicio");
  expect(translate("es-CO", "constructor")).toBe("constructor");
});

/** El catálogo incluye nombres y descripciones de juegos y plantillas. */
it("tiene traducciones de todo el catálogo", () => {
  for (const game of gameCatalog) {
    expect(Object.hasOwn(messages, game.name), game.name).toBe(true);
    expect(translate("es-CO", game.description), game.id).not.toBe(game.description);
  }
});

for (const plugin of builtinPlugins) {
  /** La adaptación debe conservar el formato, las respuestas correctas y el original inglés. */
  it(`conserva la estructura y la validación de ${plugin.manifest.id}`, () => {
    const generated = plugin.buildConfig?.("ABCD", { rounds: plugin.roundOptions?.max });
    for (const game of [plugin.defaultConfig, ...(generated ? [generated] : [])]) {
      const initial = structuredClone(game);
      const translated = builtinGame(game, "es-CO");
      expect(builtinGame(game, "en")).toBe(game);
      expect(game).toEqual(initial);
      expect(translated.rounds).toHaveLength(game.rounds.length);
      translated.rounds.forEach((round, i) => {
        const original = game.rounds[i];
        if (!original) throw new Error("Falta la ronda original");
        expect(round.block).toBe(original.block);
        const block = getBlock(plugin, round.block);
        if (!block) throw new Error(`Bloque desconocido ${round.block}`);
        if (block.contentSchema.safeParse(original.content).success)
          block.contentSchema.parse(round.content);
        checkContent(original.content, round.content);
      });
    }
  });
}

/** Los marcadores y los nombres se sustituyen una sola vez en el idioma de salida. */
it("conserva los marcadores del catálogo sin traducir lo que escribe el jugador", () => {
  for (const [original, translated] of Object.entries(messages)) {
    expect(translated.match(/\{\w+\}/g)?.sort(), original).toEqual(
      original.match(/\{\w+\}/g)?.sort(),
    );
  }
  const name = "Home {name} $&";
  expect(formatMessage(translate("es-CO", "Your winner... {name}!"), { name })).toBe(
    "¡Ganó… Home {name} $&!",
  );
});

/** Cada archivo en español debe existir y conservar la ruta original al cambiar a inglés. */
it("incluye imágenes locales para todos los juegos destacados", () => {
  const covers = gameCatalog.filter((g) => g.flagship);
  expect(covers).toHaveLength(36);
  for (const { id } of covers) {
    const original = FLAGSHIP_COVERS[id] ?? "";
    expect(original).toBe(`/covers/${id}.jpg`);
    expect(localizedCover(original, "en")).toBe(original);
    expect(localizedCover(original, "es-CO")).toBe(`/covers/es-CO/${id}.jpg`);
    for (const locale of ["en", "es-CO"]) {
      expect(
        existsSync(new URL(`../../public${localizedCover(original, locale)}`, import.meta.url)),
        id,
      ).toBe(true);
    }
  }
  expect(localizedCover("/uploads/foto.jpg", "es-CO")).toBe("/uploads/foto.jpg");
  expect(localizedCover("/og.png", "es-CO")).toBe("/og-co.png");
});

/** Las respuestas de Pilla la mentira deben ser palabras, nunca otras preguntas. */
it("conserva cada pareja de pregunta y respuesta al adaptar los retos de vocabulario", () => {
  const rows =
    builtinPlugins.find((g) => g.manifest.id === "fib-finder")?.contentPool?.defaultRows ?? [];
  expect(rows.length).toBeGreaterThan(20);
  const pairs = rows.map((row) => [
    translate("es-CO", String(row.question)),
    translate("es-CO", String(row.truth)),
  ]);
  for (const [question, answer] of pairs) {
    expect(question).toContain("___");
    expect(answer).not.toMatch(/___|[?¿]/);
  }
  expect(pairs).toContainEqual(["A la cría de la cabra se le llama ___.", "cabrito"]);
  expect(pairs).toContainEqual(["El planeta más grande del sistema solar es ___.", "Júpiter"]);
  expect(pairs).toContainEqual(["El ave más veloz en picada es el ___ peregrino.", "halcón"]);
});

/** El tablero no debe interpretar los nombres de participantes como textos de interfaz. */
it("conserva nombres en los resultados y separa el idioma de cada pantalla", () => {
  expect(scoreText("Home - 2 votes", "es-CO")).toBe("Home · 2 votos");
  expect(scoreText("Home - 1 vote", "en")).toBe("Home - 1 vote");
  expect(scoreText("1 right", "es-CO")).toBe("1 acierto");
  expect(scoreText("2 right", "es-CO")).toBe("2 aciertos");
  expect(scoreText("Home", "es-CO")).toBe("Home");
});

it("muestra los votos y las referencias a otras personas en singular y plural", () => {
  expect(scoreText("Escaped", "es-CO")).toBe("Escapó");
  expect(scoreText("Survived", "es-CO")).toBe("Sobrevivió");
  expect(scoreText("A ghost", "es-CO")).toBe("Fantasma");
  expect(scoreText("A ghost", "en")).toBe("A ghost");
  expect(scoreText("1 vote", "es-CO")).toBe("1 voto");
  expect(scoreText("0 votes", "es-CO")).toBe("0 votos");
  expect(scoreText("3 votes", "es-CO")).toBe("3 votos");
  expect(scoreText("3 votes", "en")).toBe("3 votes");
  expect(translate("es-CO", "other players")).toBe("jugadores más");
  expect(translate("es-CO", "other player")).toBe("jugador más");
});

/** Cada pregunta de la familia debe poder jugarse en ambos idiomas. @author Sergio Vargas */
it("traduce las 23 categorías y todas las respuestas de ¿Me conoces?", () => {
  const game = builtinPlugins.find((plugin) => plugin.manifest.id === "know-me");
  if (!game?.buildConfig || !game.roundOptions?.categories)
    throw new Error("Falta el banco familiar");
  const subjects = new Set<string>();
  const prompts = new Set<string>();
  for (const category of game.roundOptions.categories) {
    const original = game.buildConfig("CASA", { rounds: 50, categoryIds: [category.id] });
    const localized = builtinGame(original, "es-CO");
    expect(localized.title).toBe("¿Me conoces?");
    expect(localized.rounds).toHaveLength(category.count);
    type Card = { subject: string; prompt: string; options: { label: string }[] };
    for (const [index, { content }] of localized.rounds.entries()) {
      const card = content as Card;
      const source = original.rounds[index]?.content as Card;
      subjects.add(card.subject);
      prompts.add(card.prompt);
      expect(new Set(card.options.map((o) => o.label)).size).toBe(3);
      const texts = [card.subject, card.prompt, ...card.options.map((o) => o.label)];
      const originals = [source.subject, source.prompt, ...source.options.map((o) => o.label)];
      expect(texts).toEqual(originals.map((text) => translate("es-CO", text)));
      for (const [i, text] of texts.entries()) {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(text, originals[i]).not.toBe(originals[i]);
      }
    }
  }
  expect(prompts.size).toBe(530);
  expect(subjects).toEqual(
    new Set([
      "Relaciones personales",
      "Para reírnos",
      "Psicología cotidiana",
      "Recuerdos de infancia",
      "Penas y vergüenzas",
      "Si fuera millonario",
      "Gustos y antojos",
      "Confesiones inocentes",
      "Situaciones imposibles",
      "Cuando sea viejito",
      "Personalidad secreta",
      "Muy colombiano",
      "Un día en Bogotá",
      "De paseo por Chocontá",
      "Una tarde en Barranquilla",
      "Mis manías",
      "Si yo fuera…",
      "Sueños pendientes",
      "Historias familiares",
      "Viajes y aventuras",
      "Superpoderes",
      "¿Qué prefiero ocultar?",
      "Lo que nunca decimos",
    ]),
  );
});

/** Todas las nominaciones conservan una pregunta y un título propios en español. */
it("traduce los 42 premios de la familia y sus nominaciones", () => {
  const game = builtinPlugins.find((plugin) => plugin.manifest.id === "family-awards");
  if (!game?.buildConfig) throw new Error("Falta el juego de premios");
  const titles = new Set<string>();
  const prompts = new Set<string>();
  for (const roundOffset of [0, 12, 24, 36]) {
    const original = game.buildConfig("CASA", { rounds: roundOffset === 36 ? 6 : 12, roundOffset });
    const localized = builtinGame(original, "es-CO");
    expect(localized.title).toBe("Los premios de la familia");
    for (const [i, round] of localized.rounds.entries()) {
      const { subject, prompt } = round.content as { subject: string; prompt: string };
      const source = original.rounds[i]?.content as { subject: string; prompt: string };
      expect(subject).not.toBe(source.subject);
      expect(prompt).toMatch(/^¿.+\?$/);
      expect(prompt).not.toBe(source.prompt);
      titles.add(subject);
      prompts.add(prompt);
    }
  }
  expect(titles.size).toBe(42);
  expect(prompts.size).toBe(42);
});

/** Las consignas vienen del anfitrión y ninguna debe quedar sin traducir. */
it("traduce las 35 preguntas de ¿Quién escribió eso?", () => {
  const game = builtinPlugins.find((plugin) => plugin.manifest.id === "who-wrote-that");
  if (!game?.buildConfig) throw new Error("Falta el juego de historias");
  const questions = new Set<string>();
  for (let roundOffset = 0; roundOffset < 35; roundOffset += 5) {
    const original = game.buildConfig("CASA", { rounds: 5, roundOffset });
    const localized = builtinGame(original, "es-CO");
    expect(localized.title).toBe("¿Quién escribió eso?");
    for (const { block, content } of localized.rounds) {
      const { prompt } = content as { prompt: string };
      if (block === "whowrote") expect(prompt).toBe(localized.title);
      else {
        expect(prompt).toMatch(/^¿.+\?$/);
        questions.add(prompt);
      }
    }
  }
  expect(questions.size).toBe(35);
});

/** Las categorías, preguntas y opciones tienen traducción en la partida completa. */
it("ofrece en español los 15 temas y las 330 preguntas de El ADN familiar", () => {
  const game = builtinPlugins.find((g) => g.manifest.id === "family-dna");
  if (!game?.buildConfig || !game.roundOptions?.categories) throw Error("Falta El ADN familiar");
  const subjects = new Set<string>();
  const prompts = new Set<string>();
  for (const topic of game.roundOptions.categories) {
    for (const roundOffset of (topic.count > 20 ? [0, 20] : [0])) {
      const source = game.buildConfig("CASA", {
        categoryIds: [topic.id],
        rounds: roundOffset ? 5 : 20,
        roundOffset,
      });
      const localized = builtinGame(source, "es-CO");
      expect(localized.title).toBe("El ADN familiar");
      for (const [i, round] of source.rounds.entries()) {
        type Card = { subject: string; prompt: string; options: { label: string }[] };
        const original = round.content as Card;
        const card = localized.rounds[i]?.content as Card;
        for (const text of [
          original.subject,
          original.prompt,
          ...original.options.map((o) => o.label),
        ]) {
          expect(Object.hasOwn(messages, text), text).toBe(true);
        }
        expect(card.subject).toBe(translate("es-CO", topic.label));
        expect(card.prompt).not.toBe(original.prompt);
        expect(new Set(card.options.map((o) => o.label)).size).toBe(3);
        subjects.add(card.subject);
        prompts.add(card.prompt);
      }
    }
  }
  expect(subjects.size).toBe(15);
  expect(prompts.size).toBe(330);
});

/** Comprueba el mazo completo y la invitación a votar. @author Sergio Vargas */
it("traduce las 27 ideas de Dos verdades y una mentira", () => {
  const plugin = builtinPlugins.find((p) => p.manifest.id === "two-truths");
  if (!plugin?.buildConfig) throw Error("Falta el juego de las mentiras");
  const ideas = new Set<string>();
  for (let roundOffset = 0; roundOffset < 27; roundOffset += 3) {
    const game = builtinGame(plugin.buildConfig("CASA", { rounds: 3, roundOffset }), "es-CO");
    expect(game.title).toBe("Dos verdades y una mentira");
    for (const { block, content } of game.rounds) {
      const { prompt } = content as { prompt: string };
      if (block === "findlie") expect(prompt).toBe("¿Cuál de las tres es mentira?");
      else {
        expect(prompt).toMatch(/^Piensa /);
        ideas.add(prompt);
      }
    }
  }
  expect(ideas.size).toBe(27);
});

/** Comprueba los títulos y las preguntas de todos los casos. @author Sergio Vargas */
it("traduce los 32 casos de El tribunal familiar", () => {
  const game = builtinPlugins.find((p) => p.manifest.id === "family-court");
  if (!game?.buildConfig) throw Error("Falta el tribunal");
  const titles = new Set<string>();
  for (const roundOffset of [0, 8, 16, 24]) {
    const localized = builtinGame(game.buildConfig("CASA", { roundOffset, rounds: 8 }), "es-CO");
    expect(localized.title).toBe("El tribunal familiar");
    for (const r of localized.rounds) {
      const { prompt, subject } = r.content as { prompt: string; subject: string };
      expect(prompt).toMatch(/^¿Quién .+\?$/);
      expect(subject).toMatch(/^(El |La |Un |Operación )/);
      titles.add(subject);
    }
  }
  expect(titles.size).toBe(32);
});
