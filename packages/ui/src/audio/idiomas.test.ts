/** Pruebas de narración sin utilizar las voces instaladas en la máquina. @author Sergio Vargas */
import { expect, it, vi } from "vitest";
import { announce } from "./speech";

/** Simula una voz de cada región y el cambio de idioma sin recargar la página. */
it("prefiere la voz colombiana y cambia de voz al volver a inglés", () => {
  const html = { lang: "es-CO" };
  const said: string[][] = [];
  const voices = [
    { name: "US", lang: "en-US", localService: true, default: true },
    { name: "MX", lang: "es-MX", localService: true, default: true },
    { name: "CO", lang: "es-CO", localService: true, default: false },
  ];
  vi.stubGlobal("document", { documentElement: html });
  vi.stubGlobal("window", {
    SpeechSynthesisUtterance: class {
      constructor(public text: string) {}
    },
    speechSynthesis: {
      getVoices: () => voices,
      cancel: vi.fn(),
      resume: vi.fn(),
      /** Registra el idioma, la voz y el texto que recibe el navegador. */
      speak(line: SpeechSynthesisUtterance) {
        said.push([line.lang, line.voice?.lang ?? "", line.text]);
        line.onstart?.call(line, {} as SpeechSynthesisEvent);
        line.onend?.call(line, {} as SpeechSynthesisEvent);
      },
    },
  });
  try {
    announce("¡Que empiece la batalla!");
    html.lang = "en";
    announce("Let the battle begin!");
    expect(said).toEqual([
      ["es-CO", "es-CO", "¡Que empiece la batalla!"],
      ["en", "en-US", "Let the battle begin!"],
    ]);
  } finally {
    vi.unstubAllGlobals();
  }
});
