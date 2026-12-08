// Dunkel-Netz (08.12.2026)
// Viele Bildschirme setzen helle Flaechen und dunkle Schrift noch direkt im
// style-Attribut (z. B. "#FFF3E5"). Im dunklen Modus faengt dieses Netz sie
// ab: helle Flaechen werden zur dunklen Karte, dunkle Schrift wird hell.
// Bewusst helle Bereiche (Papier im Tagebuch) tragen data-hell-ok.
const FARBE = /rgba?\(([^)]+)\)/g;

function farben(text) {
  const out = [];
  for (const m of (text || "").matchAll(FARBE)) {
    const [r, g, b, a = 1] = m[1].split(",").map((x) => parseFloat(x));
    out.push({ l: (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, a });
  }
  return out;
}

const hellFlaeche = (el) => {
  const s = el.style;
  const f = farben(`${s.backgroundColor} ${s.backgroundImage} ${s.background}`).filter((x) => x.a >= 0.55);
  return f.length > 0 && f.every((x) => x.l > 0.8);
};

const dunkleSchrift = (el) => {
  const f = farben(el.style.color);
  return f.length === 1 && f[0].l < 0.32 && f[0].a > 0.4;
};

// Hintergrund, auf dem ein Element tatsaechlich steht (erste deckende Flaeche nach oben).
function grundHell(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (cs.backgroundImage && cs.backgroundImage !== "none" && !n.hasAttribute("data-s2g-nf")) {
      const f = farben(cs.backgroundImage);
      if (f.length) return f.every((x) => x.l > 0.6);
      return false; // Bild als Hintergrund: Schrift so lassen
    }
    const f = farben(cs.backgroundColor);
    if (f.length && f[0].a > 0.5) return f[0].l > 0.6;
  }
  return false;
}

function pruefen() {
  const dunkel = document.documentElement.dataset.thema === "dunkel";
  const wurzel = document.getElementById("root");
  if (!wurzel) return;
  if (!dunkel) {
    wurzel.querySelectorAll("[data-s2g-nf],[data-s2g-nt]").forEach((el) => {
      el.removeAttribute("data-s2g-nf");
      el.removeAttribute("data-s2g-nt");
    });
    return;
  }
  const alle = wurzel.querySelectorAll("[style]");
  for (const el of alle) {
    if (el.closest("[data-hell-ok]") || el.tagName === "IMG" || el.tagName === "VIDEO") continue;
    const f = hellFlaeche(el);
    if (f !== el.hasAttribute("data-s2g-nf")) f ? el.setAttribute("data-s2g-nf", "") : el.removeAttribute("data-s2g-nf");
  }
  for (const el of alle) {
    if (el.closest("[data-hell-ok]")) continue;
    const t = dunkleSchrift(el) && !grundHell(el);
    if (t !== el.hasAttribute("data-s2g-nt")) t ? el.setAttribute("data-s2g-nt", "") : el.removeAttribute("data-s2g-nt");
  }
}

let geplant = 0;
const planen = () => {
  if (geplant) return;
  geplant = setTimeout(() => { geplant = 0; pruefen(); }, 120);
};

export function starteDunkelNetz() {
  if (typeof window === "undefined" || !window.MutationObserver) return;
  const beobachter = new MutationObserver(planen);
  const los = () => {
    const wurzel = document.getElementById("root");
    if (!wurzel) return;
    beobachter.observe(wurzel, { subtree: true, childList: true, attributes: true, attributeFilter: ["style"] });
    new MutationObserver(planen).observe(document.documentElement, { attributes: true, attributeFilter: ["data-thema"] });
    planen();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", los);
  else los();
}
