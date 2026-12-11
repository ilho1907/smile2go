import { useEffect, useRef, useState } from "react";
import { Plus, Check } from "lucide-react";
import { haptik } from "./haptik";

/* Heute · Ritual-Karte aus poliertem Aqua-Glas (Entwurf ilho, 09.12.2026).
   Oben die Kapsel Morgen · Mittag · Abend, darunter die Glaskarte, darunter
   „Jetzt starten", „Später" und der runde Plus-Knopf. Die Tageszeit ist
   vorgewählt; „Später" merkt das Ritual nur für heute und lässt die Karte
   schmal werden — ein Tipp holt sie zurück. */

const RITUALE = {
  morgen: { t: "Morgen", art: "Dein Morgenritual", min: 7, titel: "Atme dich in den Tag hinein" },
  mittag: { t: "Mittag", art: "Deine Mittagspause", min: 3, titel: "Halte kurz inne und lande bei dir" },
  abend: { t: "Abend", art: "Dein Abendritual", min: 10, titel: "Lass den Tag sanft los" },
};
const REIHE = ["morgen", "mittag", "abend"];
const SCHLUESSEL = "s2g_ritual_spaeter";

const jetztZeit = () => {
  const h = new Date().getHours();
  return h < 11 ? "morgen" : h < 17 ? "mittag" : "abend";
};
const heute = () => new Date().toISOString().slice(0, 10);
const liesSpaeter = () => {
  try {
    const g = JSON.parse(localStorage.getItem(SCHLUESSEL) || "{}");
    return g.datum === heute() ? g.zeiten || [] : [];
  } catch { return []; }
};

/* Lebendiges Licht: die Spiegelung folgt Finger, Maus oder Neigung des
   Handys (deviceorientation); ohne Eingabe wandert sie langsam von selbst. */
function useLicht(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let x = 30, y = 20, zx = 30, zy = 20, ruhe = 0, raf;
    const setze = (nx, ny) => { zx = Math.max(0, Math.min(100, nx)); zy = Math.max(0, Math.min(100, ny)); ruhe = performance.now(); };
    const zeiger = (e) => { const r = el.getBoundingClientRect(); setze(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100); };
    const neigung = (e) => { if (e.gamma == null) return; setze(50 + e.gamma * 1.6, 50 + (e.beta - 45) * 1.2); };
    const schritt = (t) => {
      if (t - ruhe > 2500) { zx = 50 + Math.sin(t / 2600) * 38; zy = 35 + Math.cos(t / 3400) * 22; }
      x += (zx - x) * 0.08; y += (zy - y) * 0.08;
      el.style.setProperty("--lx", x.toFixed(1) + "%"); el.style.setProperty("--ly", y.toFixed(1) + "%");
      raf = requestAnimationFrame(schritt);
    };
    el.addEventListener("pointermove", zeiger);
    window.addEventListener("deviceorientation", neigung);
    raf = requestAnimationFrame(schritt);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointermove", zeiger); window.removeEventListener("deviceorientation", neigung); };
  }, [ref]);
}

export default function RitualGlas({ onStart, onMehr }) {
  const buehne = useRef(null);
  useLicht(buehne);
  const [zeit, setZeit] = useState(jetztZeit);
  const [spaeter, setSpaeter] = useState(liesSpaeter);
  useEffect(() => {
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify({ datum: heute(), zeiten: spaeter })); } catch { /* privat */ }
  }, [spaeter]);

  const r = RITUALE[zeit];
  const gemerkt = spaeter.includes(zeit);
  const i = REIHE.indexOf(zeit);

  return (
    <section className="s2g-ritual" aria-label="Dein Ritual" data-standard-aus="" data-farbe-ok="" ref={buehne}>
      <span className="s2g-ritual-tropfen" aria-hidden="true"><i /><i /><i /></span>
      <div className="s2g-ritual-zeiten" role="radiogroup" aria-label="Tageszeit">
        <span className="s2g-ritual-linse" style={{ transform: `translateX(${i * 100}%)` }} aria-hidden="true" />
        {REIHE.map((k) => (
          <button key={k} type="button" role="radio" aria-checked={k === zeit}
            onClick={() => { haptik("tipp"); setZeit(k); }}>{RITUALE[k].t}</button>
        ))}
      </div>

      {gemerkt ? (
        <button type="button" className="s2g-ritual-gemerkt" onClick={() => setSpaeter((s) => s.filter((x) => x !== zeit))}>
          <Check size={20} strokeWidth={1.5} aria-hidden="true" />
          <span><b>{r.art} ist gemerkt.</b> Tippe, wenn du so weit bist.</span>
        </button>
      ) : (
        <>
          <button type="button" className="s2g-ritual-glas" key={zeit} onClick={() => onStart?.(zeit)}
            aria-label={`${r.art}, ${r.min} Minuten: ${r.titel}`}>
            <span className="s2g-ritual-licht" aria-hidden="true" />
            <span className="s2g-ritual-sonne" aria-hidden="true" />
            <span className="s2g-ritual-huegel" aria-hidden="true" />
            <svg className="s2g-ritual-welle" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 78 C 70 52, 150 44, 230 62 S 360 96, 400 58" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.5" />
            </svg>
            <span className="s2g-ritual-spiegel" aria-hidden="true" />
            <span className="s2g-ritual-text">
              <span className="s2g-ritual-art">{r.art} · {r.min} Min.</span>
              <span className="s2g-ritual-titel">{r.titel}</span>
            </span>
          </button>
          <div className="s2g-ritual-knoepfe">
            <button type="button" className="s2g-ritual-start" onClick={() => onStart?.(zeit)}>Jetzt starten</button>
            <button type="button" className="s2g-ritual-spaeter" onClick={() => setSpaeter((s) => [...s, zeit])}>Später</button>
            <button type="button" className="s2g-ritual-plus" onClick={() => onMehr?.()} aria-label="Weitere Rituale">
              <Plus size={26} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
