// Schlaf.jsx — smile2go
// Bereich „Schlaf“: Schlafklänge mit Ausschalt-Timer und Schlafgeschichten zum Vorlesen.
// Inhalte stehen in schlaf.js, die erzeugten Klänge kommen aus klang.js.
import { useEffect, useRef, useState } from "react";
import { SCHLAF_KLAENGE, SCHLAF_GESCHICHTEN, schlafStart } from "./schlaf";
import { Herz } from "./Favoriten";
import { Kopf } from "./BereichVideo";
import { klangUrl } from "./klang";
import { sprich, stoppSprache, spracheMoeglich } from "./sprache";
import { Ikon } from "./Ikon";

const N = { nacht: "#241733", tief: "#33214A", flaeche: "rgba(255,255,255,.08)", kante: "rgba(255,255,255,.16)", hell: "#F6EEFA", matt: "#C9BBD6", akzent: "#E7B7D4" };
const TIMER = [15, 30, 45, 60];

export default function Schlaf({ addPunkte, prefs, setPrefs }) {
  const [klang, setKlang] = useState(null);       // id des laufenden Klangs
  const [minuten, setMinuten] = useState(30);     // Ausschalt-Timer, 0 = ohne
  const [rest, setRest] = useState(null);         // Sekunden bis zum Ausschalten
  const [offen, setOffen] = useState(() => { const s = schlafStart.id; schlafStart.id = null; return s; });   // geöffnete Geschichte
  const [liest, setLiest] = useState(false);
  const [absatz, setAbsatz] = useState(-1);
  const audio = useRef(null);
  const stimme = useRef(null);                    // <audio> einer aufgenommenen Geschichte
  const lauf = useRef(0);                         // zählt Vorlese-Durchgänge, damit ein alter sauber endet
  const ende = useRef(null);

  const stoppKlang = () => { audio.current?.pause(); setKlang(null); };
  const stoppLesen = () => {
    lauf.current += 1; stoppSprache(); stimme.current?.pause(); stimme.current = null;
    setLiest(false); setAbsatz(-1);
  };
  const allesAus = () => { stoppKlang(); stoppLesen(); ende.current = null; setRest(null); };

  // Timer läuft, solange etwas spielt. Am Ende wird alles leise beendet.
  const laeuft = !!klang || liest;
  useEffect(() => {
    if (!laeuft || !minuten) { ende.current = null; setRest(null); return; }
    ende.current = Date.now() + minuten * 60000;
    const t = setInterval(() => {
      const s = Math.round((ende.current - Date.now()) / 1000);
      if (s <= 0) allesAus(); else setRest(s);
    }, 1000);
    setRest(minuten * 60);
    return () => clearInterval(t);
  }, [laeuft, minuten]);

  useEffect(() => () => { audio.current?.pause(); stoppSprache(); stimme.current?.pause(); lauf.current += 1; }, []);

  const spieleKlang = (k) => {
    if (klang === k.id) { stoppKlang(); return; }
    if (!audio.current) audio.current = new Audio();
    const a = audio.current;
    a.loop = true;
    a.src = k.art ? klangUrl(k.art) : k.src;
    a.volume = k.vol ?? (liest ? 0.35 : 0.8);
    a.play().then(() => setKlang(k.id)).catch(() => setKlang(null));
  };

  const vorlesen = async (g) => {
    if (liest) { stoppLesen(); return; }
    const meins = ++lauf.current;
    setLiest(true);
    if (g.audio) {
      const a = new Audio(g.audio); stimme.current = a;
      a.onended = () => { if (lauf.current === meins) { stoppLesen(); addPunkte?.(5, "Schlafgeschichte"); } };
      a.play().catch(() => stoppLesen());
      return;
    }
    for (let i = 0; i < g.text.length; i++) {
      if (lauf.current !== meins) return;
      setAbsatz(i);
      await sprich(g.text[i], { rate: 0.78, pitch: 0.95, pauseDanach: 2200 });
    }
    if (lauf.current === meins) { stoppLesen(); addPunkte?.(5, "Schlafgeschichte"); }
  };

  const zeit = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const chip = (an) => ({ border: `1px solid ${an ? N.akzent : N.kante}`, background: an ? "rgba(231,183,212,.18)" : "transparent", color: an ? N.hell : N.matt, borderRadius: 18, padding: "8px 14px", fontFamily: "system-ui, sans-serif", fontSize: 14.5, fontWeight: 600, cursor: "pointer" });
  const g = SCHLAF_GESCHICHTEN.find((x) => x.id === offen);

  return (
    <div style={{ background: `linear-gradient(180deg, ${N.nacht} 0%, ${N.tief} 100%)`, minHeight: "100dvh", padding: "24px 20px 36px", color: N.hell }}>
      {!g ? (
        <>
          <Kopf name="schlaf_kopf" hoehe={220} rand="-24px -20px 22px" />
          <div style={{ fontFamily: "Georgia, serif", fontSize: 30, lineHeight: 1.15, letterSpacing: "-0.02em" }}>Gute Nacht.</div>
          <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 16, lineHeight: 1.55, color: N.matt, margin: "8px 0 22px" }}>
            Wähl einen Klang, eine Geschichte — oder beides. Der Timer schaltet alles von selbst aus.
          </p>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 26 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: "system-ui, sans-serif", fontSize: 14.5, color: N.matt }}><Ikon n="uhr" size={15} />Aus nach</span>
            {TIMER.map((m) => <button key={m} onClick={() => setMinuten(m)} style={chip(minuten === m)}>{m} Min</button>)}
            <button onClick={() => setMinuten(0)} style={chip(minuten === 0)}>ohne</button>
            {rest != null && <span style={{ fontFamily: "system-ui, sans-serif", fontSize: 14.5, color: N.akzent, marginLeft: 4 }}>noch {zeit(rest)}</span>}
          </div>

          <div style={{ fontFamily: "Georgia, serif", fontSize: 21, marginBottom: 12 }}>Schlafklänge</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 30 }}>
            {SCHLAF_KLAENGE.filter((k) => k.art || k.src).map((k) => {
              const an = klang === k.id;
              return (
                <div key={k.id} style={{ position: "relative", display: "flex" }}>
                <button onClick={() => spieleKlang(k)} aria-pressed={an} style={{ flex: 1, border: `1px solid ${an ? N.akzent : N.kante}`, background: an ? "rgba(231,183,212,.2)" : N.flaeche, color: N.hell, borderRadius: 20, padding: "16px 8px 13px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  <span style={{ color: an ? N.akzent : N.matt, display: "inline-flex" }}><Ikon n={an ? "laut" : k.ikon} size={24} /></span>
                  <span style={{ fontFamily: "system-ui, sans-serif", fontSize: 14, fontWeight: 600, lineHeight: 1.2 }}>{k.t}</span>
                </button>
                <Herz hell prefs={prefs} setPrefs={setPrefs} eintrag={{ id: `klang-${k.id}`, art: "Schlafklang", t: k.t, ziel: { nav: "schlaf" } }} style={{ position: "absolute", top: 4, right: 4, width: 28, height: 28, background: "transparent" }} />
                </div>
              );
            })}
          </div>

          <div style={{ fontFamily: "Georgia, serif", fontSize: 21, marginBottom: 12 }}>Schlafgeschichten</div>
          {SCHLAF_GESCHICHTEN.map((x) => (
            <button key={x.id} onClick={() => setOffen(x.id)} style={{ width: "100%", textAlign: "left", border: `1px solid ${N.kante}`, background: N.flaeche, color: N.hell, borderRadius: 22, padding: "16px 18px", marginBottom: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ color: N.akzent, display: "inline-flex" }}><Ikon n="mond" size={24} /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontFamily: "Georgia, serif", fontSize: 19, lineHeight: 1.2 }}>{x.t}</span>
                <span style={{ display: "block", fontFamily: "system-ui, sans-serif", fontSize: 14.5, color: N.matt, marginTop: 4 }}>{x.s} · etwa {x.minuten} Min</span>
              </span>
              <span style={{ fontSize: 20, color: N.matt }}>›</span>
            </button>
          ))}
        </>
      ) : (
        <>
          <Kopf name={`schlaf_${g.id}`} hoehe={240} rand="-24px -20px 20px" />
          <button onClick={() => { stoppLesen(); setOffen(null); }} style={{ ...chip(false), marginBottom: 20 }}>‹ Alle Geschichten</button>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ flex: 1, fontFamily: "Georgia, serif", fontSize: 28, lineHeight: 1.15, letterSpacing: "-0.02em" }}>{g.t}</div>
            <Herz hell prefs={prefs} setPrefs={setPrefs} eintrag={{ id: `schlaf-${g.id}`, art: "Schlafgeschichte", t: g.t, ziel: { nav: "schlaf", geschichte: g.id } }} />
          </div>
          <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 15, color: N.matt, margin: "6px 0 18px" }}>{g.s}{rest != null ? ` · aus in ${zeit(rest)}` : ""}</p>
          {(g.audio || spracheMoeglich()) && (
            <button onClick={() => vorlesen(g)} style={{ width: "100%", border: 0, borderRadius: 18, padding: "15px 18px", marginBottom: 22, cursor: "pointer", background: liest ? "rgba(255,255,255,.14)" : N.akzent, color: liest ? N.hell : N.nacht, fontFamily: "system-ui, sans-serif", fontSize: 16.5, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 9 }}>
              <Ikon n={liest ? "stumm" : "kopfhoerer"} size={18} />{liest ? "Vorlesen beenden" : "Vorlesen lassen"}
            </button>
          )}
          {g.text.map((p, i) => (
            <p key={i} style={{ fontFamily: "Georgia, serif", fontSize: 19, lineHeight: 1.7, margin: "0 0 16px", color: absatz === -1 || absatz === i ? N.hell : "rgba(246,238,250,.42)", transition: "color .6s" }}>{p}</p>
          ))}
        </>
      )}
    </div>
  );
}
