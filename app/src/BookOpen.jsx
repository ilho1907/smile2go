// BookOpen.jsx — smile2go
// Das Tagebuch als Lederjournal mit Goldprägung (Bild). Es schwebt leicht auf
// der Seite.
//
// Öffnen: Ein Tipp holt das Journal auf eine dunkle Bühne. Es gleitet ruhig in
// die Mitte, dann wächst aus dem Einband die erste Seite über den ganzen
// Bildschirm — darauf stehen die Schreibseiten (children). Oben rechts
// schließt ein Kreuz das Buch wieder.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const BILD = "/media/journal/lederjournal.webp";
const BREITE = 250;            // Breite auf der Seite
const SEITENVERH = 718 / 640;  // Höhe / Breite des Bildes
// Lage des Vorderdeckels im Bild (Anteile) — von hier wächst die Seite.
const DECKEL = { l: 0.07, t: 0.03, b: 0.86, h: 0.62 };

const GOLD = "#E7C26A";
const GOLD_D = "#B88A35";
const PLUM_D = "#3E1A3B";

const FLUG_MS = 900;
const SEITE_MS = 750;

const wenigBewegung = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const summe = (d) => { try { navigator.vibrate?.(d); } catch { /* egal */ } };

export default function BookOpen({ children, title = "Mein Tagebuch", badge = "Journal" }) {
  const [offen, setOffen] = useState(false);
  const quelleRef = useRef(null);

  const oeffnen = () => {
    if (offen) return;
    summe(8);
    setOffen(true);
  };

  return (
    <div style={S.wrap}>
      <div style={S.badgeRow}><span style={S.badge}>{badge}</span></div>

      <button onClick={oeffnen} aria-label="Tagebuch öffnen" style={S.btn}>
        <div style={S.stage}>
          <div style={S.schatten} />
          <img ref={quelleRef} src={BILD} alt="" draggable="false" style={{
            ...S.bild, visibility: offen ? "hidden" : "visible",
            animation: "s2gSchwebe 6s ease-in-out infinite",
          }} />
        </div>
      </button>

      <div style={S.hint}>Tippe aufs Journal, um es zu öffnen</div>

      {offen && (
        <BuchVollbild quelle={quelleRef} title={title} onClose={() => setOffen(false)}>
          {children}
        </BuchVollbild>
      )}

      <style>{`
        @keyframes s2gSchwebe { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
        @keyframes s2gInhalt { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: none } }
        @media (prefers-reduced-motion: reduce) { [style*="s2gSchwebe"] { animation: none !important } }
      `}</style>
    </div>
  );
}

/* Die Bühne im Vollbild: flug → seite → offen → zu */
function BuchVollbild({ quelle, title, onClose, children }) {
  const flugRef = useRef(null);
  const seiteRef = useRef(null);
  const [phase, setPhase] = useState(wenigBewegung() ? "offen" : "flug");

  // 1 · Das Journal gleitet aus seiner Position auf der Seite in die Mitte
  useLayoutEffect(() => {
    if (phase !== "flug") return;
    const el = flugRef.current;
    const q = quelle?.current?.getBoundingClientRect();
    if (!el?.animate || !q) { setPhase("seite"); return; }
    const z = el.getBoundingClientRect();
    const dx = (q.left + q.width / 2) - (z.left + z.width / 2);
    const dy = (q.top + q.height / 2) - (z.top + z.height / 2);
    const s = q.width / z.width;
    const a = el.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${s})` },
      { transform: "translate(0, 0) scale(1)" },
    ], { duration: FLUG_MS, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" });
    a.onfinish = () => { summe([10, 30, 12]); setTimeout(() => setPhase("seite"), 120); };
    return () => a.cancel();
  }, []);

  // 2 · Aus dem Einband wächst die Seite über den ganzen Bildschirm
  useLayoutEffect(() => {
    if (phase !== "seite") return;
    const el = seiteRef.current;
    const b = flugRef.current?.getBoundingClientRect();
    if (!el?.animate || !b) { setPhase("offen"); return; }
    const q = { left: b.left + b.width * DECKEL.l, top: b.top + b.height * DECKEL.t, width: b.width * DECKEL.b, height: b.height * DECKEL.h };
    const z = el.getBoundingClientRect();
    const a = el.animate([
      { transform: `translate(${q.left - z.left}px, ${q.top - z.top}px) scale(${q.width / z.width}, ${q.height / z.height})`, borderRadius: "10px", opacity: 0 },
      { opacity: 1, offset: .25 },
      { transform: "translate(0,0) scale(1)", borderRadius: "0px", opacity: 1 },
    ], { duration: SEITE_MS, easing: "cubic-bezier(.2,.9,.12,1)", fill: "both" });
    a.onfinish = () => { a.cancel(); setPhase("offen"); };
    return () => a.cancel();
  }, [phase]);

  // Scroll sperren, Escape schließt
  useEffect(() => {
    const alt = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const taste = (e) => e.key === "Escape" && schliessen();
    window.addEventListener("keydown", taste);
    return () => { document.body.style.overflow = alt; window.removeEventListener("keydown", taste); };
  }, []);

  const schliessen = () => {
    if (phase === "zu") return;
    setPhase("zu");
    setTimeout(onClose, 320);
  };

  const buehneSichtbar = phase === "flug" || phase === "seite";
  const seiteSichtbar = phase === "seite" || phase === "offen" || phase === "zu";
  const datum = new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
  const gross = Math.min(320, (typeof window !== "undefined" ? window.innerWidth : 400) * 0.74);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} style={{
      position: "fixed", inset: 0, zIndex: 9000,
      background: "radial-gradient(120% 80% at 50% 38%, #3B2030 0%, #22121C 55%, #120910 100%)",
      opacity: phase === "zu" ? 0 : 1, transition: "opacity .32s ease",
    }}>
      {/* Bühne: das Journal in der Mitte, warmes Licht dahinter */}
      {buehneSichtbar && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
          <div style={{
            position: "absolute", left: "50%", top: "50%", width: gross * 1.9, height: gross * 1.9, transform: "translate(-50%,-50%)",
            background: "radial-gradient(circle, rgba(231,194,106,.20) 0%, rgba(231,194,106,.06) 40%, transparent 68%)", pointerEvents: "none",
          }} />
          <img ref={flugRef} src={BILD} alt="" draggable="false" style={{
            width: gross, height: gross * SEITENVERH, display: "block", position: "relative",
            filter: "drop-shadow(0 30px 40px rgba(0,0,0,.55)) drop-shadow(0 6px 10px rgba(0,0,0,.35))",
          }} />
        </div>
      )}

      {/* Die Seite im Vollbild */}
      {seiteSichtbar && (
        <div ref={seiteRef} style={{
          position: "absolute", inset: 0, transformOrigin: "0 0", overflowY: "auto", WebkitOverflowScrolling: "touch",
          background: "var(--tb-blatt)",
          boxShadow: "inset 18px 0 24px -18px rgba(0,0,0,.35)",
        }}>
          {phase !== "seite" && (
            <div style={{ animation: "s2gInhalt .5s ease both", maxWidth: 560, margin: "0 auto", padding: "calc(env(safe-area-inset-top, 0px) + 18px) 18px calc(env(safe-area-inset-bottom, 0px) + 40px)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <div>
                  <div style={{ fontFamily: "Georgia, serif", fontSize: 26, color: "var(--tb-tinte)" }}>{title}</div>
                  <div style={{ fontFamily: "system-ui, sans-serif", fontSize: 15, color: "var(--tb-leise)", marginTop: 2 }}>{datum}</div>
                </div>
                <button onClick={schliessen} aria-label="Tagebuch schließen" style={{
                  width: 44, height: 44, borderRadius: "50%", border: "1px solid var(--tb-rand)", background: "var(--tb-feld)",
                  color: "var(--tb-tinte)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", fontSize: 22, lineHeight: 1, cursor: "pointer", flexShrink: 0,
                }}>✕</button>
              </div>
              {children}
            </div>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}

const S = {
  wrap: { overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center", padding: "4px 0 18px", marginBottom: 14 },
  badgeRow: { position: "relative", zIndex: 3, marginBottom: 2 },
  badge: {
    display: "inline-block", padding: "5px 16px", borderRadius: 20,
    background: `linear-gradient(180deg, #F6DC93, ${GOLD} 55%, ${GOLD_D})`,
    color: PLUM_D, fontFamily: "system-ui, sans-serif", fontWeight: 800, fontSize: 13.5,
    letterSpacing: 2, textTransform: "uppercase", boxShadow: "0 3px 10px rgba(91,42,87,.25), inset 0 1px 0 rgba(255,255,255,.6)",
  },
  btn: { border: "none", background: "transparent", padding: 0, cursor: "pointer", WebkitTapHighlightColor: "transparent" },
  stage: { position: "relative", width: BREITE + 60, height: BREITE * SEITENVERH + 50, display: "flex", alignItems: "center", justifyContent: "center" },
  schatten: { position: "absolute", bottom: 14, left: "50%", width: BREITE * 0.9, height: 28, transform: "translateX(-50%)", borderRadius: "50%", background: "radial-gradient(ellipse, rgba(40,20,20,.38), transparent 70%)", filter: "blur(5px)" },
  bild: { width: BREITE, height: BREITE * SEITENVERH, display: "block", position: "relative", filter: "drop-shadow(0 14px 18px rgba(40,20,20,.30)) drop-shadow(0 3px 4px rgba(40,20,20,.25))" },
  hint: { fontFamily: "system-ui, sans-serif", fontSize: 16, color: "var(--s2g-leise, #5E4F5E)", letterSpacing: .3, marginTop: -4 },
};
