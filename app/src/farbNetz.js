// Farb-Netz (08.12.2026)
// Viele Bildschirme tragen die Markenfarben (Pflaume, Rosé, Himbeere) noch
// direkt im style-Attribut oder in den CSS-Dateien. Wählt die Nutzerin ein
// anderes Farbthema (Pflaume & Sand, Mondstein, Amethyst, Rosenquarz, Smaragd & Bronze),
// dreht dieses Netz genau diese Töne in die Themenfarbe — Helligkeit bleibt,
// damit Kontraste und der Dunkel-Modus unverändert funktionieren.
// Gold, Grün, Blau und Grautöne bleiben, wie sie sind. Bereiche, die ihre
// Farbe behalten sollen, tragen data-farbe-ok.

// Zielton je Thema: h = Farbton, s = Sättigungsfaktor.
const ZIEL = {
  mondstein: { h: 222, s: 0.8 },
  amethyst: { h: 262, s: 1 },
  rosenquarz: { h: 345, s: 0.72 },
  smaragdbronze: { h: 165, s: 0.6 },
  pflaume: { h: 337, s: 0.55 },
};

// Eigene Farbe pro Reiter (11.12.2026, ilho): fest eingetragene Markentöne
// drehen sich auf Entdecken nach Aqua, in der Community nach Koralle, auf Mehr
// nach Flieder. Heute bleibt beim Thema. Gesetzt von themen.js (data-reiter).
const REITER_ZIEL = {
  mehr: { h: 183, s: 0.75 },
  gemeinschaft: { h: 10, s: 1 },
  begleitung: { h: 283, s: 1 },
};

export const aktuellesZiel = () => {
  if (typeof document === "undefined") return null;
  const d = document.documentElement.dataset;
  return REITER_ZIEL[d.reiter] || ZIEL[d.farbe] || null;
};

function zuHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function zuRgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => {
    t = (t + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((x) => Math.round(x * 255));
}

// Ein Markenton? Pflaume bis Himbeere, nicht zu grau.
function drehen(r, g, b, ziel) {
  const [h, s, l] = zuHsl(r, g, b);
  if (s < 0.18 || h < 255 || h > 352) return null; // reines Rot (YouTube, Warnungen) bleibt
  const abstand = ((h - 320 + 540) % 360) - 180; // −180…180 um Pflaume herum
  return zuRgb(ziel.h + abstand * 0.35, Math.min(1, s * ziel.s), l);
}

const RGB = /rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)/g;
const HEX = /#([0-9a-fA-F]{6})\b/g;

// Färbt alle Markentöne in einem CSS-Text oder Farbwert um.
// Funktioniert auch mit angeschnittenen Werten wie "rgba(255,190,230,".
export function umfaerben(text, ziel = aktuellesZiel()) {
  if (!ziel || !text) return text;
  return text
    .replace(RGB, (m, r, g, b) => {
      const n = drehen(+r, +g, +b, ziel);
      return n ? m.replace(/\d+(?:\.\d+)?\s*,\s*\d+(?:\.\d+)?\s*,\s*\d+(?:\.\d+)?/, n.join(", ")) : m;
    })
    .replace(HEX, (m, hex) => {
      const v = parseInt(hex, 16);
      const n = drehen((v >> 16) & 255, (v >> 8) & 255, v & 255, ziel);
      return n ? "#" + n.map((x) => x.toString(16).padStart(2, "0")).join("") : m;
    });
}

// ── Inline-Stile ──
const merk = new WeakMap(); // Element → { orig, neu }

function stilePruefen(ziel) {
  const wurzel = document.getElementById("root");
  if (!wurzel) return;
  for (const el of wurzel.querySelectorAll("[style]")) {
    const jetzt = el.getAttribute("style");
    const m = merk.get(el);
    if (m && jetzt === m.neu) {
      if (!ziel) { el.setAttribute("style", m.orig); merk.delete(el); }
      else if (m.ziel !== ziel) {
        const neu = umfaerben(m.orig, ziel);
        merk.set(el, { orig: m.orig, neu, ziel });
        el.setAttribute("style", neu);
      }
      continue;
    }
    if (!ziel || el.closest("[data-farbe-ok]")) { merk.delete(el); continue; }
    const neu = umfaerben(jetzt, ziel);
    if (neu !== jetzt) {
      merk.set(el, { orig: jetzt, neu, ziel });
      el.setAttribute("style", neu);
    } else merk.delete(el);
  }
}

// ── Stylesheets (premium.css, liquid-glass.css …) ──
const regelOrig = new Map(); // CSSStyleRule → ursprünglicher cssText
let blattZiel = null;

function regeln(liste, fn) {
  for (const r of liste) {
    if (r.style) fn(r);
    if (r.cssRules) regeln(r.cssRules, fn);
  }
}

function blaetterPruefen(ziel) {
  if (ziel === blattZiel) return;
  blattZiel = ziel;
  for (const blatt of document.styleSheets) {
    let liste;
    try { liste = blatt.cssRules; } catch { continue; } // fremde Herkunft
    regeln(liste, (r) => {
      const orig = regelOrig.has(r) ? regelOrig.get(r) : r.style.cssText;
      if (!ziel) {
        if (regelOrig.has(r)) { r.style.cssText = orig; regelOrig.delete(r); }
        return;
      }
      const neu = umfaerben(orig, ziel);
      if (neu === orig && !regelOrig.has(r)) return;
      regelOrig.set(r, orig);
      r.style.cssText = neu;
    });
  }
}

let geplant = 0;
function pruefen() {
  const ziel = aktuellesZiel();
  blaetterPruefen(ziel);
  stilePruefen(ziel);
}
const planen = () => {
  if (geplant) return;
  geplant = setTimeout(() => { geplant = 0; pruefen(); }, 60);
};

export function starteFarbNetz() {
  if (typeof window === "undefined" || !window.MutationObserver) return;
  const los = () => {
    const wurzel = document.getElementById("root");
    if (!wurzel) return;
    new MutationObserver(planen).observe(wurzel, { subtree: true, childList: true, attributes: true, attributeFilter: ["style"] });
    new MutationObserver(() => { blattZiel = undefined; planen(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-farbe", "data-reiter"] });
    new MutationObserver(() => { blattZiel = undefined; planen(); }).observe(document.head, { childList: true });
    pruefen();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", los);
  else los();
}
