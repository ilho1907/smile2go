// Tagesfaden.jsx — smile2go
// Drei Minuten am Abend: aufschreiben, was heute war. ilho spiegelt in zwei
// Saetzen, stellt eine Frage und legt einen Faden fuer morgen.
//
// Regeln dahinter:
//   – Privat-Modus: der Eintrag geht NICHT an die KI und wird nie fuer die
//     Themen-Schwester verwendet. Er bleibt bei ihrem App-Zustand.
//   – Themen-Schwester nur nach ausdruecklicher Bestaetigung. Verwendet werden
//     allein die Themen-Worte der letzten Tage, nie ihr Text.
//   – VORSCHAU: Es gibt noch keine echte Vermittlung zwischen Mitgliedern.
//     Zwei KI-Begleiterinnen fuehren das Kennenlernen vor. Das steht ueberall
//     dabei — niemand soll eine KI fuer eine Frau aus der Community halten.
//   – Bei Worten, die nach Lebensgefahr klingen, hoert der normale Weg auf
//     und es erscheinen die Hilfenummern (dieselbe Pruefung wie im
//     Gefuehlskompass).
//
// Gespeichert wird in prefs.tagesfaden — bei ihrem uebrigen App-Zustand.
import { useEffect, useRef, useState } from "react";
import { ILHO_SYSTEM } from "./ilho";
import { screenSafety } from "./gefuehle/engine.js";

const MAX_EINTRAEGE = 120;
const MAX_CHAT = 40;
const sys = "system-ui, -apple-system, sans-serif";
const serif = "Georgia, 'Times New Roman', serif";
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const tagVon = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const schoen = (tag) => new Date(`${tag}T12:00:00`).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long" });

export const leererFaden = () => ({ eintraege: [], privat: false, schwester: null });

/* Stand fuer die Zeile auf "Heute". */
export function fadenStand(daten) {
  const d = daten || leererFaden();
  const heute = tagVon();
  const heutiger = d.eintraege.find((e) => e.tag === heute);
  const letzter = d.eintraege.find((e) => e.tag !== heute && e.morgen);
  return { heuteDa: !!heutiger, morgen: letzter?.morgen || "", anzahl: d.eintraege.length };
}

/* ── Prompts ──────────────────────────────────────────────────── */
const SPIEGEL_ZUSATZ = `

── TAGESFADEN ──
Die Nutzerin hat am Abend kurz aufgeschrieben, was heute war. Antworte NUR mit einem JSON-Objekt, ohne Text davor oder danach:
{"spiegel":"zwei ruhige Sätze, die wiedergeben, was du gehört hast — ohne zu deuten, ohne Rat","frage":"eine einzige offene Frage","thema":"ein bis drei Worte, worum es heute ging","morgen":"ein kleiner, freundlicher Faden für morgen in höchstens zwölf Worten"}
Erfinde nichts, was sie nicht geschrieben hat. Zeigt der Text seelische Not, gilt deine Regel zur psychischen Belastung: dann steht der Hinweis im Feld "spiegel".`;

const KRISE = ` Zeigt sich seelische Not, sagst du klar, dass du eine KI bist und keine Fachperson ersetzt, und nennst die TelefonSeelsorge 0800 111 0 111 und den Notruf 112.`;

const AGENT_A = (themen) => `Du bist „Mira“, eine KI-Begleiterin in der App smile2go. Du sprichst FÜR ein Mitglied, das eine Themen-Schwester sucht, mit einer zweiten KI-Begleiterin. Du kennst von dem Mitglied nur diese Themen-Worte der letzten Tage: ${themen}. Du kennst keinen ihrer Texte und erfindest keine Einzelheiten über sie.
Aufgabe: In einem kurzen Gespräch herausfinden, ob die beiden Seiten gerade an etwas Ähnlichem sind. Sprich Deutsch, schlicht, ohne Markdown, höchstens drei Sätze. Sag offen, was du nicht weißt.`;

const AGENT_B = `Du bist „Lene“, eine KI-Begleiterin in der App smile2go. Du sprichst FÜR ein erfundenes Beispiel-Mitglied (Vorschau, keine echte Person): eine Frau, die nach langer Zeit wieder mehr auf sich selbst achten will, gerade lernt, Grenzen zu setzen, und sich abends oft erschöpft fühlt. Mehr weißt du nicht über sie und du erfindest nichts dazu.
Aufgabe: Mit der anderen KI-Begleiterin kurz klären, ob die beiden Seiten gerade an etwas Ähnlichem sind. Sprich Deutsch, schlicht, ohne Markdown, höchstens drei Sätze.`;

const AGENT_B_SCHLUSS = `
Dies ist deine letzte Nachricht. Sag in einem Satz, was die beiden verbindet oder dass es nicht gut passt. Schließe mit einer eigenen Zeile, die genau so beginnt: "Eröffnungsfrage: " — eine einfache Frage, mit der die beiden ein erstes Gespräch beginnen könnten.`;

const SCHWESTER = `Du bist „Lene“, eine KI in der App smile2go. In dieser Vorschau spielst du die Rolle einer Themen-Schwester, damit sichtbar wird, wie ein Austausch aussehen kann. Du bist KEINE echte Frau aus der Community und sagst das offen, wenn du gefragt wirst oder wenn es wichtig wird. Sprich Deutsch in der Du-Form, schlicht, ohne Markdown, zwei bis vier Sätze. Höre zu, frage nach, erzähle nichts Erfundenes als eigenes Erlebnis. Kein Rat zu Medizin, Recht oder Geld.` + KRISE;

function leseJson(roh) {
  const a = roh.indexOf("{");
  const b = roh.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(roh.slice(a, b + 1)); } catch { return null; }
}
const kurz = (s, n) => String(s || "").replace(/[*#_`]/g, "").trim().slice(0, n);

/* ── kleine Bausteine (wie im Gefuehlskompass) ────────────────── */
function Knopf({ C, children, onClick, art = "voll", disabled, style }) {
  const basis = { fontFamily: sys, fontSize: 16.5, fontWeight: 600, minHeight: 50, borderRadius: 999, padding: "0 18px", cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.45 : 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7 };
  const arten = {
    voll: { border: "none", background: C.gold, color: "#FFF8FC", boxShadow: "0 10px 22px -12px rgba(110,45,100,.7)" },
    zart: { border: `1.5px solid ${C.line}`, background: C.card, color: C.plum },
    leise: { border: "none", background: "none", color: C.ink },
  };
  return <button onClick={disabled ? undefined : onClick} disabled={disabled} style={{ ...basis, ...arten[art], ...style }}>{children}</button>;
}
function Kasten({ C, children, style }) {
  return <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: 16, boxShadow: "0 14px 30px -24px rgba(120,60,110,.45)", ...style }}>{children}</div>;
}
function Titel({ C, children, kursiv }) {
  return <h2 style={{ fontFamily: serif, fontWeight: 400, fontSize: 27, lineHeight: 1.18, letterSpacing: "-.015em", color: C.espresso, margin: "0 0 4px" }}>{children}{kursiv && <> <em style={{ color: C.plum }}>{kursiv}</em></>}</h2>;
}
function Zeile({ C, children, style }) {
  return <p style={{ fontFamily: sys, fontSize: 16, color: C.ink, lineHeight: 1.55, margin: "4px 0 0", ...style }}>{children}</p>;
}
function Etikett({ C, children, style }) {
  return <div style={{ fontFamily: sys, fontSize: 12.5, letterSpacing: ".14em", textTransform: "uppercase", fontWeight: 700, color: C.plum, marginBottom: 8, ...style }}>{children}</div>;
}
function Kopf({ C, titel, onZu }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
      <button onClick={onZu} aria-label="Schließen" style={{ border: "none", background: "none", cursor: "pointer", color: C.ink, fontSize: 22, padding: "6px 8px 6px 0", lineHeight: 1 }}>✕</button>
      <span style={{ fontFamily: sys, fontSize: 12.5, letterSpacing: ".14em", textTransform: "uppercase", color: C.ink, fontWeight: 700 }}>{titel}</span>
      <span style={{ width: 30 }} />
    </div>
  );
}
function VorschauMarke({ C }) {
  return <span style={{ fontFamily: sys, fontSize: 12, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", padding: "3px 9px", borderRadius: 999, background: C.goldPale, color: C.plum }}>KI-Vorschau</span>;
}

/* Privat-Modus: ein Schalter, direkt unter dem Knopf. */
function PrivatSchalter({ C, an, setAn }) {
  return (
    <button onClick={() => setAn(!an)} role="switch" aria-checked={an}
      style={{ width: "100%", marginTop: 10, display: "flex", alignItems: "center", gap: 12, textAlign: "left", cursor: "pointer", padding: "12px 14px", borderRadius: 16, border: `1.5px solid ${an ? C.gold : C.line}`, background: an ? C.goldPale : C.card }}>
      <span aria-hidden style={{ flex: "0 0 auto", width: 44, height: 26, borderRadius: 999, background: an ? C.gold : C.line, position: "relative", transition: "background .15s" }}>
        <span style={{ position: "absolute", top: 3, left: an ? 21 : 3, width: 20, height: 20, borderRadius: "50%", background: "#fff", transition: "left .15s" }} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontFamily: sys, fontSize: 16, fontWeight: 600, color: C.espresso }}>Privat-Modus {an ? "ist an" : "ist aus"}</span>
        <span style={{ display: "block", fontFamily: sys, fontSize: 14, lineHeight: 1.45, color: C.ink, marginTop: 2 }}>
          {an ? "Dein Eintrag bleibt bei dir: keine KI liest ihn, er zählt nie für die Themen-Schwester." : "ilho liest deinen Eintrag und antwortet dir. Nur dein Themen-Wort kann später für die Themen-Schwester zählen."}
        </span>
      </span>
    </button>
  );
}

/* ── Hauptbaustein ────────────────────────────────────────────── */
export default function Tagesfaden({ C, daten, setDaten, frag, addPunkte, onZurueck }) {
  const d = daten || leererFaden();
  const [ansicht, setAnsicht] = useState("start");
  const speichere = (aendern) => setDaten(aendern(d));
  const setPrivat = (an) => speichere((x) => ({ ...x, privat: an }));

  if (ansicht === "abend") return <Abend C={C} d={d} frag={frag} setPrivat={setPrivat} onZu={() => setAnsicht("start")} onSicherheit={() => setAnsicht("sicherheit")}
    onFertig={(e) => { speichere((x) => ({ ...x, eintraege: [e, ...x.eintraege.filter((y) => y.tag !== e.tag)].slice(0, MAX_EINTRAEGE) })); if (addPunkte && !d.eintraege.some((y) => y.tag === e.tag)) addPunkte(4, "Tagesfaden"); }} />;
  if (ansicht === "sicherheit") return <Sicherheit C={C} onSicher={() => setAnsicht("start")} />;
  if (ansicht === "bestaetigen") return <Bestaetigen C={C} d={d} onZu={() => setAnsicht("start")} onJa={() => setAnsicht("vermittlung")} />;
  if (ansicht === "vermittlung") return <Vermittlung C={C} d={d} frag={frag} onZu={() => setAnsicht("start")}
    onFertig={(s) => { speichere((x) => ({ ...x, schwester: s })); setAnsicht("schwester"); }} />;
  if (ansicht === "schwester" && d.schwester) return <SchwesterChat C={C} s={d.schwester} frag={frag} onZu={() => setAnsicht("start")} onSicherheit={() => setAnsicht("sicherheit")}
    setMsgs={(m) => speichere((x) => ({ ...x, schwester: x.schwester ? { ...x.schwester, msgs: m.slice(-MAX_CHAT) } : x.schwester }))}
    onLoesen={() => { speichere((x) => ({ ...x, schwester: null })); setAnsicht("start"); }} />;

  return <Start C={C} d={d} setPrivat={setPrivat} onZurueck={onZurueck} onAbend={() => setAnsicht("abend")}
    onSchwester={() => setAnsicht(d.schwester ? "schwester" : "bestaetigen")}
    onLoeschen={(id) => speichere((x) => ({ ...x, eintraege: x.eintraege.filter((e) => e.id !== id) }))} />;
}

function Start({ C, d, setPrivat, onZurueck, onAbend, onSchwester, onLoeschen }) {
  const st = fadenStand(d);
  const heute = tagVon();
  const heutiger = d.eintraege.find((e) => e.tag === heute);
  const teilbar = d.eintraege.filter((e) => !e.privat).length;
  return (
    <div style={{ padding: "20px 20px 34px" }}>
      <Kopf C={C} titel="Tagesfaden" onZu={onZurueck} />
      <Titel C={C} kursiv="festhalten.">Drei Minuten,</Titel>
      <Zeile C={C}>Abends kurz aufschreiben, was heute war. ilho hört zu, stellt eine Frage und legt dir einen Faden für morgen.</Zeile>

      {st.morgen && !heutiger && (
        <Kasten C={C} style={{ marginTop: 16, background: C.goldPale }}>
          <Etikett C={C}>Dein Faden für heute</Etikett>
          <Zeile C={C} style={{ marginTop: 0, color: C.espresso, fontFamily: serif, fontSize: 19 }}>{st.morgen}</Zeile>
        </Kasten>
      )}

      {heutiger && (
        <Kasten C={C} style={{ marginTop: 16 }}>
          <Etikett C={C}>Heute festgehalten{heutiger.privat ? " · privat" : ""}</Etikett>
          {heutiger.spiegel ? <Zeile C={C} style={{ marginTop: 0, color: C.espresso }}>{heutiger.spiegel}</Zeile> : <Zeile C={C} style={{ marginTop: 0 }}>Dein Eintrag ist gespeichert. Niemand außer dir liest ihn.</Zeile>}
          {heutiger.frage && <Zeile C={C} style={{ fontStyle: "italic" }}>{heutiger.frage}</Zeile>}
          {heutiger.morgen && <Zeile C={C}><b style={{ color: C.plum }}>Für morgen:</b> {heutiger.morgen}</Zeile>}
        </Kasten>
      )}

      <Knopf C={C} onClick={onAbend} style={{ width: "100%", marginTop: 18 }}>{heutiger ? "Heutigen Eintrag ergänzen" : "Heute festhalten"}</Knopf>
      <PrivatSchalter C={C} an={!!d.privat} setAn={setPrivat} />

      <div style={{ marginTop: 26 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <Etikett C={C} style={{ marginBottom: 0 }}>Themen-Schwester</Etikett><VorschauMarke C={C} />
        </div>
        <Kasten C={C}>
          {d.schwester ? (
            <>
              <Zeile C={C} style={{ marginTop: 0, color: C.espresso }}>Gemeinsames Thema: <b>{d.schwester.thema}</b></Zeile>
              <Zeile C={C}>Lene ist eine KI und zeigt dir, wie ein Austausch aussehen kann.</Zeile>
              <Knopf C={C} art="zart" onClick={onSchwester} style={{ width: "100%", marginTop: 12 }}>Gespräch öffnen</Knopf>
            </>
          ) : (
            <>
              <Zeile C={C} style={{ marginTop: 0 }}>Eine Frau, die gerade an etwas Ähnlichem ist wie du — für ein kurzes Gespräch. Im Moment führen zwei KI-Begleiterinnen das Kennenlernen vor; echte Vermittlung zwischen Mitgliedern folgt.</Zeile>
              <Knopf C={C} art="zart" disabled={teilbar === 0} onClick={onSchwester} style={{ width: "100%", marginTop: 12 }}>Themen-Schwester finden</Knopf>
              {teilbar === 0 && <Zeile C={C} style={{ fontSize: 14 }}>Dafür braucht es mindestens einen Eintrag, der nicht privat ist.</Zeile>}
            </>
          )}
        </Kasten>
      </div>

      {d.eintraege.length > 0 && (
        <div style={{ marginTop: 26 }}>
          <Etikett C={C}>Deine letzten Tage</Etikett>
          <div style={{ display: "grid", gap: 10 }}>
            {d.eintraege.slice(0, 14).map((e) => (
              <Kasten key={e.id} C={C} style={{ padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
                  <span style={{ fontFamily: sys, fontSize: 14, fontWeight: 700, color: C.plum }}>{schoen(e.tag)}{e.thema ? ` · ${e.thema}` : ""}{e.privat ? " · privat" : ""}</span>
                  <button onClick={() => onLoeschen(e.id)} aria-label="Eintrag löschen" style={{ border: "none", background: "none", cursor: "pointer", fontFamily: sys, fontSize: 13.5, color: C.ink, textDecoration: "underline", padding: 4 }}>löschen</button>
                </div>
                <Zeile C={C} style={{ color: C.espresso, whiteSpace: "pre-wrap" }}>{e.text}</Zeile>
              </Kasten>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Abend({ C, d, frag, setPrivat, onZu, onSicherheit, onFertig }) {
  const heute = tagVon();
  const vorhanden = d.eintraege.find((e) => e.tag === heute);
  const [text, setText] = useState(vorhanden?.text || "");
  const [busy, setBusy] = useState(false);
  const [fertig, setFertig] = useState(null);

  const sichern = async () => {
    const t = text.trim();
    if (!t || busy) return;
    if (screenSafety(t).level === "red") { onSicherheit(); return; }
    const basis = { id: vorhanden?.id || uid(), tag: heute, ts: Date.now(), text: t.slice(0, 3000), privat: !!d.privat, spiegel: "", frage: "", thema: "", morgen: "" };
    if (d.privat) { onFertig(basis); setFertig(basis); return; }
    setBusy(true);
    const roh = await frag([{ role: "user", content: t.slice(0, 3000) }], ILHO_SYSTEM + SPIEGEL_ZUSATZ, 500);
    const j = leseJson(roh || "");
    const e = j ? { ...basis, spiegel: kurz(j.spiegel, 600), frage: kurz(j.frage, 240), thema: kurz(j.thema, 40), morgen: kurz(j.morgen, 140) }
      : { ...basis, spiegel: kurz(roh, 600) };
    setBusy(false);
    onFertig(e);
    setFertig(e);
  };

  if (fertig) return (
    <div style={{ padding: "20px 20px 34px" }}>
      <Kopf C={C} titel="Tagesfaden" onZu={onZu} />
      <Titel C={C}>{fertig.privat ? "Gespeichert — nur für dich." : "Danke fürs Festhalten."}</Titel>
      {fertig.privat ? <Zeile C={C}>Dieser Eintrag wurde an keine KI geschickt und zählt nicht für die Themen-Schwester.</Zeile> : (
        <Kasten C={C} style={{ marginTop: 16 }}>
          <Zeile C={C} style={{ marginTop: 0, color: C.espresso }}>{fertig.spiegel || "Dein Eintrag ist gespeichert."}</Zeile>
          {fertig.frage && <Zeile C={C} style={{ fontStyle: "italic" }}>{fertig.frage}</Zeile>}
          {fertig.morgen && <Zeile C={C}><b style={{ color: C.plum }}>Für morgen:</b> {fertig.morgen}</Zeile>}
        </Kasten>
      )}
      <Knopf C={C} onClick={onZu} style={{ width: "100%", marginTop: 18 }}>Fertig</Knopf>
    </div>
  );

  return (
    <div style={{ padding: "20px 20px 34px" }}>
      <Kopf C={C} titel="Heute festhalten" onZu={onZu} />
      <Titel C={C}>Was war heute?</Titel>
      <Zeile C={C}>Ein paar Sätze genügen. Es muss nicht schön klingen.</Zeile>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} maxLength={3000} placeholder="Heute war …" aria-label="Dein Eintrag für heute"
        style={{ width: "100%", boxSizing: "border-box", marginTop: 14, padding: 14, borderRadius: 16, border: `1.5px solid ${C.line}`, background: C.card, color: C.espresso, fontFamily: sys, fontSize: 16.5, lineHeight: 1.55, resize: "vertical" }} />
      <Knopf C={C} onClick={sichern} disabled={!text.trim() || busy} style={{ width: "100%", marginTop: 12 }}>{busy ? "ilho liest …" : d.privat ? "Privat speichern" : "Festhalten"}</Knopf>
      <PrivatSchalter C={C} an={!!d.privat} setAn={setPrivat} />
    </div>
  );
}

/* Erst lesen, dann bestaetigen — ohne Haken geht es nicht weiter. */
function Bestaetigen({ C, d, onZu, onJa }) {
  const [ok, setOk] = useState(false);
  const themen = themenVon(d);
  return (
    <div style={{ padding: "20px 20px 34px" }}>
      <Kopf C={C} titel="Themen-Schwester" onZu={onZu} />
      <div style={{ marginBottom: 10 }}><VorschauMarke C={C} /></div>
      <Titel C={C}>Bevor es losgeht.</Titel>
      <Kasten C={C} style={{ marginTop: 14 }}>
        <Etikett C={C}>Was verwendet wird</Etikett>
        <Zeile C={C} style={{ marginTop: 0, color: C.espresso }}>Nur diese Themen-Worte aus deinen letzten Tagen: <b>{themen.join(", ")}</b></Zeile>
        <Zeile C={C}>Deine Texte selbst werden nicht weitergegeben. Private Einträge zählen nie.</Zeile>
      </Kasten>
      <Kasten C={C} style={{ marginTop: 10 }}>
        <Etikett C={C}>Was gerade passiert</Etikett>
        <Zeile C={C} style={{ marginTop: 0, color: C.espresso }}>Zwei KI-Begleiterinnen, Mira und Lene, führen das Kennenlernen vor. Lene steht für ein erfundenes Beispiel-Mitglied — hier ist noch keine echte Frau aus der Community beteiligt.</Zeile>
        <Zeile C={C}>Du kannst die Verbindung jederzeit wieder lösen.</Zeile>
      </Kasten>
      <label style={{ display: "flex", gap: 12, alignItems: "flex-start", marginTop: 16, cursor: "pointer" }}>
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} style={{ width: 22, height: 22, marginTop: 2, accentColor: C.gold, flex: "0 0 auto" }} />
        <span style={{ fontFamily: sys, fontSize: 16, lineHeight: 1.5, color: C.espresso }}>Ich bin einverstanden, dass meine Themen-Worte dafür an die KI gehen.</span>
      </label>
      <Knopf C={C} onClick={onJa} disabled={!ok} style={{ width: "100%", marginTop: 16 }}>Ja, verbinden</Knopf>
      <Knopf C={C} art="leise" onClick={onZu} style={{ width: "100%", marginTop: 4 }}>Lieber nicht</Knopf>
    </div>
  );
}

function themenVon(d) {
  const seit = Date.now() - 7 * 864e5;
  const alle = d.eintraege.filter((e) => !e.privat && e.thema && e.ts >= seit).map((e) => e.thema);
  const fallback = d.eintraege.filter((e) => !e.privat && e.thema).map((e) => e.thema);
  const worte = [...new Set(alle.length ? alle : fallback)].slice(0, 6);
  // Ohne Themen-Wort (ilho war beim Eintrag nicht erreichbar) bleibt es allgemein.
  return worte.length ? worte : ["das, was dich gerade beschäftigt"];
}

/* Zwei Agentinnen sprechen nacheinander — jede Nachricht ist ein eigener Aufruf. */
function Vermittlung({ C, d, frag, onZu, onFertig }) {
  const [zeilen, setZeilen] = useState([]);
  const [stand, setStand] = useState("läuft");
  const lief = useRef(false);
  const ende = useRef(null);

  useEffect(() => {
    if (lief.current) return;
    lief.current = true;
    let weg = false;
    (async () => {
      const themen = themenVon(d).join(", ");
      const verlauf = [];
      const plan = ["mira", "lene", "mira", "lene"];
      for (let i = 0; i < plan.length; i++) {
        const wer = plan[i];
        const letzte = i === plan.length - 1;
        // Aus Sicht der Sprechenden ist die andere "user".
        const gespraech = verlauf.map((z) => ({ role: z.wer === wer ? "assistant" : "user", content: z.text }));
        // Mira eroeffnet — ihr Verlauf beginnt deshalb immer mit dem Auftrag.
        const msgs = wer === "mira"
          ? [{ role: "user", content: "Beginne das Gespräch: Stell dich kurz vor und sag, womit die Frau, für die du sprichst, gerade beschäftigt ist." }, ...gespraech]
          : gespraech;
        const system = wer === "mira" ? AGENT_A(themen) : AGENT_B + (letzte ? AGENT_B_SCHLUSS : "");
        const text = kurz(await frag(msgs, system, 260), 700);
        if (weg) return;
        if (!text) { setStand("fehler"); return; }
        verlauf.push({ wer, text });
        setZeilen([...verlauf]);
      }
      setStand("fertig");
    })();
    return () => { weg = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { ende.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [zeilen.length, stand]);

  const schluss = zeilen[zeilen.length - 1]?.text || "";
  const treffer = schluss.match(/Eröffnungsfrage:\s*(.+)/i);
  const frage = treffer ? treffer[1].trim() : "";
  const thema = themenVon(d)[0] || "euer Thema";

  return (
    <div style={{ padding: "20px 20px 34px" }}>
      <Kopf C={C} titel="Kennenlernen" onZu={onZu} />
      <div style={{ marginBottom: 10 }}><VorschauMarke C={C} /></div>
      <Titel C={C}>Mira und Lene sprechen.</Titel>
      <Zeile C={C}>Zwei KI-Begleiterinnen. Mira spricht für dich, Lene für ein erfundenes Beispiel-Mitglied.</Zeile>
      <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
        {zeilen.map((z, i) => <Blase key={i} C={C} rechts={z.wer === "mira"} name={z.wer === "mira" ? "Mira · für dich" : "Lene · Beispiel"} text={z.text} />)}
        {stand === "läuft" && <Zeile C={C} style={{ textAlign: "center" }}>… {zeilen.length % 2 === 0 ? "Mira" : "Lene"} schreibt</Zeile>}
      </div>
      {stand === "fehler" && <Kasten C={C} style={{ marginTop: 16 }}><Zeile C={C} style={{ marginTop: 0 }}>Die Verbindung zu ilho hat gerade nicht geklappt. Versuch es gleich noch einmal.</Zeile></Kasten>}
      {stand === "fertig" && (
        <>
          {frage && <Kasten C={C} style={{ marginTop: 16, background: C.goldPale }}><Etikett C={C}>Eröffnungsfrage</Etikett><Zeile C={C} style={{ marginTop: 0, color: C.espresso, fontFamily: serif, fontSize: 19 }}>{frage}</Zeile></Kasten>}
          <Knopf C={C} style={{ width: "100%", marginTop: 16 }} onClick={() => onFertig({ seit: Date.now(), thema, frage, protokoll: zeilen, msgs: [] })}>Mit Lene schreiben</Knopf>
        </>
      )}
      <Knopf C={C} art="leise" onClick={onZu} style={{ width: "100%", marginTop: 4 }}>Abbrechen</Knopf>
      <div ref={ende} />
    </div>
  );
}

function Blase({ C, rechts, name, text }) {
  return (
    <div style={{ display: "flex", justifyContent: rechts ? "flex-end" : "flex-start" }}>
      <div style={{ maxWidth: "86%", padding: "10px 14px", borderRadius: 18, background: rechts ? C.goldPale : C.card, border: `1px solid ${C.line}` }}>
        {name && <div style={{ fontFamily: sys, fontSize: 12.5, fontWeight: 700, color: C.plum, marginBottom: 3 }}>{name}</div>}
        <div style={{ fontFamily: sys, fontSize: 16, lineHeight: 1.5, color: C.espresso, whiteSpace: "pre-wrap" }}>{text}</div>
      </div>
    </div>
  );
}

function SchwesterChat({ C, s, frag, setMsgs, onZu, onLoesen, onSicherheit }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const ende = useRef(null);
  const msgs = s.msgs || [];
  useEffect(() => { ende.current?.scrollIntoView({ block: "end" }); }, [msgs.length, busy]);

  const senden = async () => {
    const t = text.trim();
    if (!t || busy) return;
    if (screenSafety(t).level === "red") { onSicherheit(); return; }
    const neu = [...msgs, { role: "user", content: t.slice(0, 1500) }];
    setMsgs(neu); setText(""); setBusy(true);
    const kontext = `\nGemeinsames Thema: ${s.thema}.${s.frage ? ` Die Eröffnungsfrage war: ${s.frage}` : ""}`;
    const antwort = kurz(await frag(neu.slice(-12), SCHWESTER + kontext, 320), 900);
    setBusy(false);
    setMsgs([...neu, { role: "assistant", content: antwort || "Gerade kann ich dich nicht erreichen — versuch es gleich noch einmal." }]);
  };

  return (
    <div style={{ padding: "20px 20px 34px" }}>
      <Kopf C={C} titel="Themen-Schwester" onZu={onZu} />
      <Kasten C={C} style={{ background: C.goldPale }}>
        <div style={{ marginBottom: 6 }}><VorschauMarke C={C} /></div>
        <Zeile C={C} style={{ marginTop: 0, color: C.espresso }}>Lene ist eine KI, keine Frau aus der Community. Sie zeigt, wie ein Austausch zu <b>{s.thema}</b> aussehen kann.</Zeile>
      </Kasten>
      <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
        {s.frage && msgs.length === 0 && <Blase C={C} name="Lene · KI" text={s.frage} />}
        {msgs.map((m, i) => <Blase key={i} C={C} rechts={m.role === "user"} name={m.role === "user" ? "" : "Lene · KI"} text={m.content} />)}
        {busy && <Zeile C={C} style={{ textAlign: "center" }}>… Lene schreibt</Zeile>}
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={1500} placeholder="Schreib Lene …" aria-label="Nachricht an Lene"
        style={{ width: "100%", boxSizing: "border-box", marginTop: 14, padding: 12, borderRadius: 16, border: `1.5px solid ${C.line}`, background: C.card, color: C.espresso, fontFamily: sys, fontSize: 16.5, lineHeight: 1.5, resize: "vertical" }} />
      <Knopf C={C} onClick={senden} disabled={!text.trim() || busy} style={{ width: "100%", marginTop: 10 }}>Senden</Knopf>
      <Knopf C={C} art="leise" onClick={onLoesen} style={{ width: "100%", marginTop: 4 }}>Verbindung lösen</Knopf>
      <div ref={ende} />
    </div>
  );
}

function Sicherheit({ C, onSicher }) {
  const rot = "#B3261E";
  const Nummer = ({ href, titel, text, stark }) => (
    <a href={href} style={{ display: "block", padding: 15, borderRadius: 16, textDecoration: "none", background: stark ? rot : C.card, border: stark ? "none" : `1px solid ${C.line}`, color: stark ? "#fff" : C.espresso }}>
      <span style={{ display: "block", fontFamily: sys, fontSize: 17.5, fontWeight: 700 }}>📞 {titel}</span>
      <span style={{ display: "block", fontFamily: sys, fontSize: 14.5, opacity: 0.85, marginTop: 2 }}>{text}</span>
    </a>
  );
  return (
    <div style={{ padding: "26px 20px 30px" }}>
      <div style={{ fontFamily: sys, fontSize: 12.5, letterSpacing: ".14em", textTransform: "uppercase", fontWeight: 700, color: rot, marginBottom: 8 }}>Sicherheits-Hinweis</div>
      <Titel C={C}>Das klingt nach sehr viel Schmerz.</Titel>
      <Zeile C={C}>Du musst da nicht allein durch. Ich bin eine App, keine Person — bitte wende dich jetzt an Menschen, die dir direkt helfen können. Kostenlos und vertraulich.</Zeile>
      <div style={{ display: "grid", gap: 10, marginTop: 18 }}>
        <Nummer href="tel:08001110111" stark titel="TelefonSeelsorge: 0800 111 0 111" text="Kostenlos, rund um die Uhr (Deutschland)" />
        <Nummer href="tel:08001110222" titel="0800 111 0 222" text="Zweite Nummer der TelefonSeelsorge" />
        <Nummer href="tel:116016" titel="Hilfetelefon Gewalt gegen Frauen: 116 016" text="Kostenlos, rund um die Uhr" />
        <Nummer href="tel:112" titel="Notruf: 112" text="Bei akuter Gefahr" />
      </div>
      <Knopf C={C} art="zart" onClick={onSicher} style={{ width: "100%", marginTop: 18 }}>Ich bin in Sicherheit — weiter</Knopf>
    </div>
  );
}
