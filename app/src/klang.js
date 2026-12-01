// klang.js — smile2go
// Schlafklänge, im Gerät erzeugt: kein Download, keine Lizenz, keine Kosten.
// Jeder Klang ist eine 24-Sekunden-Schleife (WAV), die nahtlos wiederholt wird.
// Abgespielt wird über ein <audio>-Element, damit der Klang auch bei gesperrtem
// Bildschirm weiterlaufen kann.
const SR = 22050;      // Abtastrate
const DAUER = 24;      // Sekunden Schleife
const BLENDE = 2;      // Sekunden Überblendung für die Naht

const rauschen = (n, farbe) => {
  const x = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0, braun = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    if (farbe === "braun") { braun = (braun + 0.02 * w) / 1.02; x[i] = braun * 3.5; }
    else if (farbe === "rosa") {
      b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
      x[i] = (b0 + b1 + b2 + w * 0.1848) * 0.22;
    } else x[i] = w;
  }
  return x;
};

// Ende in den Anfang blenden: die Schleife hat danach keine hörbare Naht.
const nahtlos = (x) => {
  const f = BLENDE * SR, n = x.length - f, y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (i < f) { const a = i / f; y[i] = x[i] * Math.sqrt(a) + x[n + i] * Math.sqrt(1 - a); }
    else y[i] = x[i];
  }
  return y;
};

const BAUEN = {
  braun: () => nahtlos(rauschen((DAUER + BLENDE) * SR, "braun")),
  regen: () => {
    const y = nahtlos(rauschen((DAUER + BLENDE) * SR, "rosa"));
    const hell = rauschen(y.length, "weiss");
    for (let i = 0; i < y.length; i++) y[i] = y[i] * 0.75 + hell[i] * 0.07 * (0.6 + 0.4 * Math.random());
    return y;
  },
  // Wellen: alle 8 Sekunden eine — 24 Sekunden sind genau drei Wellen.
  meer: () => {
    const y = nahtlos(rauschen((DAUER + BLENDE) * SR, "braun"));
    const zisch = nahtlos(rauschen((DAUER + BLENDE) * SR, "rosa"));
    for (let i = 0; i < y.length; i++) {
      const t = i / SR, welle = Math.pow(Math.sin(Math.PI * t / 8), 2);
      y[i] = y[i] * (0.25 + 0.75 * welle) + zisch[i] * 0.22 * welle * welle;
    }
    return y;
  },
  wind: () => {
    const y = nahtlos(rauschen((DAUER + BLENDE) * SR, "braun"));
    const hoch = nahtlos(rauschen((DAUER + BLENDE) * SR, "rosa"));
    for (let i = 0; i < y.length; i++) {
      const t = i / SR;
      const boe = 0.5 + 0.5 * Math.sin(2 * Math.PI * t / 12) * Math.sin(2 * Math.PI * t / 8 + 1);
      y[i] = y[i] * (0.45 + 0.4 * boe) + hoch[i] * 0.3 * boe * boe;
    }
    return y;
  },
};

const alsWav = (y) => {
  let max = 0;
  for (let i = 0; i < y.length; i++) max = Math.max(max, Math.abs(y[i]));
  const k = max ? 0.8 / max : 1;
  const buf = new ArrayBuffer(44 + y.length * 2), v = new DataView(buf);
  const txt = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  txt(0, "RIFF"); v.setUint32(4, 36 + y.length * 2, true); txt(8, "WAVEfmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  txt(36, "data"); v.setUint32(40, y.length * 2, true);
  for (let i = 0; i < y.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, y[i] * k)) * 32767, true);
  return new Blob([buf], { type: "audio/wav" });
};

const fertig = {};
// Adresse des Klangs für ein <audio>-Element. Wird beim ersten Mal erzeugt, dann gemerkt.
export function klangUrl(art) {
  if (!BAUEN[art]) return "";
  if (!fertig[art]) fertig[art] = URL.createObjectURL(alsWav(BAUEN[art]()));
  return fertig[art];
}
