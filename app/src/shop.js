// shop.js — smile2go
// Produkte für den smile2go Shop (Mehr › Shop, Heute › Challenges & Shop).
//
// NEUES PRODUKT = ein Eintrag in PRODUKTE. Felder:
//   id           eindeutig, ohne Leerzeichen
//   kat          "kerzen" | "klangschalen" | "seifen" (neue Kategorie → auch in KATEGORIEN eintragen)
//   welt         Farbwelt für den Farbfilter: eine id aus FARBWELTEN
//   name         Produktname
//   kurz         eine Zeile unter dem Namen
//   text         Beschreibung, zwei, drei Sätze
//   details      Liste kurzer Fakten (Material, Maße, Brenndauer …)
//   preis        Endpreis in Euro inkl. MwSt. (Zahl)
//   farbe        Grundfarbe der Zeichnung (Kerze: Wachs, Klangschale: Metall/Glas, Seife: Stück);
//                färbt auch die Bühne des Produkts unter „Entdecken“
//   ton          nur Klangschalen: Grundton in Hz für die Hörprobe
//   bild         optional: Bild-URL; ohne Bild wird das Produkt gezeichnet
//   verfuegbar   false = „bald wieder da“
//
// Preise sind Startwerte — vor dem Verkauf prüfen und anpassen.

export const KATEGORIEN = [
  { id: "alle", t: "Alles" },
  { id: "kerzen", t: "Kerzen" },
  { id: "klangschalen", t: "Klangschalen" },
  { id: "seifen", t: "Seifen" },
];

// Farbwelten: der Farbfilter im Shop. `farbe` ist der Punkt, den man antippt.
export const FARBWELTEN = [
  { id: "rosa", t: "Rosa", farbe: "#E9A9BF" },
  { id: "lavendel", t: "Lavendel", farbe: "#BFB3E6" },
  { id: "gold", t: "Gold", farbe: "#D2A64E" },
  { id: "creme", t: "Creme", farbe: "#F3E2B9" },
  { id: "salbei", t: "Salbei", farbe: "#B5CDB4" },
  { id: "klar", t: "Klar", farbe: "#DCE9F2" },
];

export const VERSAND = { preis: 4.9, freiAb: 60 };

export const PRODUKTE = [
  {
    id: "kerze-rosenquarz",
    kat: "kerzen",
    welt: "rosa",
    name: "Ritual-Kerze Rosenquarz",
    kurz: "Sojawachs · Rose & Vanille · im Glas",
    text: "Für deine Abendrituale und die Herz-Meditation. Handgegossen aus Sojawachs, mit einem kleinen Rosenquarz im Glas, der dir bleibt, wenn die Kerze heruntergebrannt ist.",
    details: ["Sojawachs, Baumwolldocht", "180 g · ca. 40 Std. Brenndauer", "Duft: Rose & Vanille", "Mit Rosenquarz-Stein"],
    preis: 24.9,
    farbe: "#F2C4D3",
  },
  {
    id: "kerze-vollmond",
    kat: "kerzen",
    welt: "lavendel",
    name: "Vollmond-Kerze",
    kurz: "Lavendel · für Mondrituale",
    text: "Begleitet dich durch die Mondrituale in der App: anzünden, loslassen, aufschreiben. Ruhiger Lavendelduft, der beim Runterkommen hilft.",
    details: ["Sojawachs, Baumwolldocht", "200 g · ca. 45 Std. Brenndauer", "Duft: Lavendel", "Glas mit Holzdeckel"],
    preis: 22.9,
    farbe: "#D9D2F0",
  },
  {
    id: "kerze-stab-set",
    kat: "kerzen",
    welt: "rosa",
    name: "Stabkerzen-Set Altrosa",
    kurz: "4 Stück · durchgefärbt · unparfümiert",
    text: "Schlicht und ohne Duft — für den Altar, den Jahreskreis-Tisch oder das Kerzenritual. Tropfen kaum und brennen ruhig.",
    details: ["Rapswachs", "4 Stück · 25 cm", "ca. 8 Std. je Kerze", "unparfümiert"],
    preis: 14.9,
    farbe: "#C98A9B",
  },
  {
    id: "kerze-dankbarkeit",
    kat: "kerzen",
    welt: "creme",
    name: "Dankbarkeits-Teelichter",
    kurz: "21 Stück · eins für jeden Challenge-Tag",
    text: "Passend zur 21-Tage-Dankbarkeits-Challenge: Jeden Abend ein Licht, bevor du deine Dankbarkeiten aufschreibst.",
    details: ["Sojawachs im Aluminium-freien Becher", "21 Stück · ca. 4 Std. je Licht", "unparfümiert"],
    preis: 16.9,
    farbe: "#F6E3B8",
  },
  {
    id: "klangschale-herz",
    kat: "klangschalen",
    welt: "gold",
    name: "Klangschale Herz",
    kurz: "Messing-Legierung · 12 cm · mit Klöppel",
    text: "Eine kleine, warme Schale für den Anfang und das Ende deiner Meditation. Ein Anschlag, und der Raum wird still.",
    details: ["Handgehämmert, Messing-Legierung", "Ø 12 cm · ca. 350 g", "Mit Holzklöppel"],
    preis: 49,
    farbe: "#C8A15A",
    ton: 256,
  },
  {
    id: "klangschale-set",
    kat: "klangschalen",
    welt: "gold",
    name: "Klangschalen-Set Ruhe",
    kurz: "Schale 15 cm · Kissen · Klöppel",
    text: "Alles, was du für dein Klang-Ritual brauchst: eine tiefere Schale, ein Ringkissen aus Baumwolle und ein Filzklöppel für weiche Töne.",
    details: ["Handgehämmert, Messing-Legierung", "Ø 15 cm · ca. 550 g", "Ringkissen & Filzklöppel"],
    preis: 69,
    farbe: "#B88A3E",
    ton: 196,
  },
  {
    id: "kristallklangschale",
    kat: "klangschalen",
    welt: "klar",
    name: "Kristall-Klangschale",
    kurz: "Quarzglas · 20 cm · klar",
    text: "Der lange, helle Ton der Kristallschale trägt durch die ganze Meditation. Mit Gummiring und Wildleder-Stab zum Anreiben.",
    details: ["Quarzglas, gefrostet", "Ø 20 cm", "Mit O-Ring und Anreibe-Stab"],
    preis: 129,
    farbe: "#E9F1F7",
    ton: 341,
  },
  {
    id: "seife-rose",
    kat: "seifen",
    welt: "rosa",
    name: "Ritual-Seife Rose",
    kurz: "Sheabutter · Rosengeranie · 100 g",
    text: "Für das Wasser-Ritual am Abend: Hände waschen, den Tag abgeben. Kalt gerührt mit Sheabutter, sanft zur Haut.",
    details: ["Kaltgerührt, mit Sheabutter", "100 g", "Duft: Rosengeranie", "Ohne Palmöl"],
    preis: 8.9,
    farbe: "#EDB7C6",
  },
  {
    id: "seife-lavendel",
    kat: "seifen",
    welt: "lavendel",
    name: "Abend-Seife Lavendel",
    kurz: "Olivenöl · Lavendelblüten · 100 g",
    text: "Passt zu deinem Schlaf-Ritual. Mit getrockneten Lavendelblüten, die beim Waschen leicht peelen.",
    details: ["Kaltgerührt, mit Olivenöl", "100 g", "Duft: Lavendel", "Mit Lavendelblüten"],
    preis: 8.9,
    farbe: "#C9BEEA",
  },
  {
    id: "seife-salbei",
    kat: "seifen",
    welt: "salbei",
    name: "Klärende Seife Salbei",
    kurz: "Tonerde · Salbei & Zitrone · 100 g",
    text: "Für den Morgen und für Neuanfänge — frisch, klar, mit grüner Tonerde. Schön zusammen mit dem Loslassen-Ritual.",
    details: ["Kaltgerührt, mit grüner Tonerde", "100 g", "Duft: Salbei & Zitrone", "Ohne Palmöl"],
    preis: 9.4,
    farbe: "#BCD3BB",
  },
];

export const euro = (n) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
