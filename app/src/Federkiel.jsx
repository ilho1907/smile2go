// Federkiel.jsx — smile2go
// Eine edle Schreibfeder, die beim Tippen mitschreibt. Sie legt sich um die
// Schreibseiten (children) und gleitet der Schreibmarke im aktiven Feld nach.
// Beim Schreiben senkt sie sich ruhig auf die Zeile, in Pausen hebt sie sich
// und atmet kaum merklich; verlässt man das Feld, verblasst sie.
// Die Feder ist reines SVG (Kiel, Fahne mit feinen Ästen, goldene Spitze).
//
// Die Position der Schreibmarke wird geschätzt (Textbreite der aktuellen
// Zeile, gemessen mit derselben Schrift wie das Feld). Für eine Feder reicht
// das — sie soll schreiben, nicht pixelgenau zeigen.
import { useRef, useState } from "react";


let messKontext = null;
const textBreite = (text, font) => {
  if (!messKontext) messKontext = document.createElement("canvas").getContext("2d");
  messKontext.font = font;
  return messKontext.measureText(text).width;
};

function schreibmarke(feld, rahmen) {
  const st = getComputedStyle(feld);
  const font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
  const pl = parseFloat(st.paddingLeft) || 0;
  const pr = parseFloat(st.paddingRight) || 0;
  const pt = parseFloat(st.paddingTop) || 0;
  const lh = parseFloat(st.lineHeight) || parseFloat(st.fontSize) * 1.3;
  const innen = Math.max(40, feld.clientWidth - pl - pr);
  const bis = (feld.value || "").slice(0, feld.selectionStart ?? feld.value.length);

  let x, y;
  if (feld.tagName === "TEXTAREA") {
    // Umbrüche grob nachbilden: jede harte Zeile kann mehrere Bildschirmzeilen füllen.
    const zeilen = bis.split("\n");
    let zeile = 0;
    zeilen.slice(0, -1).forEach((z) => { zeile += Math.max(1, Math.ceil(textBreite(z, font) / innen)); });
    const letzte = textBreite(zeilen[zeilen.length - 1], font);
    zeile += Math.floor(letzte / innen);
    x = pl + (letzte % innen);
    y = pt + zeile * lh + lh * 0.8 - feld.scrollTop;
  } else {
    x = pl + Math.min(innen, textBreite(bis, font) - feld.scrollLeft);
    y = feld.clientHeight / 2 + parseFloat(st.fontSize) * 0.35;
  }

  const f = feld.getBoundingClientRect();
  const r = rahmen.getBoundingClientRect();
  return {
    x: Math.min(f.left - r.left + x, f.right - r.left - 6),
    y: Math.min(f.top - r.top + y, f.bottom - r.top - 4),
  };
}

export default function Federkiel({ children }) {
  const rahmen = useRef(null);
  const pause = useRef(null);
  const [pos, setPos] = useState(null);
  const [zustand, setZustand] = useState("aus"); // aus | bereit | schreibt

  const istFeld = (feld) => {
    if (!rahmen.current || !feld || !/^(TEXTAREA|INPUT)$/.test(feld.tagName)) return false;
    if (feld.tagName === "INPUT" && !/^(text|search|)$/.test(feld.type || "")) return false;
    return true;
  };

  // Antippen / Schreibmarke versetzen: die Feder kommt und schwebt bereit über der Stelle.
  const bereit = (e) => {
    const feld = e.target;
    if (!istFeld(feld)) return;
    // Nach dem Fokus steht die Schreibmarke erst einen Augenblick später fest.
    requestAnimationFrame(() => {
      if (!rahmen.current) return;
      setPos(schreibmarke(feld, rahmen.current));
      setZustand((z) => (z === "schreibt" ? z : "bereit"));
    });
  };

  // Tippen: die Spitze geht an den Buchstaben und kritzelt.
  const folgen = (e) => {
    const feld = e.target;
    if (!istFeld(feld)) return;
    setPos(schreibmarke(feld, rahmen.current));
    setZustand("schreibt");
    clearTimeout(pause.current);
    pause.current = setTimeout(() => setZustand("bereit"), 1100);
  };

  const weg = (e) => {
    if (!istFeld(e.target)) return;
    clearTimeout(pause.current);
    setZustand("aus");
  };

  const schreibt = zustand === "schreibt";
  const sichtbar = zustand !== "aus";

  return (
    <div ref={rahmen} onInput={folgen} onFocus={bereit} onClick={bereit} onKeyUp={(e) => /^Arrow|Home|End/.test(e.key) && bereit(e)} onBlur={weg} style={{ position: "relative" }}>
      {children}
      {pos && (
        <div aria-hidden="true" style={{
          position: "absolute", left: pos.x, top: pos.y, width: 0, height: 0,
          pointerEvents: "none", zIndex: 20,
          transition: "left .45s cubic-bezier(.22,1,.36,1), top .5s cubic-bezier(.22,1,.36,1)",
        }}>
          <div style={{
            position: "absolute", left: 0, bottom: 0, transformOrigin: "2% 98%",
            opacity: sichtbar ? 1 : 0,
            transform: schreibt ? "translate(-2px, 2px) rotate(-3deg)" : sichtbar ? "translate(6px, -14px) rotate(2deg)" : "translate(18px, -34px) rotate(8deg)",
            transition: "opacity .6s ease, transform .7s cubic-bezier(.22,1,.36,1)",
          }}>
            <div className="s2g-feder-atem" style={{ transformOrigin: "2% 98%", animation: !schreibt && sichtbar ? "s2gFederAtem 4.2s ease-in-out infinite" : "none" }}>
              <Feder />
            </div>
          </div>
        </div>
      )}
      <style>{`
        @keyframes s2gFederAtem {
          0%, 100% { transform: translate(0,0) rotate(0deg) }
          50% { transform: translate(1px,-4px) rotate(-1.5deg) }
        }
        @media (prefers-reduced-motion: reduce) { .s2g-feder-atem { animation: none !important } }
      `}</style>
    </div>
  );
}

/* ── Die Feder ──────────────────────────────────────────────────────────
   Einmal beim Laden berechnet: der Kiel als sanfte Kurve, links und rechts
   davon die Fahne aus vielen feinen Ästen, unten etwas Flaum. Spitze liegt
   unten links (0,100). */
const kiel = (t) => {
  // quadratische Bézier von (9,91) über (36,60) nach (97,3)
  const a = [9, 91], c = [36, 60], b = [97, 3], u = 1 - t;
  return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
};
const richtung = (t) => {
  const p = kiel(Math.max(0, t - 0.01)), q = kiel(Math.min(1, t + 0.01));
  const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
  return [dx / l, dy / l];
};
const r1 = (n) => Math.round(n * 10) / 10;

const FEDER = (() => {
  const aeste = [], flaum = [];
  const rand = { l: [], r: [] };
  const breite = (t, seite) => {
    const u = (t - 0.2) / 0.8;
    const huelle = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u)) * 0.92 + 0.12), 0.75);
    return (seite < 0 ? 15 : 9.5) * huelle;
  };
  for (let i = 0; i <= 46; i++) {
    const t = 0.2 + (i / 46) * 0.79;
    const [px, py] = kiel(t);
    const [dx, dy] = richtung(t);
    for (const seite of [-1, 1]) {
      // kleine Lücken in der Fahne, wie bei einer echten Feder
      if ((seite < 0 && (i === 17 || i === 31)) || (seite > 0 && i === 24)) continue;
      const w = breite(t, seite) * (0.94 + 0.06 * Math.sin(i * 1.7));
      const nx = -dy * seite, ny = dx * seite;
      const ex = px + nx * w + dx * w * 0.9, ey = py + ny * w + dy * w * 0.9;
      const cx = px + nx * w * 0.45 + dx * w * 0.15, cy = py + ny * w * 0.45 + dy * w * 0.15;
      aeste.push(`M${r1(px)} ${r1(py)}Q${r1(cx)} ${r1(cy)} ${r1(ex)} ${r1(ey)}`);
      (seite < 0 ? rand.l : rand.r).push([r1(ex), r1(ey)]);
    }
  }
  // Flaum am Ansatz
  for (let i = 0; i < 9; i++) {
    const t = 0.1 + i * 0.012;
    const [px, py] = kiel(t), [dx, dy] = richtung(t);
    const seite = i % 2 ? 1 : -1, w = 4 + (i % 3);
    const nx = -dy * seite, ny = dx * seite;
    flaum.push(`M${r1(px)} ${r1(py)}q${r1(nx * w * 0.6 - dx * 2)} ${r1(ny * w * 0.6 - dy * 2)} ${r1(nx * w + dx * 1.5)} ${r1(ny * w + dy * 1.5)}`);
  }
  const [s0x, s0y] = kiel(0.2), [s1x, s1y] = kiel(0.99);
  const umriss = (pkt) => `M${r1(s0x)} ${r1(s0y)}L${pkt.map((p) => p.join(" ")).join("L")}L${r1(s1x)} ${r1(s1y)}Z`;
  const kielPfad = `M9 91Q36 60 97 3`;
  return { aeste: aeste.join(""), flaum: flaum.join(""), links: umriss(rand.l), rechts: umriss(rand.r), kielPfad };
})();

function Feder() {
  return (
    <svg width="92" height="92" viewBox="0 0 100 100" style={{ display: "block", overflow: "visible", filter: "drop-shadow(0 6px 8px rgba(40,18,38,.22)) drop-shadow(0 1px 1px rgba(40,18,38,.18))" }}>
      <defs>
        <linearGradient id="s2gFederFahne" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#F3E6EE" />
          <stop offset=".45" stopColor="#FFFDF9" />
          <stop offset=".8" stopColor="#F7EEF3" />
          <stop offset="1" stopColor="#E6CFDE" />
        </linearGradient>
        <linearGradient id="s2gFederSchatten" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E9D6E2" />
          <stop offset="1" stopColor="#D8BCCF" />
        </linearGradient>
        <linearGradient id="s2gFederKiel" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#B8873A" />
          <stop offset=".35" stopColor="#F1DDB0" />
          <stop offset="1" stopColor="#FFF8EA" />
        </linearGradient>
        <linearGradient id="s2gFederGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F6DFA0" />
          <stop offset=".5" stopColor="#C99A45" />
          <stop offset="1" stopColor="#8E6A24" />
        </linearGradient>
      </defs>
      {/* Fahne: Rückseite (Schattenseite), dann Vorderseite */}
      <path d={FEDER.rechts} fill="url(#s2gFederSchatten)" strokeLinejoin="round" />
      <path d={FEDER.links} fill="url(#s2gFederFahne)" strokeLinejoin="round" />
      {/* feine Äste */}
      <path d={FEDER.aeste} fill="none" stroke="#CBAFC2" strokeWidth=".32" strokeLinecap="round" opacity=".75" />
      <path d={FEDER.flaum} fill="none" stroke="#E2CCDA" strokeWidth=".5" strokeLinecap="round" opacity=".9" />
      {/* Kiel mit Glanz */}
      <path d={FEDER.kielPfad} fill="none" stroke="url(#s2gFederKiel)" strokeWidth="1.5" strokeLinecap="round" />
      <path d={FEDER.kielPfad} fill="none" stroke="#fff" strokeWidth=".4" strokeLinecap="round" opacity=".7" transform="translate(-.4 -.3)" />
      {/* Goldene Spitze mit Schlitz */}
      <path d="M1.5 98.5 L7.2 88.6 Q9.6 88.4 11.4 90.6 Z" fill="url(#s2gFederGold)" stroke="#7A5A1E" strokeWidth=".35" strokeLinejoin="round" />
      <path d="M2.2 97.6 L8.4 90.4" stroke="#5E4416" strokeWidth=".35" strokeLinecap="round" />
      <circle cx="8.3" cy="90.6" r=".7" fill="#5E4416" />
    </svg>
  );
}
