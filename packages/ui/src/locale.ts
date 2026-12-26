/**
 * Traducción por instancia de Vue. Los paquetes también funcionan fuera de Nuxt.
 * @author Sergio Vargas
 */
import { type InjectionKey, type Ref, inject, ref } from "vue";

export type Translate = (message: string) => string;
export const textKey: InjectionKey<Translate> = Symbol("doot.text");

/** Conserva los textos originales si el componente se usa en otro proyecto. */
function original(message: string): string {
  return message;
}

/** Obtiene el traductor de esta aplicación, aislado entre solicitudes SSR. */
export function useDootText(): Translate {
  return inject(textKey, original);
}

export const languageKey: InjectionKey<Readonly<Ref<string>>> = Symbol("doot.language");

/** Permite elegir reglas gramaticales propias de cada idioma en los juegos. */
export function useDootLanguage() {
  return inject(languageKey, ref("en"));
}

/** Sustituye marcadores después de traducir, sin interpretar los nombres o respuestas. */
export function formatMessage(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (token, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : token,
  );
}

/** Traduce únicamente los formatos de puntaje que generan los bloques de Doot.
 * Los nombres, las cifras y el contenido escrito por los jugadores se conservan.
 * @author Sergio Vargas
 */
export function scoreText(value: string | number, language: string): string {
  const text = String(value);
  if (language !== "es-CO") return text;
  const formats: [RegExp, string][] = [
    [/^Escaped$/, "Escapó"],
    [/^Survived$/, "Sobrevivió"],
    [/^A ghost$/, "Fantasma"],
    [/^1 vote$/, "1 voto"],
    [/^(\d+) votes$/, "$1 votos"],
    [/^no votes$/, "sin votos"],
    [/^not ranked$/, "sin clasificar"],
    [/^avg place (\d+)[.](\d+)$/, "puesto promedio $1,$2"],
    [/^(\d+) bankroll$/, "saldo de $1 puntos"],
    [/^1 nod$/, "1 nominación"],
    [/^(\d+) nods$/, "$1 nominaciones"],
    [/^(\d+) closest$/, "más cerca en $1"],
    [/^1 right$/, "1 acierto"],
    [/^(\d+) right$/, "$1 aciertos"],
    [/^1 matched$/, "1 coincidencia"],
    [/^(\d+) matched$/, "$1 coincidencias"],
    [/^even on bets$/, "sin ganancias ni pérdidas"],
    [/^([+-]\d+) on bets$/, "$1 en apuestas"],
    [/^(\d+)% agree$/, "$1 % de acuerdo"],
    [/^(\d+)% split$/, "$1 % de división"],
    [/^fooled (\d+)$/, "engañó a $1"],
    [/^The truth - (\d+) found it$/, "La verdad · $1 aciertos"],
    [/^Room agrees: (.+) tier$/, "El grupo eligió el nivel $1"],
    [/^Top rated · (.+)$/, "Mejor calificación · $1"],
  ];
  for (const [pattern, replacement] of formats) {
    if (pattern.test(text)) return text.replace(pattern, replacement);
  }
  const vote = /^(.+) - (\d+) votes?( \(safety\))?$/.exec(text);
  if (!vote) return text;
  const name = vote[1] === "the faker" ? "el impostor" : vote[1];
  const unit = vote[2] === "1" ? "voto" : "votos";
  return `${name} · ${vote[2]} ${unit}${vote[3] ? " (respuesta automática)" : ""}`;
}
