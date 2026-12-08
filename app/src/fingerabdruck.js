/* ─────────────────────────────────────────────
   Fingerabdruck (SHA-256) und OpenTimestamps-Beleg
   Die Datei verlässt dafür nie das Gerät: gerechnet wird im Browser,
   gespeichert wird nur der Fingerabdruck (64 Zeichen).
   ───────────────────────────────────────────── */

export const OTS_KALENDER = [
  "https://a.pool.opentimestamps.org",
  "https://b.pool.opentimestamps.org",
  "https://a.pool.eternitywall.com",
];

const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
const ausHex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));

// SHA-256 einer Datei, eines Blobs oder eines Textes → 64 Hex-Zeichen
export async function sha256(eingabe) {
  const daten = typeof eingabe === "string" ? new TextEncoder().encode(eingabe) : await eingabe.arrayBuffer();
  return hex(await crypto.subtle.digest("SHA-256", daten));
}

export const artAusMime = (mime = "", name = "") => {
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("image/")) return "foto";
  if (mime.startsWith("audio/")) return "audio";
  if (mime.startsWith("text/") || /\.(txt|md)$/i.test(name)) return "text";
  if (/pdf|word|document|presentation|sheet/.test(mime)) return "dokument";
  return "datei";
};

const zuBase64 = (bytes) => { let s = ""; bytes.forEach((b) => (s += String.fromCharCode(b))); return btoa(s); };
const ausBase64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

// Fingerabdruck an einen OpenTimestamps-Kalender schicken. Der Kalender bündelt
// ihn in die Bitcoin-Blockchain (nach einigen Stunden endgültig). Zurück kommt
// der vorläufige Beleg; die .ots-Datei daraus prüft man auf opentimestamps.org.
export async function otsVersiegeln(hash) {
  let letzterFehler = null;
  for (const kalender of OTS_KALENDER) {
    try {
      const antwort = await fetch(`${kalender}/digest`, {
        method: "POST",
        headers: { Accept: "application/vnd.opentimestamps.v1" },
        body: ausHex(hash),
      });
      if (!antwort.ok) throw new Error(`Kalender antwortet ${antwort.status}`);
      const beleg = new Uint8Array(await antwort.arrayBuffer());
      if (!beleg.length) throw new Error("Leere Antwort");
      return { beleg: zuBase64(beleg), kalender };
    } catch (e) { letzterFehler = e; }
  }
  throw new Error("Kein Zeitstempel-Kalender erreichbar" + (letzterFehler ? `: ${letzterFehler.message}` : ""));
}

// .ots-Datei (Detached Timestamp File) aus Fingerabdruck + Kalender-Beleg bauen
const OTS_KOPF = [0x00, ...new TextEncoder().encode("OpenTimestamps"), 0x00, 0x00, ...new TextEncoder().encode("Proof"), 0x00, 0xbf, 0x89, 0xe2, 0xe8, 0x84, 0xe8, 0x92, 0x94];
export function otsDatei(hash, belegB64) {
  const teile = [new Uint8Array(OTS_KOPF), new Uint8Array([0x01, 0x08]), ausHex(hash), ausBase64(belegB64)];
  return new Blob(teile, { type: "application/vnd.opentimestamps.v1" });
}

export function herunterladen(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
