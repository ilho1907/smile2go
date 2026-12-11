// Standard-Netz (08.12.2026)
// Die App hat Hunderte Stellen mit Größen direkt im style-Attribut. Statt jede
// einzeln zu suchen, fängt dieses Netz zwei Regeln des Design-Standards ab:
//   1. Schrift nie unter 11 pt  → markiert mit data-s2g-min (CSS hebt auf 11)
//   2. Tippfläche mindestens 48 × 48 pt → kleine Knöpfe bekommen
//      data-s2g-ziel; CSS legt eine unsichtbare Fläche darum (design-standard.css).
// Sichtbar ändert sich an den Knöpfen nichts, nur der Finger trifft leichter.
// Bewusst ausgenommen: Elemente mit data-standard-aus.

const MIN_SCHRIFT = 13; // Lesbarkeit (09.12.2026): nichts mehr unter 13 pt
const KLEIN_BIS = 15;   // 13–14,9 → 15 (Fußnoten, Meta, Chips)
const TEXT_BIS = 17;    // 15–16,9 → 17 (Fließtext, Listen, Labels)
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

// 3. Lesbare Schrift in drei Stufen (09.12.2026, „die Schrift ist zu klein“):
//    jedes Element mit eigenem Text und Inline-Größe in px wird angehoben:
//      13–14,9 → 15 (data-s2g-klein)   Fußnoten, Meta-Zeilen, Chips, kleine Knöpfe
//      15–16,9 → 17 (data-s2g-text)    Fließtext, Listen, Labels (nicht in Knöpfen:
//                                       Kapseln und Chips würden sonst überlaufen)
//    Größere Werte sind schon gut; unter 13 fängt schrift() ab.
const TEXTIG = 'p[style*="font"], span[style*="font"], div[style*="font"], li[style*="font"], label[style*="font"], small[style*="font"], b[style*="font"], strong[style*="font"], em[style*="font"], i[style*="font"], td[style*="font"], th[style*="font"], a[style*="font"], button[style*="font"]';
function eigenerText(el) {
  for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return true;
  return false;
}
function fliesstext(wurzel) {
  for (const el of wurzel.querySelectorAll(TEXTIG)) {
    if (el.closest("[data-standard-aus], .s2g-tableiste")) continue;
    const g = parseFloat(el.style.fontSize || "");
    const px = g > 0 && /px$/.test(el.style.fontSize) && eigenerText(el);
    const imKnopf = !!el.closest(KNOPF);
    const klein = px && g >= MIN_SCHRIFT && g < KLEIN_BIS;
    const text = px && !imKnopf && g >= KLEIN_BIS && g < TEXT_BIS;
    if (klein !== el.hasAttribute("data-s2g-klein")) klein ? el.setAttribute("data-s2g-klein", "") : el.removeAttribute("data-s2g-klein");
    if (text !== el.hasAttribute("data-s2g-text")) text ? el.setAttribute("data-s2g-text", "") : el.removeAttribute("data-s2g-text");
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
  const max = Math.max(r, g, b), spanne = max - Math.min(r, g, b);
  // Weiß/Creme/Grau, nicht Akzent. Dunkle Markenfarben (Pflaume #6E3568) haben
  // eine kleine Spanne, sind aber satt — sonst würden weiß beschriftete Knöpfe zu Glas.
  return spanne < 60 && spanne / (max || 1) < 0.35;
}
function deckend(farbe) {
  const m = farbe.match(/[\d.]+/g);
  return !!m && m.length >= 3 && (m.length < 4 || parseFloat(m[3]) > 0.9);
}

// 5. Glasflächen: inline gezeichnete Karten (helle/kartenfarbene Fläche, Radius
//    ≥ 12, mindestens 120 × 56) bekommen dasselbe Glas wie <Card>.
let kartenFarbe = "", kartenZiel = null;
function glasflaechen(wurzel) {
  kartenFarbe = getComputedStyle(document.documentElement).getPropertyValue("--s2g-card").trim();
  kartenZiel = null;
  for (const el of wurzel.querySelectorAll('[style*="background"]')) {
    if (el.closest("[data-standard-aus]") || el.classList.contains("s2g-card") || el.classList.contains("s2g-glaskachel") || el.classList.contains("s2g-knopf")) continue;
    if (el.hasAttribute("data-s2g-kapsel") || el.closest(".s2g-tableiste, .s2g-blatt")) continue;
    const inl = inlineFlaeche(el);
    const hat = el.hasAttribute("data-s2g-glasflaeche");
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    let soll = false;
    if (inl && r.width >= 120 && r.height >= 56) {
      const rad = parseFloat(el.style.borderRadius) || 0;
      soll = rad >= 12 && rad < r.height / 2 - 1 && kartenartig(inl);
    }
    if (soll !== hat) soll ? el.setAttribute("data-s2g-glasflaeche", "") : el.removeAttribute("data-s2g-glasflaeche");
  }
}
// Kartenartig = deckend und sehr nah an der Kartenfarbe des Themas (oder Weiß).
function kartenartig(farbe) {
  const m = farbe.match(/[\d.]+/g);
  if (!m || m.length < 3 || (m.length > 3 && parseFloat(m[3]) < 0.85)) return false;
  const [r, g, b] = m.slice(0, 3).map(Number);
  if (!kartenZiel) {
    kartenZiel = [[255, 255, 255], [255, 253, 254]];
    if (kartenFarbe) { sonde.style.background = ""; sonde.style.background = kartenFarbe; const k = getComputedStyle(sonde).backgroundColor.match(/[\d.]+/g); if (k) kartenZiel.push(k.slice(0, 3).map(Number)); }
  }
  return kartenZiel.some(([a, c, d]) => Math.abs(a - r) + Math.abs(c - g) + Math.abs(d - b) < 24);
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
    const rund = parseFloat(cs.borderTopLeftRadius) >= r.height / 2 - 1;
    const flaeche = inl ?? cs.backgroundColor;
    const soll = rund && neutral(flaeche);
    if (soll !== hat) soll ? el.setAttribute("data-s2g-kapsel", "") : el.removeAttribute("data-s2g-kapsel");
    const farbig = rund && !soll && deckend(flaeche) && r.height >= 36;
    if (farbig !== el.hasAttribute("data-s2g-kapsel-farbe")) farbig ? el.setAttribute("data-s2g-kapsel-farbe", "") : el.removeAttribute("data-s2g-kapsel-farbe");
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
  glasflaechen(wurzel);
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
