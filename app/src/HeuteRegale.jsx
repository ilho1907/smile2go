import { useState } from "react";
import { createPortal } from "react-dom";
import { YOGA_FOLGEN } from "./Yoga";
import { zeitweiseAn } from "./zeitweise";
import { kachelStil as spriteStil, ENTDECKEN_BILDER as EB, RITUAL_VIDEOS, THEMEN_BILDER } from "./media";

/* Regale auf „Heute“ (Wunsch ilho, 06.12.2026)
   Wie ein Schaufenster: je Thema eine Überschrift mit „Alle anzeigen ›“ und
   darunter Karten zum seitlichen Wischen. Es stehen nur Bereiche drin, die es
   in der App wirklich gibt — nichts Leeres, kein „folgt“. */

const sans = "system-ui, sans-serif";
const serif = "Georgia, serif";

/* Bilder statt Emoji (Wunsch ilho, 06.12.2026): alle Kachelbilder liegen in
   EINEM Sprite (HEUTE_KACHELN, 6 × 6 Felder à 264 × 224) — ein Download statt
   28. b = Feldnummer im Sprite, bild = eigenes Bild. Emoji i bleibt Ersatz. */
const YOGA_BILD = { morgen: 4, nacken: 5, ruecken: 6, abend: 7 };

/* Entdecken unter den zehn Themen (Wunsch ilho, 09.12.2026): sechs Regale in
   dieser Reihenfolge — Podcast & Audios, Videos, Kurse, Rituale,
   Achtsamkeits-Übungen, Musik & Kunst. „videos" ist ein Platzhalter: dort
   steht das Video-Karussell (HeuteVideos), das HeuteKatalog hineinreicht.
   z = Ziel wie bei den Videos ({ nav, sec, ritual }) · bald = noch nicht da. */
const REGALE = [
  { id: "audios", t: "Podcast & Audios", alle: "podcast", karten: [
    { i: "🎧", t: "Podcast", s: "Impulse zum Hören", ziel: "podcast", b: 27 },
    { i: "🧘", t: "Geführte Meditationen", s: "Zum Hören, für jeden Tag", ziel: "meditation", bild: EB.meditation },
    { i: "🌙", t: "Schlaf", s: "Geschichten & Klänge", ziel: "schlaf", b: 21 },
    { i: "☀️", t: "Mantra", s: "Sätze, die tragen", ziel: "mantra", b: 2 },
    { i: "🎬", t: "Mediathek", s: "Alle Videos & Audios", ziel: "media", b: 1 },
  ] },
  { id: "videos", t: "Videos", alle: "media", slot: "videos" },
  { id: "kurse", t: "Kurse", alle: "kurse", karten: [
    { i: "🎓", t: "Kurse & Retreats", s: "Von Coachinnen & Expertinnen", ziel: "kurse", b: 3 },
    { i: "📚", t: "Programme", s: "7 Tage Stress · 21 Tage Selbstwert", ziel: "programme", bild: THEMEN_BILDER.selbstwert },
    { i: "🧭", t: "Transformations-Reisen", s: "21 & 40 Tage zu einem Thema", ziel: "reisen", b: 9 },
  ] },
  // 09.12.2026 (Wunsch ilho): Titel „Meditationen & Rituale", ihr Video vorn.
  { id: "rituale", t: "Meditationen & Rituale", alle: "rituale", karten: [
    { i: "🧘", t: "Meditation", s: "Zum Ansehen & Hören · 2 Min", video: "/media/video/meditation_ruhe.mp4", bild: "/media/video/meditation_ruhe_poster.jpg" },
    { i: "🕯️", t: "Kerze & Räuchern", s: "Ein Zeichen an dich selbst", z: { nav: "tagebuch", sec: "rituale", ritual: "raeu" }, bild: RITUAL_VIDEOS.raeu?.poster || EB.kerze },
    { i: "🌳", t: "Zeit in der Natur", s: "Zwanzig Minuten ohne Ziel", z: { nav: "tagebuch", sec: "rituale", ritual: "natur" }, bild: RITUAL_VIDEOS.natur?.poster || EB.natur },
    { i: "🌕", t: "Mondrituale", s: "Im Rhythmus des Mondes", ziel: "mondrituale", bild: EB.mond },
    { i: "💧", t: "Körper & Wasser", s: "Abwaschen, was war", z: { nav: "tagebuch", sec: "rituale", ritual: "körper" }, bild: RITUAL_VIDEOS["körper"]?.poster || EB.wasser },
    { i: "🌾", t: "Jahreskreis", s: "Die acht Feste des Jahres", ziel: "jahreskreis", bild: EB.natur },
    { i: "⚪", t: "Ritual der Leere", s: "Raum schaffen", ziel: "leere", b: 8 },
  ] },
  { id: "achtsam", t: "Achtsamkeitsübungen", alle: "achtsamkeit", karten: [
    { i: "👤", t: "Body Scan", s: "Einmal durch den Körper", ziel: "bodyscan", bild: EB.wasser },
    { i: "⛰️", t: "Erdung", s: "Ankommen im Hier und Jetzt", ziel: "erdung", bild: EB.natur },
    { i: "🌊", t: "Entspannung", s: "Autogenes Training", ziel: "autogen", bild: EB.klang },
    { i: "🌬️", t: "Atem", s: "Zwei Minuten ruhig werden", ziel: "meditation", b: 10 },
    { i: "🌸", t: "Achtsamkeit", s: "Atem, Sinne & Körperreise", ziel: "achtsamkeit", b: 20 },
    { i: "🌿", t: "Qigong", s: "Die Acht Brokate", ziel: "qigong", b: 18 },
    { i: "🧘", t: "Yoga", s: "Sanfte Folgen", ziel: "yoga", b: 4 },
  ] },
  { id: "musik", t: "Musik & Kunst", alle: "meditation", karten: [
    { i: "🎶", t: "Klänge für deine Ruhe", s: "Meditation & Naturklänge", ziel: "meditation", bild: EB.klang },
    { i: "🌙", t: "Schlafklänge", s: "Mit Timer", ziel: "schlaf", b: 21 },
    { i: "🔔", t: "Frequenzmusik", s: "Demnächst", bald: true, bild: EB.meditation },
    { i: "🎨", t: "Kunst & Gestalten", s: "Demnächst", bald: true, bild: EB.kerze },
  ] },
];

/* Die Regale vorher (06.–09.12.2026) — ausgeblendet, nicht gelöscht
   (Regel ilho: entfernte Bereiche nur ausblenden). Inhalte stehen in den Themen. */
// eslint-disable-next-line no-unused-vars
const REGALE_VORHER = [
  { id: "wissen", t: "Wissen & Impulse", alle: "media", karten: [
    // Tagesfaden nur, wenn er in zeitweise.js offen ist (ilho, 08.12.2026)
    ...(zeitweiseAn("tagesfaden") ? [{ i: "🧵", t: "Tagesfaden", s: "Ein Gedanke am Tag", ziel: "tagesfaden", b: 0 }] : []),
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

export default function HeuteRegale({ C, go, openThema, oeffne, videos }) {
  const [film, setFilm] = useState(null); // Karte mit eigenem Video → spielt im Vollbild
  const auf = (k) => {
    if (k.bald) return;
    if (k.video) return setFilm(k);
    if (k.z) return oeffne ? oeffne(k.z) : go(k.z.nav);
    return k.thema ? openThema?.(k.thema) : go(k.ziel);
  };
  const alleAuf = (r) => (r.alle === "rituale" ? auf({ z: { nav: "tagebuch", sec: "rituale" } }) : go(r.alle));
  const toene = [C.goldPale, C.roseSoft, C.beige];
  return (
    <div style={{ marginBottom: 22 }}>
      {film && createPortal(
        <div role="dialog" aria-modal="true" aria-label={film.t} onClick={() => setFilm(null)}
          style={{ position: "fixed", inset: 0, zIndex: 99999, background: "rgba(20,12,24,.94)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <video src={film.video} poster={film.bild} controls autoPlay playsInline onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "100%", maxHeight: "86dvh", borderRadius: 20, background: "#000" }} />
          <button onClick={() => setFilm(null)} aria-label="Schließen"
            style={{ position: "absolute", top: "max(16px, env(safe-area-inset-top))", right: 16, width: 48, height: 48, borderRadius: "50%", border: "none", background: "rgba(255,255,255,.22)", color: "#fff", fontSize: 22, cursor: "pointer" }}>✕</button>
        </div>, document.body
      )}
      {REGALE.map((r, n) => (
        <section key={r.id} aria-label={r.t} style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, marginBottom: 11 }}>
            <h2 style={{ fontFamily: serif, fontWeight: 400, fontSize: 22, color: C.espresso, margin: 0, letterSpacing: "-.015em" }}>{r.t}</h2>
            <button onClick={() => alleAuf(r)} style={{ flexShrink: 0, border: "none", background: "none", padding: "6px 0", cursor: "pointer", fontFamily: sans, fontSize: 15, fontWeight: 600, color: C.gold }}>Alle anzeigen ›</button>
          </div>
          {r.slot === "videos" ? videos : (
          <div style={{ display: "flex", gap: 11, overflowX: "auto", scrollSnapType: "x proximity", scrollPaddingLeft: 20, margin: "0 -20px", padding: "2px 20px 6px", scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}>
            {r.karten.map((k) => (
              <button key={k.t} onClick={() => auf(k)} style={{ flex: "0 0 auto", cursor: k.bald ? "default" : "pointer", alignSelf: "flex-start", width: 132, padding: 0, border: "none", background: "none", textAlign: "left", scrollSnapAlign: "start" }}>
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
          )}
        </section>
      ))}
    </div>
  );
}
