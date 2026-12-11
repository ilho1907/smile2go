// ChallengeBild.jsx — smile2go
// Die Bildfläche für Challenges und Programme (Wunsch ilho, 11.12.2026: „visueller").
// Ein Baustein für die Community und die Challenges-Seite, damit beide gleich aussehen.
//
//   <AngebotsBild>  Bildkopf einer Karte. Mit `bild` ein Foto, sonst eine gezeichnete
//                   Fläche: Verlauf, weiche Kreise und das Zeichen des Angebots.
//                   Jeder `ton` hat eigene Farben — die Karten sehen nicht alle gleich aus.
//   <TageSpur>      Die Tage als Punkte: erledigte gefüllt, heute betont, der Rest offen.
//   <Plakette>      kleine Angabe mit Zeichen (Dauer, Lichtpunkte, von wem).
//
// Die Bildfarben sind fest (kein Thema): auf einem Foto oder Verlauf muss die helle
// Schrift immer lesbar bleiben — deshalb liegt unter dem Titel ein dunkler Schleier.
import { useState } from "react";
import { Ikon } from "./Ikon";

const sans = "system-ui, sans-serif";
const serif = "Georgia, serif";

// [Verlauf von, Verlauf bis, Lichtfleck]
export const BILD_TOENE = {
  gold:   ["#B98A36", "#C2526E", "#F6D9A8"],
  wasser: ["#2F8F96", "#6FA89C", "#CDEBE4"],
  rose:   ["#B4496A", "#E39AB4", "#FBE3EC"],
  nacht:  ["#33405E", "#7C6C9C", "#D9D3EC"],
};
const tonZu = (ikon) => ({ welle: "wasser", herz: "rose", mond: "nacht" }[ikon] || "gold");

export function AngebotsBild({ bild, ikon = "pokal", ton, hoehe = 168, etikett, stand, titel, rund = "20px 20px 0 0" }) {
  const [fehlt, setFehlt] = useState(false);   // Foto lädt nicht → gezeichnete Fläche
  const [a, b, licht] = BILD_TOENE[ton || tonZu(ikon)] || BILD_TOENE.gold;
  const foto = bild && !fehlt;
  const schild = {
    fontFamily: sans, fontSize: 12, fontWeight: 700, letterSpacing: .6, textTransform: "uppercase",
    padding: "6px 10px", borderRadius: 999, lineHeight: 1,
  };
  return (
    <div data-farbe-ok style={{ position: "relative", height: hoehe, borderRadius: rund, overflow: "hidden", background: `linear-gradient(135deg, ${a}, ${b})` }}>
      {foto ? (
        <img src={bild} alt="" loading="lazy" onError={() => setFehlt(true)}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 35%" }} />
      ) : (
        <svg aria-hidden="true" viewBox="0 0 360 168" preserveAspectRatio="xMidYMid slice" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          <circle cx="292" cy="38" r="92" fill={licht} opacity=".30" />
          <circle cx="322" cy="16" r="46" fill={licht} opacity=".38" />
          <circle cx="40" cy="170" r="88" fill="#fff" opacity=".10" />
          <path d="M0 132 C 70 104, 130 150, 200 124 S 320 108, 360 128 V168 H0 Z" fill="#fff" opacity=".12" />
          <path d="M0 148 C 80 126, 150 162, 230 142 S 330 132, 360 146 V168 H0 Z" fill="#fff" opacity=".12" />
        </svg>
      )}
      {!foto && (
        <span aria-hidden="true" style={{ position: "absolute", right: 22, top: 20, color: "#fff", opacity: .92 }}>
          <Ikon n={ikon} size={64} strich={1.1} />
        </span>
      )}
      {/* Schleier: hält die helle Schrift auf jedem Bild lesbar */}
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(30,14,28,.10) 0%, rgba(30,14,28,0) 34%, rgba(30,14,28,.74) 100%)" }} />
      <div style={{ position: "absolute", left: 14, right: 14, top: 12, display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
        {etikett ? <span style={{ ...schild, background: "rgba(255,255,255,.94)", color: "#3A1F3D" }}>{etikett}</span> : <span />}
        {stand && !foto ? null : stand && <span style={{ ...schild, background: "rgba(30,14,28,.62)", color: "#fff", textTransform: "none", letterSpacing: 0, fontSize: 12.5 }}>{stand}</span>}
      </div>
      <div style={{ position: "absolute", left: 16, right: 16, bottom: 13 }}>
        {stand && !foto && <div style={{ fontFamily: sans, fontSize: 13, fontWeight: 600, color: "#fff", opacity: .95, marginBottom: 4 }}>{stand}</div>}
        {titel && <div style={{ fontFamily: serif, fontSize: 22, lineHeight: 1.18, color: "#fff", letterSpacing: "-.01em", textShadow: "0 1px 10px rgba(30,14,28,.45)" }}>{titel}</div>}
      </div>
    </div>
  );
}

export function Plakette({ C, ikon, children }) {
  if (!children) return null;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 11px", borderRadius: 999, background: C.goldPale, color: C.espresso, fontFamily: sans, fontSize: 13.5, fontWeight: 600, lineHeight: 1.2 }}>
      <span style={{ color: C.gold, display: "inline-flex" }}><Ikon n={ikon} size={15} /></span>{children}
    </span>
  );
}

/* Die Tage als Punkte. `erledigt` = wie viele Tage geschafft sind; der nächste ist betont. */
export function TageSpur({ C, anzahl, erledigt = 0, beschriftung }) {
  const n = Math.max(0, Math.min(Number(anzahl) || 0, 31));
  if (!n) return null;
  const fertig = Math.max(0, Math.min(erledigt, n));
  // Volle Wochen stehen als Wochen untereinander (7 Punkte je Zeile).
  const wochen = n > 7 && n % 7 === 0;
  return (
    <div role="img" aria-label={beschriftung || `${fertig} von ${n} Tagen`} style={{ display: "flex", flexWrap: "wrap", gap: 5, alignItems: "center", width: wochen ? 7 * 9 + 6 * 5 : undefined, flex: "0 0 auto" }}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} style={{
          width: 9, height: 9, borderRadius: "50%", boxSizing: "border-box",
          background: i < fertig ? C.gold : "transparent",
          border: `1.5px solid ${i < fertig ? C.gold : i === fertig ? C.plum : C.line}`,
        }} />
      ))}
    </div>
  );
}

// „21 Tage" → 21. Ohne Zahl gibt es keine Spur.
export const tageAus = (dauer) => { const m = /(\d+)\s*Tag/.exec(dauer || ""); return m ? Number(m[1]) : 0; };
