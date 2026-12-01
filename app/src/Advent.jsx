// Advent.jsx — smile2go
// Seite „Adventskalender“: 24 Türchen, jedes mit Impuls, Übung, Stern und Lichtpunkten.
import { useState } from "react";
import { ADVENT_TUEREN, ADVENT_PUNKTE, ADVENT_BONUS, adventStand } from "./advent";
import { haptik } from "./haptik";
import { Ikon } from "./Ikon";
import { Kopf } from "./BereichVideo";

const A = { nacht: "#1F1436", tief: "#3A1F52", hell: "#FBF3FF", matt: "#CDBEDD", gold: "#F2C879", rosa: "#E9A6C8" };

export default function Advent({ prefs, setPrefs, addPunkte, go }) {
  const st = adventStand(prefs);
  const [auf, setAuf] = useState(st.aktiv && st.heute ? st.heute : null);

  const oeffnen = (n) => {
    setAuf(n);
    if (st.offen.includes(n) || n > st.heute) return;
    const neu = [...st.offen, n];
    setPrefs((p) => ({ ...p, advent: { ...(p.advent || {}), [st.jahr]: neu } }));
    haptik("erfolg");
    addPunkte?.(neu.length >= 24 ? ADVENT_PUNKTE + ADVENT_BONUS : ADVENT_PUNKTE, neu.length >= 24 ? "Alle 24 Sterne gesammelt" : `Türchen ${n}`);
  };

  const tuer = auf ? ADVENT_TUEREN[auf - 1] : null;
  const zu = auf && auf > st.heute;
  return (
    <div style={{ background: `linear-gradient(180deg, ${A.nacht} 0%, ${A.tief} 100%)`, minHeight: "100dvh", padding: "24px 20px 36px", color: A.hell }}>
      <Kopf name="advent_kopf" hoehe={210} rand="-24px -20px 22px" />
      <div style={{ fontFamily: "Georgia, serif", fontSize: 29, lineHeight: 1.15, letterSpacing: "-0.02em" }}>24 Lichtmomente</div>
      <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 16, lineHeight: 1.55, color: A.matt, margin: "8px 0 6px" }}>
        {st.aktiv ? "Jeden Tag ein Türchen: ein Gedanke, eine kleine Übung, ein Stern. Verpasste Türchen kannst du nachholen." : "Der Adventskalender öffnet sich am 1. Dezember."}
      </p>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 7, fontFamily: "system-ui, sans-serif", fontSize: 15, fontWeight: 600, color: A.gold, marginBottom: 18 }}>
        <Ikon n="funke" size={16} />{st.offen.length} von 24 Sternen
      </div>

      {tuer && (
        <div style={{ background: "rgba(255,255,255,.1)", border: "1px solid rgba(255,255,255,.2)", borderRadius: 24, padding: 20, marginBottom: 20 }}>
          <div style={{ fontFamily: "system-ui, sans-serif", fontSize: 13.5, fontWeight: 700, letterSpacing: ".07em", textTransform: "uppercase", color: A.gold }}>{auf}. Dezember</div>
          {zu ? (
            <p style={{ fontFamily: "Georgia, serif", fontSize: 20, lineHeight: 1.45, margin: "8px 0 0" }}>Dieses Türchen öffnet sich am {auf}. Dezember.</p>
          ) : (
            <>
              <p style={{ fontFamily: "Georgia, serif", fontSize: 21, lineHeight: 1.45, margin: "8px 0 16px" }}>{tuer.impuls}</p>
              <button onClick={() => go(tuer.uebung.nav)} style={{ width: "100%", border: 0, borderRadius: 16, padding: "14px 18px", cursor: "pointer", background: A.gold, color: A.nacht, fontFamily: "system-ui, sans-serif", fontSize: 16.5, fontWeight: 700 }}>{tuer.uebung.label}</button>
            </>
          )}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
        {ADVENT_TUEREN.map((_, i) => {
          const n = i + 1, offen = st.offen.includes(n), dran = st.aktiv && n <= st.heute && !offen, heute = n === st.heute;
          return (
            <button key={n} onClick={() => oeffnen(n)} aria-label={`Türchen ${n}${offen ? ", geöffnet" : dran ? ", bereit" : ", noch zu"}`} style={{ aspectRatio: "1 / 1", borderRadius: 18, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, fontFamily: "Georgia, serif", fontSize: 22, color: offen ? A.nacht : dran ? A.hell : "rgba(251,243,255,.45)", background: offen ? A.gold : dran ? "rgba(233,166,200,.28)" : "rgba(255,255,255,.06)", border: `1.5px solid ${auf === n ? A.hell : heute && !offen ? A.rosa : "rgba(255,255,255,.14)"}` }}>
              {offen ? <Ikon n="funke" size={20} /> : n}
              {offen && <span style={{ fontFamily: "system-ui, sans-serif", fontSize: 11.5, fontWeight: 700 }}>{n}</span>}
            </button>
          );
        })}
      </div>
      {st.fertig && <p style={{ fontFamily: "Georgia, serif", fontSize: 19, lineHeight: 1.5, textAlign: "center", color: A.gold, marginTop: 22 }}>Alle 24 Sterne gesammelt. Frohe, stille Tage.</p>}
    </div>
  );
}
