// shop.js — smile2go
// Produkte für den smile2go Shop (Mehr › Shop, Heute › Challenges & Shop).
//
// NEUES PRODUKT = ein Eintrag in PRODUKTE. Felder:
//   id           eindeutig, ohne Leerzeichen
//   kat          "kerzen" | "klangschalen" (neue Kategorie → auch in KATEGORIEN eintragen)
//   name         Produktname
//   kurz         eine Zeile unter dem Namen
//   text         Beschreibung, zwei, drei Sätze
//   details      Liste kurzer Fakten (Material, Maße, Brenndauer …)
//   preis        Endpreis in Euro inkl. MwSt. (Zahl)
//   farbe        Grundfarbe der Zeichnung (Kerze: Wachs, Klangschale: Metall/Glas)
//   ton          nur Klangschalen: Grundton in Hz für die Hörprobe
//   bild         optional: Bild-URL; ohne Bild wird das Produkt gezeichnet
//   verfuegbar   false = „bald wieder da“
//
// Preise sind Startwerte — vor dem Verkauf prüfen und anpassen.

export const KATEGORIEN = [
  { id: "alle", t: "Alles" },
  { id: "kerzen", t: "Kerzen" },
  { id: "klangschalen", t: "Klangschalen" },
];

export const VERSAND = { preis: 4.9, freiAb: 60 };

export const PRODUKTE = [
  {
    id: "kerze-rosenquarz",
    kat: "kerzen",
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
    name: "Kristall-Klangschale",
    kurz: "Quarzglas · 20 cm · klar",
    text: "Der lange, helle Ton der Kristallschale trägt durch die ganze Meditation. Mit Gummiring und Wildleder-Stab zum Anreiben.",
    details: ["Quarzglas, gefrostet", "Ø 20 cm", "Mit O-Ring und Anreibe-Stab"],
    preis: 129,
    farbe: "#E9F1F7",
    ton: 341,
  },
];

export const euro = (n) => n.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
