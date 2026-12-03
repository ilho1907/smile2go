// Shop.jsx — smile2go
// Der smile2go Shop: Kerzen, Klangschalen & Seifen. Produkte stehen in shop.js.
// Zwei Ansichten: „Entdecken“ (ein Produkt pro Bildschirm, nach oben wischen —
// wie man es von Video-Shops kennt) und „Alle“ (Raster). Jedes Produkt hat
// seine eigene Farb-Bühne (farbe in shop.js). Ohne Bewertungen, Zähler oder
// Zeitdruck: Es steht nur da, was stimmt.
// Bezahlt wird (noch) nicht in der App: Die Bestellung geht als Nachricht ans
// smile2go-Team (team_nachrichten), das Team schickt die Zahlungsinfos.
// Erst mit der Zahlung wird die Bestellung verbindlich.
import { useState, useEffect, useRef } from "react";
import { PRODUKTE, KATEGORIEN, FARBWELTEN, VERSAND, euro } from "./shop";
import { Herz } from "./Favoriten";
import { haptik } from "./haptik";
import { supabase, sendeTeamNachricht } from "./supabase";

const F = {
  pflaume: "#3A1F3D", tinte: "#5B4A5E", gold: "#B0852F", linie: "#EBD9E4",
  rosa: "#C05A72", karte: "#FFFDFE", zart: "#FBEFF7",
};
const sys = { fontFamily: "system-ui, sans-serif" };
const KORB_KEY = "s2g_warenkorb";
const BEST_KEY = "s2g_bestellungen";
const MODUS_KEY = "s2g_shop_ansicht";
const lies = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/* ── Gezeichnete Produktbilder, solange es keine Fotos gibt ── */
function KerzeBild({ p }) {
  const stab = p.id.includes("stab");
  const teelicht = p.id.includes("dankbarkeit");
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden>
      <defs>
        <radialGradient id={`gl-${p.id}`} cx="50%" cy="30%" r="45%">
          <stop offset="0%" stopColor="#FFE9A8" stopOpacity=".95" />
          <stop offset="100%" stopColor="#FFE9A8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy={stab ? 26 : teelicht ? 58 : 40} r="34" fill={`url(#gl-${p.id})`} />
      {stab ? (
        <>
          {[38, 52, 66, 80].map((x, i) => (
            <g key={x}>
              <rect x={x - 4} y={34 + (i % 2) * 6} width="8" height={70 - (i % 2) * 6} rx="3" fill={p.farbe} />
              <path d={`M${x} ${34 + (i % 2) * 6}c-3-5 0-9 0-13 0 4 3 8 0 13z`} fill="#F6B04A" className="s2g-fl" />
            </g>
          ))}
          <rect x="28" y="102" width="64" height="5" rx="2.5" fill="#E6D3DC" />
        </>
      ) : teelicht ? (
        <>
          {[34, 60, 86].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="86" rx="12" ry="4" fill="#E4D6DC" />
              <rect x={x - 12} y="74" width="24" height="12" rx="3" fill="#EDE3E7" />
              <ellipse cx={x} cy="74" rx="12" ry="4" fill={p.farbe} />
              <path d={`M${x} 72c-3-6 0-10 0-14 0 4 3 8 0 14z`} fill="#F6B04A" className="s2g-fl" />
            </g>
          ))}
        </>
      ) : (
        <>
          <rect x="32" y="50" width="56" height="58" rx="10" fill="#fff" fillOpacity=".55" stroke="#E2CFD9" />
          <rect x="35" y="62" width="50" height="43" rx="8" fill={p.farbe} />
          <ellipse cx="60" cy="62" rx="25" ry="5" fill="#fff" fillOpacity=".5" />
          <path d="M60 60c-5-8 0-15 0-20 0 5 5 12 0 20z" fill="#F6B04A" className="s2g-fl" />
          <rect x="44" y="78" width="32" height="14" rx="3" fill="#fff" fillOpacity=".85" />
          <text x="60" y="88" textAnchor="middle" fontSize="7" fontFamily="Georgia, serif" fill={F.pflaume}>smile2go</text>
        </>
      )}
    </svg>
  );
}

function SchaleBild({ p }) {
  const kristall = p.id.includes("kristall");
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${30 - i * 8} ${44 - i * 7}q30-${14 + i * 5} 60 0`} fill="none" stroke={F.gold} strokeOpacity={0.35 - i * 0.1} strokeWidth="1.6" />
      ))}
      {p.id.includes("set") && <ellipse cx="60" cy="96" rx="40" ry="10" fill="#C2526E" fillOpacity=".75" />}
      <path d="M22 62h76c-3 22-18 34-38 34S25 84 22 62z" fill={p.farbe} stroke={kristall ? "#C9D9E5" : "#8E6A2C"} strokeOpacity=".6" />
      <ellipse cx="60" cy="62" rx="38" ry="8" fill={kristall ? "#fff" : "#7A5A22"} fillOpacity={kristall ? 0.9 : 0.55} />
      {!kristall && <path d="M30 70q30 10 60 0" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />}
      <rect x="86" y="30" width="6" height="40" rx="3" transform="rotate(35 89 50)" fill="#8B5E3C" />
    </svg>
  );
}

function SeifeBild({ p }) {
  const bluete = p.id.includes("lavendel");
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden>
      <ellipse cx="60" cy="98" rx="42" ry="6" fill="#fff" fillOpacity=".55" />
      <rect x="20" y="52" width="80" height="44" rx="14" fill={p.farbe} />
      <rect x="20" y="52" width="80" height="16" rx="12" fill="#fff" fillOpacity=".28" />
      <rect x="34" y="66" width="52" height="18" rx="9" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.4" />
      <text x="60" y="78.5" textAnchor="middle" fontSize="7.5" fontFamily="Georgia, serif" fill="#fff" fillOpacity=".95">smile2go</text>
      {bluete && [[30, 60], [88, 64], [42, 90], [80, 88], [94, 80]].map(([x, y]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="1.8" ry="1.1" fill="#7C6BB5" />)}
      {[[88, 34, 9], [100, 46, 5], [76, 40, 4], [26, 40, 6]].map(([x, y, r]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={r} fill="#fff" fillOpacity=".5" stroke="#fff" strokeOpacity=".9" />
          <path d={`M${x - r * 0.45} ${y - r * 0.2}a${r * 0.5} ${r * 0.5} 0 0 1 ${r * 0.4}-${r * 0.45}`} fill="none" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}

const Zeichnung = ({ p }) => (p.kat === "kerzen" ? <KerzeBild p={p} /> : p.kat === "seifen" ? <SeifeBild p={p} /> : <SchaleBild p={p} />);
// Die Farb-Bühne eines Produkts: seine eigene Farbe, nach oben aufgehellt.
const buehne = (p) => `linear-gradient(168deg, color-mix(in srgb, ${p.farbe} 38%, #fff) 0%, color-mix(in srgb, ${p.farbe} 78%, #fff) 100%)`;

function ProduktBild({ p, hoehe = 150 }) {
  return (
    <div style={{ height: hoehe, borderRadius: 18, background: buehne(p), display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      {p.bild ? <img src={p.bild} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        : <div style={{ width: hoehe * 0.85, height: hoehe * 0.85 }}><Zeichnung p={p} /></div>}
    </div>
  );
}

const merk = (p) => ({ id: `shop-${p.id}`, art: "Produkt", t: p.name, ziel: { nav: "shop" } });

const FEED_CSS = `
.s2g-feed{overflow-y:auto;scroll-snap-type:y mandatory;overscroll-behavior:contain;border-radius:24px;scrollbar-width:none;position:relative}
.s2g-feed::-webkit-scrollbar{display:none}
.s2g-blatt{scroll-snap-align:start;scroll-snap-stop:always;position:relative;overflow:hidden}
.s2g-fl{transform-box:fill-box;transform-origin:50% 100%}
.s2g-ring{position:absolute;left:50%;top:50%;width:46%;aspect-ratio:1;border-radius:50%;border:2px solid rgba(255,255,255,.9);transform:translate(-50%,-50%) scale(.5);opacity:0;pointer-events:none}
@media (prefers-reduced-motion:no-preference){
  .s2g-aktiv .s2g-fl{animation:s2gFlamme 2.6s ease-in-out infinite}
  .s2g-klingt .s2g-ring{animation:s2gRing 2.4s ease-out}
  .s2g-klingt .s2g-ring + .s2g-ring{animation-delay:.35s}
  .s2g-rein{animation:s2gRein .32s ease-out}
}
@keyframes s2gFlamme{0%,100%{transform:scale(1,1) rotate(0)}30%{transform:scale(.92,1.12) rotate(-2.5deg)}60%{transform:scale(1.06,.94) rotate(2deg)}}
@keyframes s2gRing{0%{transform:translate(-50%,-50%) scale(.5);opacity:.9}100%{transform:translate(-50%,-50%) scale(2.1);opacity:0}}
@keyframes s2gRein{from{transform:scale(.86)}to{transform:scale(1)}}
`;

const LUECKE = 10; // Abstand zwischen zwei Blättern im Feed
const rund = { width: 46, height: 46, borderRadius: "50%", border: 0, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,.72)", color: F.pflaume, backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" };

/* „Entdecken“: ein Produkt pro Bildschirm, nach oben wischen. */
function Feed({ liste, korb, legeRein, oeffne, prefs, setPrefs }) {
  const kasten = useRef(null);
  const [platz, setPlatz] = useState(520);
  // Ein Blatt füllt nicht den ganzen Kasten: das nächste Produkt schaut unten schon hervor.
  const hoehe = Math.round(platz * 0.76);
  const schritt = hoehe + LUECKE;
  const [aktiv, setAktiv] = useState(0);
  const [klingt, setKlingt] = useState(null);

  // So hoch, wie zwischen Filterzeile und den schwebenden Knöpfen (Halt, ilho) Platz ist.
  useEffect(() => {
    const miss = () => {
      const oben = kasten.current?.getBoundingClientRect().top ?? 200;
      setPlatz(Math.max(420, Math.round(window.innerHeight - Math.max(oben, 0) - 156)));
    };
    miss();
    // Die Seite rollt beim Öffnen erst nach oben — danach noch einmal messen.
    const t1 = setTimeout(miss, 60), t2 = setTimeout(miss, 400);
    window.addEventListener("resize", miss);
    return () => { clearTimeout(t1); clearTimeout(t2); window.removeEventListener("resize", miss); };
  }, []);
  useEffect(() => { kasten.current?.scrollTo({ top: 0 }); setAktiv(0); }, [liste.map((p) => p.id).join()]);

  const rolle = (e) => setAktiv(Math.min(liste.length - 1, Math.round(e.currentTarget.scrollTop / schritt)));
  const springe = (i) => kasten.current?.scrollTo({ top: i * schritt, behavior: "smooth" });
  const schlag = (p) => { spieleSchale(p.ton); haptik("tipp"); setKlingt(null); requestAnimationFrame(() => setKlingt(p.id)); };

  return (
    <div style={{ position: "relative" }}>
      <div ref={kasten} className="s2g-feed" onScroll={rolle} style={{ height: platz }}>
        {liste.map((p, i) => (
          <section key={p.id} aria-label={p.name} className={`s2g-blatt${i === aktiv ? " s2g-aktiv" : ""}${klingt === p.id ? " s2g-klingt" : ""}`} style={{ height: hoehe, background: buehne(p), borderRadius: 24, marginBottom: i === liste.length - 1 ? platz - hoehe : LUECKE }}>
            <button onClick={() => oeffne(p)} aria-label={`${p.name} ansehen`} style={{ all: "unset", cursor: "pointer", position: "absolute", inset: "0 0 128px 0", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {p.bild ? <img src={p.bild} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                : <div style={{ width: "min(52%, 210px)", aspectRatio: "1", position: "relative" }}>
                    <span className="s2g-ring" /><span className="s2g-ring" />
                    <Zeichnung p={p} />
                  </div>}
            </button>

            <div style={{ position: "absolute", right: 10, bottom: 138, display: "flex", flexDirection: "column", gap: 8 }}>
              <Herz prefs={prefs} setPrefs={setPrefs} eintrag={merk(p)} style={{ width: 40, height: 40, background: rund.background, backdropFilter: rund.backdropFilter, WebkitBackdropFilter: rund.WebkitBackdropFilter }} />
              {p.ton && (
                <button onClick={() => schlag(p)} aria-label={`Hörprobe: ${p.name} anschlagen`} style={{ ...rund, width: 40, height: 40 }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 11h16c-.6 5-3.8 8-8 8s-7.4-3-8-8z" /><path d="M8 6.5q4-2.5 8 0M10 3.5q2-1 4 0" /></svg>
                </button>
              )}
            </div>

            <div style={{ position: "absolute", left: 10, right: 10, bottom: 10, background: "rgba(255,253,254,.9)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", borderRadius: 18, padding: "11px 12px 10px" }}>
              <button onClick={() => oeffne(p)} style={{ all: "unset", cursor: "pointer", display: "block", width: "100%" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
                  <span style={{ fontFamily: "Georgia, serif", fontSize: 18.5, lineHeight: 1.2, color: F.pflaume }}>{p.name}</span>
                  <span style={{ ...sys, fontSize: 16.5, fontWeight: 700, color: F.pflaume, whiteSpace: "nowrap" }}>{euro(p.preis)}</span>
                </div>
                <div style={{ ...sys, fontSize: 14, color: F.tinte, marginTop: 2, lineHeight: 1.35 }}>{p.kurz}</div>
              </button>
              {p.verfuegbar === false
                ? <button style={{ ...knopf(false), marginTop: 9, padding: "10px 16px", fontSize: 15.5 }} disabled>Bald wieder da</button>
                : <button onClick={() => legeRein(p.id)} style={{ ...knopf(), marginTop: 9, padding: "10px 16px", fontSize: 15.5 }}>
                    {korb[p.id] ? `In den Warenkorb · ${korb[p.id]} drin` : "In den Warenkorb"}
                  </button>}
            </div>
          </section>
        ))}
      </div>

      {liste.length > 1 && (
        <div style={{ position: "absolute", left: 8, top: 14, display: "flex", flexDirection: "column", gap: 4 }}>
          {liste.map((p, i) => (
            <button key={p.id} onClick={() => springe(i)} aria-label={`Zu ${p.name}`} aria-current={i === aktiv} style={{ all: "unset", cursor: "pointer", padding: "0 6px" }}>
              <span style={{ display: "block", width: 4, height: i === aktiv ? 22 : 9, borderRadius: 4, background: F.pflaume, opacity: i === aktiv ? 0.85 : 0.28, transition: "height .2s, opacity .2s" }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* Hörprobe: ein im Gerät erzeugter Klangschalen-Ton (Teiltöne + langes Ausklingen). */
let ctx = null;
function spieleSchale(grund) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime;
    [[1, 0.5, 7], [2.71, 0.22, 5], [5.13, 0.1, 3.5], [8.3, 0.05, 2]].forEach(([f, a, d]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = grund * f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(a * 0.5, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + d + 0.1);
    });
  } catch {}
}

const knopf = (aktiv = true) => ({
  border: 0, borderRadius: 16, padding: "14px 18px", cursor: aktiv ? "pointer" : "default", width: "100%",
  background: aktiv ? `linear-gradient(135deg, #C1913C, ${F.rosa})` : "#E5D9E0", color: "#fff",
  ...sys, fontSize: 16.5, fontWeight: 600,
});
const zweit = { ...sys, background: "none", border: `1.5px solid ${F.linie}`, borderRadius: 14, padding: "11px 14px", fontSize: 15, color: F.pflaume, cursor: "pointer" };

export default function Shop({ go, email = "", prefs, setPrefs }) {
  const [kat, setKat] = useState("alle");
  const [welt, setWelt] = useState(null);
  const [modus, setModus] = useState(() => lies(MODUS_KEY, "entdecken")); // entdecken | alle
  useEffect(() => { schreib(MODUS_KEY, modus); }, [modus]);
  const [ansicht, setAnsicht] = useState("liste"); // liste | detail | korb | kasse | danke
  const [auswahl, setAuswahl] = useState(null);
  const [korb, setKorb] = useState(() => lies(KORB_KEY, {}));
  const [hinweis, setHinweis] = useState("");
  const oben = useRef(null);
  useEffect(() => { schreib(KORB_KEY, korb); }, [korb]);
  useEffect(() => { oben.current?.scrollIntoView({ block: "start" }); }, [ansicht, auswahl]);

  const anzahl = Object.values(korb).reduce((s, n) => s + n, 0);
  const posten = Object.entries(korb).map(([id, n]) => ({ p: PRODUKTE.find((x) => x.id === id), n })).filter((x) => x.p && x.n > 0);
  const zwischen = posten.reduce((s, x) => s + x.p.preis * x.n, 0);
  const versand = zwischen === 0 || zwischen >= VERSAND.freiAb ? 0 : VERSAND.preis;
  const gesamt = zwischen + versand;

  const legeRein = (id) => {
    setKorb((k) => ({ ...k, [id]: (k[id] || 0) + 1 }));
    haptik("punkt");
    setHinweis("Im Warenkorb ✓");
    setTimeout(() => setHinweis(""), 1800);
  };
  const aendere = (id, d) => setKorb((k) => {
    const n = Math.max(0, (k[id] || 0) + d);
    const neu = { ...k, [id]: n };
    if (!n) delete neu[id];
    return neu;
  });

  const KorbLeiste = () => anzahl > 0 && ansicht !== "korb" && ansicht !== "kasse" && ansicht !== "danke" && (
    <button onClick={() => setAnsicht("korb")} style={{ position: "sticky", bottom: 96, zIndex: 5, ...knopf(), marginTop: 18, display: "flex", justifyContent: "space-between", boxShadow: "0 12px 26px -12px rgba(120,40,80,.55)" }}>
      <span>Warenkorb · {anzahl} Artikel</span><span>{euro(zwischen)} ›</span>
    </button>
  );

  /* ── Liste ── */
  if (ansicht === "liste") {
    const liste = PRODUKTE.filter((p) => (kat === "alle" || p.kat === kat) && (!welt || p.welt === welt));
    const oeffne = (p) => { setAuswahl(p); setAnsicht("detail"); };
    const pille = (an) => ({
      ...sys, flex: "0 0 auto", padding: "9px 16px", borderRadius: 999, cursor: "pointer", fontSize: 15, fontWeight: 600,
      border: an ? "1.5px solid transparent" : `1.5px solid ${F.linie}`, background: an ? F.pflaume : F.karte, color: an ? "#fff" : F.pflaume,
    });
    return (
      <div ref={oben} style={{ padding: "14px 16px 28px", scrollMarginTop: 72 }}>
        <style>{FEED_CSS}</style>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <div role="group" aria-label="Ansicht" style={{ display: "flex", background: F.zart, borderRadius: 999, padding: 4, flex: 1 }}>
            {[["entdecken", "Entdecken"], ["alle", "Alle Produkte"]].map(([id, t]) => (
              <button key={id} onClick={() => setModus(id)} aria-pressed={modus === id} style={{
                ...sys, flex: 1, border: 0, borderRadius: 999, padding: "9px 10px", cursor: "pointer", fontSize: 15, fontWeight: 600,
                background: modus === id ? "#fff" : "transparent", color: F.pflaume, boxShadow: modus === id ? "0 2px 8px -3px rgba(90,40,80,.35)" : "none",
              }}>{t}</button>
            ))}
          </div>
          <button onClick={() => setAnsicht("korb")} aria-label={`Warenkorb, ${anzahl} Artikel`} style={{ ...rund, background: F.zart, position: "relative", flex: "0 0 auto" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M5 8h14l-1 12H6L5 8z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>
            {anzahl > 0 && <span key={anzahl} className="s2g-rein" style={{ position: "absolute", top: -3, right: -3, minWidth: 20, height: 20, borderRadius: 10, background: F.rosa, color: "#fff", ...sys, fontSize: 12.5, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 5px", boxSizing: "border-box" }}>{anzahl}</span>}
          </button>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 12, overflowX: "auto", alignItems: "center", scrollbarWidth: "none", margin: "0 -16px 12px", padding: "2px 16px" }}>
          {KATEGORIEN.map((k) => (
            <button key={k.id} onClick={() => setKat(k.id)} aria-pressed={kat === k.id} style={pille(kat === k.id)}>{k.t}</button>
          ))}
        </div>
        <div role="group" aria-label="Nach Farbe" style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12 }}>
          <span style={{ ...sys, fontSize: 14.5, color: F.tinte, marginRight: 2 }}>Farbe</span>
          {FARBWELTEN.map((w) => (
            <button key={w.id} onClick={() => setWelt(welt === w.id ? null : w.id)} aria-pressed={welt === w.id} aria-label={`Farbe ${w.t}`} title={w.t} style={{
              flex: "0 0 auto", width: 30, height: 30, borderRadius: "50%", cursor: "pointer", padding: 0, background: w.farbe,
              border: "3px solid #fff", boxShadow: welt === w.id ? `0 0 0 2.5px ${F.pflaume}` : `0 0 0 1px ${F.linie}`,
            }} />
          ))}
        </div>

        {!liste.length && (
          <div style={{ textAlign: "center", padding: "36px 12px" }}>
            <p style={{ ...sys, fontSize: 16, color: F.tinte, margin: "0 0 14px" }}>In dieser Farbe gibt es hier noch nichts.</p>
            <button onClick={() => { setWelt(null); setKat("alle"); }} style={zweit}>Alles zeigen</button>
          </div>
        )}

        {liste.length > 0 && modus === "entdecken" && (
          <Feed liste={liste} korb={korb} legeRein={legeRein} oeffne={oeffne} prefs={prefs} setPrefs={setPrefs} />
        )}

        {liste.length > 0 && modus === "alle" && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {liste.map((p) => (
                <div key={p.id} style={{ background: F.karte, border: `1px solid ${F.linie}`, borderRadius: 20, padding: 10, display: "flex", flexDirection: "column", position: "relative" }}>
                  <Herz prefs={prefs} setPrefs={setPrefs} eintrag={merk(p)} style={{ position: "absolute", top: 16, right: 16, background: "rgba(255,255,255,.75)" }} />
                  <button onClick={() => oeffne(p)} style={{ all: "unset", cursor: "pointer", flex: 1 }}>
                    <ProduktBild p={p} hoehe={130} />
                    <div style={{ fontFamily: "Georgia, serif", fontSize: 16.5, lineHeight: 1.25, color: F.pflaume, marginTop: 9 }}>{p.name}</div>
                    <div style={{ ...sys, fontSize: 13, color: F.tinte, marginTop: 3, lineHeight: 1.35 }}>{p.kurz}</div>
                  </button>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 10 }}>
                    <span style={{ ...sys, fontSize: 16, fontWeight: 700, color: F.pflaume }}>{euro(p.preis)}</span>
                    {p.verfuegbar === false
                      ? <span style={{ ...sys, fontSize: 12, color: F.tinte }}>bald wieder da</span>
                      : <button aria-label={`${p.name} in den Warenkorb`} onClick={() => legeRein(p.id)} style={{ width: 38, height: 38, borderRadius: "50%", border: 0, cursor: "pointer", background: `linear-gradient(135deg, #C1913C, ${F.rosa})`, color: "#fff", fontSize: 22, lineHeight: 1 }}>+</button>}
                  </div>
                </div>
              ))}
            </div>
            <KorbLeiste />
          </>
        )}
        <p style={{ ...sys, fontSize: 13, color: F.tinte, marginTop: 14, lineHeight: 1.5 }}>
          Alle Preise inkl. MwSt. · Versand {euro(VERSAND.preis)}, ab {euro(VERSAND.freiAb)} versandkostenfrei (Deutschland).
        </p>
        <div role="status" style={{ ...sys, textAlign: "center", fontSize: 15, color: F.rosa, minHeight: 22 }}>{hinweis}</div>
      </div>
    );
  }

  /* ── Detail ── */
  if (ansicht === "detail" && auswahl) {
    const p = auswahl;
    return (
      <div ref={oben} style={{ padding: "18px 20px 28px" }}>
        <button onClick={() => setAnsicht("liste")} style={{ ...zweit, marginBottom: 14 }}>‹ Zum Shop</button>
        <ProduktBild p={p} hoehe={240} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, margin: "16px 0 4px" }}>
          <h2 style={{ fontFamily: "Georgia, serif", fontWeight: 400, fontSize: 26, color: F.pflaume, margin: 0 }}>{p.name}</h2>
          <Herz prefs={prefs} setPrefs={setPrefs} eintrag={merk(p)} />
        </div>
        <div style={{ ...sys, fontSize: 15, color: F.tinte }}>{p.kurz}</div>
        <div style={{ ...sys, fontSize: 22, fontWeight: 700, color: F.pflaume, margin: "12px 0 2px" }}>{euro(p.preis)}</div>
        <div style={{ ...sys, fontSize: 12.5, color: F.tinte }}>inkl. MwSt., zzgl. Versand</div>
        <p style={{ ...sys, fontSize: 16, lineHeight: 1.6, color: F.pflaume, margin: "14px 0 8px" }}>{p.text}</p>
        <ul style={{ ...sys, fontSize: 15, lineHeight: 1.7, color: F.tinte, margin: "0 0 16px 20px", padding: 0 }}>
          {p.details.map((d) => <li key={d}>{d}</li>)}
        </ul>
        {p.ton && (
          <button onClick={() => spieleSchale(p.ton)} style={{ ...zweit, width: "100%", marginBottom: 12 }}>🔔 Hörprobe anschlagen</button>
        )}
        {p.verfuegbar === false
          ? <button style={knopf(false)} disabled>Bald wieder da</button>
          : <button onClick={() => legeRein(p.id)} style={knopf()}>In den Warenkorb</button>}
        {hinweis && <div role="status" style={{ ...sys, textAlign: "center", fontSize: 15, color: F.rosa, marginTop: 10 }}>{hinweis}</div>}
        <KorbLeiste />
      </div>
    );
  }

  /* ── Warenkorb ── */
  if (ansicht === "korb") {
    return (
      <div ref={oben} style={{ padding: "18px 20px 28px" }}>
        <button onClick={() => setAnsicht("liste")} style={{ ...zweit, marginBottom: 14 }}>‹ Weiter einkaufen</button>
        <h2 style={{ fontFamily: "Georgia, serif", fontWeight: 400, fontSize: 24, color: F.pflaume, margin: "0 0 12px" }}>Dein Warenkorb</h2>
        {!posten.length && <p style={{ ...sys, fontSize: 16, color: F.tinte }}>Noch leer.</p>}
        {posten.map(({ p, n }) => (
          <div key={p.id} style={{ display: "flex", gap: 12, alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${F.linie}` }}>
            <div style={{ width: 64, flexShrink: 0 }}><ProduktBild p={p} hoehe={64} /></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ ...sys, fontSize: 15.5, fontWeight: 600, color: F.pflaume }}>{p.name}</div>
              <div style={{ ...sys, fontSize: 14, color: F.tinte }}>{euro(p.preis)}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button aria-label="weniger" onClick={() => aendere(p.id, -1)} style={{ ...zweit, padding: "4px 11px" }}>−</button>
              <span style={{ ...sys, fontSize: 16, minWidth: 18, textAlign: "center" }}>{n}</span>
              <button aria-label="mehr" onClick={() => aendere(p.id, 1)} style={{ ...zweit, padding: "4px 11px" }}>+</button>
            </div>
          </div>
        ))}
        {posten.length > 0 && (
          <>
            <Summen zwischen={zwischen} versand={versand} gesamt={gesamt} />
            {versand > 0 && <p style={{ ...sys, fontSize: 13.5, color: F.rosa, margin: "0 0 12px" }}>Noch {euro(VERSAND.freiAb - zwischen)} bis zum kostenlosen Versand.</p>}
            <button onClick={() => setAnsicht("kasse")} style={knopf()}>Zur Bestellung</button>
          </>
        )}
      </div>
    );
  }

  /* ── Kasse ── */
  if (ansicht === "kasse") {
    return <Kasse oben={oben} posten={posten} zwischen={zwischen} versand={versand} gesamt={gesamt} email={email}
      zurueck={() => setAnsicht("korb")}
      fertig={(bestellung) => { schreib(BEST_KEY, [bestellung, ...lies(BEST_KEY, [])].slice(0, 50)); setKorb({}); setAnsicht("danke"); }} />;
  }

  /* ── Danke ── */
  return (
    <div ref={oben} style={{ padding: "40px 24px", textAlign: "center" }}>
      <div style={{ fontSize: 46 }} aria-hidden>🕯️</div>
      <h2 style={{ fontFamily: "Georgia, serif", fontWeight: 400, fontSize: 26, color: F.pflaume, margin: "12px 0 8px" }}>Danke für deine Bestellung</h2>
      <p style={{ ...sys, fontSize: 16, lineHeight: 1.6, color: F.tinte, margin: "0 0 20px" }}>
        Wir haben sie erhalten und schicken dir die Zahlungsinfos unter „Nachricht ans Team“. Sobald du bezahlt hast, packen wir dein Paket.
      </p>
      <button onClick={() => go("team")} style={{ ...knopf(), marginBottom: 10 }}>Zu den Nachrichten</button>
      <button onClick={() => setAnsicht("liste")} style={{ ...zweit, width: "100%" }}>Zurück zum Shop</button>
    </div>
  );
}

function Summen({ zwischen, versand, gesamt }) {
  const z = (l, w, fett) => (
    <div style={{ display: "flex", justifyContent: "space-between", ...sys, fontSize: fett ? 17 : 15, fontWeight: fett ? 700 : 400, color: F.pflaume, padding: "3px 0" }}>
      <span>{l}</span><span>{w}</span>
    </div>
  );
  return (
    <div style={{ margin: "14px 0 10px" }}>
      {z("Zwischensumme", euro(zwischen))}
      {z("Versand", versand ? euro(versand) : "kostenlos")}
      {z("Gesamt inkl. MwSt.", euro(gesamt), true)}
    </div>
  );
}

function Kasse({ oben, posten, zwischen, versand, gesamt, email, zurueck, fertig }) {
  const [f, setF] = useState(() => ({ name: "", strasse: "", ort: "", email, notiz: "", ...lies("s2g_lieferadresse", {}) }));
  const [ok, setOk] = useState(false);
  const [sendet, setSendet] = useState(false);
  const [fehler, setFehler] = useState("");
  const voll = f.name.trim() && f.strasse.trim() && f.ort.trim() && ok;
  const feld = (k, label, auto) => (
    <label style={{ display: "block", marginBottom: 10 }}>
      <span style={{ ...sys, fontSize: 14, color: F.tinte }}>{label}</span>
      <input value={f[k]} autoComplete={auto} onChange={(e) => setF({ ...f, [k]: e.target.value })}
        style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 4, padding: "12px 13px", borderRadius: 12, border: `1.5px solid ${F.linie}`, background: F.karte, ...sys, fontSize: 16, color: F.pflaume }} />
    </label>
  );
  const text = () => [
    "🛍️ Neue Shop-Bestellung",
    ...posten.map(({ p, n }) => `• ${n} × ${p.name} — ${euro(p.preis * n)}`),
    `Versand: ${versand ? euro(versand) : "kostenlos"}`,
    `Gesamt: ${euro(gesamt)}`,
    "",
    `Lieferadresse: ${f.name}, ${f.strasse}, ${f.ort}`,
    f.email.trim() ? `E-Mail: ${f.email.trim()}` : null,
    f.notiz.trim() ? `Notiz: ${f.notiz.trim()}` : null,
  ].filter((x) => x !== null).join("\n");

  const absenden = async () => {
    if (!voll || sendet) return;
    setSendet(true); setFehler("");
    const { notiz, ...adresse } = f;
    schreib("s2g_lieferadresse", adresse);
    const nachricht = text();
    const ergebnis = supabase ? await sendeTeamNachricht(nachricht) : null;
    setSendet(false);
    if (!ergebnis) {
      setFehler("Die Bestellung konnte gerade nicht gesendet werden. Bitte prüf deine Verbindung und versuch es noch einmal.");
      return;
    }
    fertig({ am: new Date().toISOString(), posten: posten.map(({ p, n }) => ({ id: p.id, n, preis: p.preis })), gesamt });
  };

  return (
    <div ref={oben} style={{ padding: "18px 20px 28px" }}>
      <button onClick={zurueck} style={{ ...zweit, marginBottom: 14 }}>‹ Warenkorb</button>
      <h2 style={{ fontFamily: "Georgia, serif", fontWeight: 400, fontSize: 24, color: F.pflaume, margin: "0 0 12px" }}>Bestellung</h2>
      {feld("name", "Vor- und Nachname", "name")}
      {feld("strasse", "Straße und Hausnummer", "street-address")}
      {feld("ort", "PLZ und Ort", "postal-code")}
      {feld("email", "E-Mail für Rückfragen", "email")}
      {feld("notiz", "Notiz (optional)", "off")}
      <div style={{ background: F.zart, borderRadius: 14, padding: "4px 14px", margin: "6px 0 12px" }}>
        {posten.map(({ p, n }) => (
          <div key={p.id} style={{ display: "flex", justifyContent: "space-between", ...sys, fontSize: 14.5, color: F.tinte, padding: "6px 0" }}>
            <span>{n} × {p.name}</span><span>{euro(p.preis * n)}</span>
          </div>
        ))}
        <Summen zwischen={zwischen} versand={versand} gesamt={gesamt} />
      </div>
      <p style={{ ...sys, fontSize: 14, lineHeight: 1.55, color: F.tinte, margin: "0 0 10px" }}>
        So läuft es: Deine Bestellung geht an das smile2go-Team. Wir schicken dir die Zahlungsinfos als Nachricht in der App. Verbindlich wird die Bestellung erst mit deiner Zahlung. Du hast 14 Tage Widerrufsrecht ab Erhalt der Ware.
      </p>
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", ...sys, fontSize: 14.5, color: F.pflaume, lineHeight: 1.5, marginBottom: 14, cursor: "pointer" }}>
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} style={{ width: 20, height: 20, marginTop: 2, accentColor: F.rosa }} />
        <span>Ich bin einverstanden, dass meine Adresse für den Versand an das smile2go-Team geht.</span>
      </label>
      {fehler && <p role="alert" style={{ ...sys, fontSize: 15, color: "#A8552F", margin: "0 0 10px" }}>{fehler}</p>}
      <button onClick={absenden} disabled={!voll || sendet} style={knopf(voll && !sendet)}>
        {sendet ? "Wird gesendet …" : `Jetzt bestellen · ${euro(gesamt)}`}
      </button>
    </div>
  );
}
