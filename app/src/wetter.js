// wetter.js — smile2go
// Echtes Wetter für ilho, damit er nichts erfinden muss.
// Quelle: Open-Meteo (kostenlos, ohne Schlüssel). Übertragen wird nur der
// Ortsname bzw. die Koordinaten des Ortes — nichts über die Nutzerin.

const WETTER_FRAGE = /\b(wetter|temperatur|regen|regnet|schnee|schneit|sonnig|sonne scheint|gewitter|wie (kalt|warm)|grad\b|regenschirm|jacke anziehen|hava|weather)/i;

export const istWetterFrage = (text) => WETTER_FRAGE.test(String(text || ""));

const FUELL = /\b(heute|morgen|jetzt|gerade|aktuell|bitte|denn|so|eigentlich|bugün|yarın|şu an|simdi|şimdi)\b/gi;
const STOPP = new Set(("wie ist das wetter die der heute morgen jetzt gerade aktuell bitte denn so eigentlich wird es in für fuer bei nach um " +
  "regen regnet schnee schneit sonnig grad temperatur kalt warm draußen draussen mir sag weißt du " +
  "hava havası nasıl nasil kaç kac derece bugün bugun yarın yarin şu an simdi şimdi orada burada sıcak soğuk " +
  "weather what how is the today in").split(" "));

// „wie ist das wetter in münchen heute?" → „münchen"
export function ortAus(text) {
  const m = String(text || "").match(/\b(?:in|für|fuer|bei|nach|um)\s+([A-Za-zÄÖÜäöüßéèçğışİ][A-Za-zÄÖÜäöüßéèçğışİ .\-]{1,40})/i);
  if (!m) return "";
  return m[1].replace(FUELL, " ").replace(/[?.!,]/g, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 3).join(" ");
}

// Ohne Präposition (z. B. Türkisch „hava kaç derece münchende"): mögliche Ortswörter.
export function ortKandidaten(text) {
  const woerter = String(text || "").replace(/[?.!,;:"„“]/g, " ").split(/\s+/).filter(Boolean);
  const out = [];
  for (const w of woerter) {
    const roh = w.replace(/['’`´]/g, "'");
    const basis = roh.split("'")[0];
    if (basis.length < 3 || STOPP.has(basis.toLowerCase())) continue;
    out.push(basis);
    // türkische Ortsendungen: -de/-da/-te/-ta, -den/-dan
    for (const endung of [/(de|da|te|ta)$/i, /(den|dan|ten|tan)$/i, /(nde|nda)$/i]) {
      const ohne = basis.replace(endung, "");
      if (ohne !== basis && ohne.length >= 3) out.push(ohne);
    }
  }
  return [...new Set(out)].slice(0, 6);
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

// streng: bei geratenen Wörtern nur echte Städte (sonst wird aus „Spaziergang" ein Weiler)
async function findeOrt(name, streng = false) {
  const geo = await holeJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=de&format=json`);
  const g = geo?.results?.[0] || null;
  if (!g || !streng) return g;
  return (g.population || 0) >= 5000 || /^PPL(C|A)/.test(g.feature_code || "") ? g : null;
}

/* Liefert { text, ort } — text ist eine kurze Notiz für ilho, ort der gefundene Ortsname. */
export async function wetterInfo(text, standardOrt = "") {
  let g = null;
  const genannt = ortAus(text);
  if (genannt) g = await findeOrt(genannt);
  for (const v of ortKandidaten(text)) {
    if (g) break;
    g = await findeOrt(v, true);
  }
  if (!g && standardOrt) g = await findeOrt(standardOrt);
  if (!g) {
    return { ort: "", text: "[App-Hinweis für ilho: Sie fragt nach dem Wetter, aber ich konnte keinen Ort erkennen. Frag sie kurz, für welche Stadt — erfinde keine Werte, und sag NICHT, dass Wetter außerhalb deiner Welt liegt.]" };
  }
  return { ort: g.name, text: await wetterZeile(g) };
}

async function wetterZeile(g) {
  const w = await holeJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}` +
    "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation" +
    "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&forecast_days=2&timezone=auto",
  );
  if (!w?.current) return "[App-Hinweis für ilho: Die Wetterdaten sind gerade nicht erreichbar. Sag ihr das ehrlich — erfinde keine Werte.]";
  const c = w.current, d = w.daily || {};
  const rund = (x) => (typeof x === "number" ? Math.round(x) : "?");
  const heute = `heute ${rund(d.temperature_2m_min?.[0])} bis ${rund(d.temperature_2m_max?.[0])} °C, Regenwahrscheinlichkeit ${d.precipitation_probability_max?.[0] ?? "?"} %`;
  const morgen = d.temperature_2m_max?.[1] != null
    ? `; morgen ${rund(d.temperature_2m_min?.[1])} bis ${rund(d.temperature_2m_max?.[1])} °C, ${CODES[d.weather_code?.[1]] || ""}, Regen ${d.precipitation_probability_max?.[1] ?? "?"} %`
    : "";
  return `[App-Hinweis für ilho — echte Wetterdaten von Open-Meteo, Stand ${c.time?.slice(11, 16) || "jetzt"} Ortszeit, ${g.name}${g.country ? `, ${g.country}` : ""}: ` +
    `jetzt ${rund(c.temperature_2m)} °C (gefühlt ${rund(c.apparent_temperature)} °C), ${CODES[c.weather_code] || "—"}, Wind ${rund(c.wind_speed_10m)} km/h; ${heute}${morgen}.` +
    " Beantworte ihre Frage mit diesen Werten, kurz und natürlich, in ihrer Sprache. Wenn es passt, eine kleine Idee aus der App (z. B. Spaziergang, Achtsamkeit drinnen) — ohne ihr Gefühle zu unterstellen.]";
}
