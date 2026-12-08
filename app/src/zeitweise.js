// zeitweise.js — smile2go
//
// Bereiche, die aus Entdecken herausgenommen, aber NICHT geloescht sind
// (Wunsch ilho, 08.12.2026): Sie bleiben im Code und funktionieren weiter.
// Fuer eine Challenge oder eine Aktion werden sie hier mit `an: true`
// wieder sichtbar — dann stehen sie im Blatt der genannten Kachel.
//
//   kachel: in welcher Entdecken-Kachel sie dann erscheinen
//           (rituale, meditation, healing, orakel, affirmation, tools,
//            wissen, challenges)
//   tab:    die Seite, die sich oeffnet (gleicher Schluessel wie go(...))
//
// Bisher nur hier im Code. Ein Schalter im Admin-Bereich kann folgen.

export const ZEITWEISE = [
  { k: "tarot", an: false, kachel: "orakel", t: "Tarot mit Ivonne", s: "Die Karten als Spiegel · mit Expertin", tab: "tarot" },
  { k: "rueckblick", an: false, kachel: "challenges", t: "Jahres-Rückblick", s: "Dein Jahr in Karten & Worten", tab: "rueckblick" },
  // Tagesfaden: an → auch wieder auf Heute (Zeile unter Gefühlskompass), in Mein Täglich, Regalen und Neuigkeiten
  { k: "tagesfaden", an: false, kachel: "challenges", t: "Tagesfaden", s: "Ein Gedanke am Tag", tab: "tagesfaden" },
  { k: "kreis", an: false, kachel: "healing", t: "Freundinnen-Kreis", s: "Du musst da nicht allein durch", tab: "kreis" },
  { k: "metime", an: false, kachel: "rituale", t: "Me-Time", s: "Zeit nur für dich", tab: "metime" },
  { k: "advent", an: false, kachel: "challenges", t: "Adventskalender", s: "Jeden Tag ein Türchen", tab: "advent" },
];

/* Die zeitweise geoeffneten Eintraege einer Kachel. */
export const zeitweiseFuer = (kachel) => ZEITWEISE.filter((z) => z.an && z.kachel === kachel);

/* Ist ein zeitweiser Bereich gerade offen? (z. B. Tagesfaden auf Heute) */
export const zeitweiseAn = (k) => !!ZEITWEISE.find((z) => z.k === k)?.an;
