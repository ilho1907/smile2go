// Beziehung.jsx — smile2go
// Das „Beziehungshaus“ (Gottman-Methode) im Thema Beziehung: 11 Module,
// Werkzeuge, Liebeslandkarten-Spiel, Quiz, Selbsttests und Karteikarten.
// Inhalte in beziehung/*.json (Quelle: Notebook „Gottman-Methode für
// glückliche Beziehungen“). Fortschritt in prefs.beziehung:
//   { notizen, tage, konto, best, gewusst, namen }.
// Videos: media.js › BEZIEHUNG_VIDEOS. Ohne Eintrag zeigt ein Modul kein Video.
import { useStepHistory } from "./useStepHistory";
import { useState, useEffect, useRef } from "react";
import B from "./beziehung/module.json";
import Q from "./beziehung/quiz.json";
import K from "./beziehung/karten.json";
import { BEZIEHUNG_VIDEOS } from "./media";
import { tagISO } from "./serie";
import { haptik } from "./haptik";

const SANS = "system-ui, sans-serif";
const SERIF = "Georgia, serif";
const VERLAUF = "linear-gradient(135deg, #C1913C, #C05A72)";
const mische = (a) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const modul = (nr) => B.module.find((m) => m.nr === nr);
const vorTagen = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };

const BEREICHE = [["haus", "Haus"], ["werkzeuge", "Werkzeuge"], ["spiel", "Spiel"], ["quiz", "Quiz"], ["karten", "Karten"]];
const GESTEN = ["Dank", "Lob", "Berührung", "Kuss", "Aufmerksamkeit"];
const GEFUEHLE = ["traurig", "überfordert", "allein gelassen", "verletzt", "gestresst", "unsicher"];
const BEDARF = ["Unterstützung", "Ruhe", "Nähe", "Verlässlichkeit", "das Gefühl, gehört zu werden"];
const WERKZEUGE = [
  ["satz", "Satz-Assistent: sanfter Einstieg", "Aus Gefühl, Situation, Bedürfnis und Wunsch wird ein fertiger Satz."],
  ["konto", "5:1-Beziehungskonto", "Hake jeden Tag fünf positive Gesten ab."],
  ["timeout", "Timeout-Notfallkarte", "20 Minuten Pause mit Atemhilfe, wenn der Streit zu viel wird."],
  ["dialog", "Dialogkarten: Träume im Konflikt", "Schritt für Schritt durch ein festgefahrenes Thema."],
  ["uebungen", "Alle Konflikt-Übungen", "Sechs Techniken mit Ziel und Anwendung."],
];
// Von welchem Modul es direkt in ein Werkzeug, das Spiel oder einen Test geht.
const WEITER = { 1: ["spiel", null, "Liebeslandkarten spielen"], 2: ["werkzeuge", "konto", "5:1-Beziehungskonto öffnen"], 5: ["werkzeuge", "satz", "Satz-Assistent öffnen"], 6: ["werkzeuge", "dialog", "Dialogkarten öffnen"], 8: ["quiz", "reiter", "Selbsttest: Welcher Reiter bist du?"], 10: ["werkzeuge", "timeout", "Timeout-Karte öffnen"] };

// Selbsttests — für die App formuliert, abgeleitet aus den Modul-Themen.
const CHECK = [
  [1, "Ich weiß, was meinen Partner gerade beschäftigt und worauf er sich freut."],
  [2, "Ich sage meinem Partner regelmäßig, was ich an ihm schätze."],
  [3, "Wenn mein Partner Nähe sucht, wende ich mich ihm meistens zu."],
  [4, "Bei Entscheidungen zählt die Meinung meines Partners genauso wie meine."],
  [5, "Wir können einen Streit beruhigen, bevor er eskaliert."],
  [6, "Bei unseren Dauerthemen verstehe ich, welcher Wunsch hinter der Haltung meines Partners steckt."],
  [7, "Wir haben Rituale und Ziele, die uns beiden wichtig sind."],
  [11, "Ich spüre, dass mein Partner mein Wohl so wichtig nimmt wie sein eigenes.", "Vertrauen"],
  [11, "Ich kann mich auch in schweren Zeiten auf meinen Partner verlassen.", "Commitment"],
];
const REITER = ["Kritik", "Verachtung", "Defensivität", "Mauern"];
const SZENEN = [
  ["Ihr streitet darüber, wer mehr im Haushalt macht.", ["„Du machst nie etwas von dir aus.“", "„Ach, du Armer, du bist ja so überarbeitet.“", "„Ich mache doch schon alles, an mir liegt es nicht.“", "Ich sage nichts mehr und gehe aus dem Raum."]],
  ["Dein Partner sagt, du seist zu oft am Handy.", ["„Und du bist immer nur am Meckern.“", "Ich lache spöttisch und äffe ihn nach.", "„Das stimmt nicht, ich musste nur kurz etwas für die Arbeit klären.“", "Ich schaue weiter aufs Handy und antworte nicht."]],
  ["Ihr kommt zu spät zu einer Verabredung.", ["„Du bist einfach unzuverlässig.“", "„Typisch. Mit dir kann man sich nirgends blicken lassen.“", "„Ich war fertig, du hast getrödelt.“", "Ich schweige die ganze Fahrt."]],
  ["Dein Partner spricht ein Geldthema an, das dich nervt.", ["„Du kannst einfach nicht mit Geld umgehen.“", "„Das sagt ausgerechnet der Finanzexperte.“", "„Ich habe nur das Nötigste gekauft. Das musst du gerade sagen.“", "Ich wechsle das Thema oder verlasse das Gespräch."]],
  ["Nach einem langen Tag fühlst du dich nicht gesehen.", ["„Dir bin ich doch völlig egal.“", "„Schön, dass du auch mal bemerkst, dass es mich gibt.“", "„Ich habe heute genug getan, jetzt bist du dran.“", "Ich ziehe mich zurück und sage, es sei nichts."]],
  ["Ein altes Streitthema kommt wieder hoch.", ["„Du fängst immer wieder damit an, du lernst es nie.“", "Ich seufze laut und verdrehe die Augen.", "„Damit habe ich nichts zu tun, das ist dein Problem.“", "Ich mache innerlich dicht und warte, bis es vorbei ist."]],
];

export default function Beziehung({ page, C, prefs, setPrefs, addPunkte, farbe = "#C2526E" }) {
  const st = prefs?.beziehung || {};
  const setze = (teil) => setPrefs((pr) => ({ ...pr, beziehung: { ...(pr.beziehung || {}), ...teil } }));
  const saved = page.step?.state || {};
  const [bereich, setBereich] = useState(saved.bereich || "haus");
  const [mod, setMod] = useState(saved.mod ?? null);
  const [werkzeug, setWerkzeug] = useState(saved.werkzeug ?? null);
  const [test, setTest] = useState(saved.test ?? null);
  const [spiel, setSpiel] = useState(saved.spiel ?? null);
  const [stapel, setStapel] = useState(saved.stapel ?? null);
  const detail = { haus: mod, werkzeuge: werkzeug, quiz: test?.id || test?.art, spiel: !!spiel, karten: stapel?.id }[bereich];
  useStepHistory(page, JSON.stringify([bereich, detail]), { bereich, mod, werkzeug, test, spiel, stapel }, (previous) => {
    setBereich(previous.bereich);
    setMod(previous.mod);
    setWerkzeug(previous.werkzeug);
    setTest(previous.test);
    setSpiel(previous.spiel);
    setStapel(previous.stapel);
  });
  const kopf = useRef(null);
  const nachOben = () => kopf.current?.scrollIntoView({ block: "start" });

  const t = { fontFamily: SANS, fontSize: 16.5, lineHeight: 1.6, color: C.espresso, margin: 0 };
  const klein = { fontFamily: SANS, fontSize: 14, lineHeight: 1.5, color: C.ink, margin: 0 };
  const h2 = { fontFamily: SERIF, fontSize: 21, lineHeight: 1.2, color: C.espresso, margin: 0 };
  const h1 = { fontFamily: SERIF, fontSize: 26, lineHeight: 1.15, letterSpacing: "-0.02em", color: C.espresso, margin: 0 };
  const kasten = { background: C.card, border: `1px solid ${C.line}`, borderRadius: 20, padding: 18, marginBottom: 14, display: "flex", flexDirection: "column", gap: 12 };
  const knopf = { border: 0, borderRadius: 16, padding: "13px 18px", minHeight: 50, cursor: "pointer", background: VERLAUF, color: "#fff", fontFamily: SANS, fontSize: 16.5, fontWeight: 600 };
  const leise = { ...knopf, background: "transparent", border: `1.5px solid ${C.line}`, color: C.plum };
  const feld = { width: "100%", boxSizing: "border-box", background: C.beige, border: `1.5px solid ${C.line}`, borderRadius: 14, padding: "12px 14px", fontFamily: SANS, fontSize: 16.5, color: C.espresso };
  const zeile = { display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" };

  const Zurueck = ({ text, onClick }) => (
    <button onClick={() => { page.listBack = true; onClick(); nachOben(); }} style={{ border: `1.5px solid ${C.line}`, background: "transparent", borderRadius: 16, padding: "8px 14px", cursor: "pointer", fontFamily: SANS, fontSize: 15, fontWeight: 600, color: C.plum, marginBottom: 14 }}>‹ {text}</button>
  );
  const Liste = ({ eintraege }) => (
    <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 20, overflow: "hidden", marginBottom: 14 }}>
      {eintraege.map((e, i) => (
        <button key={e.k} onClick={() => { e.auf(); nachOben(); }} style={{ width: "100%", display: "flex", gap: 12, alignItems: "center", textAlign: "left", background: "transparent", border: 0, borderTop: i ? `1px solid ${C.line}` : 0, padding: "15px 16px", cursor: "pointer" }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontFamily: SANS, fontWeight: 700, fontSize: 17, color: C.espresso }}>{e.t}</span>
            <span style={{ display: "block", fontFamily: SANS, fontSize: 14.5, color: C.ink, marginTop: 2 }}>{e.s}</span>
          </span>
          <span style={{ color: farbe, fontSize: 20 }}>›</span>
        </button>
      ))}
    </div>
  );
  const Balken = ({ teil, ton = farbe }) => (
    <div style={{ height: 8, borderRadius: 6, background: C.line, overflow: "hidden" }}><div style={{ height: "100%", width: `${Math.round(teil * 100)}%`, background: ton }} /></div>
  );
  const video = (name) => {
    const v = BEZIEHUNG_VIDEOS[name];
    if (!v?.video) return null;
    return <video src={v.video} poster={v.poster || undefined} controls playsInline preload="metadata" style={{ width: "100%", borderRadius: 18, marginBottom: 14, background: "#000" }} />;
  };

  /* ── Haus ─────────────────────────────────────────────────────────────── */
  const tageVon = (m) => (st.tage?.[m.id] || []).filter(Boolean).length;
  const oeffneModul = (nr) => { setBereich("haus"); setMod(nr); nachOben(); };

  function Haus() {
    if (mod) return Modul({ m: modul(mod) });
    const etagen = B.module.filter((m) => m.nr <= 7).slice().reverse();
    const wand = (label) => (
      <button onClick={() => oeffneModul(11)} aria-label={`Tragende Wand: ${label}`} style={{ background: C.plum, color: "#fff", border: 0, cursor: "pointer", writingMode: "vertical-rl", fontFamily: SERIF, fontSize: 16, letterSpacing: "0.06em", padding: 0, transform: label === "Vertrauen" ? "rotate(180deg)" : "none" }}>{label}</button>
    );
    return (
      <>
        <p style={{ ...t, marginBottom: 14 }}>Sieben Etagen und zwei tragende Wände. Tippe eine Etage an und beginne dort, wo es dich gerade hinzieht.</p>
        {video("haus")}
        <div aria-hidden="true" style={{ height: 70, background: VERLAUF, clipPath: "polygon(50% 0, 100% 100%, 0 100%)" }} />
        <div style={{ display: "grid", gridTemplateColumns: "42px minmax(0,1fr) 42px", border: `2px solid ${C.plum}`, borderRadius: "0 0 16px 16px", overflow: "hidden", marginBottom: 8 }}>
          {wand("Vertrauen")}
          <div>
            {etagen.map((m, i) => {
              const d = tageVon(m), n = m.challenge.dauer_tage;
              return (
                <button key={m.id} onClick={() => oeffneModul(m.nr)} style={{ width: "100%", display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 12, alignItems: "center", textAlign: "left", border: 0, borderTop: i ? `1.5px solid ${C.plum}` : 0, padding: "13px 12px", minHeight: 62, cursor: "pointer", background: i % 2 ? C.card : C.roseSoft }}>
                  <span style={{ fontFamily: SERIF, fontSize: 24, color: farbe, width: 26, textAlign: "center" }}>{m.nr}</span>
                  <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 16.5, lineHeight: 1.25, color: C.espresso }}>{m.titel}</span>
                  <span style={{ fontFamily: SANS, fontSize: 13.5, fontWeight: 700, borderRadius: 99, padding: "2px 9px", border: `1.5px solid ${d >= n ? C.sage : C.line}`, background: d >= n ? C.sage : "transparent", color: d >= n ? "#fff" : C.ink, whiteSpace: "nowrap" }}>{d}/{n}</span>
                </button>
              );
            })}
          </div>
          {wand("Commitment")}
        </div>
        <p style={{ ...klein, marginBottom: 20 }}>Die Zahl rechts zeigt, wie viele Tage der Challenge du schon abgehakt hast.</p>
        <div style={{ ...h2, marginBottom: 10 }}>Wenn es schwierig wird</div>
        <Liste eintraege={[8, 9, 10, 11].map((nr) => { const m = modul(nr); return { k: m.id, t: m.titel, s: m.thema, auf: () => setMod(nr) }; })} />
      </>
    );
  }

  function Modul({ m }) {
    const schritte = m.uebung.anleitung.split(" | ");
    const tage = st.tage?.[m.id] || [];
    const w = WEITER[m.nr];
    const hake = (i) => {
      const neu = tage.slice(); neu[i] = !neu[i];
      setze({ tage: { ...(st.tage || {}), [m.id]: neu } });
      if (neu[i]) { haptik("tipp"); addPunkte?.(2, `${m.challenge.titel} · Tag ${i + 1}`); }
    };
    return (
      <>
        <Zurueck text="Zum Haus" onClick={() => setMod(null)} />
        <p style={klein}>Modul {m.nr} · {m.titel_en}</p>
        <div style={{ ...h1, margin: "4px 0 8px" }}>{m.titel}</div>
        <p style={{ ...t, color: C.ink, marginBottom: 16 }}>{m.thema}</p>
        {video(m.id)}
        <div style={kasten}>
          <div style={h2}>Fragen an dich</div>
          {m.reflexionsfragen.map((f, i) => {
            const k = `${m.id}-${i}`;
            return (
              <label key={k} style={{ display: "block" }}>
                <span style={{ ...t, fontWeight: 700, display: "block", marginBottom: 6 }}>{f}</span>
                <textarea value={st.notizen?.[k] || ""} onChange={(e) => setze({ notizen: { ...(st.notizen || {}), [k]: e.target.value } })} placeholder="Deine Gedanken dazu" rows={3} style={{ ...feld, resize: "vertical" }} />
              </label>
            );
          })}
        </div>
        <div style={kasten}>
          <p style={klein}>Übung · {m.uebung.dauer}</p>
          <div style={h2}>{m.uebung.titel}</div>
          {schritte.length > 1
            ? <ul style={{ ...t, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8 }}>{schritte.map((s) => <li key={s}>{s}</li>)}</ul>
            : <p style={t}>{schritte[0]}</p>}
          {w && <button style={knopf} onClick={() => { setBereich(w[0]); setWerkzeug(w[0] === "werkzeuge" ? w[1] : null); if (w[1] === "reiter") starteReiter(); nachOben(); }}>{w[2]}</button>}
        </div>
        <div style={kasten}>
          <p style={klein}>Challenge · {m.challenge.dauer_tage} {m.challenge.dauer_tage === 1 ? "Tag" : "Tage"}</p>
          <div style={h2}>{m.challenge.titel}</div>
          <p style={t}>{m.challenge.beschreibung}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {Array.from({ length: m.challenge.dauer_tage }, (_, i) => (
              <button key={i} onClick={() => hake(i)} aria-pressed={!!tage[i]} aria-label={`Tag ${i + 1}`} style={{ width: 46, height: 46, borderRadius: 13, cursor: "pointer", fontFamily: SANS, fontSize: 16, fontWeight: 700, border: `2px solid ${tage[i] ? C.sage : C.line}`, background: tage[i] ? C.sage : "transparent", color: tage[i] ? "#fff" : C.espresso }}>{i + 1}</button>
            ))}
          </div>
          <p style={klein}>Tippe einen Tag an, sobald er geschafft ist.</p>
        </div>
      </>
    );
  }

  /* ── Werkzeuge ────────────────────────────────────────────────────────── */
  const [satz, setSatz] = useState({ g: "", s: "", b: "", w: "" });
  const [kopiert, setKopiert] = useState("");
  const satzText = `Ich fühle mich ${satz.g || "[Gefühl]"} wegen ${satz.s || "[Situation]"}. Ich brauche ${satz.b || "[Bedürfnis]"}. Könntest du ${satz.w || "[konkreter Wunsch]"}?`;

  // Timeout: 20 Minuten, läuft über die Uhrzeit, damit ein gesperrter Bildschirm nichts verfälscht.
  const [uhr, setUhr] = useState({ rest: 1200000, ende: 0 });
  const [, tick] = useState(0);
  useEffect(() => {
    if (!uhr.ende) return undefined;
    const id = setInterval(() => {
      if (Date.now() >= uhr.ende) { setUhr({ rest: 0, ende: 0 }); haptik("erfolg"); } else tick((x) => x + 1);
    }, 500);
    return () => clearInterval(id);
  }, [uhr.ende]);
  const rest = uhr.ende ? Math.max(0, uhr.ende - Date.now()) : uhr.rest;
  const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
  const rolle = useRef(null);
  const blaettere = (r) => { const el = rolle.current; if (el) el.scrollTo({ left: el.scrollLeft + r * (el.firstElementChild.getBoundingClientRect().width + 12), behavior: "smooth" }); };

  function Werkzeuge() {
    const zur = <Zurueck text="Alle Werkzeuge" onClick={() => setWerkzeug(null)} />;
    if (!werkzeug) return (
      <>
        <p style={{ ...t, marginBottom: 14 }}>Kleine Helfer für die Momente, in denen es darauf ankommt.</p>
        <Liste eintraege={WERKZEUGE.map((x) => ({ k: x[0], t: x[1], s: x[2], auf: () => setWerkzeug(x[0]) }))} />
      </>
    );
    if (werkzeug === "satz") {
      const chips = (k, werte) => (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          {werte.map((w) => (
            <button key={w} onClick={() => setSatz((x) => ({ ...x, [k]: x[k] === w ? "" : w }))} aria-pressed={satz[k] === w} style={{ border: `1.5px solid ${satz[k] === w ? C.plum : C.line}`, background: satz[k] === w ? C.plum : C.card, color: satz[k] === w ? "#fff" : C.espresso, borderRadius: 99, padding: "8px 14px", cursor: "pointer", fontFamily: SANS, fontSize: 15 }}>{w}</button>
          ))}
        </div>
      );
      const eingabe = (k, label, ph) => (
        <label style={{ display: "block" }}>
          <span style={{ ...t, fontWeight: 700, display: "block", marginBottom: 6 }}>{label}</span>
          <input type="text" value={satz[k]} onChange={(e) => setSatz((x) => ({ ...x, [k]: e.target.value }))} placeholder={ph} style={feld} />
        </label>
      );
      return (
        <>
          {zur}
          <div style={{ ...h1, marginBottom: 8 }}>Sanft ins Gespräch starten</div>
          <p style={{ ...t, color: C.ink, marginBottom: 16 }}>{B.konflikt_uebungen[0].ziel}</p>
          {video("satz")}
          <div style={kasten}>
            <div>{eingabe("g", "Ich fühle mich …", "z. B. überfordert")}{chips("g", GEFUEHLE)}</div>
            {eingabe("s", "wegen …", "z. B. der vollen Woche")}
            <div>{eingabe("b", "Ich brauche …", "z. B. Unterstützung")}{chips("b", BEDARF)}</div>
            {eingabe("w", "Könntest du …", "z. B. heute das Abendessen übernehmen")}
          </div>
          <div style={kasten}>
            <div style={h2}>Dein Satz</div>
            <p style={{ fontFamily: SERIF, fontSize: 21, lineHeight: 1.35, color: C.espresso, margin: 0, borderLeft: `4px solid ${farbe}`, paddingLeft: 14 }}>{satzText}</p>
            <div style={zeile}>
              <button style={knopf} onClick={() => { navigator.clipboard?.writeText(satzText).then(() => setKopiert("Kopiert."), () => setKopiert("Kopieren ist hier nicht möglich. Markiere den Satz von Hand.")); }}>Satz kopieren</button>
              <span role="status" style={klein}>{kopiert}</span>
            </div>
          </div>
        </>
      );
    }
    if (werkzeug === "konto") {
      const heute = tagISO(), liste = st.konto?.[heute] || [], n = liste.filter(Boolean).length;
      const zahl = (d) => (st.konto?.[tagISO(d)] || []).filter(Boolean).length;
      let folge = 0; for (let i = n >= 5 ? 0 : 1; i < 400; i++) { if (zahl(vorTagen(i)) >= 5) folge++; else break; }
      const tippe = (i) => {
        const neu = liste.slice(); neu[i] = !neu[i];
        setze({ konto: { ...(st.konto || {}), [heute]: neu } });
        if (neu[i]) { haptik("tipp"); if (neu.filter(Boolean).length === 5) addPunkte?.(5, "5:1-Beziehungskonto · 5 von 5"); }
      };
      return (
        <>
          {zur}
          <div style={{ ...h1, marginBottom: 8 }}>Euer 5:1-Beziehungskonto</div>
          <p style={{ ...t, color: C.ink, marginBottom: 16 }}>{modul(2).uebung.anleitung}</p>
          {video("modul-02")}
          <div style={kasten}>
            <div style={h2}>Heute: {n} von 5</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
              {GESTEN.map((g, i) => (
                <button key={g} onClick={() => tippe(i)} aria-pressed={!!liste[i]} style={{ minHeight: 52, borderRadius: 14, cursor: "pointer", fontFamily: SANS, fontSize: 16, fontWeight: 700, border: `2px solid ${liste[i] ? C.gold : C.line}`, background: liste[i] ? C.goldPale : "transparent", color: C.espresso }}>{liste[i] ? "✓ " : ""}{g}</button>
              ))}
            </div>
            <p style={klein}>{n >= 5 ? "Geschafft. Fünf Einzahlungen für heute." : "Tippe eine Geste an, sobald du sie geschenkt hast."}</p>
          </div>
          <div style={kasten}>
            <div style={h2}>Die letzten 7 Tage</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0,1fr))", gap: 6, textAlign: "center" }}>
              {[6, 5, 4, 3, 2, 1, 0].map((o) => { const d = vorTagen(o), c = zahl(d); return (
                <div key={o} style={{ border: `1px solid ${c >= 5 ? C.gold : C.line}`, background: c >= 5 ? C.goldPale : "transparent", borderRadius: 10, padding: "6px 0", fontFamily: SANS, fontSize: 13.5, color: C.ink }}>
                  {["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][d.getDay()]}
                  <b style={{ display: "block", fontFamily: SERIF, fontSize: 19, color: C.espresso }}>{c}</b>
                </div>
              ); })}
            </div>
            <p style={t}>{folge > 0 ? `${folge} ${folge === 1 ? "Tag" : "Tage"} in Folge mit 5 von 5.` : "Ziel der Challenge: 7 Tage in Folge 5 von 5."}</p>
          </div>
        </>
      );
    }
    if (werkzeug === "timeout") {
      const m = modul(10);
      return (
        <>
          {zur}
          <div style={{ ...h1, marginBottom: 8 }}>Timeout: 20 Minuten Pause</div>
          <p style={{ ...t, color: C.ink, marginBottom: 16 }}>{m.thema}</p>
          {video("modul-10")}
          <div style={{ ...kasten, alignItems: "center" }}>
            <p style={{ fontFamily: SERIF, fontSize: 20, lineHeight: 1.35, color: C.espresso, margin: 0, alignSelf: "stretch", borderLeft: `4px solid ${farbe}`, paddingLeft: 14 }}>„Ich merke, dass ich überflutet bin. Lass uns 20 Minuten Pause machen.“</p>
            <div style={{ fontFamily: SERIF, fontSize: 66, lineHeight: 1, color: C.espresso, fontVariantNumeric: "tabular-nums" }}>{mmss(rest)}</div>
            <div className="bz-atem" aria-hidden="true" style={{ width: 140, height: 140, borderRadius: "50%", background: C.roseSoft, border: `3px solid ${farbe}` }} />
            <p style={{ ...klein, textAlign: "center" }}>Atme ein, während der Kreis wächst. Atme langsam aus, während er kleiner wird.</p>
            <div style={{ ...zeile, justifyContent: "center" }}>
              <button style={knopf} onClick={() => setUhr(uhr.ende ? { rest, ende: 0 } : { rest: rest || 1200000, ende: Date.now() + (rest || 1200000) })}>{uhr.ende ? "Pause anhalten" : rest < 1200000 && rest > 0 ? "Weiter" : "Pause starten"}</button>
              <button style={leise} onClick={() => setUhr({ rest: 1200000, ende: 0 })}>Zurücksetzen</button>
            </div>
          </div>
          <div style={kasten}>
            <div style={h2}>So nutzt ihr die Pause</div>
            <ul style={{ ...t, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8 }}>
              <li>Beruhigt euch getrennt voneinander, zum Beispiel beim Spazieren oder mit einer Atemübung.</li>
              <li>Grübelt nicht weiter über den Streit.</li>
              <li>Kehrt nach 20 Minuten wie vereinbart ins Gespräch zurück.</li>
            </ul>
            <p style={klein}>{m.challenge.beschreibung}</p>
          </div>
          <style>{`@keyframes bz-atem{0%,100%{transform:scale(.62)}40%{transform:scale(1)}}.bz-atem{animation:bz-atem 10s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.bz-atem{animation:none}}`}</style>
        </>
      );
    }
    if (werkzeug === "dialog") {
      const m = modul(6);
      const karten = [
        ["Thema wählen", "Wählt ein Thema, über das ihr immer wieder streitet. Heute muss niemand eine Lösung finden."],
        ["Die erste Person erzählt", "15 Minuten: Erkläre den Wunsch, den Wert oder die Erfahrung hinter deiner Haltung."],
        ["Fragen zum Weiterdenken", m.reflexionsfragen.join(" ")],
        ["Die andere Person fragt nach", "Stelle nur neugierige Verständnisfragen. Nicht bewerten, nicht verteidigen."],
        ["Rollen tauschen", "Jetzt erzählt die andere Person 15 Minuten, und du fragst nach."],
        ["Abschluss", "Sagt einander, was ihr heute neu verstanden habt. Eine Lösung darf warten."],
      ];
      return (
        <>
          {zur}
          <div style={{ ...h1, marginBottom: 8 }}>Träume im Konflikt</div>
          <p style={{ ...t, color: C.ink, marginBottom: 16 }}>{m.thema}</p>
          {video("modul-06")}
          <div ref={rolle} tabIndex={0} aria-label="Dialogkarten" onKeyDown={(e) => { if (e.key === "ArrowRight") blaettere(1); if (e.key === "ArrowLeft") blaettere(-1); }} style={{ display: "flex", gap: 12, overflowX: "auto", scrollSnapType: "x mandatory", paddingBottom: 6, marginBottom: 12 }}>
            {karten.map((x, i) => (
              <div key={x[0]} style={{ scrollSnapAlign: "center", flex: "0 0 86%", minWidth: 0, boxSizing: "border-box", background: C.card, border: `1.5px solid ${C.plum}`, borderRadius: 20, padding: 20, minHeight: 220, display: "flex", flexDirection: "column", gap: 10 }}>
                <span style={{ fontFamily: SERIF, fontSize: 22, color: farbe }}>{i + 1} / {karten.length}</span>
                <div style={h2}>{x[0]}</div>
                <p style={t}>{x[1]}</p>
              </div>
            ))}
          </div>
          <div style={zeile}><button style={leise} onClick={() => blaettere(-1)}>Vorherige Karte</button><button style={knopf} onClick={() => blaettere(1)}>Nächste Karte</button></div>
        </>
      );
    }
    return (
      <>
        {zur}
        <div style={{ ...h1, marginBottom: 14 }}>Konflikt-Übungen</div>
        {B.konflikt_uebungen.map((k) => (
          <div key={k.titel} style={kasten}>
            <div style={h2}>{k.titel}</div>
            <p style={t}><b>Ziel:</b> {k.ziel}</p>
            <p style={t}><b>So geht es:</b> {k.anwendung}</p>
          </div>
        ))}
      </>
    );
  }

  /* ── Spiel ────────────────────────────────────────────────────────────── */
  const [namen, setNamen] = useState(() => st.namen || ["", ""]);
  function Spiel() {
    const sp = B.spiel;
    if (!spiel) return (
      <>
        <div style={{ ...h1, marginBottom: 8 }}>Liebeslandkarten</div>
        <p style={{ ...t, color: C.ink, marginBottom: 16 }}>Wie gut kennt ihr die innere Welt des anderen? 20 Fragen, abwechselnd gestellt.</p>
        {video("spiel")}
        <div style={kasten}>
          <div style={h2}>So läuft es</div>
          <ul style={{ ...t, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8 }}>{sp.ablauf.slice(1).map((a) => <li key={a}>{a}</li>)}</ul>
          <p style={klein}>{sp.punkte}</p>
        </div>
        <div style={kasten}>
          <div style={h2}>Wer spielt?</div>
          {[0, 1].map((i) => (
            <label key={i} style={{ display: "block" }}>
              <span style={{ ...t, fontWeight: 700, display: "block", marginBottom: 6 }}>{i ? "Zweite Person" : "Erste Person"}</span>
              <input type="text" value={namen[i]} onChange={(e) => setNamen((n) => { const x = n.slice(); x[i] = e.target.value; return x; })} placeholder="Name" style={feld} />
            </label>
          ))}
          <button style={knopf} onClick={() => { const n = namen.map((x, i) => x.trim() || `Person ${i + 1}`); setze({ namen: n }); setSpiel({ namen: n, i: 0, punkte: [0, 0] }); nachOben(); }}>Spiel starten</button>
        </div>
      </>
    );
    const g = spiel, ende = g.i >= sp.fragen.length, fragt = g.i % 2, antwortet = 1 - fragt;
    const stand = (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        {[0, 1].map((i) => (
          <div key={i} style={{ border: `2px solid ${!ende && i === antwortet ? C.gold : C.line}`, background: !ende && i === antwortet ? C.goldPale : C.card, borderRadius: 16, padding: "10px 14px", fontFamily: SANS, fontSize: 15.5, color: C.espresso }}>
            {g.namen[i]}<b style={{ display: "block", fontFamily: SERIF, fontSize: 30, lineHeight: 1.1 }}>{g.punkte[i]}</b>
          </div>
        ))}
      </div>
    );
    if (ende) return (
      <>
        <div style={{ ...h1, marginBottom: 14 }}>{g.punkte[0] === g.punkte[1] ? "Unentschieden" : `${g.namen[g.punkte[0] > g.punkte[1] ? 0 : 1]} kennt die Landkarte heute am besten`}</div>
        {stand}
        {[0, 1].map((i) => (
          <div key={i} style={kasten}>
            <div style={h2}>{g.namen[i]}: {g.punkte[i]} Punkte</div>
            <p style={t}>{g.punkte[i] >= 10 ? sp.auswertung.ab_10_punkte : sp.auswertung.unter_10_punkte}</p>
          </div>
        ))}
        <div style={zeile}><button style={knopf} onClick={() => { setSpiel(null); nachOben(); }}>Noch einmal spielen</button><button style={leise} onClick={() => oeffneModul(1)}>Zum Modul Liebeslandkarten</button></div>
      </>
    );
    const f = sp.fragen[g.i];
    const weiter = (richtig) => {
      const p = g.punkte.slice();
      if (richtig) { p[antwortet] += f.punkte; p[fragt] += 1; haptik("tipp"); }
      const i = g.i + 1;
      if (i >= sp.fragen.length) addPunkte?.(5, "Liebeslandkarten gespielt");
      setSpiel({ ...g, i, punkte: p }); nachOben();
    };
    return (
      <>
        <p style={{ ...klein, marginBottom: 6 }}>Runde {g.i + 1} von {sp.fragen.length}</p>
        <div style={{ marginBottom: 14 }}><Balken teil={g.i / sp.fragen.length} /></div>
        {stand}
        <div style={kasten}>
          <p style={{ ...t, fontWeight: 700, color: farbe }}>1. {g.namen[fragt]} liest die Frage laut vor</p>
          <div style={{ ...h1, fontSize: 25 }}>{f.frage}</div>
          <p style={t}><b>2. {g.namen[antwortet]} antwortet laut</b> und sagt, was auf {g.namen[fragt]} zutrifft.</p>
          <p style={klein}>Diese Frage ist {f.punkte} {f.punkte === 1 ? "Punkt" : "Punkte"} wert.</p>
        </div>
        <div style={kasten}>
          <div style={h2}>3. {g.namen[fragt]}, hat {g.namen[antwortet]} dich richtig eingeschätzt?</div>
          <button style={{ ...knopf, textAlign: "left" }} onClick={() => weiter(true)}>
            Ja, das stimmt
            <span style={{ display: "block", fontSize: 14, fontWeight: 400, marginTop: 2 }}>{g.namen[antwortet]} bekommt {f.punkte} {f.punkte === 1 ? "Punkt" : "Punkte"}, {g.namen[fragt]} bekommt 1 Punkt</span>
          </button>
          <button style={{ ...leise, textAlign: "left" }} onClick={() => weiter(false)}>
            Nein, das stimmt nicht
            <span style={{ display: "block", fontSize: 14, fontWeight: 400, marginTop: 2, color: C.ink }}>Niemand bekommt Punkte. Erzähl kurz, wie es wirklich ist.</span>
          </button>
        </div>
        <Zurueck text="Spiel beenden" onClick={() => setSpiel(null)} />
      </>
    );
  }

  /* ── Quiz & Selbsttests ───────────────────────────────────────────────── */
  const starteQuiz = (id) => { const z = Q.quizze.find((x) => x.id === id); setTest({ art: "quiz", id, i: 0, richtig: 0, wahl: null, tipp: false, folge: mische(z.fragen[0].optionen.map((_, i) => i)) }); };
  const starteReiter = () => setTest({ art: "reiter", i: 0, zahl: [0, 0, 0, 0], folge: mische([0, 1, 2, 3]) });
  function Quiz() {
    const zur = <Zurueck text="Alle Tests" onClick={() => setTest(null)} />;
    const wahlKnopf = (zustand) => ({ display: "block", width: "100%", textAlign: "left", cursor: "pointer", fontFamily: SANS, fontSize: 16.5, lineHeight: 1.45, color: C.espresso, borderRadius: 16, padding: "14px 16px", marginBottom: 10, border: `2px solid ${zustand === "richtig" ? "#2E8B57" : zustand === "falsch" ? farbe : C.line}`, background: zustand === "richtig" ? "rgba(46,139,87,.14)" : zustand === "falsch" ? C.roseSoft : C.card });
    if (!test) return (
      <>
        <p style={{ ...t, marginBottom: 14 }}>Lerne dich und die Methode besser kennen.</p>
        {video("quiz")}
        <div style={{ ...h2, marginBottom: 10 }}>Über dich und euch</div>
        <Liste eintraege={[
          { k: "check", t: "Beziehungshaus-Check", s: "Welche Etage ist stark, welche braucht Pflege? 9 Aussagen.", auf: () => setTest({ art: "check", antworten: [], fertig: false }) },
          { k: "reiter", t: "Welcher Reiter bist du?", s: "6 Streitszenen zeigen dein häufigstes Muster.", auf: starteReiter },
        ]} />
        <div style={{ ...h2, marginBottom: 10 }}>Wissen testen</div>
        <Liste eintraege={Q.quizze.map((z) => ({ k: z.id, t: z.titel, s: `${z.fragen.length} Fragen${st.best?.[z.id] != null ? ` · Bestwert ${st.best[z.id]} von ${z.fragen.length}` : ""}`, auf: () => starteQuiz(z.id) }))} />
      </>
    );
    if (test.art === "quiz") {
      const z = Q.quizze.find((x) => x.id === test.id), n = z.fragen.length;
      if (test.i >= n) return (
        <>
          {zur}
          <div style={{ ...h1, marginBottom: 8 }}>{test.richtig} von {n} richtig</div>
          <p style={{ ...t, color: C.ink, marginBottom: 16 }}>{test.richtig >= n * 0.8 ? "Stark. Du kennst die Methode gut." : test.richtig >= n * 0.5 ? "Gute Basis. Die Karteikarten helfen beim Vertiefen." : "Ein guter Anfang. Schau dir die Module und Karteikarten noch einmal an."}</p>
          <div style={zeile}><button style={knopf} onClick={() => { starteQuiz(z.id); nachOben(); }}>Noch einmal</button><button style={leise} onClick={() => { setTest(null); setBereich("karten"); nachOben(); }}>Zu den Karteikarten</button></div>
        </>
      );
      const f = z.fragen[test.i], fertig = test.wahl != null;
      const naechste = () => {
        const i = test.i + 1;
        if (i >= n) { setze({ best: { ...(st.best || {}), [z.id]: Math.max(st.best?.[z.id] || 0, test.richtig) } }); addPunkte?.(5, `${z.titel} beendet`); }
        setTest({ ...test, i, wahl: null, tipp: false, folge: i < n ? mische(z.fragen[i].optionen.map((_, k) => k)) : [] }); nachOben();
      };
      return (
        <>
          {zur}
          <p style={{ ...klein, marginBottom: 6 }}>{z.titel} · Frage {test.i + 1} von {n}</p>
          <div style={{ marginBottom: 14 }}><Balken teil={test.i / n} /></div>
          <div style={{ ...h2, marginBottom: 6 }}>{f.frage}</div>
          <p style={{ ...klein, marginBottom: 14 }}>{fertig ? "Grün ist die richtige Antwort." : "Tippe die Antwort an, die du für richtig hältst."}</p>
          {test.folge.map((o) => (
            <button key={o} disabled={fertig} onClick={() => setTest({ ...test, wahl: o, richtig: test.richtig + (o === f.richtig_index ? 1 : 0) })} style={wahlKnopf(fertig ? (o === f.richtig_index ? "richtig" : o === test.wahl ? "falsch" : "") : "")}>{fertig && o === f.richtig_index ? "✓ " : fertig && o === test.wahl ? "✗ " : ""}{f.optionen[o]}</button>
          ))}
          {fertig ? (
            <>
              <div style={kasten}><div style={h2}>{test.wahl === f.richtig_index ? "Das ist richtig" : "Das war nicht die richtige Antwort"}</div>{test.wahl !== f.richtig_index && <p style={t}><b>Richtig ist:</b> {f.optionen[f.richtig_index]}</p>}<p style={t}><b>Warum:</b> {f.erklaerung}</p></div>
              <button style={knopf} onClick={naechste}>{test.i + 1 < n ? "Nächste Frage" : "Ergebnis ansehen"}</button>
            </>
          ) : test.tipp ? <p style={klein}><b>Tipp:</b> {f.tipp}</p> : <button style={leise} onClick={() => setTest({ ...test, tipp: true })}>Tipp zeigen</button>}
        </>
      );
    }
    if (test.art === "check") {
      const name = (x) => x[2] || modul(x[0]).titel;
      if (test.fertig) {
        const r = CHECK.map((x, i) => ({ x, v: test.antworten[i] })), min = Math.min(...test.antworten), max = Math.max(...test.antworten);
        const schwach = r.filter((o) => o.v === min && min < 5), stark = r.filter((o) => o.v === max);
        return (
          <>
            {zur}
            <div style={{ ...h1, marginBottom: 14 }}>Euer Haus aus deiner Sicht</div>
            <div style={kasten}>
              {r.map((o, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "minmax(0,9.5em) minmax(0,1fr) 1.4em", gap: 10, alignItems: "center", fontFamily: SANS, fontSize: 15, color: C.espresso }}>
                  <span>{name(o.x)}</span><Balken teil={o.v / 5} ton={o.v === min && min < 5 ? farbe : C.sage} /><b>{o.v}</b>
                </div>
              ))}
            </div>
            <div style={kasten}><div style={h2}>Das trägt euch</div><p style={t}>{stark.map((o) => name(o.x)).join(", ")}</p></div>
            {schwach.length > 0 && (
              <div style={kasten}><div style={h2}>Das braucht gerade Pflege</div>{schwach.map((o, i) => <button key={i} style={leise} onClick={() => { setTest(null); oeffneModul(o.x[0]); }}>{name(o.x)} öffnen</button>)}</div>
            )}
            <p style={{ ...klein, marginBottom: 14 }}>Das ist eine Momentaufnahme deiner eigenen Einschätzung und keine Diagnose. Spannend wird es, wenn ihr den Check beide macht und darüber sprecht.</p>
            <button style={knopf} onClick={() => { setTest({ art: "check", antworten: [], fertig: false }); nachOben(); }}>Check wiederholen</button>
          </>
        );
      }
      const voll = CHECK.every((_, i) => test.antworten[i]);
      return (
        <>
          {zur}
          <div style={{ ...h1, marginBottom: 8 }}>Beziehungshaus-Check</div>
          <p style={{ ...t, color: C.ink, marginBottom: 16 }}>Wie sehr trifft jede Aussage im Moment zu? 1 bedeutet gar nicht, 5 bedeutet voll und ganz.</p>
          {CHECK.map((x, i) => (
            <div key={i} style={kasten}>
              <p style={{ ...t, fontWeight: 700 }}>{x[1]}</p>
              <div role="group" aria-label={x[1]} style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: 6 }}>
                {[1, 2, 3, 4, 5].map((v) => { const an = test.antworten[i] === v; return (
                  <button key={v} aria-pressed={an} onClick={() => { const a = test.antworten.slice(); a[i] = v; setTest({ ...test, antworten: a }); }} style={{ minHeight: 46, borderRadius: 12, cursor: "pointer", fontFamily: SANS, fontSize: 16, fontWeight: 700, border: `2px solid ${an ? C.plum : C.line}`, background: an ? C.plum : C.card, color: an ? "#fff" : C.espresso }}>{v}</button>
                ); })}
              </div>
            </div>
          ))}
          <button style={{ ...knopf, opacity: voll ? 1 : 0.4 }} disabled={!voll} onClick={() => { setTest({ ...test, fertig: true }); addPunkte?.(5, "Beziehungshaus-Check"); nachOben(); }}>Auswerten</button>
        </>
      );
    }
    // Reiter-Test
    if (test.i >= SZENEN.length) {
      const top = test.zahl.indexOf(Math.max(...test.zahl)), mittel = modul(8).uebung.anleitung.split(" | ");
      return (
        <>
          {zur}
          <p style={klein}>Dein häufigstes Muster in diesen Szenen</p>
          <div style={{ ...h1, margin: "4px 0 14px" }}>{REITER[top]}</div>
          <div style={kasten}>
            {REITER.map((n, i) => (
              <div key={n} style={{ display: "grid", gridTemplateColumns: "minmax(0,8em) minmax(0,1fr) 1.4em", gap: 10, alignItems: "center", fontFamily: SANS, fontSize: 15, color: C.espresso }}>
                <span>{n}</span><Balken teil={test.zahl[i] / SZENEN.length} /><b>{test.zahl[i]}</b>
              </div>
            ))}
          </div>
          <div style={kasten}><div style={h2}>Dein Gegenmittel</div><p style={t}>{mittel[top]}</p></div>
          <p style={{ ...klein, marginBottom: 14 }}>Jeder Mensch nutzt diese Muster ab und zu. Der Test zeigt eine Tendenz und ist keine Diagnose.</p>
          <div style={zeile}><button style={knopf} onClick={() => { setTest(null); oeffneModul(8); }}>Zum Modul über die 4 Reiter</button><button style={leise} onClick={() => { starteReiter(); nachOben(); }}>Test wiederholen</button></div>
        </>
      );
    }
    const s = SZENEN[test.i];
    return (
      <>
        {zur}
        <p style={{ ...klein, marginBottom: 6 }}>Szene {test.i + 1} von {SZENEN.length}</p>
        <div style={{ marginBottom: 14 }}><Balken teil={test.i / SZENEN.length} /></div>
        <div style={{ ...h2, marginBottom: 8 }}>{s[0]}</div>
        <p style={{ ...klein, marginBottom: 14 }}>Welche Reaktion kommt dir am ehesten bekannt vor? Antworte ehrlich, niemand sieht es.</p>
        {test.folge.map((o) => (
          <button key={o} style={wahlKnopf("")} onClick={() => { const z = test.zahl.slice(); z[o]++; const i = test.i + 1; if (i >= SZENEN.length) addPunkte?.(5, "Reiter-Test"); setTest({ ...test, i, zahl: z, folge: mische([0, 1, 2, 3]) }); nachOben(); }}>{s[1][o]}</button>
        ))}
      </>
    );
  }

  /* ── Karteikarten ─────────────────────────────────────────────────────── */
  const starteStapel = (id, nurOffene) => {
    const d = K.decks.find((x) => x.id === id), gew = st.gewusst?.[id] || [];
    let folge = d.karten.map((_, i) => i);
    if (nurOffene) folge = folge.filter((i) => !gew.includes(i));
    if (!folge.length) folge = d.karten.map((_, i) => i);
    setStapel({ id, i: 0, um: false, folge: mische(folge) }); nachOben();
  };
  function Karten() {
    if (!stapel) return (
      <>
        <p style={{ ...t, marginBottom: 14 }}>Kurze Fragen, kurze Antworten. Ideal für fünf Minuten zwischendurch.</p>
        {video("karten")}
        <Liste eintraege={K.decks.map((d) => ({ k: d.id, t: d.titel, s: `${d.karten.length} Karten · ${(st.gewusst?.[d.id] || []).length} gewusst`, auf: () => starteStapel(d.id, false) }))} />
      </>
    );
    const d = K.decks.find((x) => x.id === stapel.id), n = stapel.folge.length, gew = st.gewusst?.[d.id] || [];
    const zur = <Zurueck text="Alle Stapel" onClick={() => setStapel(null)} />;
    if (stapel.i >= n) return (
      <>
        {zur}
        <div style={{ ...h1, marginBottom: 8 }}>Stapel geschafft</div>
        <p style={{ ...t, color: C.ink, marginBottom: 16 }}>{gew.length} von {d.karten.length} Karten hast du als gewusst markiert.</p>
        <div style={zeile}><button style={knopf} onClick={() => starteStapel(d.id, false)}>Alle Karten noch einmal</button><button style={leise} onClick={() => starteStapel(d.id, true)}>Nur die offenen Karten</button></div>
      </>
    );
    const nr = stapel.folge[stapel.i], c = d.karten[nr];
    const weiter = (gewusst) => {
      const neu = gewusst ? (gew.includes(nr) ? gew : [...gew, nr]) : gew.filter((x) => x !== nr);
      setze({ gewusst: { ...(st.gewusst || {}), [d.id]: neu } });
      if (stapel.i + 1 >= n) addPunkte?.(5, `${d.titel} durchgearbeitet`);
      setStapel({ ...stapel, i: stapel.i + 1, um: false });
    };
    return (
      <>
        {zur}
        <p style={{ ...klein, marginBottom: 6 }}>{d.titel} · Karte {stapel.i + 1} von {n}</p>
        <div style={{ marginBottom: 14 }}><Balken teil={stapel.i / n} /></div>
        <button onClick={() => setStapel({ ...stapel, um: !stapel.um })} aria-live="polite" style={{ width: "100%", minHeight: 250, textAlign: "left", cursor: "pointer", border: `1.5px solid ${C.plum}`, borderRadius: 22, background: stapel.um ? C.goldPale : C.card, padding: "24px 20px", display: "flex", flexDirection: "column", gap: 12, justifyContent: "center", marginBottom: 14 }}>
          <span style={{ ...klein, fontWeight: 700 }}>{stapel.um ? "Antwort" : "Frage · antippen zum Umdrehen"}</span>
          <span style={{ fontFamily: SERIF, fontSize: 20, lineHeight: 1.45, color: C.espresso, whiteSpace: "pre-line" }}>{stapel.um ? c.rueckseite : c.vorderseite}</span>
        </button>
        {stapel.um
          ? <div style={zeile}><button style={leise} onClick={() => weiter(false)}>Nochmal üben</button><button style={knopf} onClick={() => weiter(true)}>Gewusst</button></div>
          : <button style={knopf} onClick={() => setStapel({ ...stapel, um: true })}>Antwort zeigen</button>}
      </>
    );
  }

  const wechsle = (b) => { setBereich(b); setMod(null); setWerkzeug(null); setTest(null); setStapel(null); };
  return (
    <div ref={kopf} style={{ scrollMarginTop: 70, marginBottom: 24 }}>
      <div style={{ fontFamily: SERIF, fontSize: 24, lineHeight: 1.15, color: C.espresso, marginBottom: 12 }}>Euer Beziehungshaus</div>
      <div role="tablist" aria-label="Bereiche im Beziehungshaus" style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 6, marginBottom: 16 }}>
        {BEREICHE.map(([id, name]) => (
          <button key={id} role="tab" aria-selected={bereich === id} onClick={() => wechsle(id)} style={{ flex: "0 0 auto", borderRadius: 99, padding: "9px 16px", cursor: "pointer", fontFamily: SANS, fontSize: 15.5, fontWeight: 700, border: `1.5px solid ${bereich === id ? "transparent" : C.line}`, background: bereich === id ? VERLAUF : C.card, color: bereich === id ? "#fff" : C.plum }}>{name}</button>
        ))}
      </div>
      {bereich === "haus" && Haus()}
      {bereich === "werkzeuge" && Werkzeuge()}
      {bereich === "spiel" && Spiel()}
      {bereich === "quiz" && Quiz()}
      {bereich === "karten" && Karten()}
      <p style={{ ...klein, marginTop: 18 }}>Inhalte nach der Gottman-Methode, als Selbsthilfe aufbereitet. Sie ersetzen keine Paartherapie oder Beratung. Die Aussagen im Beziehungshaus-Check und die Szenen im Reiter-Test wurden für diese App formuliert.</p>
    </div>
  );
}
