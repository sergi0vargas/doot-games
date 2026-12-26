/** Presentación de las consignas que arma la votación. @author Sergio Vargas */
import { type Translate, formatMessage } from "@doot-games/ui/locale";

const templates = ['Best answer: "{topic}"', 'Best drawing: "{topic}"', 'Best photo: "{topic}"'];

/** Traduce solo la frase generada por Doot. El narrador lee el tema tal como lo escribió el autor. */
export function roundPrompt(content: unknown, translate: Translate, readTopic = false): string {
  const { prompt, voteTopic } = (content ?? {}) as { prompt?: string; voteTopic?: string };
  if (voteTopic) {
    const values = { topic: voteTopic };
    const template = templates.find((key) => formatMessage(key, values) === prompt);
    if (template) return readTopic ? voteTopic : formatMessage(translate(template), values);
  }
  return prompt ?? "";
}
