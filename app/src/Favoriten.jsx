// Favoriten.jsx — smile2go
// Merkliste: Herz antippen speichert einen Inhalt, die Seite „Favoriten“ zeigt alle.
// Gespeichert in prefs.favoriten: [{ id, art, t, ziel }] — ziel wie in media.js
// (nav = Bildschirm, sec = Abschnitt im Journal, ritual = Ritual, geschichte = Schlafgeschichte).
import { Ikon } from "./Ikon";
import { haptik } from "./haptik";
import { schlafStart } from "./schlaf";

export const istFavorit = (prefs, id) => (prefs?.favoriten || []).some((f) => f.id === id);
export const favoritUmschalten = (setPrefs, eintrag) => {
  haptik("tipp");
  setPrefs((p) => {
    const alt = p.favoriten || [];
    return { ...p, favoriten: alt.some((f) => f.id === eintrag.id) ? alt.filter((f) => f.id !== eintrag.id) : [eintrag, ...alt] };
  });
};

// Herz-Knopf. `eintrag` = { id, art, t, ziel }. `hell` für dunkle Untergründe.
export function Herz({ prefs, setPrefs, eintrag, hell = false, style }) {
  if (!setPrefs) return null;
  const an = istFavorit(prefs, eintrag.id);
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); favoritUmschalten(setPrefs, eintrag); }}
      aria-pressed={an}
      aria-label={an ? `${eintrag.t} aus den Favoriten entfernen` : `${eintrag.t} zu den Favoriten`}
      style={{ width: 36, height: 36, borderRadius: "50%", border: 0, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto", background: hell ? "rgba(255,255,255,.22)" : "#FDF4FA", color: an ? "#E0457B" : hell ? "#fff" : "#8E4C85", backdropFilter: hell ? "blur(8px)" : undefined, WebkitBackdropFilter: hell ? "blur(8px)" : undefined, ...style }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill={an ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" /></svg>
    </button>
  );
}

const ART_IKON = { Video: "film", Meditation: "kerze", Schlafgeschichte: "mond", Schlafklang: "welle", Programm: "weg", Challenge: "pokal" };

export default function Favoriten({ C, prefs, setPrefs, oeffne }) {
  const liste = prefs?.favoriten || [];
  const text = { fontFamily: "system-ui, sans-serif", fontSize: 16, lineHeight: 1.55, color: C.ink };
  return (
    <div style={{ padding: "18px 20px 28px" }}>
      {liste.length === 0 ? (
        <div style={{ textAlign: "center", padding: "36px 10px" }}>
          <span style={{ color: "#E0457B", display: "inline-flex" }}><Ikon n="herz" size={36} /></span>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 22, color: C.espresso, margin: "10px 0 6px" }}>Noch keine Favoriten</div>
          <p style={text}>Tipp bei einem Video, einer Meditation, einer Schlafgeschichte oder einem Programm auf das Herz — dann findest du es hier wieder.</p>
        </div>
      ) : (
        <>
          <p style={{ ...text, margin: "0 0 16px" }}>Alles, was du dir gemerkt hast. Antippen öffnet es.</p>
          {liste.map((f) => (
            <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 12, background: C.card, border: `1px solid ${C.line}`, borderRadius: 20, padding: "12px 12px 12px 16px", marginBottom: 10 }}>
              <button type="button" onClick={() => { if (f.ziel?.geschichte) schlafStart.id = f.ziel.geschichte; oeffne(f.ziel || {}); }} style={{ all: "unset", cursor: "pointer", flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 13 }}>
                <span style={{ color: C.plum, display: "inline-flex" }}><Ikon n={ART_IKON[f.art] || "herz"} size={22} /></span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: "block", fontFamily: "Georgia, serif", fontSize: 18.5, lineHeight: 1.2, color: C.espresso }}>{f.t}</span>
                  <span style={{ display: "block", fontFamily: "system-ui, sans-serif", fontSize: 14, color: C.ink, marginTop: 3 }}>{f.art}</span>
                </span>
              </button>
              <Herz prefs={prefs} setPrefs={setPrefs} eintrag={f} />
            </div>
          ))}
        </>
      )}
    </div>
  );
}
