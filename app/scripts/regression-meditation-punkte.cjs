// Regressionstest: Lichtpunkte für Meditation.
//   * Das ~5-Sekunden-Einblick-Video „Ankommen bei dir“ vergibt nie Punkte oder „abgeschlossen“.
//   * Eine geführte Audio-Meditation (GefuehrteMeditationen / Hoerspur) gibt +5 genau einmal,
//     erst wenn sie zu Ende gelaufen ist — Start, Pause und frühes Verlassen bleiben bei 0,
//     und ein zweites „ended“ für dasselbe Ende schreibt nichts nach.
//
// Voraussetzung: `npm run dev` läuft (ohne Supabase-ENV, lokales Testkonto) und Playwright ist
// installiert (NODE_PATH). Aufruf:  node scripts/regression-meditation-punkte.cjs [http://127.0.0.1:5173]
const { chromium } = require("playwright");
const URL_ = process.argv[2] || "http://127.0.0.1:5173";

// 2 Sekunden Stille als WAV — ersetzt die echten MP3s, damit „Ende“ schnell erreicht wird.
function stille(sek = 2, rate = 8000) {
  const n = sek * rate, b = Buffer.alloc(44 + n);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate, 28);
  b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write("data", 36); b.writeUInt32LE(n, 40); b.fill(128, 44);
  return b;
}

let fehler = 0;
const pruefe = (bed, text) => { if (!bed) fehler++; console.log((bed ? "PASS " : "FAIL ") + text); };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => { fehler++; console.log("PAGEERROR", e.message); });
  await p.addInitScript(() => { Math.random = () => 0.5; }); // kein Überraschungsbonus in addPunkte
  const wav = stille();
  await p.route("**/media/audio/*meditation*.mp3", (r) => r.fulfill({ body: wav, contentType: "audio/wav" }));
  await p.goto(URL_); await p.waitForTimeout(800);
  await p.fill('input[type=email]', "testkonto@example.com");
  await p.fill("input[type=password]", "testpasswort123");
  await p.locator("button", { hasText: /^Anmelden$/ }).last().click(); await p.waitForTimeout(1500);
  await p.locator("button", { hasText: "Überspringen" }).click({ timeout: 3000 }).catch(() => {});

  const punkte = async () => {
    await p.locator("nav.s2g-nav button[data-nav=heute]").click(); await p.waitForTimeout(500);
    return +((await p.innerText("body")).match(/(\d+) Lichtpunkte/) || [])[1];
  };
  const oeffneMeditation = async () => {
    await p.locator("nav.s2g-nav button[data-nav=entdecken]").click(); await p.waitForTimeout(600);
    const k = p.getByRole("button", { name: "Meditation öffnen" });
    await k.click(); await p.waitForTimeout(900);
    if (!(await p.getByText("Ankommen bei dir").count())) { await k.click(); await p.waitForTimeout(900); }
  };
  const abgeschlossenToast = () => p.getByText(/\+\d+ ✨ .*abgeschlossen/).count();
  const start = await punkte();

  // ── 1) Einblick-Video ──────────────────────────────────────────────
  await oeffneMeditation();
  const video = p.locator("video").first();
  pruefe(/Ein kurzer Einblick/.test(await p.locator("[role=status]").innerText()), "Einblick: Statustext nennt „Einblick“, nicht „Meditation“");
  await p.getByRole("button", { name: /Einblick mit Ton/ }).click(); await p.waitForTimeout(400);
  pruefe((await p.locator("[role=status]").innerText()) === "Einblick läuft", "Einblick: Ton an → „Einblick läuft“");
  pruefe((await abgeschlossenToast()) === 0, "Einblick: Ton an → kein Toast");
  await video.evaluate((v) => { v.dispatchEvent(new Event("ended")); }); await p.waitForTimeout(300);
  pruefe((await p.locator("[role=status]").innerText()) === "Einblick beendet", "Einblick: Ende → „Einblick beendet“");
  pruefe((await abgeschlossenToast()) === 0 && !(await p.getByText("Meditation abgeschlossen").count()), "Einblick: Ende → weder Toast noch „Meditation abgeschlossen“");
  pruefe((await punkte()) === start, `Einblick: Punkte unverändert (${start})`);

  // ── 2) Geführte Meditation ─────────────────────────────────────────
  await oeffneMeditation();
  const taste = p.getByRole("button", { name: /^Anhören · ca\./ }).first();
  const audio = p.locator("audio").first();
  await taste.click(); await p.waitForTimeout(500);
  pruefe((await abgeschlossenToast()) === 0, "Geführt: Start → kein Toast");
  await p.getByRole("button", { name: "Pause" }).first().click(); await p.waitForTimeout(3000);
  pruefe((await abgeschlossenToast()) === 0, "Geführt: Pause (länger als die Spur) → kein Toast");
  await p.locator("nav.s2g-nav button[data-nav=entdecken]").click(); await p.waitForTimeout(500);
  pruefe((await punkte()) === start, "Geführt: Start + Pause + Verlassen → 0 Punkte");

  await oeffneMeditation();
  await p.getByRole("button", { name: /^Anhören · ca\./ }).first().click(); await p.waitForTimeout(500);
  pruefe((await punkte()) === start, "Geführt: Verlassen mitten im Abspielen → 0 Punkte");
  await p.waitForTimeout(3000);
  pruefe((await abgeschlossenToast()) === 0, "Geführt: kein verspäteter Toast nach dem Verlassen");

  await oeffneMeditation();
  await p.getByRole("button", { name: /^Anhören · ca\./ }).first().click();
  await p.waitForFunction(() => /abgeschlossen/.test(document.body.innerText), null, { timeout: 8000 });
  pruefe((await p.getByText("+5 ✨ Mond-Meditation abgeschlossen").count()) === 1, "Geführt: Ende → Toast „+5 Mond-Meditation abgeschlossen“ genau einmal");
  await audio.evaluate((a) => { a.dispatchEvent(new Event("ended")); a.dispatchEvent(new Event("ended")); });
  await p.waitForTimeout(400);
  pruefe((await punkte()) === start + 5, `Geführt: Ende + doppeltes „ended“ → genau +5 (${start + 5})`);

  // Neuer, vollständiger Durchlauf derselben Meditation ist ein neues Ende → wieder +5.
  await oeffneMeditation();
  await p.getByRole("button", { name: /^Anhören · ca\./ }).first().click();
  await p.waitForFunction(() => /abgeschlossen/.test(document.body.innerText), null, { timeout: 8000 });
  pruefe((await punkte()) === start + 10, `Geführt: neuer vollständiger Durchlauf → +5 (${start + 10})`);

  await browser.close();
  console.log(fehler ? `\n${fehler} Fehler` : "\nAlles bestanden");
  process.exit(fehler ? 1 : 0);
})();
