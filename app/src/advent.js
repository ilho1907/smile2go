// advent.js — smile2go
// Monatsaktion Dezember: Adventskalender „24 Lichtmomente“.
// Jeden Tag öffnet sich ein Türchen (1.–24.12.). Verpasste Türchen bleiben offen —
// man kann sie nachholen. Jedes Türchen gibt einen Stern und Lichtpunkte.
// Geöffnete Türchen stehen in prefs.advent[<Jahr>] = [1, 2, …].
// uebung.nav = Bildschirm der App (wie go() in App.jsx).
const t = (impuls, label, nav) => ({ impuls, uebung: { label, nav } });

export const ADVENT_PUNKTE = 5;
export const ADVENT_BONUS = 60;   // wenn alle 24 Sterne gesammelt sind
export const ADVENT_TUEREN = [
  t("Der Dezember beginnt. Was soll in diesem Monat leiser werden?", "Zwei Minuten Atem", "meditation"),
  t("Zünde heute eine Kerze an und schau eine Minute nur in die Flamme.", "Achtsamkeit", "achtsamkeit"),
  t("Wem bist du in diesem Jahr dankbar, ohne es je gesagt zu haben?", "Drei Dinge Dankbarkeit", "dankbarkeit"),
  t("Ein warmes Getränk, beide Hände um die Tasse. Mehr nicht.", "Me-Time planen", "metime"),
  t("Was hast du dieses Jahr geschafft, das du dir vor zwölf Monaten nicht zugetraut hättest?", "Eintrag im Journal", "tagebuch"),
  t("Heute darf etwas unerledigt bleiben. Entscheide bewusst, was.", "Loslassen", "loslassen"),
  t("Geh fünf Minuten nach draußen und zähl, wie viele Lichter du siehst.", "Achtsamkeit", "achtsamkeit"),
  t("Welcher Satz würde dir heute gut tun? Sag ihn dir selbst.", "Mantra-Raum", "mantra"),
  t("Streck dich einmal ganz lang. Dein Körper trägt dich durch diesen Monat.", "Qigong", "qigong"),
  t("Wie geht es dir wirklich? Nicht „gut“ — das genaue Wort.", "Gefühlskompass", "gefuehle"),
  t("Schreib einer Frau, die dir wichtig ist, einen Satz. Nur einen.", "Community", "community"),
  t("Halbzeit. Was wünschst du dir für die zweite Hälfte des Advents?", "Eintrag im Journal", "tagebuch"),
  t("Heute früh ins Bett. Schlaf ist auch ein Geschenk.", "Schlafgeschichte hören", "schlaf"),
  t("Welche Erwartung an die Feiertage darf kleiner werden?", "Loslassen", "loslassen"),
  t("Drei Dinge, die heute schön waren — auch die ganz kleinen.", "Drei Dinge Dankbarkeit", "dankbarkeit"),
  t("Atme zehnmal langsam aus. Länger aus als ein.", "Zwei Minuten Atem", "meditation"),
  t("Was möchtest du im alten Jahr zurücklassen?", "Loslassen", "loslassen"),
  t("Zieh eine Karte und nimm ihre Botschaft mit in den Tag.", "Orakel", "orakel"),
  t("Wer hat dir dieses Jahr gutgetan? Was hast du von ihr gelernt?", "Eintrag im Journal", "tagebuch"),
  t("Zehn ruhige Minuten Bewegung, bevor der Trubel beginnt.", "Qigong", "qigong"),
  t("Die längste Nacht des Jahres. Ab morgen wird es wieder heller.", "Schlafklänge", "schlaf"),
  t("Was wünschst du dir — nicht als Geschenk, sondern für dich?", "Mantra-Raum", "mantra"),
  t("Fast geschafft. Heute nichts planen, nur einen Moment still sein.", "Achtsamkeit", "achtsamkeit"),
  t("Du hast dir 24 Tage lang einen Moment geschenkt. Das ist das Licht, das bleibt.", "Drei Dinge Dankbarkeit", "dankbarkeit"),
];

// Läuft die Aktion gerade? Sichtbar den ganzen Dezember; Türchen 1–24.
export function adventStand(prefs, jetzt = new Date()) {
  const aktiv = jetzt.getMonth() === 11;
  const jahr = jetzt.getFullYear();
  const offen = (prefs?.advent?.[jahr] || []).filter((n) => n >= 1 && n <= 24);
  const heute = aktiv ? Math.min(jetzt.getDate(), 24) : 0;
  return { aktiv, jahr, offen, heute, heuteOffen: offen.includes(heute), fertig: offen.length >= 24 };
}
