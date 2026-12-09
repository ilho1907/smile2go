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
      /* Nur echte Expertinnen mit ausgefülltem Profil zeigen — das
         Plattform-Konto („smile2go Coaching“) und leere Profile nicht. */
      const echt = db.filter((c) =>
        !/smile2go/i.test(c.name || "") &&
        ((c.kurzprofil || "").trim() || (c.schwerpunkte || []).length)
      );
      if (!echt.length) return;
      const aus = echt.map((c) => ({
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
];
const euroAus = (cent) => (cent / 100).toLocaleString("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + " €";

export function ExpertinnenSeite({ C, go, bindung, openExpertin, verbinden, teil = "liste", pakete = [] }) {
  const nurCoach = teil === "coach";
  const [angebote, setAngebote] = useState([]);
  useEffect(() => { if (nurCoach) ladeAlleAngebote().then(setAngebote); }, [nurCoach]);
  const standard = pakete.filter((p) => p.preis && p.preis !== "0 €" && p.preis !== "auf Anfrage");
  const themenListe = [...COACHING_THEMEN];
  angebote.forEach((a) => { if (a.thema && !themenListe.some((x) => x.t === a.thema)) themenListe.push({ t: a.thema, s: "" }); });
  // 09.12.2026 (Wunsch ilho): Ivonne nicht mehr im Coaching-Reiter — sie steht jetzt in der Community.
  const liste = useExpertinnen().filter((e) => !(nurCoach && e.id === "ivonne"));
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
    <div style={{ padding: "24px 20px 30px" }}>
      <h1 style={{ fontFamily: "Georgia, serif", fontWeight: 400, fontSize: 30, color: C.espresso, margin: "0 0 4px" }}>{nurCoach ? "Meine Coachin" : "Coachinnen & Expertinnen"}</h1>
      <p style={{ fontFamily: sans, fontSize: 15.5, color: C.ink, margin: "0 0 20px", lineHeight: 1.5 }}>
        {nurCoach ? "Dein direkter Draht: Nachricht, Termin und alles, was sie für dich hinterlegt hat." : "Frauen, die dich begleiten — mit Gesprächen, Kursen und Ritualen."}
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
            <div style={{ fontFamily: "Georgia, serif", fontSize: 21, color: C.espresso, marginBottom: 4 }}>Coachin finden</div>
            <p style={{ fontFamily: sans, fontSize: 14.5, color: C.ink, margin: "0 0 12px", lineHeight: 1.5 }}>
              Such dir unten eine Expertin aus — oder gib den Code deiner Coachin ein.
            </p>
            {verbinden}
          </>
        )}
      </div>}
      {nurCoach && <h2 style={{ fontFamily: "Georgia, serif", fontWeight: 400, fontSize: 23, color: C.espresso, margin: "0 0 12px" }}>Coachinnen & Expertinnen</h2>}

      {/* Filter nach Thema */}
      {themen.length > 2 && (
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

      {/* Alle Expertinnen */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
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
      </div>

      {/* Coaching nach Themen, mit Preisen */}
      {nurCoach && (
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

      <p style={{ fontFamily: sans, fontSize: 14, color: C.ink, textAlign: "center", margin: "22px 0 0", lineHeight: 1.5 }}>
        Du bist selbst Coachin oder Expertin? <button onClick={() => go("team")} style={{ border: "none", background: "none", color: C.plum, fontWeight: 700, fontSize: 14, cursor: "pointer", padding: 0 }}>Schreib uns</button>
      </p>
    </div>
  );
}

/* „Deine Coachin“ auf „Heute“ (Wunsch ilho, 04.12.2026). Kernidee der Plattform:
   Die Frau, die nach dem Erstgespräch „noch nicht“ gesagt hat, sieht ihre
   Coachin hier jeden Tag — ohne Preis, ohne Verkauf, nur Kontakt und Vertrauen.
   Mit Bindung: ihre Coachin (Nachricht, Angebote). Ohne Bindung: die
   „Expertin der Woche“ — wechselt jede Kalenderwoche. */
/* Was die Coachinnen anbieten — Kurse, Pakete, Retreats aus der Datenbank.
   Solange noch nichts eingetragen ist: Coaching nach Themen, mit dem
   kostenlosen Kennenlernen. */
const ANGEBOT_ART = { kurs: "Kurs", paket: "Paket", retreat: "Retreat", shop: "Shop" };

function CoachinnenAngebote({ C, go, openExpertin }) {
  const [angebote, setAngebote] = useState(null);
  const frauen = useExpertinnen();
  useEffect(() => { ladeAlleAngebote().then((d) => setAngebote(d || [])); }, []);
  if (angebote === null) return null;
  const sans = "system-ui, sans-serif";
  const karte = { flex: "0 0 auto", width: 206, padding: "14px 15px", borderRadius: 18, border: `1px solid ${C.line}`, background: C.card, textAlign: "left", cursor: "pointer" };
  const etikett = { display: "block", fontFamily: sans, fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: C.plum, marginBottom: 6 };
  const titel = { display: "block", fontFamily: "Georgia, serif", fontSize: 17.5, color: C.espresso, lineHeight: 1.28 };
  const unter = { display: "block", fontFamily: sans, fontSize: 14, color: C.ink, lineHeight: 1.45, marginTop: 5 };
  return (
    <div style={{ margin: "4px 0 24px" }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 10 }}>
        <span style={{ fontFamily: sans, fontSize: 12.5, fontWeight: 700, letterSpacing: 1.6, textTransform: "uppercase", color: C.gold }}>Coachinnen & Expertinnen</span>
        <button onClick={() => go("expertinnen")} style={{ border: "none", background: "none", padding: 0, cursor: "pointer", fontFamily: sans, fontSize: 14.5, fontWeight: 600, color: C.plum }}>Alle ›</button>
      </div>
      <div style={{ display: "flex", gap: 12, overflowX: "auto", margin: "0 -20px", padding: "2px 20px 6px", scrollbarWidth: "none" }}>
        {/* 07.12.2026 (Wunsch ilho): Coachinnen und Expertinnen in EINER Reihe
            unter einer Überschrift — erst die Frauen, dann ihre Angebote. */}
        {frauen.map((e) => (
          <button key={"f" + e.id} onClick={() => openExpertin?.(e)} style={{ ...karte, width: 150, padding: 0, overflow: "hidden" }}>
            <span style={{ display: "block", height: 128, background: "#2A1730" }}>
              {e.bild && <img src={e.bild} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />}
            </span>
            <span style={{ display: "block", padding: "9px 12px 12px" }}>
              <span style={{ ...titel, fontSize: 16.5 }}>{e.name}</span>
              <span style={{ ...unter, fontSize: 13, color: C.plum, marginTop: 2 }}>{e.schwerpunkt}</span>
            </span>
          </button>
        ))}
        {/* Ivonnes Tarot steht immer vorn — ihr Angebot gibt es schon (Wunsch ilho, 06.12.2026). */}
        <button onClick={() => go("tarot")} style={{ ...karte, background: C.goldPale }}>
          <span style={etikett}>Tarot · Ivonne</span>
          <span style={titel}>Tarot mit Ivonne</span>
          <span style={unter}>Legungen, Karte des Tages und Ivonnes Musik</span>
          <span style={{ ...unter, fontWeight: 600, color: C.plum }}>Jetzt ansehen ›</span>
        </button>
        {angebote.length > 0 ? angebote.slice(0, 10).map((a) => (
          <button key={a.id} onClick={() => go(a.typ === "shop" ? "shop" : a.typ === "paket" ? "pakete" : "kurse")} style={karte}>
            <span style={etikett}>{ANGEBOT_ART[a.typ] || "Angebot"}{a.thema ? ` · ${a.thema}` : ""}</span>
            <span style={titel}>{a.titel}</span>
            {a.untertitel && <span style={unter}>{a.untertitel}</span>}
            <span style={{ ...unter, fontWeight: 600, color: C.plum }}>{a.preis_cent ? euroAus(a.preis_cent) : "Kostenlos"}{a.einheiten ? ` · ${a.einheiten}` : ""}</span>
          </button>
        )) : COACHING_THEMEN.map((th) => (
          <button key={th.t} onClick={() => go("meinecoachin")} style={karte}>
            <span style={etikett}>Coaching</span>
            <span style={titel}>{th.t}</span>
            <span style={unter}>{th.s}</span>
            <span style={{ ...unter, fontWeight: 600, color: C.plum }}>Kennenlernen kostenlos</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function DeineCoachinKarte({ C, bindung, go, openExpertin }) {
  const verbunden = !!bindung?.coach_id;
  // Ohne eigene Coachin: nicht mehr „Expertin der Woche“ (Wunsch ilho,
  // 06.12.2026) — die Coachinnen haben ihre eigene Seite. Hier zählt, was
  // sie anbieten.
  if (!verbunden) return <CoachinnenAngebote C={C} go={go} openExpertin={openExpertin} />;
  const ex = null;
  const bildFehlt = true;
  const setBildFehlt = () => {};

  const name = verbunden ? (bindung.coach_name || "Deine Coachin") : ex.name;
  const knopf = (haupt) => ({
    flex: 1, minHeight: 46, borderRadius: 23, cursor: "pointer",
    fontFamily: "system-ui, sans-serif", fontSize: 15, fontWeight: 600,
    border: haupt ? "none" : `1.5px solid ${C.line}`,
    background: haupt ? C.plum : "none", color: haupt ? "#fff" : C.plum,
  });

  return (
    <div style={{ margin: "4px 0 24px" }}>
      <div style={{ fontFamily: "system-ui, sans-serif", fontSize: 12.5, fontWeight: 700, letterSpacing: 1.6, textTransform: "uppercase", color: C.gold, marginBottom: 10 }}>
        {verbunden ? "Deine Coachin" : "Expertin der Woche"}
      </div>
      <div style={{ padding: 16, borderRadius: 22, background: C.card, border: `1px solid ${C.line}` }}>
        <button
          onClick={() => (verbunden ? go("meinecoachin") : openExpertin?.(ex))}
          style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", border: "none", background: "none", padding: 0, cursor: "pointer", textAlign: "left" }}
        >
          {verbunden || !ex.bild || bildFehlt ? (
            <span style={{ width: 58, height: 58, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: C.plum, color: "#fff", fontFamily: "Georgia, serif", fontSize: 24 }}>
              {name.charAt(0)}
            </span>
          ) : (
            <img src={ex.bild} alt="" onError={() => setBildFehlt(true)} style={{ width: 58, height: 58, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} />
          )}
          <span>
            <span style={{ display: "block", fontFamily: "Georgia, serif", fontSize: 21, color: C.espresso }}>{name}</span>
            <span style={{ display: "block", fontFamily: "system-ui, sans-serif", fontSize: 14, color: C.ink, marginTop: 2 }}>
              {verbunden ? "Sie ist für dich da — schreib ihr, wann immer du magst." : `${ex.schwerpunkt} · lerne sie in Ruhe kennen`}
            </span>
          </span>
        </button>
        <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
          {verbunden ? (
            <>
              <button onClick={() => go("coach")} style={knopf(true)}>Nachricht schreiben</button>
              <button onClick={() => go("kurse")} style={knopf(false)}>Für dich von ihr</button>
            </>
          ) : (
            <>
              <button onClick={() => openExpertin?.(ex)} style={knopf(true)}>Kennenlernen</button>
              <button onClick={() => go("meinecoachin")} style={knopf(false)}>Alle Coachinnen</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
