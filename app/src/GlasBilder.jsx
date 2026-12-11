// GlasBilder.jsx — smile2go (ilho, 11.12.2026)
// Impuls-Plakate im Liquid-Glass-Rahmen. Die Bilder tragen ihren Text schon
// selbst: deshalb nie zuschneiden (Seitenverhältnis aus media.js) und nichts
// darüberschreiben. Tipp auf das Bild in der Mitte öffnet es groß.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./glas-bilder.css";

function Vollbild({ b, zu }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && zu();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [zu]);
  return createPortal(
    <div className="s2g-glasbild-voll" role="dialog" aria-modal="true" aria-label={b.titel} onClick={zu}>
      <div className="s2g-glasbild-rahmen gross" style={{ aspectRatio: `${b.verh}`, width: `min(100%, 440px, calc(86dvh * ${b.verh}))` }} onClick={(e) => e.stopPropagation()}>
        <img src={b.bild} alt={b.titel} />
      </div>
      <button className="s2g-glasbild-zu" aria-label="Schließen" onClick={zu}>×</button>
    </div>,
    document.body
  );
}

/* Ein einzelnes Plakat, z. B. oben auf Achtsamkeit oder Dankbarkeit. */
export function GlasBild({ b, breite = 260, stil }) {
  const [offen, setOffen] = useState(false);
  if (!b) return null;
  return (
    <>
      <button type="button" className="s2g-glasbild-rahmen" aria-label={`${b.titel} – groß ansehen`} onClick={() => setOffen(true)}
        style={{ width: "100%", maxWidth: breite, aspectRatio: `${b.verh}`, margin: "0 auto 20px", display: "block", ...stil }}>
        <img src={b.bild} alt={b.titel} loading="lazy" decoding="async" />
      </button>
      {offen && <Vollbild b={b} zu={() => setOffen(false)} />}
    </>
  );
}

/* Wischbare Reihe von Plakaten. Höhe fest, Breite je Bild aus dem Verhältnis. */
export function GlasKarussell({ bilder = [], hoehe = 340, start = 0, titel, unter, stil }) {
  const leiste = useRef(null);
  const [aktiv, setAktiv] = useState(start);
  const [offen, setOffen] = useState(null);

  useEffect(() => {
    const el = leiste.current?.children[start];
    if (start && el) leiste.current.scrollLeft = el.offsetLeft - (leiste.current.clientWidth - el.offsetWidth) / 2;
  }, [start]);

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

  if (!bilder.length) return null;
  return (
    <div className="s2g-glaskarussell" style={stil}>
      {titel && <div className="s2g-glaskarussell-titel">{titel}</div>}
      {unter && <div className="s2g-glaskarussell-unter">{unter}</div>}
      <div ref={leiste} className="s2g-glaskarussell-leiste" onScroll={beimWischen}>
        {bilder.map((b, i) => (
          <button key={b.key} type="button" className={"s2g-glasbild-rahmen" + (i === aktiv ? " aktiv" : "")}
            aria-label={i === aktiv ? `${b.titel} – groß ansehen` : b.titel}
            onClick={() => (i === aktiv ? setOffen(b) : leiste.current?.children[i]?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }))}
            style={{ height: hoehe, width: Math.round(hoehe * b.verh), flex: `0 0 ${Math.round(hoehe * b.verh)}px` }}>
            <img src={b.bild} alt={b.titel} loading={i < 2 ? "eager" : "lazy"} decoding="async" />
          </button>
        ))}
      </div>
      {bilder.length > 1 && (
        <div className="s2g-glaskarussell-punkte" aria-hidden="true">
          {bilder.map((b, i) => <span key={b.key} className={i === aktiv ? "an" : ""} />)}
        </div>
      )}
      {offen && <Vollbild b={offen} zu={() => setOffen(null)} />}
    </div>
  );
}
