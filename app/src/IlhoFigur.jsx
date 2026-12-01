// IlhoFigur.jsx — smile2go
// ilho als Figur: ein kleines Licht, das mit ihr lebt.
//
//   Stimmung  schläft   heute noch nichts getan
//             wartet    sie war ein paar Tage nicht da — er freut sich, kein Vorwurf
//             wach      heute etwas getan
//             strahlt   heute etwas getan und mindestens drei Tage Serie
//   Stufe     wächst mit den Lichtpunkten: Funke → Flämmchen → Licht → Stern
//
// Gefüttert wird ilho mit dem, was sie für sich tut — jedes Ritual, jeder Eintrag
// weckt ihn. Die Serie verzeiht (serie.js): Joker überbrücken verpasste Tage.
import { Ikon } from "./Ikon";

export const ILHO_STUFEN = [
  { ab: 0, name: "Funke" },
  { ab: 120, name: "Flämmchen" },
  { ab: 300, name: "Licht" },
  { ab: 1000, name: "Stern" },
];
export const ilhoStufe = (punkte = 0) => {
  let i = 0;
  ILHO_STUFEN.forEach((s, k) => { if (punkte >= s.ab) i = k; });
  return { index: i, ...ILHO_STUFEN[i], naechste: ILHO_STUFEN[i + 1] || null };
};
export const ilhoStimmung = (stand) =>
  stand.heuteAktiv ? (stand.tage >= 3 ? "strahlt" : "wach") : stand.verpasst >= 2 ? "wartet" : "schlaeft";

const SATZ = {
  schlaeft: (n) => `${n} schläft noch. Ein kleines Ritual weckt ihn.`,
  wartet: (n) => `${n} freut sich, dass du da bist.`,
  wach: (n) => `${n} ist wach — danke, dass du heute für dich da warst.`,
  strahlt: (n) => `${n} strahlt. Ihr seid gerade richtig gut zusammen.`,
};

export function IlhoFigur({ stimmung = "wach", stufe = 0, size = 92 }) {
  const zu = stimmung === "schlaeft";
  const hell = stimmung === "strahlt";
  const koerper = zu ? "#E9D3E6" : hell ? "#FFD98A" : "#F7C6DC";
  const kern = zu ? "#D9BEDA" : hell ? "#FFB85C" : "#EE9CC0";
  const strahlen = hell ? 8 : stufe >= 2 && !zu ? 6 : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ animation: zu ? "ilhoAtem 5s ease-in-out infinite" : "ilhoSchweben 3.6s ease-in-out infinite", flex: "0 0 auto", overflow: "visible" }}>
      <defs>
        <radialGradient id={`ilhoG-${stimmung}`} cx="42%" cy="36%" r="70%">
          <stop offset="0%" stopColor="#FFFDF8" />
          <stop offset="55%" stopColor={koerper} />
          <stop offset="100%" stopColor={kern} />
        </radialGradient>
      </defs>
      {/* Schein — wird mit jeder Stufe größer */}
      <circle cx="50" cy="54" r={30 + stufe * 4} fill={kern} opacity={zu ? 0.1 : 0.2} />
      {Array.from({ length: strahlen }, (_, i) => {
        const w = (i / strahlen) * Math.PI * 2, r1 = 40, r2 = 47;
        return <line key={i} x1={50 + Math.cos(w) * r1} y1={54 + Math.sin(w) * r1} x2={50 + Math.cos(w) * r2} y2={54 + Math.sin(w) * r2} stroke={kern} strokeWidth="2.6" strokeLinecap="round" opacity=".75" />;
      })}
      {/* Körper: ein Tropfen Licht mit kleiner Spitze */}
      <path d="M50 18 C56 30 76 38 76 58 A26 26 0 0 1 24 58 C24 38 44 30 50 18 Z" fill={`url(#ilhoG-${stimmung})`} stroke={kern} strokeWidth="1.2" />
      {/* Wangen */}
      {!zu && <><circle cx="35" cy="64" r="4.2" fill="#F08FB1" opacity=".45" /><circle cx="65" cy="64" r="4.2" fill="#F08FB1" opacity=".45" /></>}
      {/* Augen */}
      {zu ? (
        <><path d="M36 58 q5 4 10 0" fill="none" stroke="#5B3A5C" strokeWidth="2.2" strokeLinecap="round" /><path d="M54 58 q5 4 10 0" fill="none" stroke="#5B3A5C" strokeWidth="2.2" strokeLinecap="round" /></>
      ) : hell ? (
        <><path d="M36 58 q5 -6 10 0" fill="none" stroke="#5B3A5C" strokeWidth="2.4" strokeLinecap="round" /><path d="M54 58 q5 -6 10 0" fill="none" stroke="#5B3A5C" strokeWidth="2.4" strokeLinecap="round" /></>
      ) : (
        <><circle cx="41" cy="57" r="3.3" fill="#5B3A5C" /><circle cx="59" cy="57" r="3.3" fill="#5B3A5C" /><circle cx="42.2" cy="55.8" r="1.1" fill="#fff" /><circle cx="60.2" cy="55.8" r="1.1" fill="#fff" /></>
      )}
      {/* Mund */}
      {zu
        ? <circle cx="50" cy="68" r="1.8" fill="#5B3A5C" opacity=".6" />
        : <path d={hell ? "M43 66 q7 8 14 0" : "M45 67 q5 4 10 0"} fill="none" stroke="#5B3A5C" strokeWidth="2.2" strokeLinecap="round" />}
      {zu && <text x="72" y="30" fontFamily="Georgia, serif" fontSize="13" fill="#9B7FA0">z</text>}
      {zu && <text x="80" y="20" fontFamily="Georgia, serif" fontSize="9" fill="#9B7FA0">z</text>}
      <style>{`@keyframes ilhoSchweben{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}@keyframes ilhoAtem{0%,100%{transform:scale(1)}50%{transform:scale(1.035)}}@media (prefers-reduced-motion: reduce){svg{animation:none!important}}`}</style>
    </svg>
  );
}

// Karte auf „Heute“: Figur, Stimmung, Serie mit Jokern, Weg ins Gespräch.
export function IlhoKarte({ C, stand, punkte = 0, name = "ilho", onSprechen }) {
  const stimmung = ilhoStimmung(stand);
  const stufe = ilhoStufe(punkte);
  const klein = { fontFamily: "system-ui, sans-serif", fontSize: 14, color: C.ink, display: "inline-flex", alignItems: "center", gap: 5 };
  return (
    <div style={{ display: "flex", gap: 14, alignItems: "center", background: C.card, border: `1px solid ${C.line}`, borderRadius: 24, padding: "14px 16px", marginBottom: 18, boxShadow: "0 12px 26px -22px rgba(60,16,50,.45)" }}>
      <IlhoFigur stimmung={stimmung} stufe={stufe.index} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: "Georgia, serif", fontSize: 19, lineHeight: 1.25, color: C.espresso }}>{SATZ[stimmung](name)}</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", marginTop: 8 }}>
          <span style={klein}><Ikon n="flamme" size={13} />{stand.tage} {stand.tage === 1 ? "Tag" : "Tage"} Serie</span>
          <span style={klein} title="Ein Joker überbrückt einen verpassten Tag."><Ikon n="schild" size={13} />{stand.joker} Joker</span>
          <span style={klein}><Ikon n="funke" size={13} />{stufe.name}</span>
        </div>
        {stand.verpasst > 0 && !stand.heuteAktiv && stand.tage > 0 && (
          <div style={{ ...klein, marginTop: 6, color: C.plum }}>Deine Serie ist geschützt — ein Joker springt ein.</div>
        )}
        {onSprechen && (
          <button onClick={onSprechen} style={{ marginTop: 10, border: `1.5px solid ${C.line}`, background: "transparent", borderRadius: 16, padding: "7px 13px", cursor: "pointer", fontFamily: "system-ui, sans-serif", fontSize: 14.5, fontWeight: 600, color: C.plum, display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Ikon n="sprechblase" size={14} />Mit {name} sprechen
          </button>
        )}
      </div>
    </div>
  );
}
