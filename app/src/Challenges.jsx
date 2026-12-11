// Challenges.jsx — smile2go
// Seite „Challenges“: wer hat welche Challenge eröffnet, worum geht es,
// wie viele Lichtpunkte gibt es, was ist die Belohnung — und ein Knopf zum Mitmachen.
// Die Liste selbst steht in challenges.js.
import { useState } from "react";
import { CHALLENGES } from "./challenges";
import { Ikon } from "./Ikon";
import { FARBEN, aktivesThema } from "./themen";
import { AngebotsBild, Plakette, TageSpur, tageAus } from "./ChallengeBild";

// Eigene Töne der Seite; in der dunklen Darstellung kommen sie aus dem Thema.
const F_HELL = { pflaume: "#3A1F3D", tinte: "#5B4A5E", gold: "#B0852F", linie: "#EBD9E4", rosa: "#C05A72", karte: "#FFFDFE", zart: "#FBEFF7", zart2: "#F4DDEC" };
const F = new Proxy({}, {
  get: (_, k) => (aktivesThema().art === "dunkel"
    ? { pflaume: FARBEN.espresso, tinte: FARBEN.ink, gold: FARBEN.goldSoft, linie: FARBEN.line, rosa: FARBEN.rose, karte: FARBEN.card, zart: FARBEN.goldPale, zart2: FARBEN.roseSoft }
    : F_HELL)[k],
});
// Dieselben Töne in der Form, die Plakette und TageSpur erwarten.
const PLAKETTE = new Proxy({}, { get: (_, k) => ({ goldPale: F.zart, espresso: F.pflaume, gold: F.gold, plum: F.rosa, line: F.linie })[k] });
// Lokales Datum (nicht UTC), wie zeitweise.js und der Countdown in der Community.
const heuteISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const datum = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "long" });

function Zeile({ ikon, label, wert }) {
  if (!wert) return null;
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "7px 0" }}>
      <span style={{ color: F.gold, marginTop: 2, display: "inline-flex" }}><Ikon n={ikon} size={16} /></span>
      <span style={{ fontFamily: "system-ui, sans-serif", fontSize: 15.5, lineHeight: 1.5, color: F.tinte }}>
        <strong style={{ color: F.pflaume }}>{label}:</strong> {wert}
      </span>
    </div>
  );
}

function Karte({ c, offen, umschalten, go, dabei, setDabei, fertig = 0, wann = "", gesperrt = false }) {
  const istDabei = (dabei || []).includes(c.id);
  const mitmachen = () => {
    // Merken, damit die Challenge auf „Heute" unter „Deine Challenge" steht.
    if (!istDabei) setDabei?.([...(dabei || []), c.id]);
    if (c.link?.url) window.open(c.link.url, "_blank", "noopener");
    else if (c.link?.nav) go(c.link.nav);
  };
  const zeitraum = c.start && c.ende ? `${datum(c.start)} – ${datum(c.ende)}` : c.ende ? `bis ${datum(c.ende)}` : c.start ? `ab ${datum(c.start)}` : "";
  return (
    <div style={{ background: F.karte, border: `1px solid ${F.linie}`, borderRadius: 22, marginBottom: 18, overflow: "hidden", boxShadow: "0 16px 30px -22px rgba(60,16,50,.5)" }}>
      {/* 11.12.2026 (Wunsch ilho): visueller — Bild oben, Angaben als Plaketten, Tage als Punkte */}
      <button onClick={umschalten} aria-expanded={offen} style={{ all: "unset", cursor: "pointer", display: "block", width: "100%" }}>
        <AngebotsBild bild={c.bild} ikon={c.ikon || "pokal"} etikett={c.thema || "Challenge"} stand={wann} titel={c.titel} hoehe={184} rund="0" />
        <span style={{ display: "block", padding: "14px 18px 4px" }}>
          <span style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <Plakette C={PLAKETTE} ikon="uhr">{c.dauer}</Plakette>
            <Plakette C={PLAKETTE} ikon="funke">{(c.punkte || "").split("·").pop().trim()}</Plakette>
            <Plakette C={PLAKETTE} ikon="person">{c.von}</Plakette>
          </span>
          {tageAus(c.dauer) > 0 && (
            <span style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 14 }}>
              <TageSpur C={PLAKETTE} anzahl={tageAus(c.dauer)} erledigt={fertig} />
              <span style={{ fontFamily: "system-ui, sans-serif", fontSize: 13, fontWeight: 600, color: F.pflaume, whiteSpace: "nowrap" }}>
                {fertig >= tageAus(c.dauer) ? "Geschafft" : fertig ? `Tag ${fertig} von ${tageAus(c.dauer)}` : "Noch nicht begonnen"}
              </span>
            </span>
          )}
          <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 48, fontFamily: "system-ui, sans-serif", fontSize: 15, fontWeight: 600, color: F.pflaume }}>
            {offen ? "Weniger anzeigen" : "So funktioniert sie"}
            <span style={{ fontSize: 20, color: F.tinte, transform: offen ? "rotate(90deg)" : "none", transition: "transform .2s" }}>›</span>
          </span>
        </span>
      </button>

      {offen && (
        <div style={{ margin: "0 18px 18px", borderTop: `1px solid ${F.linie}`, paddingTop: 10 }}>
          <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 16, lineHeight: 1.55, color: F.pflaume, margin: "4px 0 8px" }}>{c.beschreibung}</p>
          {c.ablauf?.length > 0 && (
            <ul style={{ margin: "0 0 6px 20px", padding: 0, fontFamily: "system-ui, sans-serif", fontSize: 15, lineHeight: 1.6, color: F.tinte }}>
              {c.ablauf.map((s) => <li key={s}>{s}</li>)}
            </ul>
          )}
          <Zeile ikon="person" label="Eröffnet von" wert={c.von} />
          <Zeile ikon="kompass" label="Thema" wert={c.thema} />
          <Zeile ikon="uhr" label="Dauer" wert={c.dauer} />
          <Zeile ikon="kalender" label="Zeitraum" wert={zeitraum} />
          <Zeile ikon="funke" label="Punkte" wert={c.punkte} />
          <Zeile ikon="geschenk" label="Belohnung" wert={c.belohnung} />
          <Zeile ikon="weg" label="Link" wert={c.link?.url ? c.link.url.replace(/^https?:\/\//, "") : ""} />
          {gesperrt && (
            <p style={{ margin: "12px 0 0", padding: "12px 14px", borderRadius: 14, background: F.zart, fontFamily: "system-ui, sans-serif", fontSize: 15, lineHeight: 1.5, color: F.pflaume }}>
              Öffnet sich am {datum(c.start)} von selbst — dann kannst du mitmachen.
            </p>
          )}
          {!gesperrt && (c.link?.url || c.link?.nav) && (
            <button onClick={mitmachen} style={{ marginTop: 12, width: "100%", border: 0, borderRadius: 16, padding: "14px 18px", cursor: "pointer", background: `linear-gradient(135deg, #C1913C, ${F.rosa})`, color: "#fff", fontFamily: "system-ui, sans-serif", fontSize: 16.5, fontWeight: 600 }}>
              {istDabei ? "Weitermachen" : "Mitmachen"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Neu = in den letzten 7 Tagen gestartet. Statt Druck eine ruhige Nachricht.
const istNeu = (c, heute) => {
  if (!c.start || c.start > heute) return false;
  return (new Date(heute) - new Date(c.start)) / 86400000 <= 7;
};
// Startet später = öffnet sich von selbst an ihrem Tag.
const kommtNoch = (c, heute) => c.start && c.start > heute;

export default function Challenges({ go, dabei = [], setDabei, stand = {} }) {
  const [offen, setOffen] = useState(CHALLENGES.length === 1 ? CHALLENGES[0].id : null);
  const heute = heuteISO();
  const laufend = CHALLENGES.filter((c) => (!c.ende || c.ende >= heute) && !kommtNoch(c, heute));
  const bald = CHALLENGES.filter((c) => kommtNoch(c, heute));
  const beendet = CHALLENGES.filter((c) => c.ende && c.ende < heute);
  const neu = laufend.filter((c) => istNeu(c, heute));
  const themen = [...new Set(laufend.map((c) => c.thema || "Weitere"))];
  const liste = (arr) => arr.map((c) => (
    <Karte key={c.id} c={c} go={go} fertig={stand[c.id] || 0} gesperrt={kommtNoch(c, heute)}
      wann={kommtNoch(c, heute) ? `Startet am ${datum(c.start)}` : c.ende && c.ende < heute ? "Beendet" : "Läuft gerade"} dabei={dabei} setDabei={setDabei} offen={offen === c.id} umschalten={() => setOffen(offen === c.id ? null : c.id)} />
  ));
  const ueberschrift = { fontFamily: "Georgia, serif", fontSize: 19, color: F.pflaume, margin: "22px 0 12px" };
  return (
    <div style={{ padding: "18px 20px 28px" }}>
      <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 16, lineHeight: 1.55, color: F.tinte, margin: "0 0 14px" }}>
        Challenges von unseren Coachinnen, Expertinnen und dem smile2go-Team — nach Themen sortiert. Mach mit, wann es für dich passt.
      </p>
      {(neu.length > 0 || bald.length > 0) && (
        <div style={{ background: F.zart, border: `1px solid ${F.linie}`, borderRadius: 16, padding: "11px 14px", marginBottom: 6, fontFamily: "system-ui, sans-serif", fontSize: 15, lineHeight: 1.55, color: F.tinte }}>
          <strong style={{ color: F.pflaume }}>Neuigkeiten</strong>
          {neu.map((c) => <div key={c.id}>Neu dabei: {c.titel} · {c.thema}</div>)}
          {bald.map((c) => <div key={c.id}>Ab {datum(c.start)}: {c.titel} · {c.thema}</div>)}
        </div>
      )}
      {laufend.length ? themen.map((t) => (
        <div key={t}>
          <div style={ueberschrift}>{t}</div>
          {liste(laufend.filter((c) => (c.thema || "Weitere") === t))}
        </div>
      )) : bald.length === 0 && (
        <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 16, color: F.tinte }}>Gerade läuft keine Challenge. Schau bald wieder vorbei.</p>
      )}
      {bald.length > 0 && (
        <>
          <div style={ueberschrift}>Startet bald</div>
          {liste(bald)}
        </>
      )}
      {beendet.length > 0 && (
        <>
          <div style={ueberschrift}>Beendet</div>
          {liste(beendet)}
        </>
      )}
    </div>
  );
}
