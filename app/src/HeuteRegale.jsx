import { YOGA_FOLGEN } from "./Yoga";

/* Regale auf „Heute“ (Wunsch ilho, 06.12.2026)
   Wie ein Schaufenster: je Thema eine Überschrift mit „Alle anzeigen ›“ und
   darunter Karten zum seitlichen Wischen. Es stehen nur Bereiche drin, die es
   in der App wirklich gibt — nichts Leeres, kein „folgt“. */

const sans = "system-ui, sans-serif";
const serif = "Georgia, serif";

/* ziel = Reiter der App · thema = Themenseite (openThema) */
const REGALE = [
  { id: "wissen", t: "Wissen & Impulse", alle: "media", karten: [
    { i: "🧵", t: "Tagesfaden", s: "Ein Gedanke am Tag", ziel: "tagesfaden" },
    { i: "🎬", t: "Mediathek", s: "Videos & Audios", ziel: "media" },
    { i: "☀️", t: "Mantra", s: "Sätze, die tragen", ziel: "mantra" },
    { i: "🎧", t: "Podcast", s: "Zum Zuhören", ziel: "podcast" },
    { i: "🎓", t: "Kurse", s: "Von Coachinnen", ziel: "kurse" },
  ] },
  { id: "yoga", t: "Yoga & Bewegung", alle: "yoga", karten: [
    ...YOGA_FOLGEN.slice(0, 4).map((f) => ({ i: f.icon, t: f.t, s: `Yoga · ${Math.round(f.schritte.reduce((a, x) => a + x.sek, 0) / 60)} Min`, ziel: "yoga" })),
    { i: "🌿", t: "Qigong", s: "Die Acht Brokate", ziel: "qigong" },
  ] },
  { id: "loslassen", t: "Loslassen", alle: "loslassen", karten: [
    { i: "🍃", t: "Loslassen", s: "Schreiben und gehen lassen", ziel: "loslassen" },
    { i: "⚪", t: "Ritual der Leere", s: "Raum schaffen", ziel: "leere" },
    { i: "🧭", t: "Reise „Loslassen lernen“", s: "Tag für Tag", ziel: "reisen" },
    { i: "🍂", t: "Trennung & Liebeskummer", s: "Themenseite", thema: "trennung" },
    { i: "🕯️", t: "Trauer", s: "Themenseite", thema: "trauer" },
  ] },
  { id: "unruhe", t: "Angst & Unruhe", alle: "gefuehle", karten: [
    { i: "🧭", t: "Gefühlskompass", s: "Was ist gerade da?", ziel: "gefuehle" },
    { i: "🌬️", t: "Atem", s: "Zwei Minuten ruhig werden", ziel: "meditation" },
    { i: "🌸", t: "Achtsamkeit", s: "Zurück in den Moment", ziel: "achtsamkeit" },
    { i: "🌙", t: "Schlaf", s: "Zur Ruhe kommen", ziel: "schlaf" },
  ] },
  { id: "tools", t: "Coaching-Tools", alle: "mehr", karten: [
    { i: "🎭", t: "Archetypen-Test", s: "Welche Kraft leitet dich?", ziel: "archetyp" },
    { i: "🪞", t: "Schattenspiegel", s: "Was du nicht sehen willst", ziel: "schatten" },
    { i: "⏳", t: "Zukunfts-Ich", s: "Sprich mit dir in 10 Jahren", ziel: "zukunftsich" },
    { i: "🎯", t: "Ziele", s: "Schritt für Schritt", ziel: "ziele" },
    { i: "👁️", t: "Intuitions-Training", s: "Deiner Stimme vertrauen", ziel: "intuition" },
  ] },
  { id: "journal", t: "Journaling", alle: "tagebuch", karten: [
    { i: "📓", t: "Journal", s: "Heute festhalten", ziel: "tagebuch" },
    { i: "🤍", t: "Dankbarkeit", s: "Drei Dinge am Tag", ziel: "dankbarkeit" },
    { i: "💗", t: "Selbstwert", s: "Themenseite", thema: "selbstwert" },
    { i: "📅", t: "Jahres-Rückblick", s: "Was war, was bleibt", ziel: "rueckblick" },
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
              <button key={k.t} onClick={() => auf(k)} style={{ flex: "0 0 auto", width: 132, padding: 0, border: "none", background: "none", cursor: "pointer", textAlign: "left", scrollSnapAlign: "start" }}>
                <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 132, height: 112, borderRadius: 18, background: toene[n % toene.length], border: `1px solid ${C.line}`, fontSize: 38 }} aria-hidden="true">{k.i}</span>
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
