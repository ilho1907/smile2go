// haptik.js — smile2go
// Kleine Vibration als Rückmeldung (Punkte, Abschluss, Türchen).
// Geht nur, wo der Browser es erlaubt (Android). iPhones unterstützen das im
// Web nicht — dort passiert einfach nichts.
const MUSTER = { tipp: 12, punkt: [18, 40, 18], erfolg: [20, 50, 20, 50, 60] };
export function haptik(art = "tipp") {
  try { navigator.vibrate?.(MUSTER[art] || MUSTER.tipp); } catch { /* ohne Vibration weiter */ }
}
