// serie.js — smile2go
// Die Serie („Tage in Folge“), die verzeiht.
//
// Ein Tag zählt, sobald sie an dem Tag etwas in der App getan hat (Lichtpunkte bekommen).
// Verpasste Tage zerstören die Serie nicht sofort: Joker überbrücken sie automatisch.
//   Start: 2 Joker · alle 7 Serientage kommt einer dazu · höchstens 3.
// Reichen die Joker nicht, beginnt eine neue Serie bei 1 — die beste Serie bleibt stehen.
// Gespeichert in prefs.serie: { tage, letzter: "JJJJ-MM-TT", joker, beste }.
export const JOKER_START = 2;
export const JOKER_MAX = 3;

export const tagISO = (d = new Date()) => {
  const z = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};
const tageZwischen = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);

// Stand zum Anzeigen — ändert nichts.
export function serieStand(serie, heute = tagISO()) {
  const s = serie || {};
  const joker = typeof s.joker === "number" ? s.joker : JOKER_START;
  if (!s.letzter) return { tage: 0, joker, beste: s.beste || 0, heuteAktiv: false, verpasst: 0 };
  const verpasst = Math.max(0, tageZwischen(s.letzter, heute) - 1);
  return {
    tage: verpasst > joker ? 0 : s.tage || 0,
    joker,
    beste: s.beste || s.tage || 0,
    heuteAktiv: s.letzter === heute,
    verpasst,
  };
}

// Nach einer Aktivität: neue Serie + Meldung (oder geaendert: false, wenn heute schon gezählt).
export function serieNachAktivitaet(serie, heute = tagISO()) {
  const s = serie || {};
  let joker = typeof s.joker === "number" ? s.joker : JOKER_START;
  if (!s.letzter) return { geaendert: true, meldung: null, serie: { tage: 1, letzter: heute, joker, beste: Math.max(1, s.beste || 0) } };
  const abstand = tageZwischen(s.letzter, heute);
  if (abstand <= 0) return { geaendert: false, meldung: null, serie: s };
  const verpasst = abstand - 1;
  let tage; let meldung = null;
  if (verpasst === 0) tage = (s.tage || 0) + 1;
  else if (verpasst <= joker) {
    joker -= verpasst;
    tage = (s.tage || 0) + 1;
    meldung = `${verpasst === 1 ? "Ein Joker hat" : verpasst + " Joker haben"} deine Serie geschützt — ${tage} Tage.`;
  } else {
    tage = 1;
    meldung = "Schön, dass du wieder da bist. Eine neue Serie beginnt.";
  }
  if (tage % 7 === 0 && joker < JOKER_MAX) {
    joker += 1;
    meldung = `${tage} Tage Serie — du bekommst einen Joker dazu.`;
  }
  return { geaendert: true, meldung, serie: { tage, letzter: heute, joker, beste: Math.max(tage, s.beste || 0) } };
}
