// Kontrast-Prüfung aller Farbthemen nach Design-Standard (WCAG 2):
// Schrift und Zeichen mindestens 4,5 : 1, große Schrift (≥ 18 pt oder 14 pt fett) 3 : 1.
// Aufruf: node scripts/kontrast.mjs   (Ausgang 1, wenn eine Pflichtpaarung fehlt)
import { THEMEN, kontrast } from "../src/themen.js";

const PAARE = [
  // [Vordergrund, Hintergrund, Mindestwert, Beschreibung]
  ["espresso", "cream", 4.5, "Text auf Grund"],
  ["espresso", "card", 4.5, "Text auf Karte"],
  ["ink", "cream", 4.5, "Nebentext auf Grund"],
  ["ink", "card", 4.5, "Nebentext auf Karte"],
  ["ink", "beige", 4.5, "Nebentext auf Fläche"],
  ["aufAkzent", "gold", 4.5, "Knopfschrift auf Primär"],
  ["gold", "card", 3, "Akzent (Zeichen, große Schrift) auf Karte"],
];

let fehler = 0;
for (const t of THEMEN) {
  const f = { ...t.farben };
  f.aufAkzent = kontrast(f.aufGold, f.gold) >= 4.5 ? f.aufGold : "#1E0A16"; // wie themen.js
  const zeilen = PAARE.map(([v, h, min, was]) => {
    const k = kontrast(f[v], f[h]);
    const ok = k >= min;
    if (!ok) fehler++;
    return `  ${ok ? "✓" : "✗"} ${k.toFixed(2).padStart(5)} : 1  (min ${min})  ${was}`;
  });
  console.log(`${t.name} [${t.id}]\n${zeilen.join("\n")}`);
}
console.log(fehler ? `\n${fehler} Paarung(en) unter dem Mindestwert.` : "\nAlle Paarungen erfüllen den Standard.");
process.exit(fehler ? 1 : 0);
