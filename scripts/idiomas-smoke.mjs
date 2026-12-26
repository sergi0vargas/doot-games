/**
 * Prueba local con dos navegadores y el servicio de salas configurado en Doot.
 * @author Sergio Vargas
 */
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch();
const host = await browser.newPage({ viewport: { width: 1366, height: 820 } });
const phone = await browser.newPage({ viewport: { width: 360, height: 800 } });
const failures = [];
for (const page of [host, phone]) {
  page.setDefaultTimeout(20000);
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("console", (msg) => {
    if (/hydration/i.test(msg.text())) failures.push(msg.text().slice(0, 180));
  });
}

/** Comprueba que los controles principales no desborden la ventana. */
async function inspect(page) {
  const content = await page.locator("body").innerText();
  console.log(content.slice(0, 500));
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
  );
}

/** Comprueba idioma del documento, selector y encabezado tras el renderizado. */
async function checkHome(page, lang) {
  await page
    .getByRole("heading", { name: lang === "en" ? /Put a game/ : /Pon el juego/ })
    .waitFor();
  assert.equal(await page.locator("html").getAttribute("lang"), lang);
  assert.equal(await page.locator(".language-picker").inputValue(), lang);
}

try {
  await host.goto(base, { waitUntil: "networkidle" });
  await checkHome(host, "es-CO");
  await inspect(host);
  await host.locator(".language-picker").selectOption("en");
  await checkHome(host, "en");
  await host.reload({ waitUntil: "networkidle" });
  await checkHome(host, "en");
  await phone.goto(base, { waitUntil: "networkidle" });
  await checkHome(phone, "es-CO");
  await inspect(phone);
  // Las preguntas de una plantilla propia se conservan al cambiar los controles.
  await phone.goto(`${base}/editor/custom?seed=trivia-es`, { waitUntil: "networkidle" });
  await phone.getByText("Ronda 1", { exact: true }).first().waitFor();
  await phone.getByText("Respuesta correcta", { exact: true }).first().waitFor();
  const input = phone.locator("input.sf-input").filter({ visible: true });
  const index = await input.evaluateAll((fields) =>
    fields.findIndex((field) => field.value === "Medellín"),
  );
  assert.ok(index >= 0);
  await input.nth(index).fill("Medellín, prueba");
  await phone.locator(".language-picker").selectOption("en");
  await phone.getByText("Round 1", { exact: true }).first().waitFor();
  assert.equal(await input.nth(index).inputValue(), "Medellín, prueba");
  await phone.locator(".language-picker").selectOption("es-CO");
  await host.locator(".language-picker").selectOption("es-CO");
  await checkHome(host, "es-CO");
  await host.getByText("Ver juegos", { exact: true }).first().click();
  await host.getByPlaceholder("Buscar juegos o temas").fill("prefieres");
  await host.locator('a[href="/game/would-you-rather"]').first().click();
  await host.locator('a[href="/host/would-you-rather"]').click();
  const code = (await host.locator(".code").first().innerText()).trim();
  assert.match(code, /^[A-Z2-9]{4}$/);
  await inspect(host);
  await phone.goto(`${base}/play/${code}`, { waitUntil: "networkidle" });
  await phone.getByLabel("Tu nombre en la partida").fill("Prueba");
  await phone.locator(".language-picker").selectOption("en");
  await phone.getByRole("button", { name: "Join game" }).click();
  await phone.getByText("You are in!").waitFor();
  await host.getByRole("button", { name: "Empezar partida" }).click();
  await host.getByText("Abrir votación", { exact: true }).click();
  await phone.getByText("¿Qué prefieres?", { exact: true }).first().waitFor();
  await inspect(phone);
  await phone.locator(".opt").first().click();
  await phone.getByRole("button", { name: "Lock it in" }).click();
  await phone.getByText("Locked in", { exact: true }).first().waitFor();
  // La confirmación del celular precede a la llegada del voto por el servidor de salas.
  await host.locator(".lcount b").filter({ hasText: /^1$/ }).first().waitFor();
  // La sala cierra automáticamente la votación al recibir la última respuesta.
  await host.getByRole("button", { name: "Revelar", exact: true }).click();
  await host.getByText("Siguiente ronda", { exact: true }).waitFor();
  assert.deepEqual(await host.locator(".poll-host .ocount").allTextContents(), ["1", "0"]);
  await inspect(host);
  assert.deepEqual(failures, []);
  console.log("Idiomas, recarga, búsqueda y ronda bilingüe verificados.");
} catch (error) {
  for (const page of [host, phone])
    console.log(page.url(), (await page.locator("body").innerText()).slice(0, 750));
  console.log(failures);
  throw error;
} finally {
  await browser.close();
}
