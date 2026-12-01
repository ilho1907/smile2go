// ExpertinProfil.jsx — smile2go
// Profil einer Expertin (zuerst Ivonne im Tarot-Bereich): Hauptvideo, Name,
// Schwerpunkte, Über mich, ihre Links, ihre Videos und ihre Musik.
// Alle Inhalte stehen in media.js (TAROT_MEDIEN.expertin). Ein Link mit
// leerer url wird als „folgt“ gezeigt, damit man sieht, was noch kommt.
import { useRef, useState } from "react";

const GOLD = "#D9B56A";
const CREME = "#F6EBCF";
const TIEF = "#121331";

const SYS = "system-ui, sans-serif";

/* Kleine Marken-Zeichen für die Links (eigene Striche, keine Logos). */
export function LinkZeichen({ art, size = 20 }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  if (art === "instagram") return <svg {...p}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" /></svg>;
  if (art === "youtube") return <svg {...p}><rect x="2" y="5" width="20" height="14" rx="4" /><path d="M10 9l5 3-5 3z" fill="currentColor" /></svg>;
  if (art === "spotify") return <svg {...p}><circle cx="12" cy="12" r="10" /><path d="M7 9.5c3.5-1 7-.6 10 1M7.5 12.7c3-.8 5.8-.4 8.3.9M8 15.7c2.3-.5 4.5-.3 6.4.7" /></svg>;
  return <svg {...p}><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" /></svg>;
}

/* Runde Link-Knöpfe. Ohne url: sichtbar, aber gedimmt, mit Hinweis beim Antippen. */
export function LinkReihe({ links = [], farbe = GOLD, grund = "rgba(217,181,106,.12)", size = 44, onFolgt }) {
  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
      {links.map((l) => l.url ? (
        <a key={l.art} href={l.url} target="_blank" rel="noopener noreferrer" aria-label={l.name}
          style={{ width: size, height: size, borderRadius: "50%", background: grund, color: farbe, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <LinkZeichen art={l.art} size={size * .45} />
        </a>
      ) : (
        <button key={l.art} type="button" aria-label={`${l.name} (folgt)`} onClick={(e) => { e.stopPropagation(); onFolgt?.(l.name); }}
          style={{ width: size, height: size, borderRadius: "50%", background: grund, color: farbe, display: "flex", alignItems: "center", justifyContent: "center", border: 0, padding: 0, cursor: "pointer", opacity: .55 }}>
          <LinkZeichen art={l.art} size={size * .45} />
        </button>
      ))}
    </div>
  );
}

const ueber = { fontFamily: SYS, fontSize: 12.5, letterSpacing: 2.2, textTransform: "uppercase", color: GOLD, margin: "26px 0 12px" };

export default function ExpertinProfil({ ex }) {
  const videos = ex.videos?.length ? ex.videos : ex.video ? [{ titel: ex.name, src: ex.video, poster: ex.foto }] : [];
  const [aktiv, setAktiv] = useState(0);
  const [mehr, setMehr] = useState(false);
  const [hinweis, setHinweis] = useState("");
  const [spielt, setSpielt] = useState(-1);
  const [fortschritt, setFortschritt] = useState(0);
  const ton = useRef(null);
  const videoRef = useRef(null);

  const zeigeHinweis = (name) => {
    setHinweis(`${name}-Link folgt bald`);
    clearTimeout(zeigeHinweis.t);
    zeigeHinweis.t = setTimeout(() => setHinweis(""), 2200);
  };

  const spiele = (i) => {
    const a = ton.current;
    if (!a) return;
    if (spielt === i) { a.pause(); setSpielt(-1); return; }
    if (a.dataset.i !== String(i)) { a.src = ex.musik[i].src; a.dataset.i = String(i); setFortschritt(0); }
    a.play().then(() => setSpielt(i)).catch(() => setSpielt(-1));
  };

  const waehleVideo = (i) => {
    setAktiv(i);
    requestAnimationFrame(() => videoRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };

  const v = videos[aktiv];

  return (
    <div style={{ position: "relative" }}>
      <div style={{ borderRadius: 22, overflow: "hidden", border: `1.5px solid ${GOLD}`, background: "rgba(18,19,49,.75)", boxShadow: "0 18px 40px rgba(0,0,0,.4)" }}>
        {v ? (
          <video ref={videoRef} key={v.src} src={v.src} poster={v.poster || undefined} controls playsInline preload="metadata"
            style={{ width: "100%", display: "block", aspectRatio: "9 / 16", maxHeight: 560, objectFit: "cover", background: "#0F1029" }} />
        ) : (
          <div style={{ aspectRatio: "16 / 10", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SYS, fontSize: 15, opacity: .75 }}>{ex.name}s Video folgt in Kürze</div>
        )}

        <div style={{ padding: "16px 18px 6px", display: "flex", gap: 14, alignItems: "center" }}>
          <div style={{ width: 60, height: 60, borderRadius: "50%", border: `1.5px solid ${GOLD}`, overflow: "hidden", flexShrink: 0, background: "#23265A", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, serif", fontSize: 24 }}>
            {ex.foto ? <img src={ex.foto} alt={ex.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : ex.name.slice(0, 1)}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 23 }}>{ex.anzeigename || ex.name}</div>
            <div style={{ fontFamily: SYS, fontSize: 14, color: GOLD, letterSpacing: .4, marginTop: 2 }}>{ex.rolle}</div>
          </div>
        </div>

        {ex.links?.length > 0 && (
          <div style={{ padding: "8px 18px 4px" }}>
            <LinkReihe links={ex.links} onFolgt={zeigeHinweis} />
          </div>
        )}

        {ex.tags?.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "12px 18px 4px" }}>
            {ex.tags.map((t) => (
              <span key={t} style={{ fontFamily: SYS, fontSize: 13, padding: "5px 11px", borderRadius: 14, background: "rgba(217,181,106,.14)", color: CREME }}>{t}</span>
            ))}
          </div>
        )}

        {ex.text && (
          <div style={{ padding: "14px 18px 18px" }}>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 19, marginBottom: 6 }}>Über mich</div>
            <p style={{ fontFamily: SYS, fontSize: 15.5, lineHeight: 1.6, opacity: .88, margin: 0, ...(mehr ? {} : { display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }) }}>{ex.text}</p>
            <button type="button" onClick={() => setMehr(!mehr)} aria-expanded={mehr}
              style={{ background: "none", border: 0, padding: "8px 0 0", color: GOLD, fontFamily: SYS, fontSize: 15, fontWeight: 600, cursor: "pointer" }}>
              {mehr ? "Weniger" : "Mehr lesen"}
            </button>
          </div>
        )}
      </div>

      {ex.musik?.length > 0 && (
        <>
          <div style={ueber}>{ex.name}s Musik</div>
          <div style={{ borderRadius: 18, border: "1px solid rgba(217,181,106,.35)", background: "rgba(18,19,49,.55)", padding: "6px 14px" }}>
            {ex.musik.map((m, i) => (
              <div key={m.src} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderTop: i ? "1px solid rgba(217,181,106,.2)" : 0 }}>
                <button type="button" onClick={() => spiele(i)} aria-label={spielt === i ? "Pause" : `${m.titel} abspielen`}
                  style={{ width: 44, height: 44, borderRadius: "50%", border: 0, background: GOLD, color: TIEF, cursor: "pointer", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {spielt === i
                    ? <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
                    : <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: 2 }}><path d="M8 5.5v13l11-6.5z" /></svg>}
                </button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: "Georgia, serif", fontSize: 17 }}>{m.titel}</div>
                  <div style={{ height: 4, borderRadius: 2, background: "rgba(217,181,106,.2)", marginTop: 7, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${ton.current?.dataset.i === String(i) ? fortschritt : 0}%`, background: GOLD, transition: "width .25s linear" }} />
                  </div>
                </div>
                <span style={{ fontFamily: SYS, fontSize: 13, opacity: .6, fontVariantNumeric: "tabular-nums" }}>{m.dauer}</span>
              </div>
            ))}
            <audio ref={ton} preload="none"
              onTimeUpdate={(e) => { const a = e.currentTarget; if (a.duration) setFortschritt((a.currentTime / a.duration) * 100); }}
              onEnded={() => { setSpielt(-1); setFortschritt(0); }} />
          </div>
        </>
      )}

      {videos.length > 1 && (
        <>
          <div style={ueber}>{ex.name}s Videos</div>
          <div className="s2g-entdecken-leiste" style={{ display: "flex", gap: 12, overflowX: "auto", margin: "0 -22px", padding: "2px 22px 8px", scrollbarWidth: "none" }}>
            {videos.map((x, i) => (
              <button key={x.src} type="button" onClick={() => waehleVideo(i)} aria-label={`${x.titel} ansehen`}
                style={{ flex: "0 0 132px", height: 196, position: "relative", borderRadius: 18, overflow: "hidden", padding: 0, cursor: "pointer", background: "#23265A", border: i === aktiv ? `2px solid ${GOLD}` : "2px solid transparent", textAlign: "left" }}>
                {x.poster && <img src={x.poster} alt="" loading="lazy" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(15,16,41,0) 40%, rgba(15,16,41,.9) 100%)" }} />
                <span style={{ position: "absolute", top: 8, right: 8, fontFamily: SYS, fontSize: 11.5, color: "#fff", background: "rgba(0,0,0,.35)", padding: "2px 7px", borderRadius: 8 }}>{x.dauer}</span>
                <div style={{ position: "absolute", left: 10, right: 10, bottom: 10, color: "#fff", fontFamily: "Georgia, serif", fontSize: 15.5, lineHeight: 1.15 }}>{x.titel}</div>
              </button>
            ))}
          </div>
        </>
      )}

      {hinweis && (
        <div role="status" style={{ position: "fixed", left: "50%", bottom: "calc(96px + env(safe-area-inset-bottom, 0px))", transform: "translateX(-50%)", background: TIEF, color: CREME, border: `1px solid ${GOLD}`, fontFamily: SYS, fontSize: 14, padding: "9px 16px", borderRadius: 20, zIndex: 50, whiteSpace: "nowrap" }}>{hinweis}</div>
      )}
    </div>
  );
}
