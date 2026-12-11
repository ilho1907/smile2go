import { useEffect, useRef, useState } from "react";
import { FARBEN } from "./themen";
import { ENTDECKEN_BILDER } from "./media";
import { zeitweiseAn } from "./zeitweise";

/* Entdecken — drei Karten nebeneinander, die mittlere gross, links und rechts
   schauen die Nachbarn hervor. Wischen wechselt, Antippen oeffnet den Bereich.
   Vorbild: Dribbble „Track your Meditation" — Aufbau uebernommen, Farben und
   Sprache sind smile2go. */

const KARTEN = [
  { key: "tarot", art: "Tarot", titel: "Tarot mit Ivonne", unter: "Die Karten als Spiegel", dauer: "Expertin", bild: "tarot" },
  { key: "meditation", art: "Meditation", titel: "Komm zur Ruhe", unter: "Atem & geführte Meditation", dauer: "10 Min", bild: "meditation" },
  { key: "achtsamkeit", art: "Meditation", titel: "Achtsamkeits-Reise", unter: "Fünf Sinne, sechs Stationen", dauer: "12 Min", bild: "achtsamkeit" },
  { key: "r-kerze", art: "Rituale", titel: "Kerze & Räuchern", unter: "Ein Zeichen an dich selbst", dauer: "5 Min", bild: "kerze", journal: true },
  { key: "r-natur", art: "Rituale", titel: "Zeit in der Natur", unter: "Zwanzig Minuten ohne Ziel", dauer: "20 Min", bild: "natur", journal: true },
  { key: "r-wasser", art: "Rituale", titel: "Körper & Wasser", unter: "Deinem Körper antworten", dauer: "5 Min", bild: "wasser", journal: true },
  { key: "mondrituale", art: "Rituale", titel: "Mondritual", unter: "Für Neumond und Vollmond", dauer: "15 Min", bild: "mond" },
  { key: "qigong", art: "Bewegung", titel: "Qigong am Morgen", unter: "Sanft in den Körper kommen", dauer: "8 Min", bild: "qigong" },
  { key: "media", art: "Klang", titel: "Klangräume", unter: "Musik zum Loslassen", dauer: "20 Min", bild: "klang" },
  { key: "loslassen", art: "Rituale", titel: "Loslassen", unter: "Was darf heute gehen?", dauer: "7 Min", bild: "loslassen" },
];

const FILTER = ["Alle", "Meditation", "Rituale", "Tarot", "Bewegung", "Klang"];

const MAGENTA = "#C2418F";
const PFLAUME = "#2A1730";

export default function Entdecken({ go, setJournalSec }) {
  // Die Wochen-Rituale wohnen im Tagebuch unter „Rituale".
  const oeffnen = (k) => {
    if (k.journal) { go("tagebuch"); setJournalSec?.("rituale"); return; }
    go(k.key);
  };
  // Tarot mit Ivonne nur, wenn zeitweise geoeffnet (zeitweise.js, Wunsch ilho)
  return <Karussell titel="Entdecken" karten={KARTEN.filter((k) => k.key !== "tarot" || zeitweiseAn("tarot")).map((k) => ({ ...k, bild: ENTDECKEN_BILDER[k.bild] }))} filter={FILTER} onOeffnen={oeffnen} />;
}

/* Wiederverwendbar: auch die Themen unter „Mehr" laufen darueber.
   karten: [{ key, titel, unter, art?, dauer?, bild }] · filter: optional */
export function Karussell({ titel, unter, karten, filter: FILTER, onOeffnen, stil, nurBild = false }) {
  const KARTEN = karten;
  const [filter, setFilter] = useState("Alle");
  const [aktiv, setAktiv] = useState(0);
  const leiste = useRef(null);

  const liste = !FILTER || filter === "Alle" ? KARTEN : KARTEN.filter((k) => k.art === filter);

  // Beim Filterwechsel zurueck an den Anfang.
  useEffect(() => {
    setAktiv(0);
    if (leiste.current) leiste.current.scrollTo({ left: 0 });
  }, [filter]);

  const beimWischen = () => {
    const el = leiste.current;
    if (!el) return;
    const mitte = el.scrollLeft + el.clientWidth / 2;
    let beste = 0, abstand = Infinity;
    Array.from(el.children).forEach((kind, i) => {
      const d = Math.abs(kind.offsetLeft + kind.offsetWidth / 2 - mitte);
      if (d < abstand) { abstand = d; beste = i; }
    });
    if (beste !== aktiv) setAktiv(beste);
  };

  return (
    <div style={{ margin: "0 -20px 32px", ...stil }}>
      {titel && <div style={{ padding: "0 20px", marginBottom: unter ? 4 : 12, fontFamily: "Georgia, serif", fontSize: 23, letterSpacing: "-0.018em", color: FARBEN.espresso || "#2E2430" }}>{titel}</div>}
      {unter && <div style={{ padding: "0 20px", marginBottom: 12, fontFamily: "system-ui, sans-serif", fontSize: 15, color: FARBEN.ink || "#7A6B7A" }}>{unter}</div>}

      {FILTER && <div className="s2g-entdecken-chips" style={{ display: "flex", gap: 8, overflowX: "auto", padding: "0 20px 14px", scrollbarWidth: "none" }}>
        {FILTER.map((f) => {
          const an = f === filter;
          return (
            <button key={f} onClick={() => setFilter(f)} style={{
              flexShrink: 0, height: 40, padding: "0 18px", borderRadius: 999, cursor: "pointer",
              border: an ? "none" : "1px solid var(--s2g-linie, #EFDFEC)",
              background: an ? "var(--s2g-akzent, " + MAGENTA + ")" : "var(--s2g-card, #FFFDFE)",
              color: an ? "var(--s2g-auf-akzent, #fff)" : "var(--s2g-text, #2E2430)",
              fontFamily: "system-ui, sans-serif", fontSize: 15.5, fontWeight: 600,
              boxShadow: an ? "0 6px 16px rgba(194,65,143,.32)" : "none",
            }}>{f}</button>
          );
        })}
      </div>}

      <div
        ref={leiste}
        onScroll={beimWischen}
        className="s2g-entdecken-leiste"
        style={{ display: "flex", gap: 12, overflowX: "auto", scrollSnapType: "x mandatory", padding: "10px calc(50% - 118px) 18px", scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}
      >
        {liste.map((k, i) => {
          const istAktiv = i === aktiv;
          return (
            <button
              key={k.key}
              onClick={() => (istAktiv ? onOeffnen(k) : leiste.current?.children[i]?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }))}
              aria-label={nurBild ? k.titel : `${k.titel} öffnen`}
              style={{
                flex: "0 0 236px", width: 236, minWidth: 236, height: nurBild ? 295 : 316, scrollSnapAlign: "center", position: "relative",
                border: 0, padding: 0, borderRadius: 28, overflow: "hidden", cursor: "pointer",
                background: PFLAUME, textAlign: "left",
                transform: istAktiv ? "scale(1)" : "scale(.88)",
                opacity: istAktiv ? 1 : .78,
                transition: "transform .35s cubic-bezier(.2,.8,.2,1), opacity .35s",
                boxShadow: istAktiv ? "0 18px 40px rgba(42,23,48,.38)" : "0 8px 20px rgba(42,23,48,.18)",
              }}
            >
              <img src={k.bild} alt={nurBild ? k.titel : ""} loading="lazy" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
              {!nurBild && <>
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(42,23,48,0) 45%, rgba(42,23,48,.82) 100%)" }} />
              {k.art && <span style={{ position: "absolute", top: 14, left: 14, padding: "6px 12px", borderRadius: 999, background: "rgba(255,255,255,.2)", border: "1px solid rgba(255,255,255,.35)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.45)", backdropFilter: "blur(14px) saturate(160%)", WebkitBackdropFilter: "blur(14px) saturate(160%)", color: "#fff", fontFamily: "system-ui, sans-serif", fontSize: 13, fontWeight: 600, letterSpacing: ".02em" }}>{k.art}</span>}
              <div style={{ position: "absolute", left: 16, right: 60, bottom: 16, color: "#fff" }}>
                <div style={{ fontFamily: "Georgia, serif", fontSize: 22, lineHeight: 1.15 }}>{k.titel}</div>
                <div style={{ fontFamily: "system-ui, sans-serif", fontSize: 14, opacity: .9, marginTop: 5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{k.unter}</div>
                {k.dauer && <div style={{ fontFamily: "system-ui, sans-serif", fontSize: 13, opacity: .75, marginTop: 2 }}>{k.dauer}</div>}
              </div>
              <span aria-hidden="true" style={{ position: "absolute", right: 14, bottom: 16, width: 40, height: 40, borderRadius: "50%", background: "rgba(255,255,255,.2)", border: "1px solid rgba(255,255,255,.35)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.45)", backdropFilter: "blur(14px) saturate(160%)", WebkitBackdropFilter: "blur(14px) saturate(160%)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17L17 7M9 7h8v8" /></svg>
              </span>
              </>}
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", justifyContent: "center", gap: 6 }}>
        {liste.map((k, i) => (
          <span key={k.key} style={{ width: i === aktiv ? 18 : 6, height: 6, borderRadius: 3, background: i === aktiv ? "var(--s2g-akzent, " + MAGENTA + ")" : "var(--s2g-linie, #E8D2E3)", transition: "width .3s" }} />
        ))}
      </div>
    </div>
  );
}
