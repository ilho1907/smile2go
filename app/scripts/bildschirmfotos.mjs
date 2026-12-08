// Bildschirmfotos nach Design-Standard, deckender Grund (keine Transparenz).
// Rahmen: ios = 393 × 852 pt ×3 → 1179 × 2556 px (Standard)
//         android = 360 × 800 dp ×3 → 1080 × 2400 px
//         gross = 440 × 956 pt ×3 → 1320 × 2868 px
// Aufruf (App läuft z. B. mit `npx vite preview --port 4173`):
//   node scripts/bildschirmfotos.mjs http://localhost:4173 ./fotos [hell|dunkel] [ios|android|gross]
// Braucht Playwright (npm i -D playwright, einmalig `npx playwright install chromium`).
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const [basis = "http://localhost:4173", ziel = "./fotos", modus = "hell", rahmen = "ios"] = process.argv.slice(2);
const RAHMEN = { ios: [393, 852], android: [360, 800], gross: [440, 956] };
const [breite, hoehe] = RAHMEN[rahmen] || RAHMEN.ios;
const SEITEN = [
  ["heute", "Heute"], ["entdecken", "Entdecken"], ["reise", "Meine Reise"],
  ["community", "Community"], ["profil", "Profil"],
];

mkdirSync(ziel, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: breite, height: hoehe }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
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
  await seite.screenshot({ path: `${ziel}/${datei}-${rahmen}-${modus}.png`, omitBackground: false });
  console.log(`${ziel}/${datei}-${rahmen}-${modus}.png`);
}
await browser.close();
