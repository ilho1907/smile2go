// Bildschirmfotos nach Design-Standard: Rahmen 440 × 956 pt, Faktor 3
// → 1320 × 2868 px, deckender Grund (keine Transparenz).
// Aufruf (App läuft z. B. mit `npx vite preview --port 4173`):
//   node scripts/bildschirmfotos.mjs http://localhost:4173 ./fotos [dunkel]
// Braucht Playwright (npm i -D playwright, einmalig `npx playwright install chromium`).
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const [basis = "http://localhost:4173", ziel = "./fotos", modus = "hell"] = process.argv.slice(2);
const SEITEN = [
  ["heute", "Heute"], ["entdecken", "Entdecken"], ["reise", "Meine Reise"],
  ["community", "Community"], ["profil", "Profil"],
];

mkdirSync(ziel, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
  colorScheme: modus === "dunkel" ? "dark" : "light",
});
await ctx.addInitScript((m) => {
  localStorage.setItem("s2g_state", JSON.stringify({ user: "vorschau@smile2go.app", prefs: { willkommen: true } }));
  localStorage.setItem("s2g_darstellung", m);
  document.documentElement.dataset.export = "1";
}, modus);
const seite = await ctx.newPage();
await seite.goto(basis, { waitUntil: "networkidle" });
await seite.waitForTimeout(2500);
for (const [datei, reiter] of SEITEN) {
  const knopf = seite.locator(".s2g-tableiste button", { hasText: reiter });
  if (await knopf.count()) { await knopf.first().click(); await seite.waitForTimeout(1400); }
  // omitBackground: false = deckend; Chromium liefert dann einen vollflächigen Grund.
  await seite.screenshot({ path: `${ziel}/${datei}-${modus}.png`, omitBackground: false });
  console.log(`${ziel}/${datei}-${modus}.png`);
}
await browser.close();
