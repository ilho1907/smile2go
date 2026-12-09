// Willkommen.jsx — smile2go
// Die ersten 60 Sekunden für neue Mitglieder: eine Frage, drei Atemzüge,
// der erste Lichtpunkt — und ein Vorschlag, wo es weitergeht.
// Gemerkt in prefs.willkommen = { grund, datum }. „Überspringen“ geht jederzeit.
import { useEffect, useState } from "react";
import { IlhoFigur } from "./IlhoFigur";
import { haptik } from "./haptik";
import { Schleife } from "./BereichVideo";
import { aktivesThema } from "./themen";

export const WILLKOMMEN_PUNKTE = 10;
const GRUENDE = [
  { k: "ruhe", t: "Ruhe finden", ziel: "meditation", vorschlag: "Zwei Minuten Atem — dein schnellster Weg in die Ruhe." },
  { k: "schlaf", t: "Besser schlafen", ziel: "schlaf", vorschlag: "Schlafgeschichten und Klänge warten heute Abend auf dich." },
  { k: "stress", t: "Weniger Stress", ziel: "programme", vorschlag: "Das Programm „7 Tage weniger Stress“ führt dich Schritt für Schritt." },
  { k: "selbstwert", t: "Mich selbst stärken", ziel: "programme", vorschlag: "Das Programm „21 Tage Selbstwert“ begleitet dich drei Wochen lang." },
  { k: "neugier", t: "Einfach neugierig", ziel: null, vorschlag: "Schau dich in Ruhe um. Auf „Heute“ steht immer, was für dich vorbereitet ist." },
];
const ATEMZUEGE = 3, PHASE = 4000;

export default function Willkommen({ name = "", beiEnde }) {
  const [schritt, setSchritt] = useState(0);     // 0 Frage · 1 Atem · 2 Lichtpunkt
  const [grund, setGrund] = useState(null);
  const [takt, setTakt] = useState(0);            // halbe Atemzüge: gerade = ein, ungerade = aus

  useEffect(() => {
    if (schritt !== 1) return;
    if (takt >= ATEMZUEGE * 2) { haptik("erfolg"); setSchritt(2); return; }
    const t = setTimeout(() => setTakt((x) => x + 1), PHASE);
    return () => clearTimeout(t);
  }, [schritt, takt]);

  // Der Kreis startet klein und wächst mit dem ersten Einatmen.
  const [los, setLos] = useState(false);
  useEffect(() => {
    if (schritt !== 1) return;
    const t = setTimeout(() => setLos(true), 60);
    return () => clearTimeout(t);
  }, [schritt]);

  const g = GRUENDE.find((x) => x.k === grund);
  const ein = takt % 2 === 0;
  const hell = "#FFFBFD", matt = "rgba(255,251,253,.78)";
  const th = aktivesThema();
  const knopf = { width: "100%", border: 0, borderRadius: 999, padding: "15px 22px", cursor: "pointer", background: hell, color: th.farben.plum, fontFamily: "system-ui, sans-serif", fontSize: 17, fontWeight: 700 };
  const wahl = { ...knopf, background: "rgba(255,255,255,.14)", color: hell, border: "1px solid rgba(255,255,255,.3)", textAlign: "left", marginBottom: 10, fontWeight: 600 };

  return (
    <div role="dialog" aria-modal="true" aria-label="Willkommen" style={{ position: "fixed", inset: 0, zIndex: 400, overflowY: "auto", background: th.panel, color: hell, display: "flex", justifyContent: "center" }}>
      <Schleife name="willkommen_hintergrund" dunkel={0.3} style={{ position: "fixed" }} />
      <div style={{ position: "relative", width: "100%", maxWidth: 440, padding: "calc(28px + env(safe-area-inset-top, 0px)) 24px 32px", display: "flex", flexDirection: "column", minHeight: "100%" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 26 }}>
          <span style={{ display: "inline-flex", gap: 6 }}>{[0, 1, 2].map((s) => <span key={s} style={{ width: s === schritt ? 22 : 8, height: 8, borderRadius: 4, background: s <= schritt ? hell : "rgba(255,255,255,.35)", transition: "width .25s" }} />)}</span>
          <button onClick={() => beiEnde({ grund: grund || "uebersprungen", punkte: 0, ziel: null })} style={{ background: "none", border: 0, color: matt, fontFamily: "system-ui, sans-serif", fontSize: 15, cursor: "pointer", padding: 6 }}>Überspringen</button>
        </div>

        {schritt === 0 && (
          <>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 31, lineHeight: 1.12, letterSpacing: "-0.02em" }}>Schön, dass du da bist{name ? `, ${name}` : ""}.</div>
            <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 17, lineHeight: 1.5, color: matt, margin: "10px 0 22px" }}>Was bringt dich heute her?</p>
            {GRUENDE.map((x) => (
              <button key={x.k} onClick={() => { haptik("tipp"); setGrund(x.k); setTakt(0); setSchritt(1); }} style={wahl}>{x.t}</button>
            ))}
          </>
        )}

        {schritt === 1 && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
            <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 16, color: matt, margin: "0 0 30px" }}>Bevor es losgeht: drei Atemzüge, nur für dich.</p>
            <div style={{ width: 210, height: 210, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: 200, height: 200, borderRadius: "50%", background: "rgba(255,255,255,.2)", border: "2px solid rgba(255,255,255,.55)", transform: `scale(${los && ein ? 1 : 0.55})`, transition: `transform ${PHASE}ms ease-in-out` }} />
            </div>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 28, marginTop: 30 }}>{ein ? "Einatmen" : "Ausatmen"}</div>
            <div style={{ fontFamily: "system-ui, sans-serif", fontSize: 15, color: matt, marginTop: 8 }}>Atemzug {Math.min(Math.floor(takt / 2) + 1, ATEMZUEGE)} von {ATEMZUEGE}</div>
          </div>
        )}

        {schritt === 2 && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
            <IlhoFigur stimmung="strahlt" stufe={0} size={130} />
            <div style={{ fontFamily: "Georgia, serif", fontSize: 28, lineHeight: 1.15, marginTop: 18 }}>Dein erster Lichtmoment.</div>
            <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 17, lineHeight: 1.55, color: matt, margin: "10px 0 6px" }}>+{WILLKOMMEN_PUNKTE} Lichtpunkte. Das ist ilho — er begleitet dich und wacht auf, wenn du etwas für dich tust.</p>
            <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 17, lineHeight: 1.55, margin: "8px 0 26px" }}>{g?.vorschlag}</p>
            {g?.ziel && <button onClick={() => beiEnde({ grund, punkte: WILLKOMMEN_PUNKTE, ziel: g.ziel })} style={{ ...knopf, marginBottom: 10 }}>Dorthin</button>}
            <button onClick={() => beiEnde({ grund, punkte: WILLKOMMEN_PUNKTE, ziel: null })} style={g?.ziel ? { ...wahl, textAlign: "center" } : knopf}>Zur Startseite</button>
          </div>
        )}
      </div>
    </div>
  );
}
