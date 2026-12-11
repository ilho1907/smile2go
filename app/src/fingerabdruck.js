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

// Urheberinnen-Karte: alle Werke einer Expertin mit Fingerabdruck, Datum und
// Siegel als druckbare Seite (Drucken → „Als PDF sichern“). Sie bekommt damit
// den Nachweis in die eigene Hand — unabhängig davon, ob es smile2go gibt.
export function urheberKarteDrucken({ name, profil = null, eintraege = [] }) {
  const w = window.open("", "_blank");
  if (!w) return false;
  const esc = (t) => String(t ?? "–").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ja = (b) => (b ? "ja" : "nein");
  const tag = (iso) => new Date(iso).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const rechte = (z) => `App: ${ja(z.erlaubnis_app)} · KI: ${ja(z.erlaubnis_ki)} · Werbung: ${ja(z.erlaubnis_werbung)}${z.umsatz_anteil != null ? ` · Anteil: ${esc(z.umsatz_anteil)} %` : ""}`;
  w.document.write(`<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Urheberinnen-Karte · ${esc(name)}</title>
<style>body{font-family:Georgia,serif;color:#2E2430;max-width:760px;margin:40px auto;padding:0 24px;line-height:1.5}
.karte{border:1.5px solid #C9A0C2;border-radius:18px;padding:22px 24px;background:#FCF1F8}
h1{font-weight:400;font-size:28px;margin:2px 0 6px}.k{font-family:system-ui,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8E4C85;font-weight:700}
.z{font-family:system-ui,sans-serif;font-size:13px;color:#4A3B4A}table{width:100%;border-collapse:collapse;margin:20px 0 8px;font-family:system-ui,sans-serif;font-size:12.5px}
th{text-align:left;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#7A6B7A;border-bottom:1.5px solid #C9A0C2;padding:6px}
td{border-bottom:1px solid #EFDFEC;padding:8px 6px;vertical-align:top}code{font-size:10.5px;word-break:break-all;color:#4A3B4A}p.h{font-family:system-ui,sans-serif;font-size:11.5px;color:#7A6B7A}
@media print{body{margin:18px auto}.karte{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style></head><body>
<div class="karte"><div class="k">smile2go · Urheberinnen-Karte</div><h1>${esc(name)}</h1>
<div class="z">smile2go hält für deine Videos, Workbooks und Kurse einen fälschungssicheren Nachweis – zum Schutz deines Urheberrechts.</div>
${profil ? `<div class="z" style="margin-top:10px">Aktuell für neue Werke vereinbart – Rechte bei: <b>${esc(profil.rechte_bei || "Urheberin")}</b> · ${rechte(profil)}${profil.vertrag ? ` · ${esc(profil.vertrag)}` : ""}. Für jedes Werk gilt, was am Tag des Eintrags festgehalten wurde (siehe Tabelle).</div>` : ""}</div>
<table><tr><th>Werk</th><th>Eingetragen</th><th>Festgehaltene Rechte</th><th>Fingerabdruck (SHA-256)</th><th>Siegel</th></tr>
${eintraege.map((z) => `<tr><td><b>${esc(z.titel)}</b>${z.einstiegswerk ? " · Einstiegswerk" : ""}<br>${esc(z.art)}${z.dateiname ? ` · ${esc(z.dateiname)}` : ""}</td><td>${esc(tag(z.erfasst_am))}</td><td>${rechte(z)}${z.vertrag ? `<br>${esc(z.vertrag)}` : ""}</td><td><code>${esc(z.sha256)}</code></td><td>${z.ots_beleg ? `ja, ${esc(tag(z.ots_am))}` : "in Arbeit"}</td></tr>`).join("") || `<tr><td colspan="5">Noch keine Werke eingetragen.</td></tr>`}
</table>
<p class="h"><b>So nutzt du diese Karte:</b> Bewahre sie zusammen mit deinen Originaldateien auf. Wer behauptet, ein Werk stamme nicht von dir oder sei jünger, dem zeigst du die Originaldatei: Ihr Fingerabdruck (z. B. mit <code>shasum -a 256 datei</code> gerechnet) stimmt mit dem hier überein – schon ein geändertes Byte ergäbe einen völlig anderen Wert. Zu jedem Werk mit Siegel gibt es eine .ots-Datei; zusammen mit dem Original auf opentimestamps.org hochgeladen zeigt sie, in welchem Bitcoin-Block der Fingerabdruck verankert ist – unabhängig von smile2go prüfbar.</p>
<p class="h">Stand: ${esc(tag(new Date().toISOString()))} · ${eintraege.length} ${eintraege.length === 1 ? "Werk" : "Werke"}. Die Karte belegt Existenz und Inhalt der Dateien zu einem Zeitpunkt. Sie ersetzt keine rechtliche Prüfung.</p>
<script>window.print()</script></body></html>`);
  w.document.close();
  return true;
}
