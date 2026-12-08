// Standard-Netz (08.12.2026)
// Die App hat Hunderte Stellen mit Größen direkt im style-Attribut. Statt jede
// einzeln zu suchen, fängt dieses Netz zwei Regeln des Design-Standards ab:
//   1. Schrift nie unter 11 pt  → markiert mit data-s2g-min (CSS hebt auf 11)
//   2. Tippfläche mindestens 48 × 48 pt → kleine Knöpfe bekommen
//      data-s2g-ziel; CSS legt eine unsichtbare Fläche darum (design-standard.css).
// Sichtbar ändert sich an den Knöpfen nichts, nur der Finger trifft leichter.
// Bewusst ausgenommen: Elemente mit data-standard-aus.

const MIN_SCHRIFT = 11;
const ZIEL = 48;
const KNOPF = 'button, [role="button"], a[href], input[type="checkbox"], input[type="radio"], summary';

function schrift(wurzel) {
  for (const el of wurzel.querySelectorAll('[style*="font"]')) {
    if (el.closest("[data-standard-aus]")) continue;
    const g = parseFloat(el.style.fontSize || "");
    const zuKlein = g > 0 && g < MIN_SCHRIFT && /px$/.test(el.style.fontSize);
    if (zuKlein !== el.hasAttribute("data-s2g-min")) zuKlein ? el.setAttribute("data-s2g-min", "") : el.removeAttribute("data-s2g-min");
  }
}

// 3. Fließtext 17 pt, Zeilenhöhe 1,45: Absätze (<p>) mit 14–16,9 pt werden
//    angehoben. Kleinere Größen sind bewusst Fußnoten, größere schon gut.
function fliesstext(wurzel) {
  for (const el of wurzel.querySelectorAll("p[style]")) {
    if (el.closest("[data-standard-aus]")) continue;
    const g = parseFloat(el.style.fontSize || "");
    const heben = g >= 14 && g < 17 && /px$/.test(el.style.fontSize);
    if (heben !== el.hasAttribute("data-s2g-text")) heben ? el.setAttribute("data-s2g-text", "") : el.removeAttribute("data-s2g-text");
  }
}

function tippflaechen(wurzel) {
  for (const el of wurzel.querySelectorAll(KNOPF)) {
    if (el.closest("[data-standard-aus]") || el.classList.contains("s2g-schalter")) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue; // unsichtbar
    const klein = r.width < ZIEL - 0.5 || r.height < ZIEL - 0.5;
    const hat = el.getAttribute("data-s2g-ziel");
    if (!klein) { if (hat) el.removeAttribute("data-s2g-ziel"); continue; }
    if (hat) continue;
    // Positioniert? Dann reicht die Fläche. Sonst relativ setzen — aber nur,
    // wenn darin nichts absolut sitzt, das sich sonst verschieben würde.
    const cs = getComputedStyle(el);
    if (cs.display === "inline") continue; // Link im Fließtext: Fläche würde Nachbarzeilen verdecken
    const pos = cs.position;
    if (pos !== "static") { el.setAttribute("data-s2g-ziel", "p"); continue; }
    if (el.querySelector('[style*="absolute"]')) continue;
    el.setAttribute("data-s2g-ziel", "r");
  }
}

// 4. Glaskapsel: Kapselform (Radius ≥ halbe Höhe) mit neutraler Fläche → Glas.
//    Einmal erkannt, bleibt die Marke (CSS ändert danach die Fläche selbst).
function neutral(farbe) {
  const m = farbe.match(/[\d.]+/g);
  if (!m || m.length < 3) return false;
  const a = m.length > 3 ? parseFloat(m[3]) : 1;
  if (a < 0.04) return false; // durchsichtig: nichts zu verglasen
  const [r, g, b] = m.slice(0, 3).map(Number);
  return Math.max(r, g, b) - Math.min(r, g, b) < 60; // Weiß/Creme/Grau, nicht Akzent
}
let sonde = null;
function inlineFlaeche(el) {
  const v = el.style.backgroundColor || el.style.background;
  if (!v) return null;
  if (!sonde) { sonde = document.createElement("i"); sonde.style.display = "none"; document.body.appendChild(sonde); }
  sonde.style.background = "";
  sonde.style.background = v;
  return getComputedStyle(sonde).backgroundColor;
}
function kapseln(wurzel) {
  for (const el of wurzel.querySelectorAll(KNOPF + ", [data-kapsel]")) {
    const hat = el.hasAttribute("data-s2g-kapsel");
    if (el.closest("[data-standard-aus], .s2g-tableiste")) continue;
    if (el.classList.contains("s2g-knopf") || el.classList.contains("s2g-schalter") || el.classList.contains("s2g-halt")) continue;
    // Fläche aus dem style-Attribut lesen (unser CSS überschreibt sie nicht dort),
    // so wechselt ein Chip beim Aktivwerden sauber zurück auf seine Farbe.
    const inl = inlineFlaeche(el);
    if (hat && inl === null) continue;
    const r = el.getBoundingClientRect();
    if (!r.height || r.height > 60 || r.width < r.height) { if (hat) el.removeAttribute("data-s2g-kapsel"); continue; }
    const cs = getComputedStyle(el);
    const soll = parseFloat(cs.borderTopLeftRadius) >= r.height / 2 - 1 && neutral(inl ?? cs.backgroundColor);
    if (soll !== hat) soll ? el.setAttribute("data-s2g-kapsel", "") : el.removeAttribute("data-s2g-kapsel");
  }
}

let geplant = 0;
const pruefen = () => {
  geplant = 0;
  const wurzel = document.getElementById("root");
  if (!wurzel) return;
  schrift(wurzel);
  fliesstext(wurzel);
  tippflaechen(wurzel);
  kapseln(wurzel);
};
const planen = () => { if (!geplant) geplant = setTimeout(pruefen, 200); };

export function starteStandardNetz() {
  if (typeof window === "undefined" || !window.MutationObserver) return;
  const wurzel = document.getElementById("root");
  if (!wurzel) return;
  new MutationObserver(planen).observe(wurzel, { subtree: true, childList: true, attributes: true, attributeFilter: ["style", "class"] });
  window.addEventListener("resize", planen);
  planen();
}
