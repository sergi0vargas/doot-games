/**
 * Genera portadas colombianas desde las plantillas de Doot y captura el editor local.
 * Uso con la aplicación abierta en BASE_URL. No se modifican los originales.
 * @author Sergio Vargas
 */
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { COVERS, pageFor } from "./gen-covers.mjs";
import { html } from "./gen-og.mjs";

const root = fileURLToPath(new URL("../apps/web/public/", import.meta.url));
const folder = `${root}covers/es-CO`;
const copy = {
  "family-court": ["EL TRIBUNAL FAMILIAR", "¿QUIÉN SE COMIÓ LA TORTA?"],
  "two-truths": ["DOS VERDADES Y UNA MENTIRA", "¿DESCUBRES LA MENTIRA?"],
  "family-dna": ["EL ADN FAMILIAR", "¿EN QUÉ COINCIDIMOS?"],
  "who-wrote-that": ["¿QUIÉN ESCRIBIÓ ESO?", "UNA HISTORIA · UN AUTOR SECRETO"],
  "family-awards": ["LOS PREMIOS DE LA FAMILIA", "VOTA Y COMPARTE LA GLORIA"],
  "know-me": ["¿ME CONOCES?", "UNA RESPUESTA · TODOS ADIVINAN"],
  "type-the-answer": ["Escribe la respuesta", "MERCURI", "O", "SIN OPCIONES. SOLO ESCRIBE"],
  "would-you-rather": ["¿Qué prefieres?", "O", "ELIGE Y DEFIENDE TU DECISIÓN"],
  "tier-list": ["DE MEJOR A PEOR", "ASÍ QUEDÓ LA LISTA", "TODO TIENE SU PUESTO"],
  "over-under": ["¿Más o menos?", "¿LA CIFRA REAL ES MAYOR?"],
  categories: ["Basta", "una ciudad", "un antojo", "una excusa", "UNA LETRA. SIN REPETIR"],
  survey: ["LA ENCUESTA DICE", "LAS RESPUESTAS MÁS POPULARES"],
  spectrum: ["En la", "escala", "ADIVINA QUÉ PIENSA EL GRUPO"],
  wager: ["Apuesta", "TRIVIA DE ALTO RIESGO", "APUESTA MÁS, GANA MÁS"],
  "story-chain": [
    "Historia en cadena",
    "«Érase una vez",
    "una llama alcaldesa…",
    "»",
    "UNA FRASE POR TURNO",
  ],
  "doodle-chain": [
    "Teléfono roto",
    "con dibujos",
    "una boda de gatos",
    "DIBUJA, ADIVINA Y PASA EL TURNO",
  ],
  wavelength: ["EN SINTONÍA", "CONECTA CON TU EQUIPO", "ENCUENTRA EL PUNTO OCULTO"],
  bingo: ["GANA QUIEN COMPLETE UNA LÍNEA"],
  "call-it": ["HAZ TU PRONÓSTICO", "SÍ", "¡ACERTÉ!", "¿QUÉ VA A PASAR?"],
  "quip-clash": [
    "EL DUELO DE LA NOCHE",
    "DUELO DE OCURRENCIAS",
    "¡JA!",
    "¿QUÉ?",
    "ESCRIBE, VOTA Y RÍETE",
  ],
  "mad-libs": ["El", "se comió mi", "(sin mirar la historia)", "COMPLETA SIN VER LA FRASE"],
  "split-room": ["DIVIDE AL GRUPO", "EL DILEMA PERFECTO DIVIDE"],
  "fib-finder": [
    "EL DIARIO DEL EMBUSTE",
    "Pilla la mentira",
    "CIERTO",
    "UNA VERDAD ENTRE TANTAS MENTIRAS",
  ],
  "sketch-spot": ["Dibuja y vota", "«Sin título n.º 7»", "TODOS SON JURADOS"],
  "what-you-didnt-know": ["¿Esa no te", "la sabías?", "EN VIVO", "PULSA PRIMERO"],
  backronym: [
    "SIGLAS LOCAS",
    "CASI SECRETO",
    "Somos",
    "Ocho",
    "Socios",
    "¿QUÉ SIGNIFICAN DE VERDAD?",
  ],
  hivemind: ["Mente colectiva", "PIENSA COMO EL ENJAMBRE"],
  "most-likely": [
    "PREMIOS DEL GRUPO",
    "¿Quién es más probable que…?",
    "…se salga con la suya sonriendo",
    "EL GRUPO DECIDE",
  ],
  ballpark: ["CASI LE ATINAS", "¿123 M?", "GANA QUIEN MÁS SE ACERQUE"],
  faker: ["EL IMPOSTOR", "UN BAILE DE PISTAS", "ALGUIEN ESTÁ MINTIENDO"],
  "truth-or-share": [
    "Verdad o foto",
    "¡qué paseo!",
    "sin pena",
    "todavía no…",
    "CUÉNTALO O MUÉSTRALO",
  ],
  "retro-arcade": ["ARCADE RETRO", "CARGA TU ROM · JUEGA CON EL CELULAR"],
  "pit-party": ["CARRERA DE KARTS", "Toma el volante · Gana la copa"],
};

/** Compone tres afiches originales para los títulos sin plantilla HTML. */
function stage(id, title, tag, color, accent, icon) {
  return {
    id,
    fonts: [],
    css: `
  body{color:#fff8e6;text-align:center;background:radial-gradient(ellipse at center,${color},#120e23 80%);font-family:"Arial Black",system-ui}
  body:before{content:"";position:absolute;inset:0;background:repeating-conic-gradient(from -5deg at 50% 52%,transparent 0 10deg,#fff1 11deg 17deg);mask-image:radial-gradient(#000,transparent 80%)}
  svg{position:absolute;left:420px;top:55px;width:440px;height:390px;filter:drop-shadow(0 16px 0 #0a031a90)}
  h1{position:absolute;bottom:140px;width:100%;font-size:96px;letter-spacing:-4px;line-height:1;font-weight:1000;transform:rotate(-3deg);text-shadow:0 8px ${color},0 14px #150720,0 21px 24px #130719}
  .tag{position:absolute;width:100%;bottom:59px;color:${accent};letter-spacing:9px;font-size:26px;font-weight:900}`,
    html: `<svg viewBox="0 0 400 360" fill="${accent}" stroke="#140e21" stroke-linejoin="round" stroke-width="12">${icon}</svg><h1>${title}</h1><div class="tag">${tag}</div>`,
  };
}
const extra = [
  stage(
    "circuit-cypher",
    "Batalla de robots",
    "RIMAS A TODO VOLTAJE",
    "#5a28a2",
    "#46fded",
    '<path d="M200 104V46"/><circle cx="200" cy="40" r="22" fill="#ff549f"/><rect x="38" y="145" width="324" height="78" rx="30" fill="#ff549f"/><rect x="65" y="92" width="270" height="200" rx="60"/><rect x="96" y="125" width="208" height="92" rx="37" fill="#211337"/><path d="M122 155l36 24-36 6m156-30-36 24 36 6" fill="none" stroke="#f7fb47"/><path d="M142 252h116" stroke-dasharray="14 9"/>',
  ),
  stage(
    "open-mic",
    "Micrófono abierto",
    "QUE GANE EL MEJOR CHISTE",
    "#982342",
    "#ffd181",
    '<g transform="rotate(18 200 180)"><rect x="125" y="25" width="150" height="214" rx="73"/><path d="M96 141v21a104 104 0 0 0 208 0v-21M200 266v64m-74 0h148M125 94h60m-60 34h60m-60 34h60m30-68h60m-60 34h60m-60 34h60" fill="none"/></g><path d="M47 54v64M15 86h64M331 236v61m-30-30h60" stroke="#ffdeb2"/>',
  ),
  stage(
    "quiz-or-die",
    "Responde o muere",
    "TRIVIA DE ULTRATUMBA",
    "#375251",
    "#d4ff83",
    '<path d="M144 323v-60C22 188 86 32 200 32s178 156 56 231v60z" fill="#fff7d2"/><path d="M174 294v28m51-28v28M133 167l42 43m-42 0 42-43m56 0 42 43m-42 0 42-43"/><path d="M192 255l8-18 8 18z"/>',
  ),
];

/** Traduce los nodos de cada plantilla en orden, respetando sus etiquetas y dibujos. */
function adapt({ id, words }) {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n = walker.nextNode();
  for (; n; n = walker.nextNode()) {
    const value = n.nodeValue.trim();
    if (
      !value ||
      (/^(?:[0-9A-X]|[?!…♥♠◆.\s\d]+|PIZZA|NO|VS)$/.test(value) &&
        !(id === "type-the-answer" && value === "Y"))
    )
      continue;
    if (!words.length) throw new Error(`${id} · ${value}`);
    n.nodeValue = n.nodeValue.replace(value, words.shift());
  }
  if (words.length) throw new Error(`${id} · ${words.join(", ")}`);
  if (id === "mad-libs") {
    const cuts = document.querySelectorAll(".cut");
    ["His", "to", "rias", "dis", "pa", "ra", "tadas"].forEach((s, i) => {
      cuts[i].textContent = s;
    });
  }
  if (id === "spectrum") document.querySelector(".a").append(" ");
}

/** Ajusta los títulos largos y comprueba que cada línea quede dentro del cartel. */
function fit() {
  for (const el of document.querySelectorAll(
    "h1,.lock,.line,.tag,.ttl,.stamp,.ribbon,.strip,.strip2,.tape,.live",
  )) {
    if (el.querySelector("h1")) continue;
    el.style.whiteSpace = "nowrap";
    for (let size = Number.parseFloat(getComputedStyle(el).fontSize); size >= 16; size -= 2) {
      const range = document.createRange();
      range.selectNodeContents(el);
      const box = range.getBoundingClientRect();
      if (
        box.width <= 1070 &&
        box.left > 40 &&
        box.right < 1240 &&
        el.scrollWidth <= el.offsetWidth + 2
      )
        break;
      el.style.fontSize = `${size}px`;
    }
  }
}

await mkdir(folder, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  for (const c of [...COVERS, ...extra]) {
    await page.setContent(
      pageFor(c)
        .replace(/<link[^>]*>/g, "")
        .replace(
          "</style>",
          `
  body{font-weight:800}.stamp{top:164px!important;right:55px!important}.tag{font-family:system-ui!important;font-weight:800}
  ${c.id === "mad-libs" ? ".cut{font-size:66px!important;font-family:Georgia!important}" : ""}
  </style>`,
        ),
    );
    if (copy[c.id]) await page.evaluate(adapt, { id: c.id, words: copy[c.id] });
    await page.evaluate(fit);
    await page.screenshot({ path: `${folder}/${c.id}.jpg`, quality: 90 });
  }
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(
    html
      .replace(/<link[^>]*>/g, "")
      .replaceAll("'Baloo 2'", "system-ui")
      .replace("72px; line-height", "61px; line-height")
      .replace("Put a game on the ", "Juguemos en la ")
      .replace("big screen.", "pantalla grande.")
      .replace(
        /Everyone joins[^<]+/,
        "Trivia, dibujos y encuestas en vivo. Cada quien juega desde su celular.",
      )
      .replace("Who is this character?", "¿Quién es este personaje?")
      .replace("Sailor", "Marinero")
      .replace("Knight", "Caballero")
      .replace("Witch", "Bruja")
      .replace(">poll<", ">encuesta<")
      .replace(">draw<", ">dibujo<"),
  );
  await page.screenshot({ path: `${root}og-co.png` });
  await page.setViewportSize({ width: 1600, height: 1295 });
  await page.goto(
    `${process.env.BASE_URL || "http://127.0.0.1:3000"}/editor/custom?seed=trivia-es`,
    { waitUntil: "networkidle" },
  );
  await page.getByText("Ronda 1", { exact: true }).first().waitFor();
  await page.screenshot({ path: `${root}home-editor-co.jpg`, quality: 87 });
} finally {
  await browser.close();
}
