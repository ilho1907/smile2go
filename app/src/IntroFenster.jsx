// IntroFenster.jsx — smile2go
// Das Begrüßungs-Intro beim allerersten Öffnen: ein geschlossenes Fenster mit
// ilhos handschriftlichem Gruß. „Hier öffnen“ spielt das Begrüßungsvideo, danach
// (oder mit „Weiter“) öffnet sich das Fenster zu Sonne und Meer und fließt mit
// einem weichen Licht-Übergang in die App. Danach nie wieder von selbst — nur im App-Guide.
// Gemerkt in localStorage „smile2go_intro_gesehen“ (bewusst ohne s2g_-Präfix,
// damit das Abmelden es nicht löscht).
import { useEffect, useRef, useState } from "react";
import { INTRO_VIDEO } from "./media";
import { haptik } from "./haptik";

export const INTRO_MERKER = "smile2go_intro_gesehen";

export function introSchonGesehen() {
  try { return !!localStorage.getItem(INTRO_MERKER); } catch { return true; }
}
export function introMerken() {
  try { localStorage.setItem(INTRO_MERKER, new Date().toISOString().slice(0, 10)); } catch {}
}

const ruhig = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const STIL = `
@font-face { font-family: "S2G Hand"; src: url("/fonts/caveat-latin-600-normal.woff2") format("woff2"); font-weight: 600; font-display: swap; }
.s2gIntro { position: fixed; inset: 0; z-index: 500; background: #F3E6D6; overflow: hidden; color: #4A2440; }
.s2gIntro-flaeche { position: absolute; inset: 0; transition: transform 1.1s cubic-bezier(.6,0,.2,1), filter 1.1s ease, opacity 1.1s ease; transform-origin: 50% 38%; }
.s2gIntro.raus .s2gIntro-flaeche { transform: scale(1.35); filter: brightness(1.9) saturate(.7) blur(2px); opacity: 0; }
.s2gIntro.raus { background: transparent; transition: background 1.1s ease; }
.s2gIntro-bild { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.s2gIntro-schleier { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(251,246,240,.55) 0%, rgba(251,246,240,0) 34%, rgba(40,18,36,0) 66%, rgba(40,18,36,.45) 100%); pointer-events: none; }
.s2gIntro-text { position: absolute; left: 0; right: 0; top: calc(34px + env(safe-area-inset-top, 0px)); padding: 0 26px; text-align: center; font-family: "S2G Hand", "Segoe Script", "Bradley Hand", cursive; font-weight: 600; }
.s2gIntro-zeile { font-size: clamp(30px, 8.6vw, 40px); line-height: 1.08; color: #5B2450; text-shadow: 0 1px 14px rgba(255,248,236,.9); }
.s2gIntro-zeile span { display: inline-block; clip-path: inset(0 100% 0 0); animation: s2gSchreib 1.5s cubic-bezier(.45,.1,.3,1) forwards; }
.s2gIntro-sig { margin-top: 10px; font-size: clamp(26px, 7vw, 32px); color: #8E4C85; text-align: right; padding-right: 8%; }
.s2gIntro-sig span { display: inline-block; clip-path: inset(0 100% 0 0); animation: s2gSchreib 1s cubic-bezier(.45,.1,.3,1) forwards; }
@keyframes s2gSchreib { to { clip-path: inset(0 -6% 0 0); } }
.s2gIntro-unten { position: absolute; left: 0; right: 0; bottom: calc(30px + env(safe-area-inset-bottom, 0px)); display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 0 28px; }
.s2gIntro-knopf { min-width: 210px; border: 1px solid rgba(255,255,255,.55); border-radius: 999px; padding: 16px 30px; cursor: pointer; background: rgba(255,250,244,.78); -webkit-backdrop-filter: blur(14px) saturate(1.4); backdrop-filter: blur(14px) saturate(1.4); color: #6E3568; font-family: system-ui, sans-serif; font-size: 18px; font-weight: 700; letter-spacing: .01em; box-shadow: 0 10px 30px rgba(60,20,50,.25); opacity: 0; animation: s2gAuf .7s ease forwards; }
.s2gIntro-knopf:active { transform: scale(.97); }
.s2gIntro-leise { background: none; border: 0; padding: 6px 10px; cursor: pointer; color: rgba(255,250,244,.9); font-family: system-ui, sans-serif; font-size: 14.5px; text-shadow: 0 1px 6px rgba(0,0,0,.35); }
.s2gIntro-glanz { position: absolute; left: 50%; top: 40%; width: 18px; height: 18px; margin: -9px; border-radius: 50%; background: radial-gradient(circle, rgba(255,240,200,.95), rgba(255,220,150,0) 70%); animation: s2gPuls 2.4s ease-in-out infinite; pointer-events: none; }
@keyframes s2gAuf { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes s2gPuls { 0%,100% { transform: scale(4); opacity: .55; } 50% { transform: scale(7); opacity: .9; } }
.s2gIntro-film { position: absolute; inset: 0; z-index: 2; background: #1E1019; transition: opacity .6s ease; }
.s2gIntro-film video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.s2gIntro-video { opacity: 0; transition: opacity .35s ease; }
.s2gIntro-video.an { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  .s2gIntro-zeile span, .s2gIntro-sig span { animation: none; clip-path: none; }
  .s2gIntro-glanz { animation: none; }
  .s2gIntro-knopf { opacity: 1; }
  .s2gIntro-flaeche { transition: opacity .4s ease; }
  .s2gIntro.raus .s2gIntro-flaeche { transform: none; filter: none; }
}
`;

// Handschrift, die sich Zeile für Zeile „schreibt“.
function Handschrift({ zeilen, sig, start = 0 }) {
  return (
    <div className="s2gIntro-text" aria-hidden="true">
      {zeilen.map((z, i) => (
        <div key={i} className="s2gIntro-zeile"><span style={{ animationDelay: `${start + i * 1.2}s` }}>{z}</span></div>
      ))}
      {sig && <div className="s2gIntro-sig"><span style={{ animationDelay: `${start + zeilen.length * 1.2 + 0.2}s` }}>{sig}</span></div>}
    </div>
  );
}

// phase: zu (geschlossenes Fenster, Gruß) · film (Begrüßungsvideo mit Ton)
//        · fenster (Fenster öffnet sich) · offen (kurzer Gruß) · raus (Licht-Übergang in die App)
export default function IntroFenster({ beiEnde, wiederholung = false }) {
  const [phase, setPhase] = useState("zu");
  const [fensterAn, setFensterAn] = useState(false);
  const [fensterDurch, setFensterDurch] = useState(false);   // Fenster-Video bis zum Ende gelaufen
  const film = useRef(null);
  const fenster = useRef(null);

  // Hintergrund nicht mitscrollen lassen, solange das Intro offen ist.
  useEffect(() => {
    const alt = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = alt; };
  }, []);

  const fertig = () => {
    if (!wiederholung) introMerken();
    beiEnde?.();
  };

  const raus = () => {
    if (ruhig()) { fertig(); return; }
    setPhase("raus");
    setTimeout(fertig, 1050);
  };

  // 1 → 2: „Hier öffnen“ startet das Begrüßungsvideo (Tipp = Ton erlaubt).
  const oeffnen = () => {
    haptik?.("tipp");
    const v = film.current;
    if (!v || v.error) { fensterAuf(); return; }
    setPhase("film");
    const p = v.play();
    if (p && p.catch) p.catch(() => fensterAuf());
  };

  // 2 → 3: Video zu Ende oder „Weiter“ — jetzt öffnet sich das Fenster.
  const fensterAuf = () => {
    try { film.current?.pause(); } catch {}
    const v = fenster.current;
    if (!v || v.error || ruhig()) { setPhase("offen"); return; }
    setPhase("fenster");
    const p = v.play();
    if (p && p.catch) p.catch(() => setPhase("offen"));
  };

  // Fenster offen: kurz ilhos Gruß, dann fließt das Licht in die App.
  useEffect(() => {
    if (phase !== "offen") return;
    const t = setTimeout(raus, ruhig() ? 2500 : 3800);
    return () => clearTimeout(t);
  }, [phase]);

  // Sicherheitsnetz: hängt das Fenster-Video, nach 9 s trotzdem weiter.
  useEffect(() => {
    if (phase !== "fenster") return;
    const t = setTimeout(() => { try { fenster.current?.pause(); } catch {} setPhase((x) => (x === "fenster" ? "offen" : x)); }, 9000);
    return () => clearTimeout(t);
  }, [phase]);

  const ueberspringen = () => { try { film.current?.pause(); } catch {} setPhase("raus"); setTimeout(fertig, ruhig() ? 0 : 700); };

  return (
    <div className={"s2gIntro" + (phase === "raus" ? " raus" : "")} role="dialog" aria-modal="true" aria-label="Willkommen bei smile2go">
      <style>{STIL}</style>
      <div className="s2gIntro-flaeche">
        {/* Geschlossenes Fenster als Standbild, darüber das Fenster-Video. */}
        <img className="s2gIntro-bild" src={INTRO_VIDEO.zu} alt="" />
        {(phase === "offen" || phase === "raus") && <img className="s2gIntro-bild" src={INTRO_VIDEO.offen} alt="" />}
        <video
          ref={fenster}
          className={"s2gIntro-bild s2gIntro-video" + (fensterAn && (phase === "fenster" || fensterDurch) ? " an" : "")}
          src={INTRO_VIDEO.video}
          muted playsInline preload="auto"
          onPlaying={() => setFensterAn(true)}
          onEnded={() => { setFensterDurch(true); setPhase("offen"); }}
          aria-hidden="true"
        />
        <div className="s2gIntro-schleier" />

        {/* Begrüßungsvideo — liegt über allem, solange es läuft. */}
        <div className="s2gIntro-film" style={{ opacity: phase === "film" ? 1 : 0, pointerEvents: phase === "film" ? "auto" : "none" }}>
          <video
            ref={film}
            src={INTRO_VIDEO.begruessung}
            poster={INTRO_VIDEO.begruessungPoster}
            playsInline preload="metadata"
            onEnded={fensterAuf}
            onError={() => { if (phase === "film") fensterAuf(); }}
          />
          <div className="s2gIntro-unten">
            <button className="s2gIntro-knopf" style={{ animationDelay: "1.2s" }} onClick={fensterAuf}>Weiter</button>
          </div>
        </div>

        {phase === "zu" && (
          <>
            <div className="s2gIntro-glanz" />
            <Handschrift zeilen={["Hier öffnen –", "jeden Tag mit", "deiner Energie."]} sig="– ilho" start={0.4} />
            <div className="s2gIntro-unten">
              <button className="s2gIntro-knopf" style={{ animationDelay: ruhig() ? "0s" : "3.6s" }} onClick={oeffnen}>Hier öffnen</button>
              <button className="s2gIntro-leise" onClick={ueberspringen}>{wiederholung ? "Schließen" : "Überspringen"}</button>
            </div>
          </>
        )}

        {(phase === "offen" || phase === "raus") && (
          <Handschrift zeilen={["Schön, dass du da bist.", "Dein Tag beginnt hier."]} sig="– ilho" start={0.1} />
        )}
      </div>
    </div>
  );
}
