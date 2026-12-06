import { YOGA_FOLGEN } from "./Yoga";
import { HEUTE_KACHELN } from "./media";

/* Regale auf „Heute“ (Wunsch ilho, 06.12.2026)
   Wie ein Schaufenster: je Thema eine Überschrift mit „Alle anzeigen ›“ und
   darunter Karten zum seitlichen Wischen. Es stehen nur Bereiche drin, die es
   in der App wirklich gibt — nichts Leeres, kein „folgt“. */

const sans = "system-ui, sans-serif";
const serif = "Georgia, serif";

/* Bilder statt Emoji (Wunsch ilho, 06.12.2026): alle Kachelbilder liegen in
   EINEM Sprite (HEUTE_KACHELN, 6 × 5 Felder à 264 × 224) — ein Download statt
   28. b = Feldnummer im Sprite, bild = eigenes Bild. Emoji i bleibt Ersatz. */
const YOGA_BILD = { morgen: 4, nacken: 5, ruecken: 6, abend: 7 };
const spriteStil = (b) => ({
  backgroundImage: `url(${HEUTE_KACHELN})`,
  backgroundSize: "600% 500%",
  backgroundPosition: `${(b % 6) * 20}% ${Math.floor(b / 6) * 25}%`,
});

/* ziel = Reiter der App · thema = Themenseite (openThema) */
const REGALE = [
  { id: "wissen", t: "Wissen & Impulse", alle: "media", karten: [
    { i: "🧵", t: "Tagesfaden", s: "Ein Gedanke am Tag", ziel: "tagesfaden", b: 0 },
    { i: "🎬", t: "Mediathek", s: "Videos & Audios", ziel: "media", b: 1 },
    { i: "☀️", t: "Mantra", s: "Sätze, die tragen", ziel: "mantra", b: 2 },
    { i: "🎧", t: "Podcast", s: "Zum Zuhören", ziel: "podcast", b: 27 },
    { i: "🎓", t: "Kurse", s: "Von Coachinnen", ziel: "kurse", b: 3 },
  ] },
  { id: "yoga", t: "Yoga & Bewegung", alle: "yoga", karten: [
    ...YOGA_FOLGEN.slice(0, 4).map((f) => ({ i: f.icon, t: f.t, s: `Yoga · ${Math.round(f.schritte.reduce((a, x) => a + x.sek, 0) / 60)} Min`, ziel: "yoga", b: YOGA_BILD[f.id] })),
    { i: "🌿", t: "Qigong", s: "Die Acht Brokate", ziel: "qigong", b: 18 },
  ] },
  { id: "loslassen", t: "Loslassen", alle: "loslassen", karten: [
    { i: "🍃", t: "Loslassen", s: "Schreiben und gehen lassen", ziel: "loslassen", b: 19 },
    { i: "⚪", t: "Ritual der Leere", s: "Raum schaffen", ziel: "leere", b: 8 },
    { i: "🧭", t: "Reise „Loslassen lernen“", s: "Tag für Tag", ziel: "reisen", b: 9 },
    { i: "🍂", t: "Trennung & Liebeskummer", s: "Themenseite", thema: "trennung", b: 22 },
    { i: "🕯️", t: "Trauer", s: "Themenseite", thema: "trauer", b: 23 },
  ] },
  { id: "unruhe", t: "Angst & Unruhe", alle: "gefuehle", karten: [
    { i: "🧭", t: "Gefühlskompass", s: "Was ist gerade da?", ziel: "gefuehle", b: 24 },
    { i: "🌬️", t: "Atem", s: "Zwei Minuten ruhig werden", ziel: "meditation", b: 10 },
    { i: "🌸", t: "Achtsamkeit", s: "Zurück in den Moment", ziel: "achtsamkeit", b: 20 },
    { i: "🌙", t: "Schlaf", s: "Zur Ruhe kommen", ziel: "schlaf", b: 21 },
  ] },
  { id: "tools", t: "Coaching-Tools", alle: "mehr", karten: [
    { i: "🎭", t: "Archetypen-Test", s: "Welche Kraft leitet dich?", ziel: "archetyp", b: 11 },
    { i: "🪞", t: "Schattenspiegel", s: "Was du nicht sehen willst", ziel: "schatten", b: 12 },
    { i: "⏳", t: "Zukunfts-Ich", s: "Sprich mit dir in 10 Jahren", ziel: "zukunftsich", b: 13 },
    { i: "🎯", t: "Ziele", s: "Schritt für Schritt", ziel: "ziele", b: 14 },
    { i: "👁️", t: "Intuitions-Training", s: "Deiner Stimme vertrauen", ziel: "intuition", b: 15 },
  ] },
  { id: "journal", t: "Journaling", alle: "tagebuch", karten: [
    { i: "📓", t: "Journal", s: "Heute festhalten", ziel: "tagebuch", b: 16 },
    { i: "🤍", t: "Dankbarkeit", s: "Drei Dinge am Tag", ziel: "dankbarkeit", b: 26 },
    { i: "💗", t: "Selbstwert", s: "Themenseite", thema: "selbstwert", b: 25 },
    { i: "📅", t: "Jahres-Rückblick", s: "Was war, was bleibt", ziel: "rueckblick", b: 17 },
  ] },
];

export default function HeuteRegale({ C, go, openThema }) {
  const auf = (k) => (k.thema ? openThema?.(k.thema) : go(k.ziel));
  const toene = [C.goldPale, C.roseSoft, C.beige];
  return (
    <div style={{ marginBottom: 22 }}>
      {REGALE.map((r, n) => (
        <section key={r.id} aria-label={r.t} style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, marginBottom: 11 }}>
            <h2 style={{ fontFamily: serif, fontWeight: 400, fontSize: 22, color: C.espresso, margin: 0, letterSpacing: "-.015em" }}>{r.t}</h2>
            <button onClick={() => go(r.alle)} style={{ flexShrink: 0, border: "none", background: "none", padding: "6px 0", cursor: "pointer", fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.gold }}>Alle anzeigen ›</button>
          </div>
          <div style={{ display: "flex", gap: 11, overflowX: "auto", scrollSnapType: "x proximity", scrollPaddingLeft: 20, margin: "0 -20px", padding: "2px 20px 6px", scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}>
            {r.karten.map((k) => (
              <button key={k.t} onClick={() => auf(k)} style={{ flex: "0 0 auto", alignSelf: "flex-start", width: 132, padding: 0, border: "none", background: "none", cursor: "pointer", textAlign: "left", scrollSnapAlign: "start" }}>
                {k.b != null || k.bild ? (
                  <span style={{ display: "block", width: 132, height: 112, borderRadius: 18, overflow: "hidden", backgroundColor: toene[n % toene.length], border: `1px solid ${C.line}`, boxShadow: "0 4px 14px rgba(90,40,90,.12)", ...(k.b != null ? spriteStil(k.b) : {}) }} aria-hidden="true">
                    {k.bild && <img src={k.bild} alt="" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
                  </span>
                ) : (
                  <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 132, height: 112, borderRadius: 18, background: toene[n % toene.length], border: `1px solid ${C.line}`, fontSize: 38 }} aria-hidden="true">{k.i}</span>
                )}
                <span style={{ display: "block", fontFamily: sans, fontSize: 15.5, fontWeight: 600, color: C.espresso, lineHeight: 1.3, marginTop: 8 }}>{k.t}</span>
                <span style={{ display: "block", fontFamily: sans, fontSize: 13.5, color: C.ink, lineHeight: 1.35, marginTop: 2 }}>{k.s}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
