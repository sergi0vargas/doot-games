import { createRequire } from "node:module";
import { setTimeout as sleep } from "node:timers/promises";
/**
 * Prueba local de las partidas en español con un anfitrión y celulares aislados.
 * Uso con Node 24 y Playwright. Los argumentos opcionales son nombres de juegos.
 * @author Sergio Vargas
 */
import { chromium } from "playwright";
import { colombiaGames, gameCatalog } from "../packages/games/src/catalog.ts";
const { encode: pack, decode } = createRequire(
  new URL("../packages/engine/package.json", import.meta.url),
)("@clasp-to/core");
/** Envía tramas binarias a Chromium sin convertirlas en texto. */
const encode = (msg) => Buffer.from(pack(msg));
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch();
const games = process.argv.slice(2);
const failed = [];
/** Permite revisar las transcripciones sin imprimirlas en las ejecuciones normales. */
function trace(...values) {
  if (process.env.VERBOSE) console.log(...values);
}

/** Simula en memoria los mensajes de sala usados por Doot, sin conectarse al servidor público. */
function localRoom(test) {
  const saved = new Map();
  const peers = new Map();
  let revision = 0;
  return (socket) => {
    const subscriptions = new Map();
    peers.set(socket, subscriptions);
    socket.onClose(() => peers.delete(socket));
    socket.onMessage((raw) => {
      const msg = decode(new Uint8Array(raw));
      const { type, address, value, pattern, id } = msg;
      if (process.env.DEBUG_ROOM) console.log("CLASP", type, pattern || address);
      if (type === "HELLO")
        socket.send(
          encode({
            type: "WELCOME",
            version: 1,
            features: ["param", "event"],
            time: Date.now() * 1000,
            session: String(++revision),
            name: "Local",
          }),
        );
      if (type === "PING") socket.send(encode({ type: "PONG" }));
      if (type === "GET")
        socket.send(
          encode({
            type: "SNAPSHOT",
            params: [saved.get(address) ?? { address, value: null, revision: 0 }],
          }),
        );
      if (type === "UNSUBSCRIBE") subscriptions.delete(id);
      if (type === "SUBSCRIBE") {
        const match = new RegExp(
          `^${pattern.replaceAll("**", "§").replaceAll("*", "[^/]+").replaceAll("§", ".*")}$`,
        );
        subscriptions.set(id, match);
        for (const item of saved.values())
          if (match.test(item.address)) socket.send(encode({ type: "SNAPSHOT", params: [item] }));
      }
      if (type === "SET" || type === "PUBLISH") {
        if (test.lost && address.includes("/in/")) return;
        if (type === "SET") saved.set(address, { address, value, revision: ++revision });
        for (const [peer, patterns] of peers)
          if ([...patterns.values()].some((rx) => rx.test(address))) peer.send(raw);
      }
    });
  };
}

/** Observa el inicio de la muestra real del reloj en Web Audio. @author Sergio Vargas */
function recordCountdown() {
  window.clockTicks = [];
  const start = AudioBufferSourceNode.prototype.start;
  /** Conserva la reproducción del navegador mientras registra los tics de 190 ms. */
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.context.state === "running" && Math.abs(this.buffer?.duration - 0.19) < 0.001)
      window.clockTicks.push(performance.now());
    return start.apply(this, args);
  };
}

/** Comprueba el ritmo, la separación de pantallas y el control manual del jurado. @author Sergio Vargas */
async function checkCountdown(host, phones) {
  await host.getByText(/Tiempo sugerido 0 s/).waitFor({ timeout: 23000 });
  await sleep(500);
  const times = await host.evaluate(() => window.clockTicks);
  const gaps = times.slice(1).map((time, i) => time - times[i]);
  const beats = [1000, 500, 250].map((ms) => gaps.filter((gap) => Math.abs(ms - gap) < 100).length);
  console.log("Intervalos de 1000, 500 y 250 ms", beats);
  if (beats[0] < 7 || beats[1] < 12 || beats[2] < 10) throw Error("Ritmo incompleto");
  for (const phone of phones)
    if (await phone.evaluate(() => window.clockTicks.length)) throw Error("Tic en el celular");
  await host.locator(".rule").waitFor();
}

/** Registra el texto y el idioma de cada intervención sin depender del audio del computador. */
function recordSpeech() {
  const synth = window.speechSynthesis;
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  synth.getVoices = () => [{ name: "Prueba", lang: "es-CO", localService: true, default: true }];
  synth.speak = (u) => {
    if (u.text?.trim()) console.log("VOZ", u.lang, u.text);
    u.onstart?.({});
    setTimeout(() => u.onend?.({}), 90);
  };
}

/** Recoge el texto visible, las etiquetas accesibles y las acciones disponibles. */
function view() {
  const shown = (el) => el.getClientRects().length > 0;
  return {
    text: document.body.innerText.replaceAll("\n", " | "),
    buttons: [...document.querySelectorAll("button:enabled,input:enabled,textarea:enabled")]
      .filter(shown)
      .map((b) => [b.className, b.innerText || b.placeholder || b.ariaLabel || b.type].join(":"))
      .join(", "),
    labels: [...document.querySelectorAll("[aria-label],img[alt]")]
      .filter(shown)
      .map((e) => e.ariaLabel || e.alt)
      .filter(Boolean)
      .join(" | "),
    done:
      !!document.querySelector(".rhead h1,.resRow") ||
      [...document.querySelectorAll("button")].some((b) =>
        /^(Volver a jugar|Jugar de nuevo|Jugar otra vez|Repetir partida)$/i.test(
          b.innerText.trim(),
        ),
      ),
  };
}

/** Simula una respuesta distinta en cada celular desde los controles de la partida. */
function respond({ index, game, turn }) {
  const all = (selector) =>
    [...document.querySelectorAll(selector)].filter(
      (b) => !b.disabled && b.getClientRects().length,
    );
  /** Elige entre los controles visibles que corresponden a la fase actual. */
  const choose = (selector) => {
    const options = all(selector);
    if (options.length) options[index % options.length].click();
  };
  const fields = all("textarea,input[type=text],input:not([type]),input[type=number]");
  fields.forEach((field, i) => {
    if (field.value) return;
    field.value =
      field.type === "number" ||
      field.inputMode === "decimal" ||
      field.inputMode === "numeric" ||
      field.classList.contains("bp-input")
        ? String(10 + index)
        : `${["Un café con pan", "Mi gato baila", "Paseo en bici"][index]} ${turn + i}`;
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
  if (game === "know-me") {
    // En dos rondas coinciden todos. En otra nadie acierta y en la última pasa el protagonista.
    const round = Number(document.body.innerText.match(/ronda (\d+) de/i)?.[1]);
    const focus = document.querySelector(".card-pick strong")?.innerText.includes("¡Es tu turno!");
    if (round === 4 && focus) choose(".card-pick .skip");
    else all(".card-pick .opt")[round === 2 ? index : 0]?.click();
  } else if (game === "quiz-or-die") {
    if (!all(".opt.on").length) choose(".opt,.cup-btn");
  } else {
    for (const row of all(".rdots,.syn")) {
      const dots = row.querySelectorAll("button:enabled");
      if (dots.length) dots[(index + turn) % dots.length].click();
    }
    for (const range of all(".dial-range")) {
      range.value = String(15 + index * 32);
      range.dispatchEvent(new Event("input", { bubbles: true }));
    }
    for (const canvas of all(".draw-canvas canvas")) {
      const rect = canvas.getBoundingClientRect();
      for (let i = 0; i <= 6; i++) {
        canvas.dispatchEvent(
          new PointerEvent(i === 0 ? "pointerdown" : i === 6 ? "pointerup" : "pointermove", {
            pointerId: 1,
            clientX: rect.left + 14 + i * 18,
            clientY: rect.top + 32 + i * 6 + index * 20,
            bubbles: true,
            buttons: 1,
          }),
        );
      }
    }
    choose(".bet");
    choose(
      ".opt:not(.write-own),.mode-truth,.react,.vote-opt,.buzzer-opt,.clue-list button,button.cell,.tl-tier,.mv",
    );
  }
  setTimeout(
    () => all("button.btn-primary.btn-block, button.btn-primary.btn-lg").at(-1)?.click(),
    45,
  );
}

/**
 * ROM de diagnóstico propia para NES. Espera que los dos controles pulsen A.
 * El color de fondo pasa de gris a verde al recibir las dos pulsaciones.
 */
function diagnostic() {
  const bytes = Buffer.alloc(16 + 16384 + 8192);
  bytes.set([78, 69, 83, 26, 1, 1]);
  const code = [];
  /** Escribe el color de fondo al iniciar el siguiente intervalo vertical. */
  function color(n) {
    code.push(
      0x2c,
      2,
      32,
      0x10,
      0xfb,
      0xa9,
      63,
      0x8d,
      6,
      32,
      0xa9,
      0,
      0x8d,
      6,
      32,
      0xa9,
      n,
      0x8d,
      7,
      32,
    );
  }
  code.push(0x78, 0xd8, 0xa9, 0, 0x8d, 0, 32, 0x8d, 1, 32, 0x85, 0, 0x85, 1);
  color(0x10);
  color(0x10);
  const loop = code.length;
  code.push(0xa9, 1, 0x8d, 22, 64, 0xa9, 0, 0x8d, 22, 64);
  for (const i of [0, 1]) code.push(0xad, 22 + i, 64, 0x29, 1, 0x05, i, 0x85, i);
  code.push(0xa5, 0, 0x25, 1, 0xf0);
  code.push(255 + loop - code.length);
  color(0x2a);
  code.push(0x4c, code.length, 0x80);
  bytes.set(code, 16);
  bytes.set([0, 128, 0, 128, 0, 128], 16 + 16384 - 6);
  return bytes;
}

/** Lee el píxel central de la pantalla visible, incluso si el emulador usa WebGL. */
async function sampleScreen(host) {
  const image = await host.locator("#arcade-screen canvas").first().screenshot();
  return host.evaluate(async (data) => {
    const bitmap = new Image();
    bitmap.src = `data:image/png;base64,${data}`;
    await bitmap.decode();
    const context = document.createElement("canvas").getContext("2d");
    context.drawImage(
      bitmap,
      Math.floor(bitmap.width / 2),
      Math.floor(bitmap.height / 2),
      1,
      1,
      0,
      0,
      1,
      1,
    );
    return [...context.getImageData(0, 0, 1, 1).data];
  }, image.toString("base64"));
}

/** Verifica la carga, la asignación de puestos y la entrada de los dos mandos de NES. */
async function arcade(host, phones) {
  await host.locator("input[type=file]").first().setInputFiles({
    name: "Prueba.nes",
    mimeType: "application/octet-stream",
    buffer: diagnostic(),
  });
  await host.locator(".load-card button.btn-primary").click();
  await sleep(1000);
  for (const p of [host, ...phones]) trace("NES", JSON.stringify(await p.evaluate(view)));
  await host.bringToFront();
  await host.locator(".seatbar").waitFor();
  const controllers = [];
  for (const p of phones) if (await p.locator(".cog").count()) controllers.push(p);
  if (controllers.length !== 2) throw Error("Se esperaban dos controles NES");

  await host.locator("#arcade-screen canvas").first().waitFor({ timeout: 24000 });
  await host.waitForFunction(() => window.EJS_emulator?.gameManager?.simulateInput != null, null, {
    timeout: 45000,
  });
  await sleep(1500);
  const before = await sampleScreen(host);
  for (const p of controllers) {
    const button = p.getByRole("button", { name: "A", exact: true }).first();
    await button.click({ delay: 350 });
  }
  await sleep(900);
  const after = await sampleScreen(host);
  const { text: menu, labels } = await host.evaluate(view);
  if (!labels.includes("Volumen") || /\bVolume\b/.test(labels))
    throw Error("Faltó traducir el control de volumen");
  if (
    !menu.includes("Reiniciar") ||
    /Restart|Save State|Control Settings|Exit Emulation|Enter Fullscreen/.test(menu)
  )
    throw Error(`Revisar menú de Arcade retro: ${menu}`);
  trace("FIN", JSON.stringify(await host.evaluate(view)), before, after);
  if (after[1] <= after[0] + 25 || after[1] <= after[2] + 25 || before.join() === after.join())
    throw Error("La ROM no confirmó las dos pulsaciones");
}

/** Valida la colección sin desplazamiento horizontal, búsqueda, idiomas y sesión. @author Sergio Vargas */
async function openFamily(host, session) {
  await host.goto(base);
  const family = host.locator("#family");
  const homeCards = family.locator(".card");
  await homeCards.nth(5).waitFor();
  const games = ["know-me", "family-awards", "who-wrote-that", "family-dna", "two-truths", "family-court"];
  if ((await homeCards.count()) !== games.length) throw Error("Faltan juegos familiares en Inicio");
  for (const id of games) {
    const card = family.locator(`a.card[href="/game/${id}"]`);
    const box = await card.boundingBox();
    if (!box || box.x < 0 || box.x + box.width > host.viewportSize().width)
      throw Error(`El juego ${id} queda fuera del ancho de Inicio`);
  }
  await family.locator(".more").click();
  const cards = host.locator(".family-games .grid .card");
  await host.locator(".family-session").waitFor();
  if ((await cards.count()) !== games.length) throw Error("La colección debe contener seis juegos");
  for (const id of games) await host.locator(`.family-games a.card[href="/game/${id}"]`).waitFor();
  await host.locator(".language-picker").selectOption("en");
  await host.locator(".family-session").getByText("Family Game Night").waitFor();
  await host.locator(".language-picker").selectOption("es-CO");
  await host.locator(".family-session").getByText("Noche en familia").waitFor();
  if (session) {
    await host.locator(".family-session a").click();
    return;
  }
  await host.locator("input[type=search]").fill("tribunal");
  if ((await cards.count()) !== 1) throw Error("La búsqueda familiar no filtró el tribunal");
  await cards.first().click();
  await host.getByRole("heading", { name: "El tribunal familiar", exact: true }).first().waitFor();
  await host.locator('a[href="/host/family-court"]').first().click();
}

/** Juega la sesión sugerida con tres celulares, un reingreso y el mismo código en las tres partidas. */
async function checkFamilySession(host, phones, names, code) {
  /** Usa los controles estándar de la sala. */
  const control = (name) => host.getByRole("button", { name, exact: true });
  /** Avanza en la sesión y valida que los celulares sigan en la misma sala. */
  async function nextGame(firstAction) {
    await host.locator(".session-bar button").click();
    await control(firstAction).waitFor();
    if (
      (await host.locator(".code").first().innerText()).trim() !== code ||
      phones.some((p) => !p.url().endsWith(`/play/${code}`))
    )
      throw Error("Cambió la sala");
  }
  for (let i = 0; i < 4; i++) {
    await control("Abrir votación").click();
    await Promise.all(
      phones.map(async (p) => {
        await p.locator(".card-pick .opt").first().click();
        await p.locator(".btn-primary.btn-block.btn-lg").click();
      }),
    );
    await control("Revelar").click();
    await control(i === 3 ? "Resultados finales" : "Siguiente ronda").click();
  }
  await nextGame("Recibir respuestas");
  for (let i = 0; i < 2; i++) {
    await control("Recibir respuestas").click();
    await Promise.all(
      phones.map(async (p, j) => {
        if (j === 0 && i === 0) await p.locator("textarea").fill("Aprendí a nadar en diciembre");
        else await p.locator(".pass-story").click();
        await p.locator(".btn-primary.btn-block.btn-lg").click();
      }),
    );
    await control("Empezar votación →").click();
    if (i === 0) {
      await host.locator(".show-story").click();
      await phones[0].locator(".own-story").waitFor();
      const phone = phones[1];
      await phone.reload();
      await phone.getByLabel("Tu nombre en la partida").fill(names[1]);
      await phone.locator("form button[type=submit],button.btn-primary").first().click();
      const reconnect = phone.locator(".taken .btn-primary");
      await reconnect.or(phone.locator(".suspect").first()).first().waitFor();
      if (await reconnect.isVisible()) await reconnect.click();
      for (const p of phones.slice(1)) {
        await p.locator(".suspect").filter({ hasText: names[0] }).click();
        await p.locator(".send-guess").click();
      }
      await host.getByText("Respuestas · 2 de 2").waitFor();
      await host.locator(".unmask").click();
      await host.getByText("Aciertos · 2").waitFor();
      await host.locator(".continue-story").click();
    }
    await control(i === 1 ? "Resultados finales" : "Siguiente ronda").click();
  }
  await nextGame("Abrir votación");
  for (let i = 0; i < 6; i++) {
    await control("Abrir votación").click();
    await Promise.all(
      phones.map(async (p) => {
        await p.locator(".ballot .nominee").first().click();
        if ((await p.locator("body").innerText()).includes("Aprendí a nadar"))
          throw Error("Se conservó un texto del juego anterior");
        await p.locator(".btn-primary.btn-block.btn-lg").click();
      }),
    );
    await control("Revelar").click();
    await control(i === 5 ? "Resultados finales" : "Siguiente ronda").click();
  }
  await host.locator(".session-bar button").click();
  await host.locator(".session-done").waitFor();
}

/** Una audiencia empatada, un relevo voluntario, una desconexión y un caso archivado. */
async function checkCourt(host, phones, names) {
  const cases = new Set();
  const accused = new Set();
  for (let step = 0; step < 4; step++) {
    const actors = host.locator(".court select");
    await actors.nth(1).waitFor();
    const title = await host.locator(".court h1").innerText();
    if (cases.has(title)) throw Error("Se repitió un caso");
    cases.add(title);
    const visible = phones.filter((p) => !p.isClosed());
    await Promise.all(
      visible.map((p) => p.locator(".court-phone h2").filter({ hasText: title }).waitFor()),
    );
    if (step === 3) {
      await host.locator(".skip-case").click();
    } else {
      const defendant = await host.locator(".accused option:checked").innerText();
      const defender = await host.locator(".defense option:checked").innerText();
      if (accused.has(defendant) || defender === defendant) throw Error("Reparto repetido");
      accused.add(defendant);
      const acting = phones[names.indexOf(defender)];
      await acting.locator('[data-role="defense"]').waitFor();
      if (step > 0) {
        const replacement = names.find((n) => n !== defendant && n !== defender);
        if (step === 1) {
          await acting.locator(".withdraw").click();
          await host.locator(".withdrawn").waitFor();
          if (await host.locator(".open-jury").isEnabled()) throw Error("Se ignoró el relevo");
        } else await acting.close();
        await host.locator("select.defense").selectOption({ label: replacement });
        await phones[names.indexOf(replacement)].locator('[data-role="defense"]').waitFor();
      }
      await host.locator(".open-jury").click();
      if (process.env.TEST_CLOCK && step === 0) await checkCountdown(host, phones);
      const active = phones.filter((p) => !p.isClosed());
      let count = 0;
      for (const phone of active) {
        await phone
          .locator(".court-phone .guilty")
          .or(phone.getByText(/El jurado está votando/))
          .first()
          .waitFor();
        if ((await phone.locator(".role").getAttribute("data-role")) !== "jury") {
          if (await phone.locator(".ruling").count()) throw Error("Un actor puede votar");
          continue;
        }
        const pick =
          step === 0
            ? count === 0
              ? ".guilty"
              : ".innocent"
            : step === 1 && count === 0
              ? ".abstain"
              : step === 1
                ? ".guilty"
                : ".innocent";
        await phone.locator(pick).click();
        await phone.locator(".voted").waitFor();
        count++;
      }
      if (count !== active.length - 2) throw Error("Jurado incorrecto");
      await host.getByText(new RegExp(`Votos del jurado · ${count} de `)).waitFor();
      if (await host.locator(".verdict").count()) throw Error("Fallo anticipado");
      await host.locator(".rule").click();
    }
    const ruling = ["tie", "guilty", "innocent", "skipped"][step];
    for (const page of [host, ...phones.filter((p) => !p.isClosed())])
      await page.locator(`[data-ruling="${ruling}"]`).waitFor();
    await host
      .getByRole("button", {
        name: step === 3 ? "Resultados finales" : "Siguiente ronda",
        exact: true,
      })
      .click();
  }
  await host.locator(".casebook li").nth(3).waitFor();
  for (const outcome of ["tie", "guilty", "innocent", "skipped"])
    await host.locator(`.casebook [data-ruling="${outcome}"]`).waitFor();
  await host.getByRole("button", { name: "Volver a jugar", exact: true }).click();
  await host.locator(".court select").first().waitFor();
  if (cases.has(await host.locator(".court h1").innerText()))
    throw Error("Revancha con casos repetidos");
}

/** Cambia la posición de la mentira, reconecta al autor y comprueba el recuento tras cada voto. */
async function checkTruths(host, phones, names) {
  /** Localiza únicamente la acción exacta del anfitrión. */
  const control = (name) => host.getByRole("button", { name, exact: true });
  const trios = [
    ["De pequeña tuve un pato", "Sé tocar el piano", "Me encanta el ajiaco"],
    ["Dormí en una carpa", "Tengo cuatro gatos", "Hice un curso de magia"],
    ["Me gusta la salsa", "Me perdí en un museo", "Nunca he comido mango"],
    ["Tengo un loro", "Bailé en la plaza", "He visto un volcán"],
  ];
  await control("Recibir respuestas").click();
  await Promise.all(
    phones.map(async (phone, i) => {
      const send = phone.locator(".btn-primary.btn-block.btn-lg");
      const inputs = phone.locator(".trio input");
      await inputs.first().fill("Borrador sin confirmar");
      if (await send.isEnabled()) throw Error("Admite frases incompletas");
      if (i === 5) return;
      if (i === 4) await phone.locator(".pass-trio").click();
      else {
        for (const [j, text] of trios[i].entries()) await inputs.nth(j).fill(text);
        if (await send.isEnabled()) throw Error("Falta marcar la mentira");
        await phone
          .locator(".mark-lie")
          .nth(i % 3)
          .click();
        await inputs.nth(1).fill(trios[i][0].toUpperCase());
        if (await send.isEnabled()) throw Error("Admite frases repetidas");
        await inputs.nth(1).fill(trios[i][1]);
      }
      await send.click();
      await phone.locator(".lock-check").waitFor();
    }),
  );
  await control("Cerrar respuestas").click();
  await control("Empezar votación →").click();
  const seen = new Set();
  let rejoined = false;
  for (let round = 0; round < 4; round++) {
    await host.locator(".show-trio").waitFor();
    const author = names.indexOf(await host.locator(".truth-stage .author").textContent());
    if (!trios[author] || seen.has(author)) throw Error("Autor inesperado o repetido");
    seen.add(author);
    if (author === 3) {
      await host.locator(".skip-trio").click();
      continue;
    }
    await host.locator(".show-trio").click();
    const options = await host.locator(".truth-stage .otext").allTextContents();
    const lie = options.indexOf(trios[author][author]);
    if (
      lie < 0 ||
      options.length !== 3 ||
      (await host.locator(".truth-stage .correct,.truth-stage .ocount").count())
    )
      throw Error("Frases incorrectas o solución visible antes de revelar");
    await Promise.all(
      phones.map(async (phone, j) => {
        const card = phone.locator(".lie-vote");
        await card.locator(".opt").first().waitFor();
        if (await card.locator(".correct,.ocount").count())
          throw Error("Solución anticipada en el celular");
        if (j === author) {
          if (await card.locator(".opt:enabled,.cast-vote").count())
            throw Error("El autor puede votar");
        } else if (j === 4) await card.locator(".pass-vote").click();
        else {
          await card
            .locator(".opt")
            .nth(j === 3 ? (lie + 1) % 3 : lie)
            .click();
          await card.locator(".cast-vote").click();
          await card.getByText("Respuesta confirmada", { exact: true }).waitFor();
        }
      }),
    );
    if (!rejoined) {
      for (const j of [5, author]) {
        const phone = phones[j];
        await phone.reload();
        await phone.getByLabel("Tu nombre en la partida").fill(names[j]);
        await phone.locator("form button[type=submit],button.btn-primary").first().click();
        const reconnect = phone.locator(".taken .btn-primary");
        const restored = phone
          .locator(".lie-vote")
          .getByText(j === author ? /Son tus frases/ : /Respuesta confirmada/);
        await reconnect.or(restored).first().waitFor();
        if (await reconnect.isVisible()) await reconnect.click();
        await restored.waitFor();
        if (await phone.locator(".lie-vote .opt:enabled").count())
          throw Error("Voto habilitado al reconectar");
      }
      rejoined = true;
    }
    await host.getByText("Respuestas · 5 de 5").waitFor();
    await host.locator(".reveal-lie").click();
    await host.getByText("Aciertos · 3 · Personas engañadas · 1").waitFor();
    for (const page of [host, ...phones])
      await page
        .locator(".opt.correct .otext")
        .filter({ hasText: trios[author][author] })
        .waitFor();
    await phones[5].getByText("¡Acertaste! +1 punto").waitFor();
    await phones[3].getByText("Esta vez no sumaste puntos.").waitFor();
    await host.locator(".next-trio").click();
  }
  await control("Resultados finales").click();
  await control("Volver a jugar").waitFor();
  trace("CIERRE", await host.evaluate(view));
  await host.getByText("Empate entre 4 jugadores · Camila, Eva, Lina y Mateo").waitFor();
  await control("Volver a jugar").click();
  await control("Recibir respuestas").click();
  const draft = phones[0].locator(".trio input");
  for (const [i, text] of trios[0].entries()) await draft.nth(i).fill(text);
  await phones[0].locator(".mark-lie").first().click();
  if (!(await phones[0].locator(".btn-primary.btn-block.btn-lg").isEnabled()))
    throw Error("Falta una respuesta lista para confirmar");
  await control("Cerrar respuestas").click();
  await control("Empezar votación →").click();
  await host.getByText("Esta vez no hay frases para mostrar.").waitFor();
  await control("Resultados finales").click();
  await control("Volver a jugar").waitFor();
}

/** Verifica porcentajes, empates, pases, temas y la llegada de Eva después de dos preguntas. */
async function checkDna(host, phones, join) {
  const prompts = new Set();
  const topics = new Set();
  /** Usa las acciones que vería un anfitrión en español. */
  const control = (name) => host.getByRole("button", { name, exact: true });
  for (let i = 0; i < 6; i++) {
    if (i === 2) {
      await join(5);
      await phones[5].getByText("Eva", { exact: true }).first().waitFor();
    }
    await control("Abrir votación").click();
    prompts.add(await host.locator(".stage .prompt").innerText());
    topics.add(await host.locator(".stage .subject").innerText());
    const votes = [0, 0, 1, i === 5 ? -1 : i % 2, i < 2 ? 2 : -1];
    if (i >= 2) votes.push(2);
    await Promise.all(
      votes.map(async (choice, j) => {
        const phone = phones[j];
        if (choice === -1) await phone.locator(".dna-pick .skip").click();
        else await phone.locator(".dna-pick .opt").nth(choice).click();
        await phone.locator(".btn-primary.btn-block.btn-lg").click();
      }),
    );
    await control("Revelar").waitFor();
    if (await host.locator(".dna-stage .ocount").count())
      throw Error("Se vieron las opciones elegidas antes de revelar");
    await control("Revelar").click();
    await phones[0].locator(".dna-stage .ocount").first().waitFor();
    const counts = await host.locator(".dna-stage .ocount").allTextContents();
    if (counts.join() !== [0, 1, 2].map((c) => votes.filter((v) => v === c).length).join())
      throw Error("Los pases cambiaron el recuento");
    await control(i === 5 ? "Resultados finales" : "Siguiente ronda").click();
  }
  await host.locator(".dna-results .pair").nth(5).waitFor();
  if (prompts.size !== 6 || topics.size !== 4)
    throw Error("La mezcla no respetó los temas o repitió preguntas");
  /** Encuentra la pareja sin depender del orden de entrada a la sala. */
  const pair = (a, b) => host.locator(".pair").filter({ hasText: a }).filter({ hasText: b });
  for (const [a, b, percent, base] of [
    ["Lina", "Mateo", 100, "6 de 6"],
    ["Camila", "Mateo", 0, "0 de 6"],
    ["Nico", "Lina", 60, "3 de 5"],
    ["Nico", "Camila", 40, "2 de 5"],
  ]) {
    const row = pair(a, b);
    if (
      (await row.locator(".ring").innerText()) !== `${percent}%` ||
      !(await row.locator(".base").innerText()).includes(base)
    )
      throw Error(`Base incorrecta para ${a} y ${b}`);
  }
  if ((await host.locator(".info small").filter({ hasText: "Puesto 2" }).count()) !== 2)
    throw Error("El empate no conservó el puesto");
  const pending = host.locator(".pending");
  if (
    (await pending.locator(".pending-row").count()) !== 9 ||
    (await pending.innerText()).includes("%")
  )
    throw Error("Se compararon parejas con poca información");
  await pending.getByText("Ninguna pregunta contestada por ambos").waitFor();
  const first = pair("Lina", "Mateo");
  await first.locator(".surprise").waitFor();
  await first.locator("summary").click();
  await first.locator("li").nth(3).waitFor();
  await phones[0].locator(".pair").nth(2).waitFor();
  if ((await phones[0].locator(".pair").count()) !== 3) throw Error("Vista personal incorrecta");
  await phones[3].locator(".info small").filter({ hasText: "Puesto 2" }).nth(1).waitFor();
  await phones[0].locator(".all-pairs").click();
  await phones[0].locator(".pair").nth(5).waitFor();
  await phones[5].locator(".pending-row").nth(4).waitFor();
  if ((await phones[5].locator(".dna-results").innerText()).includes("%"))
    throw Error("Hay porcentajes para quien llegó tarde");
  await control("Volver a jugar").click();
  await control("Abrir votación").click();
  await phones[0].locator(".dna-pick").waitFor();
  if (prompts.has(await host.locator(".stage .prompt").innerText()))
    throw Error("La revancha repitió una pregunta");
}

/** Verifica la moderación, los duplicados y la recuperación de una deducción después de recargar. */
async function checkStories(host, phones, names) {
  const stories = [
    "Hice una nave",
    "Hice una nave",
    "¡Llevé piña a Bogotá!",
    "",
    "Omitir este recuerdo",
  ];
  /** Localiza la acción del anfitrión por el texto real del botón. */
  const control = (name) => host.getByRole("button", { name, exact: true });
  await control("Recibir respuestas").click();
  await Promise.all(
    phones.map(async (phone, i) => {
      const send = phone.locator(".btn-primary.btn-block.btn-lg");
      await phone.locator("textarea").fill(stories[i] || "  ");
      if (!stories[i]) {
        if (await send.isEnabled()) throw Error("Se puede enviar un texto en blanco");
        await phone.locator(".pass-story").click();
      }
      await send.click();
    }),
  );
  await control("Empezar votación →").click();
  const authors = new Set();
  let omitted = false;
  for (let i = 0; i < 4; i++) {
    await host.locator(".reading .review").waitFor();
    if (await host.locator(".reading blockquote").count())
      throw Error("Historia publicada antes de la revisión");
    const popup = host.waitForEvent("popup");
    await host.locator(".review").click();
    const preview = await popup;
    const text = await preview.locator("p").innerText();
    if (text === stories[4]) {
      await host.locator(".omit").click();
      omitted = true;
      continue;
    }
    await host.locator(".show-story").click();
    await Promise.all(phones.map((p) => p.locator(".detective blockquote").waitFor()));
    const own = await Promise.all(phones.map((p) => p.locator(".own-story").count()));
    const author = own.indexOf(1);
    if (own.filter(Boolean).length !== 1 || stories[author] !== text || authors.has(author))
      throw Error("Identificación incorrecta del autor");
    authors.add(author);
    if (await host.locator(".reading .byline").count())
      throw Error("Se reveló la autoría antes de tiempo");
    await Promise.all(
      phones.map(async (phone, j) => {
        if (j === author) {
          if (await phone.locator(".suspect").count()) throw Error("El autor puede votar");
          return;
        }
        if (j === 3) await phone.locator(".detective .pass").click();
        else await phone.locator(".suspect").filter({ hasText: names[author] }).click();
        await phone.locator(".send-guess").click();
        await phone.locator(".voted").waitFor();
      }),
    );
    if (authors.size === 1) {
      for (const j of [4, author]) {
        const phone = phones[j];
        await phone.reload();
        await phone.getByLabel("Tu nombre en la partida").fill(names[j]);
        await phone.locator("form button[type=submit],button.btn-primary").first().click();
        const reconnect = phone.locator(".taken .btn-primary");
        const restored = phone.locator(j === author ? ".own-story" : ".voted");
        await reconnect.or(restored).first().waitFor();
        if (await reconnect.isVisible()) await reconnect.click();
        await restored.waitFor();
      }
    }
    await host.getByText("Respuestas · 4 de 4").waitFor();
    await host.locator(".unmask").click();
    await host.getByText("Aciertos · 3").waitFor();
    for (const screen of [host, ...phones]) {
      await screen.locator(".byline").filter({ hasText: names[author] }).waitFor();
    }
    await phones[4].getByText("¡Acertaste! +1 punto").waitFor();
    await host.locator(".continue-story").click();
  }
  if (authors.size !== 3 || !omitted) throw Error("Falta una historia o se publicó la omitida");
  await control("Resultados finales").click();
  await control("Volver a jugar").waitFor();
  trace("CIERRE", await host.evaluate(view));
  if (!(await host.locator(".results-view").innerText()).includes("¡Ganó Eva!"))
    throw Error("No figura la ganadora");
  await control("Volver a jugar").click();
  await control("Recibir respuestas").click();
  await phones[0].locator("textarea").fill("Borrador sin confirmar");
  await control("Cerrar respuestas").click();
  await control("Empezar votación →").click();
  await host.getByText("Esta vez no hay historias para mostrar.").waitFor();
  await control("Resultados finales").click();
  await control("Volver a jugar").waitFor();
}

/** Juega un empate, una abstención unánime y una desconexión antes de revelar. */
async function checkAwards(host, phones, names) {
  const titles = new Set();
  /** Ubica exclusivamente los controles del anfitrión. */
  const control = (name) => host.getByRole("button", { name, exact: true });
  for (const [round, votes] of [
    [1, 0, 0, 1],
    [null, null, null, null],
    [3, 3, 3, 0],
  ].entries()) {
    await control("Abrir votación").click();
    titles.add(await host.locator(".stage .subject").innerText());
    await Promise.all(
      phones.map(async (phone, i) => {
        const options = phone.locator(".ballot .nominee");
        await options.nth(2).waitFor();
        if (
          (await options.count()) !== 3 ||
          (await options.allTextContents()).some((n) => n.trim() === names[i])
        )
          throw Error("Lista de nominados incorrecta");
        if (votes[i] === null) await phone.locator(".ballot .pass").click();
        else await options.filter({ hasText: names[votes[i]] }).click();
        await phone.locator(".btn-primary.btn-block.btn-lg").click();
      }),
    );
    await control("Revelar").waitFor();
    if (await host.locator(".award-stage li").count()) throw Error("Recuento anticipado");
    if (round === 2) await phones[3].close();
    await control("Revelar").click();
    for (const screen of [host, ...phones.filter((p) => !p.isClosed())]) {
      const stage = screen.locator(".award-stage");
      if (round === 1) await stage.locator(".no-award").waitFor();
      else {
        await stage.locator(".winner").first().waitFor();
        const winners = await stage.locator(".winner").allInnerTexts();
        const expected = round === 0 ? ["Lina", "Mateo"] : ["Nico"];
        if (
          winners.length !== expected.length ||
          !expected.every((n) =>
            winners.some((w) => w.includes(n) && w.includes(round === 0 ? "2 votos" : "3 votos")),
          )
        )
          throw Error(`Premio incorrecto ${winners}`);
      }
    }
    await control(round === 2 ? "Resultados finales" : "Siguiente ronda").click();
  }
  await host.locator(".ceremony li").nth(1).waitFor();
  await phones[0].locator(".ceremony .mine").waitFor();
  await host.locator(".ceremony .medal svg path").first().waitFor();
  await phones[2].locator(".ceremony li").nth(1).waitFor();
  if (
    titles.size !== 3 ||
    (await host.locator(".ceremony li").count()) !== 2 ||
    (await host.locator(".ceremony .recipient").count()) !== 3 ||
    (await phones[2].locator(".ceremony .mine").count())
  )
    throw Error("Ceremonia incorrecta");
  await control("Volver a jugar").click();
  await control("Abrir votación").click();
  await phones[0].locator(".ballot .pass").waitFor();
  if (titles.has(await host.locator(".stage .subject").innerText()))
    throw Error("Se repitió una nominación al volver a jugar");
}

/** Abre una partida, registra todas las pantallas y espera hasta el resultado. */
async function play(game) {
  const names = ["Lina", "Mateo", "Camila"];
  if (["family-dna", "two-truths"].includes(game)) names.push("Nico", "Dani", "Eva");
  if (["family-awards", "family-court"].includes(game)) names.push("Nico");
  if (game === "who-wrote-that") names.push("Nico", "Eva");
  const test = { lost: false };
  const room = localRoom(test);
  const pages = [];
  const errors = [];
  const spoken = [];
  const allowedTopics = new Set();
  const shownTopics = new Set();
  const seen = new Set();
  try {
    for (let i = 0; i <= names.length; i++) {
      const page = await browser.newPage({
        viewport:
          i && ["pit-party", "retro-arcade"].includes(game)
            ? { width: 780, height: 390 }
            : i
              ? { width: 390, height: 844 }
              : { width: 1366, height: 820 },
      });
      pages.push(page);
      page.setDefaultTimeout(9000);
      await page.routeWebSocket(/.*/, room);
      await page.addInitScript(recordSpeech);
      if (process.env.TEST_CLOCK) await page.addInitScript(recordCountdown);
      if (game === "quiz-or-die" && process.env.FAST_SHOW && i === 0) {
        // Solo se acortan las esperas largas de la prueba. El guion sigue su secuencia original.
        await page.addInitScript(() => {
          const timer = window.setTimeout.bind(window);
          window.setTimeout = (fn, ms, ...args) => timer(fn, ms >= 1500 ? ms / 4 : ms, ...args);
        });
      }
      if (game === "retro-arcade")
        page.on("response", (r) => {
          if (r.url().includes("emulatorjs.org"))
            trace("EMULADOR", r.status(), r.url().slice(0, 110));
        });
      if (game === "retro-arcade")
        page.on("requestfailed", (req) =>
          console.log("RED", req.url().slice(0, 90), req.failure()?.errorText),
        );
      page.on("pageerror", (e) => {
        // El emulador intenta mantener despierta la pantalla si el navegador lo permite.
        if (game === "retro-arcade" && e.message === "Wake Lock permission request denied") {
          console.warn("AVISO", e.message);
          return;
        }
        errors.push(e.message);
        console.log("ERROR", e.message);
      });
      page.on("console", (msg) => {
        if (process.env.DEBUG_ROOM && msg.type() === "warning") console.log("AVISO", msg.text());
        if (msg.text().startsWith("VOZ ")) {
          spoken.push(msg.text());
          trace(msg.text());
        }
      });
    }
    const [host, ...phones] = pages;
    if (["family-court", "family-session"].includes(game))
      await openFamily(host, game === "family-session");
    else if (process.env.TRIVIA_CO && colombiaGames.includes(game)) {
      await host.goto(base + "/host/" + game + "?trivia=colombia");
      await host.locator(".trivia-level").selectOption(process.env.TRIVIA_CO);
      if (await host.locator(".trivia-count").count())
        await host.locator(".trivia-count").selectOption("3");
    } else await host.goto(base + "/host/" + game);
    const code = (await host.locator(".code,.bigcode,.big-code").first().innerText()).trim();
    /** Abre el formulario también para la persona que llega con la partida en curso. */
    async function join(i) {
      const p = phones[i];
      await p.goto(`${base}/play/${code}`);
      await p.getByLabel("Tu nombre en la partida").fill(names[i]);
      await p.locator("form button[type=submit],button.btn-primary").first().click();
    }
    const initial = game === "family-dna" ? names.slice(0, -1) : names;
    await Promise.all(initial.map((_, i) => join(i)));
    if (game === "retro-arcade") {
      await arcade(host, phones);
      if (errors.length) throw Error(errors[0]);
      return;
    }
    await host.waitForFunction(
      (ns) => ns.every((n) => document.body.innerText.toLowerCase().includes(n.toLowerCase())),
      initial,
    );
    if (game === "family-session") {
      await host.locator(".round-count").selectOption("4");
      await host.locator(".lobby-actions button.btn-primary").first().click();
      await checkFamilySession(host, phones, names, code);
      if (errors.length) throw Error(errors[0]);
      return;
    }
    if (game === "family-dna") {
      await host.locator(".round-count").selectOption("6");
      await host.locator(".play-mode").selectOption("plans");
    } else if (game === "know-me") {
      const picker = host.locator(".category-picker");
      await picker.locator(".round-count").selectOption("4");
      if (process.env.FAMILY_MODE)
        await picker.locator(".play-mode").selectOption(process.env.FAMILY_MODE);
      await picker.locator(".disclosure").click();
      if (process.env.FAMILY_TOPICS) {
        const [first, ...others] = process.env.FAMILY_TOPICS.split(",");
        const row = (id) => picker.locator(`.topic-row:has([data-category="${id}"])`);
        await row(first).locator(".only").click();
        for (const id of others) await row(id).locator(".topic").click();
        if ((await picker.locator(".topic[aria-pressed=true]").count()) !== others.length + 1)
          throw Error("No se aplicó la selección de categorías");
      }
      for (const button of await picker.locator(".topic[aria-pressed=true]").all()) {
        const label = await button.innerText();
        allowedTopics.add(label.replace("✓", "").trim().toUpperCase());
      }
      await picker.locator(".disclosure").click();
    } else {
      const short = host.locator("button.round-opt").first();
      if (game !== "family-court" && (await short.count())) await short.click();
    }
    if (game === "bingo") await host.locator(".seg-btn").first().click();
    if (game === "pit-party") {
      await host.locator(".pillbtn").first().click({ clickCount: 2 });
      trace("PARRILLA", await host.evaluate(view));
      await host.locator(".btn:not(.ghostbtn)").first().click();
      for (const [i, p] of phones.entries()) {
        await p.locator(".ktile").nth(i).click();
        trace("KART", await p.evaluate(view));
      }
      await host.locator(".btn:not(.ghostbtn)").first().click();
      await host.bringToFront();
    } else await host.locator(".lobby-actions button.btn-primary").first().click();
    if (game === "family-court") {
      await checkCourt(host, phones, names);
      if (errors.length) throw Error(errors[0]);
      return;
    }
    if (game === "two-truths") {
      await checkTruths(host, phones, names);
      if (errors.length) throw Error(errors[0]);
      return;
    }
    if (game === "family-dna") {
      await checkDna(host, phones, join);
      if (errors.length) throw Error(errors[0]);
      return;
    }
    if (game === "who-wrote-that") {
      await checkStories(host, phones, names);
      if (errors.length) throw Error(errors[0]);
      return;
    }
    if (game === "family-awards") {
      await checkAwards(host, phones, names);
      if (errors.length) throw Error(errors[0]);
      return;
    }
    let turn = 0;
    let last = "";
    let since = 0;
    for (let tick = 0; tick < 1700; tick++) {
      await sleep(140);
      const views = await Promise.all(pages.map((p) => p.evaluate(view)));
      for (const [i, v] of views.entries()) {
        const line = JSON.stringify(v);
        if (!seen.has(line)) {
          seen.add(line);
          if (game !== "pit-party" || tick % 25 === 0) trace(i, line);
        }
      }
      if (game === "know-me") {
        const topic = await host.locator(".stage .subject").allTextContents();
        if (topic[0]) shownTopics.add(topic[0].trim().toUpperCase());
      }
      if (views[0].done) {
        await sleep(950);
        for (const p of pages) {
          const final = JSON.stringify(await p.evaluate(view));
          seen.add(final);
          trace("FIN", final);
        }
        if (game === "know-me") {
          const log = [...seen].join("\n");
          if (shownTopics.size !== Math.min(4, allowedTopics.size))
            throw Error("Faltaron categorías en la partida");
          for (const topic of shownTopics) {
            if (!allowedTopics.has(topic)) throw Error(`Categoría ajena a la selección: ${topic}`);
          }
          console.log("Categorías jugadas", [...shownTopics].join(", "));
          if (!log.includes("Esta vez no hubo respuesta") || !log.includes("Aciertos · 2"))
            throw Error("Faltó revelar una coincidencia o una ronda sin respuesta");
          const final = await host.evaluate(view);
          if ((final.text.match(/\b200\b/g) ?? []).length < names.length)
            throw Error("Cada jugador debe terminar con 200 puntos");
        }
        const residual =
          /\b(?:best (?:answer|drawing|photo)|the faker among|escaped|survived|a ghost|standings so far|how the room|highlights|seconds left|kicked it off|vote for drawing|robot rap battle|results between|tier for|your rhyming line|player's drawing|the answer was|place between|\d+ (?:ranked|votes?)|máss|you are|pick a|your turn|final results|wins the game|let's go|the winner|welcome to|another round|round over)\b/i;
        for (const line of [...seen, ...spoken]) {
          const hit = line.match(residual);
          if (hit) errors.push(`Texto pendiente: ${hit[0]}`);
        }
        if (errors.length) throw Error(errors[0]);
        if (
          ["open-mic", "circuit-cypher", "quiz-or-die"].includes(game) &&
          (spoken.length < 3 || spoken.some((s) => !s.startsWith("VOZ es-CO ")))
        )
          throw Error("Faltó la voz en español");
        return;
      }
      // Al perder la señal de los tres mandos, los pilotos automáticos completan la carrera.
      if (game === "pit-party") {
        if (tick > 26) test.lost = true;
        continue;
      }
      if (game === "call-it" && (await host.locator(".prompt-input").count())) {
        await host
          .locator("button.chip")
          .first()
          .evaluate((b) => b.click());
      }
      const selector =
        game === "call-it" && (await host.locator("button.opt-card:enabled").count())
          ? "button.opt-card:enabled"
          : game === "bingo" &&
              (/cantaron bingo/i.test(views[0].text) ||
                (await host.locator(".ctrls button.btn-primary:disabled").count()))
            ? ".ctrls button.btn-ghost"
            : game === "truth-or-share"
              ? ".stage button.btn-primary"
              : game === "call-it" && (await host.locator(".opt-card.won").count())
                ? ".ctrls button.btn-ghost"
                : ".tl-controls .btn-primary,.ctl-actions button.btn:enabled,.ctrls button.btn:enabled,button.opt-card:enabled";
      const action = host.locator(selector).last();
      const label = (await action.count())
        ? await action.innerText({ timeout: 800 }).catch(() => "")
        : "";
      if (last !== label) {
        last = label;
        since = tick;
      }
      await Promise.all(phones.map((p, index) => p.evaluate(respond, { index, game, turn })));
      if (
        label &&
        tick - since >= (/cerrar|mostrar|bloquear|revelar (el|quién)/i.test(label) ? 6 : 1)
      ) {
        trace("PASO", label);
        await action.dispatchEvent("click", {}, { timeout: 500 }).catch(() => {});
        turn++;
        since = tick;
      }
      if (tick - since > 75 && !["quiz-or-die", "open-mic", "circuit-cypher"].includes(game))
        throw Error("Sin avance");
    }
    throw Error("Sin resultado final");
  } catch (error) {
    for (const p of pages.filter((p) => !p.isClosed()).slice(0, 2))
      console.log("DETALLE", await p.evaluate(view));
    throw error;
  } finally {
    await Promise.all(pages.map((p) => p.close()));
  }
}
try {
  for (const game of games.length ? games : gameCatalog.map((g) => g.id)) {
    console.log("JUEGO", game);
    try {
      await play(game);
      console.log("OK", game);
    } catch (e) {
      failed.push(game);
      console.log("FALLO", game, e.message);
    }
  }
} finally {
  await browser.close();
}
if (failed.length) process.exitCode = 1;
