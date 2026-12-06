// programme.js — smile2go
// Geführte Programme: jeden Tag ein Impuls und eine Übung, die an ihren Ort in der App führt.
//
// NEUES PROGRAMM = ein Eintrag in PROGRAMME. `tage` ist die Liste der Tage, je:
//   t       Titel des Tages
//   impuls  ein, zwei Sätze zum Tag
//   uebung  { label, nav } — nav ist ein Bildschirm der App (wie go() in App.jsx),
//           z. B. meditation, achtsamkeit, dankbarkeit, qigong, mantra, loslassen,
//           schlaf, tagebuch, gefuehle, metime
// Pro Kalendertag kann ein Tag abgeschlossen werden. Pausen kosten nichts.
// Dies ist Selbstfürsorge, kein Ersatz für Therapie oder ärztliche Hilfe.
const u = (label, nav) => ({ label, nav });

export const PROGRAMME = [
  {
    id: "stress7",
    t: "7 Tage weniger Stress",
    s: "Jeden Tag zehn Minuten, die dich herunterholen.",
    ikon: "welle",
    tage: [
      { t: "Ankommen", impuls: "Stress beginnt im Körper, lange bevor der Kopf ihn bemerkt. Heute nimmst du nur wahr, wo du gerade bist.", uebung: u("Zwei Minuten Atem", "meditation") },
      { t: "Den Körper fragen", impuls: "Wo sitzt die Anspannung heute — Schultern, Kiefer, Bauch? Benennen reicht. Ändern musst du nichts.", uebung: u("Körperreise in der Achtsamkeit", "achtsamkeit") },
      { t: "Gefühle sortieren", impuls: "Hinter „gestresst“ steckt meist etwas Genaueres: überfordert, gehetzt, allein gelassen. Finde heute das genaue Wort.", uebung: u("Gefühlskompass öffnen", "gefuehle") },
      { t: "In Bewegung kommen", impuls: "Der Körper baut Stress ab, wenn er sich bewegen darf. Zehn ruhige Minuten genügen.", uebung: u("Qigong am Morgen", "qigong") },
      { t: "Etwas abgeben", impuls: "Nicht alles, was du trägst, gehört dir. Was darf heute gehen — eine Erwartung, eine Aufgabe, ein Gedanke?", uebung: u("Loslassen", "loslassen") },
      { t: "Zeit nur für dich", impuls: "Erholung passiert nicht von allein, sie braucht einen Platz im Tag. Nimm dir heute einen kleinen, festen Moment.", uebung: u("Me-Time planen", "metime") },
      { t: "Den Abend schützen", impuls: "Guter Schlaf ist der stärkste Stresspuffer. Lass den Tag heute bewusst ausklingen.", uebung: u("Schlafgeschichte hören", "schlaf") },
    ],
  },
  {
    id: "selbstwert21",
    t: "21 Tage Selbstwert",
    s: "Drei Wochen: dich sehen, dich annehmen, für dich einstehen.",
    ikon: "herz",
    tage: [
      // Woche 1 — Dich sehen
      { t: "Wo stehst du?", impuls: "Selbstwert ist kein Gefühl, das man hat oder nicht hat. Er wächst mit dem, was du täglich über dich denkst. Schau heute ehrlich hin.", uebung: u("Eintrag im Journal", "tagebuch") },
      { t: "Was heute gut war", impuls: "Dein Blick ist geübt darin, Fehler zu finden. Trainiere heute die andere Richtung.", uebung: u("Drei Dinge Dankbarkeit", "dankbarkeit") },
      { t: "Die kritische Stimme", impuls: "Wessen Stimme hörst du, wenn du dich kritisierst? Oft ist es nicht deine eigene. Schreib auf, was sie sagt.", uebung: u("Eintrag im Journal", "tagebuch") },
      { t: "Dein Körper trägt dich", impuls: "Heute geht es nicht darum, wie dein Körper aussieht, sondern was er jeden Tag für dich tut.", uebung: u("Körperreise in der Achtsamkeit", "achtsamkeit") },
      { t: "Ein Satz für dich", impuls: "Such dir einen Satz, den du dir selbst glauben möchtest. Er muss noch nicht wahr klingen — nur möglich.", uebung: u("Mantra-Raum", "mantra") },
      { t: "Gefühle sind erlaubt", impuls: "Wer sich jedes unangenehme Gefühl verbietet, verbietet sich ein Stück von sich selbst. Was ist heute da?", uebung: u("Gefühlskompass öffnen", "gefuehle") },
      { t: "Erste Woche", impuls: "Sieben Tage hast du dich angeschaut, ohne wegzusehen. Was ist dir aufgefallen?", uebung: u("Eintrag im Journal", "tagebuch") },
      // Woche 2 — Dich annehmen
      { t: "Freundlich mit dir", impuls: "Sprich heute mit dir, wie du mit deiner besten Freundin sprechen würdest. Nur einen Tag lang.", uebung: u("Zwei Minuten Atem", "meditation") },
      { t: "Was du nicht ändern musst", impuls: "Nenn drei Eigenschaften, die du an dir lange verbessern wolltest — und frag dich, wem sie eigentlich nicht gefallen.", uebung: u("Eintrag im Journal", "tagebuch") },
      { t: "Alte Lasten", impuls: "Manche Urteile über dich sind sehr alt. Du darfst sie heute zurückgeben.", uebung: u("Loslassen", "loslassen") },
      { t: "In deiner Kraft", impuls: "Selbstwert spürt man im Körper: aufrechter Stand, ruhiger Atem. Bewegung hilft, dort anzukommen.", uebung: u("Qigong", "qigong") },
      { t: "Zeit, die dir gehört", impuls: "Wer sich selbst wichtig ist, plant sich ein. Nicht als Belohnung — als Selbstverständlichkeit.", uebung: u("Me-Time planen", "metime") },
      { t: "Danke an dich", impuls: "Heute geht der Dank nicht an andere. Wofür bist du dir selbst dankbar?", uebung: u("Drei Dinge Dankbarkeit", "dankbarkeit") },
      { t: "Zweite Woche", impuls: "Was hat sich im Ton verändert, in dem du mit dir sprichst? Schon ein wenig ist viel.", uebung: u("Eintrag im Journal", "tagebuch") },
      // Woche 3 — Für dich einstehen
      { t: "Dein Nein", impuls: "Wo hast du zuletzt Ja gesagt und Nein gemeint? Ein Nein zu anderen ist oft ein Ja zu dir.", uebung: u("Eintrag im Journal", "tagebuch") },
      { t: "Was du brauchst", impuls: "Bedürfnisse zu haben macht dich nicht anstrengend. Finde heute heraus, was du gerade brauchst.", uebung: u("Gefühlskompass öffnen", "gefuehle") },
      { t: "Ein kleiner mutiger Schritt", impuls: "Sag heute einmal, was du wirklich denkst, oder bitte um etwas. Klein genügt.", uebung: u("Mantra-Raum", "mantra") },
      { t: "Ruhe ist kein Luxus", impuls: "Du musst dir Erholung nicht verdienen. Geh heute früher zur Ruhe als sonst.", uebung: u("Schlafgeschichte hören", "schlaf") },
      { t: "Was du kannst", impuls: "Schreib zehn Dinge auf, die du gut kannst. Auch die, die du für selbstverständlich hältst.", uebung: u("Eintrag im Journal", "tagebuch") },
      { t: "Ein Brief an dich", impuls: "Schreib dir selbst, was du in diesen Wochen über dich gelernt hast — für einen Tag, an dem du es vergisst.", uebung: u("Journal & Zukunftsbrief", "tagebuch") },
      { t: "Du bleibst dran", impuls: "Selbstwert ist kein Ziel, das man erreicht, sondern eine Art, mit sich umzugehen. Du hast 21 Tage geübt. Das bleibt.", uebung: u("Drei Dinge Dankbarkeit", "dankbarkeit") },
    ],
  },
];

export const PUNKTE_TAG = 15;
export const PUNKTE_ABSCHLUSS = 50;

// Stand eines Programms: welcher Tag ist dran, ist heute schon erledigt, ist es fertig.
export function programmStand(p, fort, heute) {
  const f = fort || null;
  const erledigt = f?.tag || 0;
  const fertig = erledigt >= p.tage.length;
  const heuteGemacht = !!f && f.letzter === heute;
  return { gestartet: !!f, erledigt, fertig, heuteGemacht, tagNr: Math.min(erledigt + (heuteGemacht ? 0 : 1), p.tage.length) };
}
