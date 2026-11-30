// HeuteVideos.jsx — smile2go
// „Für dich vorbereitet": die zuletzt hinzugekommenen Videos, seitlich zum Wischen.
//
// Die Liste steht in media.js (NEUE_VIDEOS). Hier wird nur sortiert: neueste
// zuerst, bei gleichem Datum der später eingetragene vorn. Ein neues Video
// braucht deshalb nur einen Eintrag mit Datum — es landet von selbst ganz vorn.
// Antippen oeffnet den Bildschirm, in dem das Video wohnt (`ziel`, siehe media.js).
import { NEUE_VIDEOS, NEUE_VIDEOS_ANZAHL } from "./media";

const PFLAUME = "#2A1730";

const neuesteAus = (liste) => liste
  .map((v, i) => ({ v, i }))
  .sort((a, b) => b.v.datum.localeCompare(a.v.datum) || b.i - a.i)
  .slice(0, NEUE_VIDEOS_ANZAHL)
  .map(({ v }) => v);

const neueste = neuesteAus(NEUE_VIDEOS);
// Videos, die Expertinnen beigesteuert haben (Feld `experte` in media.js).
const experten = neuesteAus(NEUE_VIDEOS.filter((v) => v.experte));

export default function HeuteVideos({ onOeffnen, nur = "" }) {
  const liste = nur === "experten" ? experten : neueste;
  if (!liste.length) return null;
  return (
    <div
      className="s2g-entdecken-leiste"
      style={{ display: "flex", gap: 12, overflowX: "auto", margin: "0 -20px 18px", padding: "2px 20px 8px", scrollSnapType: "x proximity", scrollPaddingLeft: 20, scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}
    >
      {liste.map((v) => (
        <button
          key={v.id}
          onClick={() => onOeffnen(v.ziel)}
          aria-label={`${v.titel} öffnen`}
          style={{
            flex: "0 0 142px", height: 210, position: "relative", scrollSnapAlign: "start",
            border: 0, padding: 0, borderRadius: 22, overflow: "hidden", cursor: "pointer",
            background: PFLAUME, textAlign: "left",
            boxShadow: "0 10px 24px rgba(42,23,48,.26)",
          }}
        >
          <img src={v.poster} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(42,23,48,.12) 0%, rgba(42,23,48,0) 38%, rgba(42,23,48,.86) 100%)" }} />
          <span style={{ position: "absolute", top: 10, left: 10, padding: "4px 10px", borderRadius: 11, background: "rgba(255,255,255,.2)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", color: "#fff", fontFamily: "system-ui, sans-serif", fontSize: 12.5, letterSpacing: ".03em" }}>{v.art}</span>
          <span aria-hidden="true" style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -62%)", width: 42, height: 42, borderRadius: "50%", background: "rgba(255,255,255,.26)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff" style={{ marginLeft: 2 }}><path d="M8 5.5v13l11-6.5z" /></svg>
          </span>
          <div style={{ position: "absolute", left: 12, right: 12, bottom: 12, color: "#fff", fontFamily: "Georgia, serif", fontSize: 17, lineHeight: 1.15 }}>{v.titel}</div>
        </button>
      ))}
    </div>
  );
}
