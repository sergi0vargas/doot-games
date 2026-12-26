/** Regresiones de las presentaciones y de la narración de Micrófono abierto. @author Sergio Vargas */
import { expect, it } from "vitest";
import { roundPrompt } from "./prompt";

const topic = '¿Quién dijo "hola" en el bus?';
const messages: Record<string, string> = {
  'Best answer: "{topic}"': "Mejor respuesta a «{topic}»",
  'Best drawing: "{topic}"': "Mejor dibujo de «{topic}»",
  'Best photo: "{topic}"': "Mejor foto de «{topic}»",
};

/** Conserva el contenido de los usuarios aunque se parezca a una consigna automática. */
function translate(key: string) {
  return messages[key] ?? key;
}

it.each(Object.keys(messages))("traduce la consigna generada %s sin leer el prefijo", (key) => {
  const prompt = key.replace("{topic}", topic);
  const content = { prompt, voteTopic: topic };
  expect(roundPrompt(content, translate)).toBe(translate(key).replace("{topic}", topic));
  expect(roundPrompt(content, (text) => text)).toBe(prompt);
  expect(roundPrompt(content, translate, true)).toBe(topic);
  expect(roundPrompt({ prompt }, translate)).toBe(prompt);
  expect(roundPrompt({ prompt, voteTopic: "otro tema" }, translate)).toBe(prompt);
});
