// Programme.jsx — smile2go
// Seite „Programme“: geführte Mehr-Tage-Programme. Inhalte in programme.js,
// Fortschritt in prefs.programme: { [id]: { tag, letzter, start } }.
import { useState } from "react";
import { PROGRAMME, PUNKTE_TAG, PUNKTE_ABSCHLUSS, programmStand } from "./programme";
import { tagISO } from "./serie";
import { Ikon } from "./Ikon";
import { Herz } from "./Favoriten";
import { haptik } from "./haptik";
import { Kopf } from "./BereichVideo";

export default function Programme({ C, prefs, setPrefs, addPunkte, go }) {
  const fort = prefs?.programme || {};
  const heute = tagISO();
  const [offen, setOffen] = useState(() => PROGRAMME.find((p) => fort[p.id] && !programmStand(p, fort[p.id], heute).fertig)?.id || null);
  const setze = (id, wert) => setPrefs((pr) => ({ ...pr, programme: { ...(pr.programme || {}), [id]: wert } }));

  const p = PROGRAMME.find((x) => x.id === offen);
  const knopf = { width: "100%", border: 0, borderRadius: 16, padding: "14px 18px", cursor: "pointer", background: `linear-gradient(135deg, #C1913C, #C05A72)`, color: "#fff", fontFamily: "system-ui, sans-serif", fontSize: 16.5, fontWeight: 600 };
  const leise = { ...knopf, background: "transparent", border: `1.5px solid ${C.line}`, color: C.plum };
  const text = { fontFamily: "system-ui, sans-serif", fontSize: 16, lineHeight: 1.55, color: C.ink };

  if (!p) {
    return (
      <div style={{ padding: "18px 20px 28px" }}>
        <p style={{ ...text, margin: "0 0 18px" }}>Ein Programm führt dich Tag für Tag: ein kurzer Impuls, eine Übung. Pausen sind erlaubt — du machst einfach weiter, wo du warst.</p>
        {PROGRAMME.map((x) => {
          const st = programmStand(x, fort[x.id], heute);
          return (
            <button key={x.id} onClick={() => setOffen(x.id)} style={{ width: "100%", textAlign: "left", background: C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: 18, marginBottom: 14, cursor: "pointer", boxShadow: "0 12px 26px -22px rgba(60,16,50,.45)" }}>
              <span style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <span style={{ flex: "0 0 auto", width: 46, height: 46, borderRadius: 14, background: "linear-gradient(150deg, #FBEFF7, #F4DDEC)", color: "#C05A72", display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Ikon n={x.ikon} size={22} /></span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontFamily: "Georgia, serif", fontSize: 20, lineHeight: 1.2, color: C.espresso }}>{x.t}</span>
                  <span style={{ display: "block", fontFamily: "system-ui, sans-serif", fontSize: 14.5, color: C.ink, marginTop: 4 }}>{x.s}</span>
                </span>
              </span>
              <span style={{ display: "block", height: 7, borderRadius: 6, background: C.line, marginTop: 14, overflow: "hidden" }}>
                <span style={{ display: "block", height: "100%", width: `${(st.erledigt / x.tage.length) * 100}%`, background: "linear-gradient(90deg, #C1913C, #C05A72)" }} />
              </span>
              <span style={{ display: "block", fontFamily: "system-ui, sans-serif", fontSize: 14, color: C.plum, fontWeight: 600, marginTop: 8 }}>
                {st.fertig ? "Abgeschlossen" : st.gestartet ? `Tag ${st.erledigt} von ${x.tage.length} geschafft` : `${x.tage.length} Tage · noch nicht begonnen`}
              </span>
            </button>
          );
        })}
        <p style={{ ...text, fontSize: 13.5, marginTop: 6 }}>Die Programme sind Selbstfürsorge und ersetzen keine Therapie oder ärztliche Behandlung.</p>
      </div>
    );
  }

  const st = programmStand(p, fort[p.id], heute);
  const tag = p.tage[st.tagNr - 1];
  const abschliessen = () => {
    const neu = st.erledigt + 1;
    if (neu >= p.tage.length) haptik("erfolg");
    setze(p.id, { ...(fort[p.id] || { start: heute }), tag: neu, letzter: heute });
    addPunkte?.(neu >= p.tage.length ? PUNKTE_TAG + PUNKTE_ABSCHLUSS : PUNKTE_TAG, neu >= p.tage.length ? `${p.t} abgeschlossen` : `${p.t} · Tag ${neu}`);
  };

  return (
    <div style={{ padding: "18px 20px 28px" }}>
      <button onClick={() => setOffen(null)} style={{ border: `1.5px solid ${C.line}`, background: "transparent", borderRadius: 16, padding: "7px 13px", cursor: "pointer", fontFamily: "system-ui, sans-serif", fontSize: 14.5, fontWeight: 600, color: C.plum, marginBottom: 16 }}>‹ Alle Programme</button>
      <Kopf name={`programm_${p.id}`} hoehe={200} rand="0 0 16px" radius={22} />
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ flex: 1, fontFamily: "Georgia, serif", fontSize: 27, lineHeight: 1.15, letterSpacing: "-0.02em", color: C.espresso }}>{p.t}</div>
        <Herz prefs={prefs} setPrefs={setPrefs} eintrag={{ id: `programm-${p.id}`, art: "Programm", t: p.t, ziel: { nav: "programme" } }} />
      </div>
      <p style={{ ...text, margin: "6px 0 16px" }}>{p.s}</p>

      {/* Tagespunkte */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 20 }}>
        {p.tage.map((_, i) => {
          const done = i < st.erledigt, dran = !st.fertig && i === st.tagNr - 1 && !st.heuteGemacht;
          return <span key={i} style={{ width: 28, height: 28, borderRadius: 9, display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui, sans-serif", fontSize: 13, fontWeight: 700, background: done ? "#C05A72" : "transparent", color: done ? "#fff" : dran ? C.plum : C.ink, border: `1.5px solid ${done ? "#C05A72" : dran ? C.plum : C.line}` }}>{done ? <Ikon n="haken" size={14} /> : i + 1}</span>;
        })}
      </div>

      {st.fertig ? (
        <div style={{ background: "linear-gradient(150deg, #FBEFF7, #F4DDEC)", border: "1px solid #EACBDF", borderRadius: 24, padding: 22, textAlign: "center" }}>
          <span style={{ color: "#C05A72", display: "inline-flex" }}><Ikon n="krone" size={34} /></span>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 22, color: C.espresso, margin: "8px 0" }}>Geschafft — alle {p.tage.length} Tage.</div>
          <p style={{ ...text, margin: "0 0 16px" }}>Was du geübt hast, bleibt. Du kannst das Programm jederzeit noch einmal gehen.</p>
          <button onClick={() => setze(p.id, null)} style={leise}>Noch einmal beginnen</button>
        </div>
      ) : (
        <div style={{ background: "linear-gradient(150deg, #FBEFF7, #F4DDEC)", border: "1px solid #EACBDF", borderRadius: 24, padding: 22 }}>
          <div style={{ fontFamily: "system-ui, sans-serif", fontSize: 13.5, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: C.plum }}>Tag {st.tagNr} von {p.tage.length}{st.heuteGemacht ? " · heute geschafft" : ""}</div>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 23, lineHeight: 1.2, color: C.espresso, margin: "6px 0 8px" }}>{tag.t}</div>
          <p style={{ ...text, color: C.espresso, margin: "0 0 18px" }}>{tag.impuls}</p>
          <button onClick={() => go(tag.uebung.nav)} style={{ ...leise, background: C.card, marginBottom: 10, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}><Ikon n="weg" size={16} />Übung: {tag.uebung.label}</button>
          {st.heuteGemacht
            ? <p style={{ ...text, textAlign: "center", margin: "8px 0 0" }}>Für heute ist alles getan. Morgen wartet Tag {Math.min(st.erledigt + 1, p.tage.length)}.</p>
            : <button onClick={abschliessen} style={knopf}>Tag {st.tagNr} abschließen · +{PUNKTE_TAG}</button>}
        </div>
      )}
    </div>
  );
}
