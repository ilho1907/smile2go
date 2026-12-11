// HeuteVideos.jsx — smile2go
// „Für dich vorbereitet": die zuletzt hinzugekommenen Videos, seitlich zum Wischen.
//
// Die Liste steht in media.js (NEUE_VIDEOS). Hier wird nur sortiert: neueste
// zuerst, bei gleichem Datum der später eingetragene vorn. Ein neues Video
// braucht deshalb nur einen Eintrag mit Datum — es landet von selbst ganz vorn.
// Antippen oeffnet den Bildschirm, in dem das Video wohnt (`ziel`, siehe media.js).
import { NEUE_VIDEOS, NEUE_VIDEOS_ANZAHL, TAROT_MEDIEN } from "./media";
import { LinkReihe } from "./ExpertinProfil";

import { Herz } from "./Favoriten";
import { zeitweiseAn } from "./zeitweise";
const PFLAUME = "#2A1730";

const neuesteAus = (liste) => liste
  .map((v, i) => ({ v, i }))
  .sort((a, b) => b.v.datum.localeCompare(a.v.datum) || b.i - a.i)
  .slice(0, NEUE_VIDEOS_ANZAHL)
  .map(({ v }) => v);

// Tarot ist ausgeblendet (zeitweise.js) — dann auch das Tarot-Video nicht zeigen.
const neueste = neuesteAus(NEUE_VIDEOS.filter((v) => v.art !== "Tarot" || zeitweiseAn("tarot")));
// Profile der Expertinnen (Name → Daten). Neben ihrer Karte stehen Name und Links.
const EXPERTINNEN = { [TAROT_MEDIEN.expertin.name]: TAROT_MEDIEN.expertin };
// Videos, die Expertinnen beigesteuert haben (Feld `experte` in media.js).
const experten = neuesteAus(NEUE_VIDEOS.filter((v) => v.experte));

export default function HeuteVideos({ onOeffnen, nur = "", prefs, setPrefs }) {
  const liste = nur === "experten" ? experten : neueste;
  if (!liste.length) return null;
  return (
    <div
      className="s2g-entdecken-leiste"
      style={{ display: "flex", gap: 12, overflowX: "auto", margin: "0 -20px 18px", padding: "2px 20px 8px", scrollSnapType: "x proximity", scrollPaddingLeft: 20, scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}
    >
      {liste.map((v) => {
        const ex = nur === "experten" ? EXPERTINNEN[v.experte] : null;
        const karte = (
        <button
          key={v.id}
          onClick={() => onOeffnen(v.ziel)}
          aria-label={`${v.titel} öffnen`}
          style={{
            flex: "0 0 142px", width: 142, minWidth: 142, height: 210, position: "relative", scrollSnapAlign: "start",
            border: 0, padding: 0, borderRadius: 22, overflow: "hidden", cursor: "pointer",
            background: PFLAUME, textAlign: "left",
            boxShadow: "0 10px 24px rgba(42,23,48,.26)",
          }}
        >
          {v.vorschau ? (
            <video src={v.vorschau} poster={v.poster} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <img src={v.poster} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          )}
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(42,23,48,.12) 0%, rgba(42,23,48,0) 38%, rgba(42,23,48,.86) 100%)" }} />
          <span style={{ position: "absolute", top: 10, left: 10, padding: "4px 10px", borderRadius: 11, background: "rgba(255,255,255,.2)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", color: "#fff", fontFamily: "system-ui, sans-serif", fontSize: 12.5, letterSpacing: ".03em" }}>{v.art}</span>
          <span aria-hidden="true" style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -62%)", width: 42, height: 42, borderRadius: "50%", background: "rgba(255,255,255,.26)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff" style={{ marginLeft: 2 }}><path d="M8 5.5v13l11-6.5z" /></svg>
          </span>
          <div style={{ position: "absolute", left: 12, right: 12, bottom: 12, color: "#fff", fontFamily: "Georgia, serif", fontSize: 17, lineHeight: 1.15 }}>{v.titel}</div>
        </button>
        );
        const herz = <Herz hell prefs={prefs} setPrefs={setPrefs} eintrag={{ id: `video-${v.id}`, art: "Video", t: v.titel, ziel: v.ziel }} style={{ position: "absolute", top: 8, left: 98 }} />;
        if (!ex) return <div key={v.id} style={{ position: "relative", display: "flex", flex: "0 0 auto", scrollSnapAlign: "start" }}>{karte}{herz}</div>;
        return (
          <div key={v.id} style={{ display: "flex", gap: 14, flex: "0 0 auto", scrollSnapAlign: "start" }}>
            <div style={{ position: "relative", display: "flex", flex: "0 0 auto" }}>{karte}{herz}</div>
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 6, width: 150, paddingBottom: 4 }}>
              <button type="button" onClick={() => onOeffnen(v.ziel)} style={{ background: "none", border: 0, padding: 0, textAlign: "left", cursor: "pointer" }}>
                <div style={{ width: 54, height: 54, borderRadius: "50%", overflow: "hidden", background: "linear-gradient(135deg, #E8A8D4, #8E4C85)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, serif", fontSize: 24, marginBottom: 8 }}>
                  {ex.foto ? <img src={ex.foto} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : ex.name.slice(0, 1)}
                </div>
                <div style={{ fontFamily: "Georgia, serif", fontSize: 21, color: PFLAUME, lineHeight: 1.1 }}>{ex.anzeigename || ex.name}</div>
                <div style={{ fontFamily: "system-ui, sans-serif", fontSize: 13, color: "#8E4C85", marginTop: 2 }}>{ex.kurz || (ex.tags || [ex.rolle]).slice(0, 2).join(" · ")}</div>
              </button>
              <div style={{ width: 86, marginTop: 6 }}>
                <LinkReihe links={ex.links || []} farbe="#6E3568" grund="#F1E4EE" size={38} onFolgt={() => onOeffnen(v.ziel)} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
