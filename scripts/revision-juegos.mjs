/** Revisa cada ficha, portada y sala sin enviar tráfico a las salas públicas.
 * @author Sergio Vargas
 */
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { gameCatalog } from "../packages/games/src/catalog.ts";

const messages = JSON.parse(
  await readFile(new URL("../apps/web/app/i18n/es-CO.json", import.meta.url), "utf8"),
);
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const failures = [];
page.setDefaultTimeout(6000);
await page.routeWebSocket(/.*/, () => {});
page.on("pageerror", (error) => failures.push(error.message));
page.on("console", (msg) => {
  if (/hydration/i.test(msg.text())) failures.push(msg.text().slice(0, 180));
});

/** Valida los títulos, las imágenes visibles y las etiquetas sociales en cada idioma. */
async function checkGame(game, language) {
  const spanish = language === "es-CO";
  const title = spanish ? messages[game.name] : game.name;
  await page.getByRole("heading", { name: title, exact: true }).first().waitFor();
  assert.equal(await page.locator("html").getAttribute("lang"), language);
  assert.equal(
    (await page.locator(".detail-desc").innerText()).trim(),
    spanish ? messages[game.description] : game.description,
  );
  if (game.flagship) {
    const cover = `/covers/${spanish ? "es-CO/" : ""}${game.id}.jpg`;
    await page.locator(`.detail-cover img[src="${cover}"]`).evaluate((img) => img.decode());
    await page
      .locator(`meta[property="og:image"][content$="${cover}"]`)
      .waitFor({ state: "attached" });
  }
}

/** Busca textos residuales en las salas de los juegos y plantillas de Doot. */
async function checkRoom(game) {
  await page.goto(`${base}/host/${game.id}`, { waitUntil: "domcontentloaded" });
  await page.locator("button:visible").first().waitFor();
  await page.waitForFunction(() => document.body.innerText.length > 165);
  const text = await page.locator("body").innerText();
  assert.doesNotMatch(
    text,
    /\b(?:join room|room code|start (?:game|show)|load a rom|players?|questions|premises|turns|answers?|deck|drawings|driver|rounds?|choose your|screen|watch at|scoring|cycl[e]|host now|share link|settings|welcome to|quiz or die|who drives)\b/i,
  );
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  if (process.env.VERBOSE) console.log(JSON.stringify([game.id, text]));
}

try {
  for (const game of gameCatalog) {
    try {
      await page.goto(`${base}/game/${game.id}`, { waitUntil: "domcontentloaded" });
      await checkGame(game, "es-CO");
      await page.locator(".language-picker").selectOption("en");
      await checkGame(game, "en");
      await page.locator(".language-picker").selectOption("es-CO");
      await checkGame(game, "es-CO");
      await checkRoom(game);
      console.log("✓", game.id);
    } catch (error) {
      failures.push([game.id, error.message.slice(0, 320)]);
      await page.context().clearCookies();
    }
  }
  assert.deepEqual(failures, []);
  console.log("Fichas y salas revisadas", gameCatalog.length);
} finally {
  await browser.close();
}
