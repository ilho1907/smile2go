// Challenges.jsx — smile2go
// Seite „Challenges“: wer hat welche Challenge eröffnet, worum geht es,
// wie viele Lichtpunkte gibt es, was ist die Belohnung — und ein Knopf zum Mitmachen.
// Die Liste selbst steht in challenges.js.
import { useState } from "react";
import { CHALLENGES } from "./challenges";
import { Ikon } from "./Ikon";
import { FARBEN, aktivesThema } from "./themen";

// Eigene Töne der Seite; in der dunklen Darstellung kommen sie aus dem Thema.
const F_HELL = { pflaume: "#3A1F3D", tinte: "#5B4A5E", gold: "#B0852F", linie: "#EBD9E4", rosa: "#C05A72", karte: "#FFFDFE", zart: "#FBEFF7", zart2: "#F4DDEC" };
const F = new Proxy({}, {
  get: (_, k) => (aktivesThema().art === "dunkel"
    ? { pflaume: FARBEN.espresso, tinte: FARBEN.ink, gold: FARBEN.goldSoft, linie: FARBEN.line, rosa: FARBEN.rose, karte: FARBEN.card, zart: FARBEN.goldPale, zart2: FARBEN.roseSoft }
    : F_HELL)[k],
});
// Lokales Datum (nicht UTC), wie zeitweise.js und der Countdown in der Community.
const heuteISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const datum = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "long" });

function Zeile({ ikon, label, wert, doppelpunkt = true }) {
  if (!wert) return null;
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "7px 0" }}>
      <span style={{ color: F.gold, marginTop: 2, display: "inline-flex" }}><Ikon n={ikon} size={16} /></span>
      <span style={{ fontFamily: "system-ui, sans-serif", fontSize: 15.5, lineHeight: 1.5, color: F.tinte }}>
        <strong style={{ color: F.pflaume }}>{label}{doppelpunkt ? ":" : ""}</strong> {wert}
      </span>
    </div>
  );
}

function Karte({ c, offen, umschalten, go, dabei, setDabei }) {
  const istDabei = (dabei || []).includes(c.id);
  const mitmachen = () => {
    // Merken, damit die Challenge auf „Heute" unter „Deine Challenge" steht.
    if (!istDabei) setDabei?.([...(dabei || []), c.id]);
    if (c.link?.url) window.open(c.link.url, "_blank", "noopener");
    else if (c.link?.nav) go(c.link.nav);
  };
  const zeitraum = c.start && c.ende ? `${datum(c.start)} – ${datum(c.ende)}` : c.ende ? `bis ${datum(c.ende)}` : c.start ? `ab ${datum(c.start)}` : "";
  return (
    <div style={{ background: F.karte, border: `1px solid ${F.linie}`, borderRadius: 22, padding: 18, marginBottom: 14, boxShadow: "0 12px 26px -22px rgba(60,16,50,.45)" }}>
      <button onClick={umschalten} aria-expanded={offen} style={{ all: "unset", cursor: "pointer", display: "flex", gap: 14, alignItems: "center", width: "100%" }}>
        <span style={{ flex: "0 0 auto", width: 46, height: 46, borderRadius: 14, background: `linear-gradient(150deg, ${F.zart}, ${F.zart2})`, color: F.rosa, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><Ikon n="pokal" size={22} /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontFamily: "Georgia, serif", fontSize: 20, lineHeight: 1.2, color: F.pflaume }}>{c.titel}</span>
          <span style={{ display: "block", fontFamily: "system-ui, sans-serif", fontSize: 14, color: F.tinte, marginTop: 4 }}>von {c.von} · {c.thema}</span>
        </span>
        <span style={{ fontFamily: "system-ui, sans-serif", fontSize: 20, color: F.tinte, transform: offen ? "rotate(90deg)" : "none", transition: "transform .2s" }}>›</span>
      </button>

      {offen && (
        <div style={{ marginTop: 14, borderTop: `1px solid ${F.linie}`, paddingTop: 10 }}>
          <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 16, lineHeight: 1.55, color: F.pflaume, margin: "4px 0 8px" }}>{c.beschreibung}</p>
          {c.ablauf?.length > 0 && (
            <ul style={{ margin: "0 0 6px 20px", padding: 0, fontFamily: "system-ui, sans-serif", fontSize: 15, lineHeight: 1.6, color: F.tinte }}>
              {c.ablauf.map((s) => <li key={s}>{s}</li>)}
            </ul>
          )}
          <Zeile ikon="person" label="Eröffnet von" wert={c.eroeffnetVon || c.von} doppelpunkt={false} />
          <Zeile ikon="kompass" label="Thema" wert={c.thema} />
          <Zeile ikon="uhr" label="Dauer" wert={c.dauer} />
          <Zeile ikon="kalender" label="Zeitraum" wert={zeitraum} />
          <Zeile ikon="funke" label="Punkte" wert={c.punkte} />
          <Zeile ikon="geschenk" label="Belohnung" wert={c.belohnung} />
          <Zeile ikon="weg" label="Link" wert={c.link?.url ? c.link.url.replace(/^https?:\/\//, "") : ""} />
          {(c.link?.url || c.link?.nav) && (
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

export default function Challenges({ go, dabei = [], setDabei }) {
  const [offen, setOffen] = useState(CHALLENGES.length === 1 ? CHALLENGES[0].id : null);
  const heute = heuteISO();
  const laufend = CHALLENGES.filter((c) => (!c.ende || c.ende >= heute) && !kommtNoch(c, heute));
  const bald = CHALLENGES.filter((c) => kommtNoch(c, heute));
  const beendet = CHALLENGES.filter((c) => c.ende && c.ende < heute);
  const neu = laufend.filter((c) => istNeu(c, heute));
  const themen = [...new Set(laufend.map((c) => c.thema || "Weitere"))];
  const liste = (arr) => arr.map((c) => (
    <Karte key={c.id} c={c} go={go} dabei={dabei} setDabei={setDabei} offen={offen === c.id} umschalten={() => setOffen(offen === c.id ? null : c.id)} />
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
      )) : (
        <p style={{ fontFamily: "system-ui, sans-serif", fontSize: 16, color: F.tinte }}>Gerade läuft keine Challenge. Schau bald wieder vorbei.</p>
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
