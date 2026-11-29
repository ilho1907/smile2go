// wetter.js — smile2go
// Echtes Wetter für ilho, damit er nichts erfinden muss.
// Quelle: Open-Meteo (kostenlos, ohne Schlüssel). Übertragen wird nur der
// Ortsname bzw. die Koordinaten des Ortes — nichts über die Nutzerin.

const WETTER_FRAGE = /\b(wetter|temperatur|regen|regnet|schnee|schneit|sonnig|sonne scheint|gewitter|wie (kalt|warm)|grad\b|regenschirm|jacke anziehen|hava|weather)/i;

export const istWetterFrage = (text) => WETTER_FRAGE.test(String(text || ""));

const FUELL = /\b(heute|morgen|jetzt|gerade|aktuell|bitte|denn|so|eigentlich|gerad)\b/gi;

// „wie ist das wetter in münchen heute?" → „münchen"
export function ortAus(text) {
  const m = String(text || "").match(/\b(?:in|für|fuer|bei|nach|um)\s+([A-Za-zÄÖÜäöüßéèçğışİ][A-Za-zÄÖÜäöüßéèçğışİ .\-]{1,40})/i);
  if (!m) return "";
  return m[1].replace(FUELL, " ").replace(/[?.!,]/g, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 3).join(" ");
}

const CODES = {
  0: "klar", 1: "überwiegend klar", 2: "teils bewölkt", 3: "bedeckt",
  45: "Nebel", 48: "Nebel mit Reif", 51: "leichter Nieselregen", 53: "Nieselregen", 55: "starker Nieselregen",
  56: "gefrierender Niesel", 57: "gefrierender Niesel", 61: "leichter Regen", 63: "Regen", 65: "starker Regen",
  66: "gefrierender Regen", 67: "gefrierender Regen", 71: "leichter Schneefall", 73: "Schneefall", 75: "starker Schneefall",
  77: "Schneegriesel", 80: "Regenschauer", 81: "Regenschauer", 82: "heftige Regenschauer",
  85: "Schneeschauer", 86: "starke Schneeschauer", 95: "Gewitter", 96: "Gewitter mit Hagel", 99: "Gewitter mit Hagel",
};

async function holeJson(url) {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const t = ctrl ? setTimeout(() => ctrl.abort(), 6000) : null;
  try {
    const r = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
    return r.ok ? await r.json() : null;
  } catch { return null; } finally { if (t) clearTimeout(t); }
}

/* Liefert eine kurze Zeile für den System-Prompt — oder einen Hinweis, was fehlt. */
export async function wetterKontext(text, standardOrt = "") {
  const ort = ortAus(text) || standardOrt;
  if (!ort) {
    return "\n\nWETTER: Sie fragt nach dem Wetter, hat aber keinen Ort genannt. Frag sie freundlich, für welche Stadt — erfinde nichts.";
  }
  const geo = await holeJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(ort)}&count=1&language=de&format=json`);
  const g = geo?.results?.[0];
  if (!g) return `\n\nWETTER: Den Ort „${ort}" konnte ich nicht finden. Sag ihr das ehrlich und frag nach — erfinde keine Werte.`;
  const w = await holeJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}` +
    "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation" +
    "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&forecast_days=2&timezone=auto",
  );
  if (!w?.current) return "\n\nWETTER: Die Wetterdaten sind gerade nicht erreichbar. Sag ihr das ehrlich — erfinde keine Werte.";
  const c = w.current, d = w.daily || {};
  const rund = (x) => (typeof x === "number" ? Math.round(x) : "?");
  const heute = `heute ${rund(d.temperature_2m_min?.[0])} bis ${rund(d.temperature_2m_max?.[0])} °C, Regenwahrscheinlichkeit ${d.precipitation_probability_max?.[0] ?? "?"} %`;
  const morgen = d.temperature_2m_max?.[1] != null
    ? `; morgen ${rund(d.temperature_2m_min?.[1])} bis ${rund(d.temperature_2m_max?.[1])} °C, ${CODES[d.weather_code?.[1]] || ""}, Regen ${d.precipitation_probability_max?.[1] ?? "?"} %`
    : "";
  return `\n\nWETTER (echte Daten von Open-Meteo, Stand ${c.time?.slice(11, 16) || "jetzt"} Ortszeit) für ${g.name}${g.country ? `, ${g.country}` : ""}: ` +
    `jetzt ${rund(c.temperature_2m)} °C (gefühlt ${rund(c.apparent_temperature)} °C), ${CODES[c.weather_code] || "—"}, Wind ${rund(c.wind_speed_10m)} km/h; ${heute}${morgen}.` +
    " Nenne diese Werte kurz und natürlich. Verbinde sie, wenn es passt, mit einer kleinen Idee aus der App (z. B. Spaziergang, Achtsamkeit drinnen) — ohne ihr Gefühle zu unterstellen.";
}
