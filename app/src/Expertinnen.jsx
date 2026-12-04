import { useEffect, useState } from "react";
import { ladeExpertinnen, ladeAlleAngebote } from "./supabase";
import { TAROT_MEDIEN, FUF_LOGO_ZEICHNUNG } from "./media";
import { Karussell } from "./Entdecken";

/* Coachinnen & Expertinnen — feste Partnerinnen (hier eingetragen) plus alle
   Coachinnen aus der Datenbank, die schon in der Community sichtbar sind.
   Neue Mitglieder erscheinen also von selbst. */

const FEST = [
  { id: "ivonne", name: "Ivonne", schwerpunkt: "Tarot", bild: TAROT_MEDIEN.titelbild, tab: "tarot" },
];

export function useExpertinnen() {
  const [liste, setListe] = useState(FEST);
  useEffect(() => {
    let aktiv = true;
    ladeExpertinnen().then((db) => {
      if (!aktiv || !db.length) return;
      const aus = db.map((c) => ({
        id: c.id, name: c.name.trim(),
        schwerpunkt: (c.schwerpunkte || []).slice(0, 2).join(" · ") || "Coachin",
        text: c.kurzprofil || "", schwerpunkte: c.schwerpunkte || [],
        website: c.website, instagram: c.instagram, buchungslink: c.buchungslink,
        bild: FUF_LOGO_ZEICHNUNG,
      }));
      setListe([...FEST, ...aus]);
    });
    return () => { aktiv = false; };
  }, []);
  return liste;
}

export function ExpertinnenKarussell({ titel = "Coachinnen & Expertinnen", unter = "Frauen, die dich begleiten", onOeffnen, stil }) {
  const liste = useExpertinnen();
  if (!liste.length) return null;
  return (
    <Karussell
      titel={titel} unter={unter} stil={stil}
      karten={liste.map((e) => ({ key: e.id, titel: e.name, unter: e.schwerpunkt, art: "Expertin", bild: e.bild, _e: e }))}
      onOeffnen={(k) => onOeffnen?.(k._e)}
    />
  );
}

const instaUrl = (h) => !h ? "" : h.startsWith("http") ? h : `https://instagram.com/${h.replace(/^@/, "")}`;
const webUrl = (w) => !w ? "" : w.startsWith("http") ? w : `https://${w}`;

export function ExpertinProfil({ e, go }) {
  if (!e) return <div style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>Profil nicht gefunden.</div>;
  const knopf = { display: "flex", alignItems: "center", justifyContent: "center", minHeight: 50, borderRadius: 25, fontFamily: "system-ui, sans-serif", fontSize: 16.5, fontWeight: 600, textDecoration: "none", cursor: "pointer" };
  return (
    <div style={{ paddingBottom: 28 }}>
      <div style={{ position: "relative", height: 300, overflow: "hidden", background: "#2A1730" }}>
        <img src={e.bild} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(42,23,48,0) 40%, rgba(42,23,48,.85) 100%)" }} />
        <div style={{ position: "absolute", left: 22, right: 22, bottom: 18, color: "#fff" }}>
          <div style={{ fontFamily: "system-ui, sans-serif", fontSize: 12.5, letterSpacing: 2.2, textTransform: "uppercase", opacity: .85 }}>Expertin</div>
          <h1 style={{ fontFamily: "Georgia, serif", fontWeight: 400, fontSize: 34, margin: "4px 0 2px" }}>{e.name}</h1>
          <div style={{ fontFamily: "system-ui, sans-serif", fontSize: 15.5, opacity: .9 }}>{e.schwerpunkt}</div>
        </div>
      </div>
      <div style={{ padding: "20px 22px 0", display: "flex", flexDirection: "column", gap: 14 }}>
        {e.text && <p style={{ fontFamily: "Georgia, serif", fontSize: 18, lineHeight: 1.6, color: "#2E2430", margin: 0 }}>{e.text}</p>}
        {e.schwerpunkte?.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {e.schwerpunkte.map((s) => <span key={s} style={{ padding: "6px 12px", borderRadius: 14, background: "#F9EAF4", color: "#6E3568", fontFamily: "system-ui, sans-serif", fontSize: 14.5 }}>{s}</span>)}
          </div>
        )}
        {e.buchungslink
          ? <a href={webUrl(e.buchungslink)} target="_blank" rel="noopener noreferrer" style={{ ...knopf, background: "linear-gradient(90deg,#8E4C85,#C2418F)", color: "#fff" }}>Kennenlernen buchen</a>
          : <button onClick={() => go("buchen")} style={{ ...knopf, border: "none", background: "linear-gradient(90deg,#8E4C85,#C2418F)", color: "#fff" }}>Kennenlernen buchen</button>}
        <button onClick={() => go("community")} style={{ ...knopf, border: "1.5px solid #EFDFEC", color: "#6E3568", background: "#F9EAF4" }}>In der Community</button>
        {e.website && <a href={webUrl(e.website)} target="_blank" rel="noopener noreferrer" style={{ ...knopf, border: "1.5px solid #EFDFEC", color: "#2E2430", background: "#FFFDFE" }}>Website</a>}
        {e.instagram && <a href={instaUrl(e.instagram)} target="_blank" rel="noopener noreferrer" style={{ ...knopf, border: "1.5px solid #EFDFEC", color: "#2E2430", background: "#FFFDFE" }}>Instagram</a>}
      </div>
    </div>
  );
}

/* Der Reiter „Expertinnen" in der unteren Leiste: oben die eigene Coachin
   (oder der Weg zu einer), darunter alle Expertinnen — nach Thema filterbar.
   `verbinden` ist das Code-Feld aus App.jsx, damit es hier nicht doppelt lebt. */
/* Coaching nach Themen — solange Coachinnen noch keine eigenen Angebote
   hinterlegt haben, gelten die Standardpreise aus PAKETE (App.jsx). */
const COACHING_THEMEN = [
  { t: "Beziehung", s: "Nähe, Konflikte, Grenzen — allein oder als Paar" },
  { t: "Selbstwert", s: "Dich selbst wieder ernst nehmen" },
  { t: "Achtsamkeit & Stress", s: "Zur Ruhe kommen, Kraft zurückgewinnen" },
  { t: "Trauer & Abschied", s: "Begleitung durch schwere Zeiten" },
  { t: "Neuanfang", s: "Trennung, Job, neuer Lebensabschnitt" },
  { t: "Tarot & Intuition", s: "Die Karten als Spiegel" },
];
const euroAus = (cent) => (cent / 100).toLocaleString("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + " €";

export function ExpertinnenSeite({ C, go, bindung, openExpertin, verbinden, teil = "liste", pakete = [], ohneKopf = false }) {
  const nurCoach = teil === "coach";   // „Meine Coachin“: nur die eigene Coachin bzw. das Code-Feld
  const [angebote, setAngebote] = useState([]);
  useEffect(() => { if (!nurCoach) ladeAlleAngebote().then(setAngebote); }, [nurCoach]);
  const standard = pakete.filter((p) => p.preis && p.preis !== "0 €" && p.preis !== "auf Anfrage");
  const themenListe = [...COACHING_THEMEN];
  angebote.forEach((a) => { if (a.thema && !themenListe.some((x) => x.t === a.thema)) themenListe.push({ t: a.thema, s: "" }); });
  const liste = useExpertinnen();
  const [filter, setFilter] = useState("Alle");
  const themen = ["Alle", ...Array.from(new Set(liste.flatMap((e) => e.schwerpunkte?.length ? e.schwerpunkte : [e.schwerpunkt]).filter(Boolean)))];
  const gezeigt = filter === "Alle" ? liste : liste.filter((e) => (e.schwerpunkte?.length ? e.schwerpunkte : [e.schwerpunkt]).includes(filter));
  const sans = "system-ui, sans-serif";
  const knopf = (voll) => ({
    flex: 1, minHeight: 46, borderRadius: 23, cursor: "pointer", fontFamily: sans, fontSize: 15, fontWeight: 600,
    border: voll ? "none" : `1.5px solid ${C.line}`,
    background: voll ? `linear-gradient(90deg, ${C.plum}, ${C.rose})` : C.card,
    color: voll ? "#fff" : C.plum,
  });
  const coachName = bindung?.coach_name || "Deine Coachin";

  return (
    <div style={{ padding: ohneKopf ? "18px 20px 30px" : "24px 20px 30px" }}>
      {!ohneKopf && <h1 style={{ fontFamily: "Georgia, serif", fontWeight: 400, fontSize: 30, color: C.espresso, margin: "0 0 4px" }}>{nurCoach ? "Meine Coachin" : "Expertinnen finden"}</h1>}
      <p style={{ fontFamily: sans, fontSize: 15.5, color: C.ink, margin: "0 0 20px", lineHeight: 1.5 }}>
        {nurCoach ? (bindung?.coach_id ? "Dein direkter Draht: Nachricht, Termin und alles, was sie für dich hinterlegt hat." : "Verbinde dich mit deiner Coachin, um ihr zu schreiben und Termine zu buchen.") : "Frauen, die dich begleiten — mit Gesprächen, Kursen und Ritualen."}
      </p>

      {/* Meine Coachin */}
      {nurCoach && <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: 18, marginBottom: 26 }}>
        {bindung?.coach_id ? (
          <>
            <div style={{ fontFamily: sans, fontSize: 13, color: C.ink, marginBottom: 2 }}>Meine Coachin</div>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 23, color: C.espresso, marginBottom: 14 }}>{coachName}</div>
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <button onClick={() => go("coach")} style={knopf(true)}>Nachricht</button>
              <button onClick={() => go("buchen")} style={knopf(false)}>Termin buchen</button>
            </div>
            <button onClick={() => go("coaching")} style={{ ...knopf(false), width: "100%", flex: "none" }}>Deine Begleitung & Angebote</button>
          </>
        ) : (
          <>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 21, color: C.espresso, marginBottom: 4 }}>Noch keine Coachin verbunden</div>
            <p style={{ fontFamily: sans, fontSize: 14.5, color: C.ink, margin: "0 0 12px", lineHeight: 1.5 }}>
              Hast du einen Einladungscode von deiner Coachin? Gib ihn hier ein. Eine Coachin suchst du unter „Expertinnen finden“.
            </p>
            {verbinden}
          </>
        )}
      </div>}
      {nurCoach && <div style={{ height: 1 }} />}

      {/* Filter nach Thema */}
      {!nurCoach && themen.length > 2 && (
        <div style={{ display: "flex", gap: 8, overflowX: "auto", margin: "0 -20px 16px", padding: "0 20px 4px", scrollbarWidth: "none" }}>
          {themen.map((t) => {
            const an = t === filter;
            return (
              <button key={t} onClick={() => setFilter(t)} style={{
                flex: "none", minHeight: 38, padding: "0 15px", borderRadius: 19, cursor: "pointer",
                fontFamily: sans, fontSize: 14.5, fontWeight: an ? 700 : 500,
                border: an ? "none" : `1.5px solid ${C.line}`,
                background: an ? C.plum : C.card, color: an ? "#fff" : C.espresso,
              }}>{t}</button>
            );
          })}
        </div>
      )}

      {/* Alle Expertinnen — die eine Liste */}
      {!nurCoach && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {gezeigt.map((e) => (
          <button key={e.id} onClick={() => openExpertin?.(e)} style={{
            padding: 0, border: `1px solid ${C.line}`, borderRadius: 20, overflow: "hidden",
            background: C.card, cursor: "pointer", textAlign: "left",
          }}>
            <div style={{ height: 150, background: "#2A1730" }}>
              {e.bild && <img src={e.bild} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
            </div>
            <div style={{ padding: "10px 12px 13px" }}>
              <div style={{ fontFamily: "Georgia, serif", fontSize: 18, color: C.espresso }}>{e.name}</div>
              <div style={{ fontFamily: sans, fontSize: 13, color: C.plum, marginTop: 2 }}>{e.schwerpunkt}</div>
            </div>
          </button>
        ))}
      </div>}

      {/* Coaching nach Themen, mit Preisen */}
      {!nurCoach && (
        <div style={{ marginTop: 30 }}>
          <h2 style={{ fontFamily: "Georgia, serif", fontWeight: 400, fontSize: 23, color: C.espresso, margin: "0 0 4px" }}>Coaching nach Themen</h2>
          <p style={{ fontFamily: sans, fontSize: 14.5, color: C.ink, margin: "0 0 14px", lineHeight: 1.5 }}>Das erste Kennenlernen (20 Min.) ist kostenlos.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {themenListe.map((th) => {
              const eigene = angebote.filter((a) => a.thema === th.t && a.preis_cent != null);
              const preise = eigene.length
                ? eigene.map((a) => `${a.titel}${a.einheiten ? ` (${a.einheiten})` : ""} · ${euroAus(a.preis_cent)}`)
                : standard.map((p) => `${p.t} (${p.dauer}) · ${p.preis}`);
              return (
                <div key={th.t} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: "14px 16px" }}>
                  <div style={{ fontFamily: "Georgia, serif", fontSize: 19, color: C.espresso }}>{th.t}</div>
                  {th.s && <div style={{ fontFamily: sans, fontSize: 14, color: C.ink, margin: "2px 0 8px" }}>{th.s}</div>}
                  {preise.map((z) => <div key={z} style={{ fontFamily: sans, fontSize: 14.5, color: C.plum, lineHeight: 1.6 }}>{z}</div>)}
                  <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                    <button onClick={() => go("buchen")} style={knopf(true)}>Kennenlernen</button>
                    <button onClick={() => go("pakete")} style={knopf(false)}>Pakete</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!nurCoach && <p style={{ fontFamily: sans, fontSize: 14, color: C.ink, textAlign: "center", margin: "22px 0 0", lineHeight: 1.5 }}>
        Du bist selbst Coachin oder Expertin? <button onClick={() => go("team")} style={{ border: "none", background: "none", color: C.plum, fontWeight: 700, fontSize: 14, cursor: "pointer", padding: 0 }}>Schreib uns</button>
      </p>}
    </div>
  );
}

/* Der Reiter „Coaching“: zwei Ansichten — „Expertinnen finden“ (die eine
   Liste, mit Themen und Preisen) und „Meine Coachin“ (eigene Coachin, wenn
   sie verbunden ist; sonst das Feld für den Einladungscode). */
export function CoachingSeite(props) {
  const { C } = props;
  const [ansicht, setAnsicht] = useState("finden");
  const sans = "system-ui, sans-serif";
  const optionen = [["finden", "Expertinnen finden"], ["meine", "Meine Coachin"]];
  return (
    <div>
      <div style={{ padding: "16px 20px 0" }}>
        <div role="tablist" aria-label="Coaching" style={{ display: "flex", gap: 4, padding: 4, borderRadius: 26, background: C.card, border: `1px solid ${C.line}` }}>
          {optionen.map(([k, t]) => {
            const an = ansicht === k;
            return (
              <button key={k} role="tab" aria-selected={an} data-testid={`coaching-${k}`} onClick={() => setAnsicht(k)} style={{
                flex: 1, minHeight: 44, borderRadius: 22, border: "none", cursor: "pointer",
                fontFamily: sans, fontSize: 15, fontWeight: an ? 700 : 500,
                background: an ? `linear-gradient(90deg, ${C.plum}, ${C.rose})` : "transparent",
                color: an ? "#fff" : C.espresso,
              }}>{t}</button>
            );
          })}
        </div>
      </div>
      {ansicht === "finden"
        ? <ExpertinnenSeite {...props} teil="liste" ohneKopf />
        : <ExpertinnenSeite {...props} teil="coach" ohneKopf />}
    </div>
  );
}
