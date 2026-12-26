/** Idiomas disponibles en Doot. @author Sergio Vargas */
import type { GameComposition } from "@doot-games/sdk";
import messages from "./es-CO.json";

export type Language = "es-CO" | "en";

/** Valida el valor almacenado antes de usarlo en el documento. */
export function languageOf(value: unknown): Language {
  return value === "en" ? "en" : "es-CO";
}

/** Traduce únicamente mensajes de la aplicación con una entrada en el catálogo. */
export function translate(language: Language, message: string): string {
  if (language === "en" || !Object.hasOwn(messages, message)) return message;
  return messages[message as keyof typeof messages];
}

// Solo texto visible de las rondas originales. Nunca traducir claves de estado,
// identificadores, índices, niveles de dificultad o contenido de la comunidad.
const contentFields = new Set([
  "subject",
  "prompt",
  "label",
  "sublabel",
  "placeholder",
  "safetyAnswers",
  "template",
  "truth",
  "lead",
  "rhymeWith",
  "unit",
  "category",
  "word",
  "truthsMild",
  "truthsSpicy",
  "sharesMild",
  "sharesSpicy",
  "cat",
  "q",
  "a",
  "t",
  "answers",
  "text",
  "leftLabel",
  "rightLabel",
  "name",
  "blurb",
  "items",
  "examples",
  "options",
]);

/** Recorre exclusivamente una copia del contenido integrado de fábrica. */
function localizeFields(value: unknown, field: string): unknown {
  if (typeof value === "string" && contentFields.has(field)) return translate("es-CO", value);
  if (Array.isArray(value)) return value.map((item) => localizeFields(item, field));
  if (value && typeof value === "object") {
    const fields = Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, localizeFields(child, key)]),
    );
    // En rap la pista siempre debe coincidir con la última palabra del verso adaptado.
    if (typeof fields.lead === "string" && typeof fields.rhymeWith === "string") {
      fields.rhymeWith = fields.lead.match(/(\p{L}+)[^\p{L}]*$/u)?.[1] ?? fields.rhymeWith;
    }
    return fields;
  }
  return value;
}

/** Traduce el ejemplo inicial de una ronda nueva sin tocar las ediciones posteriores. */
export function exampleContent<T>(example: T, language: Language): T {
  return language === "en" ? example : (localizeFields(example, "") as T);
}

/** El anfitrión prepara una sola versión de las preguntas para todos los jugadores. */
export function builtinGame(config: GameComposition, language: Language): GameComposition {
  if (language === "en") return config;
  return {
    ...config,
    title: translate(language, config.title),
    rounds: config.rounds.map((round) => ({
      ...round,
      content: exampleContent(round.content, language),
    })),
  };
}
