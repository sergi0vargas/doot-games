/** Idioma por navegador, compartido entre Nuxt y los componentes de juego.
 * @author Sergio Vargas
 */
import { languageKey, textKey } from "@doot-games/ui/locale";
import { type Language, languageOf, translate } from "../i18n";

/** Mantiene el idioma del servidor y del cliente sincronizado sin recargar la página. */
export default defineNuxtPlugin((app) => {
  const preference = useCookie<Language>("doot-language", {
    path: "/",
    sameSite: "lax",
    maxAge: 365 * 24 * 60 * 60,
  });
  const language = computed({
    get: () => languageOf(preference.value),
    set: (value: Language) => {
      preference.value = languageOf(value);
    },
  });
  const text = (message: string) => translate(language.value, message);
  app.vueApp.provide(textKey, text);
  app.vueApp.provide(languageKey, language);
  return { provide: { language, text } };
});
