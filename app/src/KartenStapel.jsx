// KartenStapel.jsx — smile2go
// Gestapelte Karten zum Durchwischen (Heute › „Challenges & Shop“).
// Höhe wie die Video-Reihen auf Heute (Karten dort 210 px), damit der Stapel nicht herausragt.
// Die oberste Karte liegt gerade, die nächsten schauen schräg dahinter hervor.
// Wischen nach links/rechts oder Tippen auf die Punkte blättert.
//
// karten: [{ id, titel, ikon, hinweis, von, knopf, farben: [a, b, c], aktion, video }]
// video = Name aus media.js › BEREICH_VIDEOS (optional) — läuft als Hintergrund der obersten Karte.
import { useRef, useState } from "react";
import { Ikon } from "./Ikon";
import { haptik } from "./haptik";
import { Schleife } from "./BereichVideo";

const NEIGUNG = [0, 7, -8];

function Karte({ k, lage, zug, beiTipp }) {
  const [a, b, c] = k.farben;
  const oben = lage === 0;
  return (
    <div
      aria-hidden={!oben}
      style={{
        position: "absolute", inset: 0, borderRadius: 22, overflow: "hidden", color: "#fff",
        background: `radial-gradient(circle at 28% 42%, ${b}cc 0, transparent 34%), radial-gradient(circle at 78% 36%, ${c}aa 0, transparent 30%), radial-gradient(circle at 60% 78%, ${b}88 0, transparent 36%), radial-gradient(circle at 16% 82%, ${c}77 0, transparent 26%), ${a}`,
        boxShadow: oben ? "0 22px 44px -20px rgba(30,10,40,.6)" : "0 10px 24px -16px rgba(30,10,40,.5)",
        transform: oben ? `translateX(${zug}px) rotate(${zug / 28}deg)` : `translate(${lage === 1 ? 12 : -12}px, ${lage * 6}px) rotate(${NEIGUNG[lage]}deg) scale(.95)`,
        transition: zug ? "none" : "transform .35s cubic-bezier(.2,.8,.2,1)",
        zIndex: 10 - lage, display: "flex", flexDirection: "column", padding: "14px 16px 14px",
      }}
    >
      {oben && k.video && <Schleife name={k.video} dunkel={0.28} />}
      <div style={{ position: "relative", fontFamily: "system-ui, sans-serif", fontWeight: 800, fontSize: 18, lineHeight: 1.15, letterSpacing: "-0.02em", textAlign: "center", textShadow: "0 2px 14px rgba(0,0,0,.35)" }}>{k.titel}</div>
      <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
        <span style={{ width: 58, height: 58, borderRadius: 18, background: "rgba(255,255,255,.94)", color: a, display: "inline-flex", alignItems: "center", justifyContent: "center", transform: "rotate(-8deg)", boxShadow: "0 16px 30px -14px rgba(0,0,0,.5)" }}>
          <Ikon n={k.ikon} size={30} />
        </span>
        {k.hinweis && <span style={{ fontFamily: "system-ui, sans-serif", fontSize: 12.5, color: "rgba(255,255,255,.82)", textAlign: "center" }}>{k.hinweis}</span>}
      </div>
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <span style={{ width: 26, height: 26, borderRadius: "50%", background: "rgba(255,255,255,.18)", border: "1px solid rgba(255,255,255,.35)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, serif", fontSize: 13 }}>{(k.von || "s").slice(0, 1).toLowerCase()}</span>
        <span style={{ fontFamily: "system-ui, sans-serif", fontSize: 13.5, fontWeight: 700, letterSpacing: ".02em" }}>{k.von}</span>
      </div>
      <button type="button" tabIndex={oben ? 0 : -1} onClick={oben ? beiTipp : undefined} style={{ position: "relative", alignSelf: "flex-start", border: 0, borderRadius: 18, padding: "7px 14px", cursor: "pointer", background: "rgba(255,255,255,.24)", color: "#fff", fontFamily: "system-ui, sans-serif", fontSize: 14, fontWeight: 700, backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}>{k.knopf}</button>
    </div>
  );
}

export default function KartenStapel({ karten }) {
  const [i, setI] = useState(0);
  const [zug, setZug] = useState(0);
  const start = useRef(null);
  if (!karten?.length) return null;
  const n = karten.length;
  const weiter = (d) => { haptik("tipp"); setI((x) => (x + d + n) % n); };

  const runter = (e) => { start.current = e.clientX; };
  const bewegt = (e) => { if (start.current != null) setZug(e.clientX - start.current); };
  const hoch = () => {
    if (start.current == null) return;
    const z = zug; start.current = null; setZug(0);
    if (Math.abs(z) > 60 && n > 1) weiter(z < 0 ? 1 : -1);
  };

  const sichtbar = [0, 1, 2].filter((l) => l < n).map((l) => ({ k: karten[(i + l) % n], l }));
  return (
    <div style={{ marginBottom: 34 }}>
      <div
        onPointerDown={runter} onPointerMove={bewegt} onPointerUp={hoch} onPointerCancel={hoch} onPointerLeave={hoch}
        style={{ position: "relative", height: 230, margin: "6px 14px 0", touchAction: "pan-y", userSelect: "none" }}
      >
        {sichtbar.reverse().map(({ k, l }) => (
          <Karte key={k.id} k={k} lage={l} zug={l === 0 ? zug : 0} beiTipp={() => { if (Math.abs(zug) < 8) k.aktion?.(); }} />
        ))}
      </div>
      {n > 1 && (
        <div style={{ display: "flex", justifyContent: "center", gap: 7, marginTop: 18 }}>
          {karten.map((k, x) => (
            <button key={k.id} type="button" onClick={() => { haptik("tipp"); setI(x); }} aria-label={`Karte ${x + 1} von ${n}`} style={{ width: x === i ? 22 : 8, height: 8, borderRadius: 4, border: 0, padding: 0, cursor: "pointer", background: x === i ? "#C05A72" : "#E3CFDD", transition: "width .25s" }} />
          ))}
        </div>
      )}
    </div>
  );
}
