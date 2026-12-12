// challenges.js — smile2go
// Liste der Challenges für die Seite „Challenges“ (Knopf links unter dem Titelbild auf Heute).
//
// NEUE CHALLENGE = ein Eintrag in CHALLENGES. Felder:
//   id           eindeutig, ohne Leerzeichen
//   titel        Name der Challenge
//   von          Name auf der Challenge-Karte
//   eroeffnetVon optional: abweichender Name in den Details
//   thema        Thema, z. B. „Dankbarkeit“, „Bewegung“
//   beschreibung was man tut, in ein, zwei Sätzen
//   ablauf       optional: Liste der Schritte
//   dauer        z. B. „21 Tage“
//   punkte       Lichtpunkte, als Text („bis zu 441 Lichtpunkte“)
//   belohnung    optional: was es am Ende gibt
//   start, ende  optional: Datum JJJJ-MM-TT; nach `ende` steht die Challenge unter „Beendet“
//   link         { nav: "<bildschirm>" } öffnet einen Bereich der App,
//                { url: "https://…" } öffnet einen externen Link (z. B. WhatsApp, Zoom)
export const CHALLENGES = [
  {
    id: "dankbarkeit21",
    titel: "Dankbarkeits-Challenge",
    von: "Anja Kretschmer",
    eroeffnetVon: "S2G- ILHO",
    thema: "Dankbarkeit",
    beschreibung: "21 Tage lang hältst du deine Dankbarkeiten fest. Du kannst sie eintippen oder einsprechen. Jeden Tag kommt eine dazu.",
    ablauf: ["Tag 1: eine Dankbarkeit", "Tag 4: vier Dankbarkeiten", "Tag 21: einundzwanzig Dankbarkeiten"],
    dauer: "21 Tage",
    punkte: "10 + Tageszahl pro Tag · bis zu 441 Lichtpunkte",
    belohnung: "",
    start: "2026-12-14", // bis dahin in der Community verschlossen mit Countdown (Wunsch ilho, 09.12.2026)
    link: { nav: "aufgaben" },
  },
];
