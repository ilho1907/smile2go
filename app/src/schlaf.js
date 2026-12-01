// schlaf.js — smile2go
// Inhalte des Schlaf-Bereichs.
//
// SCHLAF_KLAENGE  art = im Gerät erzeugter Klang (klang.js) ODER src = Musikdatei/Link.
// SCHLAF_GESCHICHTEN  eigene Texte, Absatz für Absatz. Vorgelesen wird mit der Stimme
//   des Geräts. Hat eine Geschichte ein Feld `audio` (Link zu einer Aufnahme, z. B. mp3),
//   wird stattdessen diese Aufnahme gespielt.
import { MANTRA_MUSIK } from "./media";

// Von den Favoriten aus: diese Geschichte beim Öffnen des Schlaf-Bereichs direkt zeigen.
export const schlafStart = { id: null };

export const SCHLAF_KLAENGE = [
  { id: "regen", t: "Regen", ikon: "tropfen", art: "regen" },
  { id: "meer", t: "Meer", ikon: "welle", art: "meer" },
  { id: "wind", t: "Wind", ikon: "wolke", art: "wind" },
  { id: "braun", t: "Tiefes Rauschen", ikon: "berg", art: "braun" },
  { id: "mondabend", t: "Mondabend", ikon: "mond", src: MANTRA_MUSIK[3]?.src, vol: 0.5 },
  { id: "klangschalen", t: "Klangschalen", ikon: "glocke", src: MANTRA_MUSIK[1]?.src, vol: 0.6 },
];

export const SCHLAF_GESCHICHTEN = [
  {
    id: "see",
    t: "Das Haus am See",
    s: "Ein stiller Abend am Wasser",
    minuten: 5,
    audio: "",
    text: [
      "Mach es dir bequem. Lass die Schultern sinken, und lass deinen Atem so kommen, wie er kommen möchte.",
      "Stell dir einen schmalen Weg vor, der durch hohes Gras führt. Es ist früher Abend, die Luft ist mild, und der Tag liegt hinter dir.",
      "Am Ende des Weges steht ein kleines Haus aus hellem Holz. Dahinter liegt ein See, ganz ruhig, glatt wie ein Spiegel.",
      "Du gehst langsam. Niemand wartet. Nichts muss heute noch erledigt werden.",
      "Vor dem Haus steht eine Bank. Du setzt dich, und das Holz ist noch warm von der Sonne.",
      "Über dem Wasser wird der Himmel erst golden, dann rosa, dann ein weiches Blau. Jede Farbe lässt sich Zeit.",
      "Ein Vogel zieht eine letzte Runde über den See und verschwindet zwischen den Bäumen. Dann ist es still.",
      "Mit jedem Ausatmen wird dein Körper ein wenig schwerer. Die Füße. Die Beine. Der Rücken, der sich anlehnen darf.",
      "Im Haus brennt ein kleines Licht. Drinnen wartet ein Bett mit einer weichen Decke, frisch und kühl.",
      "Du gehst hinein, legst dich hin und hörst durch das offene Fenster das leise Wasser am Ufer.",
      "Ein. Und aus. Der See atmet mit dir.",
      "Was heute war, darf am Ufer liegen bleiben. Es ist morgen noch da, wenn du es brauchst. Jetzt nicht.",
      "Die Nacht legt sich wie eine zweite Decke über das Haus. Du bist sicher. Du darfst loslassen.",
      "Schlaf gut.",
    ],
  },
  {
    id: "garten",
    t: "Der Garten im Mondlicht",
    s: "Ein Spaziergang, der immer langsamer wird",
    minuten: 5,
    audio: "",
    text: [
      "Schließ die Augen und atme einmal tief aus. Mehr brauchst du jetzt nicht zu tun.",
      "Vor dir öffnet sich ein altes Gartentor. Es quietscht nicht. Es gleitet einfach auf, als hätte es dich erwartet.",
      "Der Garten liegt im Mondlicht. Alles ist silbern: die Wege, die Blätter, die runden Steine am Rand.",
      "Du gehst barfuß über kühles, weiches Moos. Jeder Schritt ist ein bisschen langsamer als der davor.",
      "Links von dir duftet Lavendel. Rechts stehen weiße Rosen, die im Dunkeln fast leuchten.",
      "In der Mitte des Gartens plätschert ein kleiner Brunnen. Das Wasser fällt gleichmäßig, Tropfen für Tropfen.",
      "Du setzt dich an den Rand und hältst eine Hand ins Wasser. Es ist kühl und klar.",
      "Alles, was du heute getragen hast, darfst du hier abwaschen. Die Eile. Die Gedanken. Die Stimmen der anderen.",
      "Das Wasser nimmt es mit, ohne zu fragen.",
      "Unter einem alten Baum hängt eine Hängematte. Du legst dich hinein, und sie schaukelt ganz sacht.",
      "Über dir bewegen sich die Blätter. Zwischen ihnen siehst du einzelne Sterne, still und weit weg.",
      "Hin. Und her. Hin. Und her. Dein Atem findet denselben Rhythmus.",
      "Der Garten passt auf dich auf. Du musst heute Nacht nichts mehr bewachen.",
      "Schlaf gut.",
    ],
  },
  {
    id: "zug",
    t: "Der Nachtzug",
    s: "Sanftes Rollen durch eine schlafende Landschaft",
    minuten: 5,
    audio: "",
    text: [
      "Leg dich so hin, wie es für dich am angenehmsten ist. Lass den Kiefer locker und die Stirn weich werden.",
      "Du sitzt in einem Nachtzug. Dein Abteil gehört dir allein, mit einem breiten Bett am Fenster.",
      "Der Zug fährt langsam an. Ganz gleichmäßig. Ein leises, tiefes Rollen unter dir.",
      "Draußen zieht eine Landschaft vorbei: dunkle Felder, ein einzelner Hof mit einem warmen Fenster, eine Reihe Pappeln.",
      "Du musst nicht wissen, wohin der Zug fährt. Jemand anderes kümmert sich heute um den Weg.",
      "Die Decke ist schwer und weich. Das Kissen ist kühl. Der Zug wiegt dich, ohne dass du etwas dafür tun musst.",
      "Ein kleiner Bahnhof gleitet vorbei, leer und friedlich, mit einer einzigen Laterne.",
      "Dann wieder Dunkelheit, weit und ruhig. Hinter den Hügeln liegt der Mond.",
      "Mit jedem Kilometer bleibt etwas vom Tag zurück. Ein Gespräch. Eine Aufgabe. Eine Sorge. Sie steigen einfach aus.",
      "Dein Atem wird langsamer. Das Rollen wird leiser. Die Gedanken werden zu Bildern, und die Bilder werden weich.",
      "Der Zug fährt durch einen Wald. Die Bäume stehen dicht und halten die Nacht ganz still.",
      "Du bist unterwegs und trotzdem geborgen. Am Morgen kommst du an, ausgeruht, genau dort, wo du sein sollst.",
      "Bis dahin gibt es nichts zu tun.",
      "Schlaf gut.",
    ],
  },
];
