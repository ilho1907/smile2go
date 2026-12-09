// zeitweise.js — smile2go
//
// Bereiche, die aus Entdecken herausgenommen, aber NICHT geloescht sind
// (Wunsch ilho, 08.12.2026): Sie bleiben im Code und funktionieren weiter.
// Fuer eine Challenge oder eine Aktion werden sie hier mit `an: true`
// wieder sichtbar — dann stehen sie im Blatt der genannten Kachel.
//
//   kachel: in welcher Entdecken-Kachel sie dann erscheinen
//           (mindset, ziele, manifest, emotionen, selbstwert, liebe,
//            energie, koerper, techniken, musik — seit 09.12.2026)
//   tab:    die Seite, die sich oeffnet (gleicher Schluessel wie go(...))
//
// Bisher nur hier im Code. Ein Schalter im Admin-Bereich kann folgen.

export const ZEITWEISE = [
  { k: "tarot", an: false, kachel: "energie", t: "Tarot mit Ivonne", s: "Die Karten als Spiegel · mit Expertin", tab: "tarot" },
  { k: "rueckblick", an: false, kachel: "ziele", t: "Jahres-Rückblick", s: "Dein Jahr in Karten & Worten", tab: "rueckblick" },
  // Tagesfaden: an → auch wieder auf Heute (Zeile unter Gefühlskompass), in Mein Täglich, Regalen und Neuigkeiten
  { k: "tagesfaden", an: false, kachel: "mindset", t: "Tagesfaden", s: "Ein Gedanke am Tag", tab: "tagesfaden" },
  { k: "kreis", an: false, kachel: "liebe", t: "Freundinnen-Kreis", s: "Du musst da nicht allein durch", tab: "kreis" },
  { k: "metime", an: false, kachel: "selbstwert", t: "Me-Time", s: "Zeit nur für dich", tab: "metime" },
  // Shop-Knopf unten in Entdecken (ausgeblendet 09.12.2026, Wunsch ilho)
  { k: "shop", an: false, kachel: "manifest", t: "smile2go Shop", s: "Kerzen, Klangschalen & Seifen", tab: "shop" },
  // 09.12.2026 (Wunsch ilho): „Meine Vorlagen" aus dem Profil genommen — nur ausgeblendet.
  { k: "vorlagen", an: false, kachel: "techniken", t: "Meine Vorlagen", s: "Deine Schreib-Vorlagen", tab: "tagebuch" },
  { k: "advent", an: false, kachel: "energie", t: "Adventskalender", s: "Jeden Tag ein Türchen", tab: "advent" },
];

/* Die zeitweise geoeffneten Eintraege einer Kachel. */
export const zeitweiseFuer = (kachel) => ZEITWEISE.filter((z) => z.an && z.kachel === kachel);

/* Ist ein zeitweiser Bereich gerade offen? (z. B. Tagesfaden auf Heute) */
export const zeitweiseAn = (k) => !!ZEITWEISE.find((z) => z.k === k)?.an;
