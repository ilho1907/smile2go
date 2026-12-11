// Farbthemen der Mitglieder-App. Die Nutzerin waehlt ihr Thema im Profil
// (Profil › Design), wie hell/dunkel. Jedes Thema belegt dieselben Schluessel
// wie die Palette C in App.jsx; wendeThemaAn() schreibt sie dort hinein,
// bevor die App neu gezeichnet wird. Neue Komponenten lesen ihre Farben aus C,
// dann folgen sie dem Thema automatisch.

// Standard bleibt Champagner (09.12.2026): „Wellbeing Sand" ist wählbar, wird aber
// niemandem ungefragt aufgedrückt — ilho wollte im November kein Braun als Grundton.
export const STANDARD_THEMA = "champagner";
const SPEICHER = "s2g_thema";

export const THEMEN = [
  {
    // Pantone Color of the Year 2027 Aqua Splash, Palette „Surf & Turf“ (Meer und Sand).
    // ilho 08.12.: nicht blau — Hauptfarbe aus Cuban Sand (abgedunkelt für Lesbarkeit),
    // Grund Seed Pearl, Schimmer Sun Kiss; Aqua Splash nur als leiser Hauch.
    id: "wellbeing", panel: "linear-gradient(160deg, #A8876C 0%, #5E4636 100%)", panelZeichen: "#CFEDEE", punkt: "rgba(134,102,77,.10)", nav: "rgba(255,253,249,.88)", name: "Wellbeing Sand", art: "hell",
    vorschau: ["#F8F3EA", "#EBD0BB", "#C1A58D", "#86664D"],
    grund: "radial-gradient(90% 40% at 8% 0%, #F1DCCB 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, #DDEFEA 0%, transparent 60%), #F8F3EA",
    farben: {
      cream: "#F8F3EA", card: "#FFFDF9", beige: "#EFE7DA", line: "#E8DFD0",
      gold: "#86664D", goldSoft: "#A07A5E", goldPale: "#F3EAE1",
      espresso: "#2E2620", ink: "#6A625C", sage: "#6E9466",
      rose: "#9C6E54", roseSoft: "#F7F1EA", plum: "#5E4636", aufGold: "#FFFFFF",
    },
  },
  {
    id: "champagner", panel: "linear-gradient(160deg, #9E1F52 0%, #5E1233 100%)", panelZeichen: "#F7D9A0", punkt: "rgba(194,24,91,.10)", nav: "rgba(255,253,251,.88)", name: "Champagner Rosé", art: "hell",
    vorschau: ["#FBF4EF", "#E8C383", "#F3B4C4", "#C2185B"],
    grund: "radial-gradient(90% 40% at 8% 0%, #F8D9E1 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, #F4E2BD 0%, transparent 60%), #FBF4EF",
    farben: {
      cream: "#FBF4EF", card: "#FFFDFB", beige: "#F6EBE5", line: "#EEDDD6",
      gold: "#C2185B", goldSoft: "#E0607E", goldPale: "#FBEAEF",
      espresso: "#2B1B2E", ink: "#76636D", sage: "#5E9E8C",
      rose: "#E99AB0", roseSoft: "#FCF2F4", plum: "#8E1A47", aufGold: "#FFFFFF",
    },
  },
  {
    // Designsystem 2027 (ilhos Farb-Tokens vom 08.12.2026): Pflaume als einzige
    // Aktionsfarbe, dazu Community (Terrakotta-Rosé), Meditation (Flieder),
    // Expertinnen (Gold) und Premium (Sand) als leise Begleittöne. Kein Blau.
    id: "pflaume", panel: "linear-gradient(160deg, #7D3A55 0%, #3E1828 100%)", panelZeichen: "#D8B49C", punkt: "rgba(101,45,66,.10)", nav: "rgba(255,253,249,.88)", name: "Pflaume & Sand", art: "hell", nachtId: "pflaume-nacht",
    vorschau: ["#F8F3EA", "#D99B83", "#B9A5CB", "#C5A16B", "#652D42"],
    grund: "radial-gradient(90% 40% at 8% 0%, #F1DCD2 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, #E7DEEF 0%, transparent 60%), #F8F3EA",
    farben: {
      cream: "#F8F3EA", card: "#FFFDF9", beige: "#F0E8DC", line: "#E6DCCD",
      gold: "#652D42", goldSoft: "#B0634A", goldPale: "#F3E7E6",
      espresso: "#30282D", ink: "#6B5F64", sage: "#5E9E8C",
      rose: "#9A5266", roseSoft: "#F8EEE9", plum: "#4A1F30", aufGold: "#FFFFFF",
    },
  },
  {
    id: "neonrose", panel: "linear-gradient(150deg, #FF3D9A 0%, #FF8A4C 100%)", panelZeichen: "#FFF3B0", punkt: "rgba(222,35,125,.10)", nav: "rgba(255,255,255,.88)", name: "Neon Rosé", art: "hell",
    vorschau: ["#FDF5FA", "#FF3D9A", "#3EE6FF", "#FF8A4C"],
    grund: "radial-gradient(90% 40% at 8% 0%, #FFC4E2 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, #B8F3FF 0%, transparent 60%), #FDF5FA",
    farben: {
      cream: "#FDF5FA", card: "#FFFFFF", beige: "#F8ECF5", line: "#F2DDEB",
      gold: "#DE237D", goldSoft: "#FF3D9A", goldPale: "#FFE6F3",
      espresso: "#2A1640", ink: "#74648A", sage: "#18A9C1",
      rose: "#FF8CC6", roseSoft: "#FFF1F8", plum: "#A0145E", aufGold: "#FFFFFF",
    },
  },
  {
    id: "lagoon", panel: "linear-gradient(160deg, #1F4E8C 0%, #10213F 100%)", panelZeichen: "#4FE3D0", punkt: "rgba(31,78,140,.10)", nav: "rgba(255,255,255,.88)", name: "Lagoon Glow", art: "hell",
    vorschau: ["#F3FCFA", "#4FE3D0", "#2F7BFF", "#FF5C8A"],
    grund: "radial-gradient(90% 40% at 8% 0%, #B5F6EA 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, #C3D3FF 0%, transparent 60%), #F3FCFA",
    farben: {
      cream: "#F3FCFA", card: "#FFFFFF", beige: "#E7F5F2", line: "#D5EAE6",
      gold: "#E23F69", goldSoft: "#FF5C8A", goldPale: "#FFE8EE",
      espresso: "#10213F", ink: "#5A6B83", sage: "#1FA996",
      rose: "#4FE3D0", roseSoft: "#EDFAF7", plum: "#1F4E8C", aufGold: "#FFFFFF",
    },
  },
  {
    id: "smaragd", panel: "linear-gradient(160deg, #1A5A52 0%, #0E3A35 100%)", panelZeichen: "#F2CF86", punkt: "rgba(232,185,106,.10)", nav: "rgba(11,46,42,.86)", name: "Smaragd & Gold", art: "dunkel",
    vorschau: ["#0B2E2A", "#E8B96A", "#F4A6B8", "#4FBF98"],
    grund: "radial-gradient(90% 40% at 8% 0%, rgba(47,143,111,.55) 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, rgba(232,185,106,.22) 0%, transparent 60%), #0B2E2A",
    farben: {
      cream: "#0B2E2A", card: "#123F39", beige: "#0F3833", line: "#245048",
      gold: "#E8B96A", goldSoft: "#F2CF86", goldPale: "#1A4A42",
      espresso: "#FBF3E6", ink: "#B5CCC3", sage: "#5FD1A8",
      rose: "#F4A6B8", roseSoft: "#143F39", plum: "#F4C9D4", aufGold: "#1B2A22",
    },
  },
  {
    id: "nordlicht", panel: "linear-gradient(160deg, #12506B 0%, #0A3044 100%)", panelZeichen: "#3EF2B0", punkt: "rgba(62,242,176,.12)", nav: "rgba(8,40,58,.86)", name: "Nordlicht", art: "dunkel",
    vorschau: ["#08283A", "#3EF2B0", "#22C3FF", "#FF7AB6"],
    grund: "radial-gradient(80% 30% at 25% 0%, rgba(62,242,176,.4) 0%, transparent 65%), radial-gradient(60% 25% at 85% 8%, rgba(34,195,255,.3) 0%, transparent 65%), linear-gradient(180deg, #06283A, #0B3B4F)",
    farben: {
      cream: "#08283A", card: "#0F3A50", beige: "#0C3247", line: "#1D4C62",
      gold: "#FF7AB6", goldSoft: "#FF9FCB", goldPale: "#123F55",
      espresso: "#F2FBFF", ink: "#A7C4D1", sage: "#3EF2B0",
      rose: "#22C3FF", roseSoft: "#0F3448", plum: "#9FF0D6", aufGold: "#2A0F22",
    },
  },
  /* Dunkle Darstellung zu Champagner Rosé (08.12.2026, Liquid Glass):
     dieselben Rosé- und Pflaumentöne, nur bei Nacht. Wird nicht als eigenes
     Thema gewählt, sondern über Profil › Darstellung (Hell / Dunkel / Automatisch). */
  {
    id: "nacht", panel: "linear-gradient(160deg, #7A1A47 0%, #3E0E27 100%)", panelZeichen: "#F7D9A0", punkt: "rgba(240,154,190,.07)", nav: "rgba(34,18,31,.62)", name: "Champagner Nacht", art: "dunkel", nurDarstellung: true,
    vorschau: ["#1A0F18", "#E0508A", "#E99AB0", "#F7D9A0"],
    grund: "radial-gradient(90% 40% at 8% 0%, rgba(194,24,91,.32) 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, rgba(142,76,133,.34) 0%, transparent 60%), #1A0F18",
    farben: {
      cream: "#1A0F18", card: "#2A1A27", beige: "#221420", line: "#3F2A3B",
      gold: "#E0508A", goldSoft: "#F28AB2", goldPale: "#3A1E33",
      espresso: "#F8EDF4", ink: "#C7B3C3", sage: "#7CC4B0",
      rose: "#E99AB0", roseSoft: "#2E1B2A", plum: "#F3B6D0", aufGold: "#FFFFFF",
    },
  },
  /* Edelstein-Themen (08.12.2026), jedes mit eigener Nacht-Variante
     für Profil › Darstellung › Dunkel. */
  {
    id: "mondstein", panel: "linear-gradient(160deg, #3A5590 0%, #16233F 100%)", panelZeichen: "#A6C3E6", punkt: "rgba(58,85,144,.10)", nav: "rgba(250,251,254,.88)", name: "Mondstein", art: "hell", nachtId: "mondstein-nacht",
    vorschau: ["#F2F4F9", "#22355F", "#3A5590", "#A6C3E6"],
    grund: "radial-gradient(90% 40% at 8% 0%, #D6E2F5 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, #E4E8F3 0%, transparent 60%), #F2F4F9",
    farben: {
      cream: "#F2F4F9", card: "#FFFFFF", beige: "#E8ECF4", line: "#D9E0EC",
      gold: "#3A5590", goldSoft: "#6F93D0", goldPale: "#E6EDF8",
      espresso: "#18243F", ink: "#5F6B82", sage: "#5E9E8C",
      rose: "#A6C3E6", roseSoft: "#F0F4FB", plum: "#22355F", aufGold: "#FFFFFF",
    },
  },
  {
    id: "amethyst", panel: "linear-gradient(160deg, #5B3FA0 0%, #2A1B4D 100%)", panelZeichen: "#E3C8A4", punkt: "rgba(91,63,160,.10)", nav: "rgba(252,250,254,.88)", name: "Amethyst", art: "hell", nachtId: "amethyst-nacht",
    vorschau: ["#F5F1FA", "#3E2A70", "#5B3FA0", "#E3C8A4"],
    grund: "radial-gradient(90% 40% at 8% 0%, #E2D8F4 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, #F3E6D4 0%, transparent 60%), #F5F1FA",
    farben: {
      cream: "#F5F1FA", card: "#FFFFFF", beige: "#ECE6F4", line: "#E0D7EC",
      gold: "#5B3FA0", goldSoft: "#8F72D0", goldPale: "#EFE9F8",
      espresso: "#241A3A", ink: "#625A7A", sage: "#5E9E8C",
      rose: "#E3C8A4", roseSoft: "#F7F3FB", plum: "#3E2A70", aufGold: "#FFFFFF",
    },
  },
  {
    id: "rosenquarz", panel: "linear-gradient(160deg, #9A5468 0%, #4A1C2A 100%)", panelZeichen: "#F3CFD9", punkt: "rgba(154,84,104,.10)", nav: "rgba(255,251,252,.88)", name: "Rosenquarz", art: "hell", nachtId: "rosenquarz-nacht",
    vorschau: ["#FBF3F5", "#6B2E40", "#9A5468", "#E7B5C3"],
    grund: "radial-gradient(90% 40% at 8% 0%, #F6DCE4 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, #F4E4E2 0%, transparent 60%), #FBF3F5",
    farben: {
      cream: "#FBF3F5", card: "#FFFFFF", beige: "#F4E8EC", line: "#ECDBE1",
      gold: "#9A5468", goldSoft: "#D08499", goldPale: "#F8E9EE",
      espresso: "#3A1C26", ink: "#705A65", sage: "#5E9E8C",
      rose: "#E7B5C3", roseSoft: "#FCF3F6", plum: "#6B2E40", aufGold: "#FFFFFF",
    },
  },
  {
    id: "smaragdbronze", panel: "linear-gradient(160deg, #1F4A40 0%, #0E211D 100%)", panelZeichen: "#C59B5F", punkt: "rgba(22,48,43,.08)", nav: "rgba(251,249,244,.88)", name: "Smaragd & Bronze", art: "hell", nachtId: "smaragdbronze-nacht",
    vorschau: ["#F6F3EC", "#16302B", "#2F7A62", "#C59B5F"],
    grund: "radial-gradient(90% 40% at 8% 0%, #DCE7E1 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, #F1E4CC 0%, transparent 60%), #F6F3EC",
    farben: {
      cream: "#F6F3EC", card: "#FFFFFF", beige: "#EEE9DE", line: "#E2DCCD",
      gold: "#16302B", goldSoft: "#8A6A3C", goldPale: "#EAF0EC",
      espresso: "#14241F", ink: "#5E6B64", sage: "#2F7A62",
      rose: "#C59B5F", roseSoft: "#F8F4EC", plum: "#16302B", aufGold: "#F7EBD3",
    },
  },
  {
    id: "mondstein-nacht", panel: "linear-gradient(160deg, #2F4A82 0%, #111B33 100%)", panelZeichen: "#A6C3E6", punkt: "rgba(166,195,230,.07)", nav: "rgba(16,24,42,.62)", name: "Mondstein Nacht", art: "dunkel", nurDarstellung: true, tief: "#2A3F6E",
    vorschau: ["#0F1626", "#5A7BC0", "#A6C3E6", "#22355F"],
    grund: "radial-gradient(90% 40% at 8% 0%, rgba(58,85,144,.38) 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, rgba(166,195,230,.16) 0%, transparent 60%), #0F1626",
    farben: {
      cream: "#0F1626", card: "#18223A", beige: "#131C30", line: "#2A3654",
      gold: "#5A7BC0", goldSoft: "#A6C3E6", goldPale: "#1E2B48",
      espresso: "#EEF2FA", ink: "#AEB8CC", sage: "#7CC4B0",
      rose: "#A6C3E6", roseSoft: "#1A2540", plum: "#BFD2F0", aufGold: "#FFFFFF",
    },
  },
  {
    id: "amethyst-nacht", panel: "linear-gradient(160deg, #4E3590 0%, #1E1438 100%)", panelZeichen: "#E3C8A4", punkt: "rgba(179,154,232,.07)", nav: "rgba(26,18,42,.62)", name: "Amethyst Nacht", art: "dunkel", nurDarstellung: true, tief: "#3E2A70",
    vorschau: ["#150F22", "#7A5CC8", "#B39AE8", "#E3C8A4"],
    grund: "radial-gradient(90% 40% at 8% 0%, rgba(91,63,160,.40) 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, rgba(227,200,164,.12) 0%, transparent 60%), #150F22",
    farben: {
      cream: "#150F22", card: "#221934", beige: "#1B142B", line: "#3A2D52",
      gold: "#7A5CC8", goldSoft: "#B39AE8", goldPale: "#2C2145",
      espresso: "#F3EEFA", ink: "#BDB2D0", sage: "#7CC4B0",
      rose: "#E3C8A4", roseSoft: "#241B38", plum: "#D4C4F2", aufGold: "#FFFFFF",
    },
  },
  {
    id: "rosenquarz-nacht", panel: "linear-gradient(160deg, #84475A 0%, #3A1520 100%)", panelZeichen: "#F3CFD9", punkt: "rgba(231,181,195,.07)", nav: "rgba(34,18,25,.62)", name: "Rosenquarz Nacht", art: "dunkel", nurDarstellung: true, tief: "#6B2E40",
    vorschau: ["#1C1015", "#B5657C", "#E7B5C3", "#6B2E40"],
    grund: "radial-gradient(90% 40% at 8% 0%, rgba(154,84,104,.36) 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, rgba(231,181,195,.14) 0%, transparent 60%), #1C1015",
    farben: {
      cream: "#1C1015", card: "#2B1A21", beige: "#23141A", line: "#452B35",
      gold: "#B5657C", goldSoft: "#E7A5B7", goldPale: "#3A1F2A",
      espresso: "#FAEEF2", ink: "#CDB5BE", sage: "#7CC4B0",
      rose: "#E7B5C3", roseSoft: "#2E1B23", plum: "#F2C4D1", aufGold: "#FFFFFF",
    },
  },
  {
    id: "smaragdbronze-nacht", panel: "linear-gradient(160deg, #1F4A40 0%, #0B1A17 100%)", panelZeichen: "#C59B5F", punkt: "rgba(197,155,95,.07)", nav: "rgba(14,31,27,.62)", name: "Smaragd & Bronze Nacht", art: "dunkel", nurDarstellung: true, tief: "#16302B",
    vorschau: ["#0E1F1B", "#16302B", "#C59B5F", "#6FC2A2"],
    grund: "radial-gradient(90% 40% at 8% 0%, rgba(47,122,98,.30) 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, rgba(197,155,95,.16) 0%, transparent 60%), #0E1F1B",
    farben: {
      cream: "#0E1F1B", card: "#16302B", beige: "#122822", line: "#2A4A42",
      gold: "#C59B5F", goldSoft: "#DDBB85", goldPale: "#1D3A33",
      espresso: "#F4EEE2", ink: "#B4C2BB", sage: "#6FC2A2",
      rose: "#C59B5F", roseSoft: "#183530", plum: "#E6CFA6", aufGold: "#16302B",
    },
  },
  {
    id: "pflaume-nacht", panel: "linear-gradient(160deg, #6A3048 0%, #24121B 100%)", panelZeichen: "#D8B49C", punkt: "rgba(214,163,184,.07)", nav: "rgba(34,24,30,.62)", name: "Pflaume & Sand Nacht", art: "dunkel", nurDarstellung: true, tief: "#4A1F30",
    vorschau: ["#1E171B", "#D6A3B8", "#B9A5CB", "#D8B49C"],
    grund: "radial-gradient(90% 40% at 8% 0%, rgba(101,45,66,.42) 0%, transparent 60%), radial-gradient(80% 40% at 100% 100%, rgba(185,165,203,.16) 0%, transparent 60%), #1E171B",
    farben: {
      cream: "#1E171B", card: "#2B2227", beige: "#241C21", line: "#42353C",
      gold: "#D6A3B8", goldSoft: "#D99B83", goldPale: "#3A2731",
      espresso: "#F8F3EA", ink: "#C4B6BC", sage: "#7CC4B0",
      rose: "#D8B49C", roseSoft: "#2E2328", plum: "#E7C4D2", aufGold: "#241A1F",
    },
  },
];

/* Darstellung: "hell", "dunkel" oder "auto" (folgt dem Gerät). */
const DARSTELLUNG = "s2g_darstellung";
export function darstellung() {
  try { return localStorage.getItem(DARSTELLUNG) || "auto"; } catch { return "auto"; }
}
export function systemDunkel() {
  try { return window.matchMedia("(prefers-color-scheme: dark)").matches; } catch { return false; }
}
export function setzeDarstellung(d) {
  try { localStorage.setItem(DARSTELLUNG, d); } catch {}
  try { window.dispatchEvent(new Event("s2g-darstellung")); } catch {}
}
// Hex → rgba mit Deckkraft (für Glasflächen).
const glas = (hex, a) => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

// Farbe wählen (Profil › App-Einstellungen › Farbe): Hell-Thema merken,
// die App zeichnet sich über dasselbe Ereignis neu wie bei der Darstellung.
export const WAEHLBARE_THEMEN = ["champagner", "pflaume", "mondstein", "amethyst", "rosenquarz", "smaragdbronze"];
export function gewaehltesThema() {
  let id = STANDARD_THEMA;
  try { id = localStorage.getItem(SPEICHER) || STANDARD_THEMA; } catch {}
  return id;
}
export function setzeThema(id) {
  try { localStorage.setItem(SPEICHER, id); } catch {}
  try { window.dispatchEvent(new Event("s2g-darstellung")); } catch {}
}
// Kontrastverhältnis zweier Hex-Farben nach WCAG (1 bis 21).
const leuchte = (hex) => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  const k = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2];
};
export const kontrast = (a, b) => { const x = leuchte(a), y = leuchte(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

export const thema = (id) => THEMEN.find((t) => t.id === id) || THEMEN.find((t) => t.id === STANDARD_THEMA);

export function gespeichertesThema() {
  let id = STANDARD_THEMA;
  try { id = localStorage.getItem(SPEICHER) || STANDARD_THEMA; } catch {}
  if (thema(id).nurDarstellung) id = STANDARD_THEMA;
  const d = darstellung();
  const dunkel = d === "dunkel" || (d === "auto" && systemDunkel());
  if (dunkel && thema(id).art === "hell") return thema(id).nachtId || "nacht";
  // Hell gewählt (oder Gerät hell), aber ein dunkles Thema gespeichert → Standard.
  if (!dunkel && thema(id).art === "dunkel") return STANDARD_THEMA;
  return id;
}

let aktiv = null;
// Aktuelle Themenfarben fuer Dateien ausserhalb von App.jsx (z. B. HeuteHero).
export const FARBEN = {};
export const aktivesThema = () => thema(aktiv || gespeichertesThema());
// Schreibt die Themenfarben in die Palette C und faerbt Seite und Statusleiste.
export function wendeThemaAn(C, id) {
  const t = thema(id);
  if (aktiv === t.id && C.cream === t.farben.cream) return t;
  Object.assign(C, t.farben);
  Object.assign(FARBEN, t.farben);
  aktiv = t.id;
  if (!t.nurDarstellung) { try { localStorage.setItem(SPEICHER, t.id); } catch {} }
  if (typeof document !== "undefined") {
    document.documentElement.style.background = t.farben.cream;
    document.body.style.background = t.grund;
    document.body.style.backgroundAttachment = "fixed";
    document.documentElement.dataset.thema = t.art;
    // Grundfarbe für farbNetz.js (Nacht-Varianten zählen zu ihrem Tag-Thema).
    document.documentElement.dataset.farbe = t.id === "nacht" ? STANDARD_THEMA : t.id.replace(/-nacht$/, "");
    const st = document.documentElement.style;
    st.setProperty("--s2g-grund", t.grund);
    st.setProperty("--s2g-buehne", t.farben.beige);
    st.setProperty("--s2g-nav", t.nav);
    st.setProperty("--s2g-punkt", t.punkt);
    st.setProperty("--s2g-gold", t.farben.gold);
    st.setProperty("--s2g-rose", t.farben.rose);
    // Liquid Glass: Flächen, Schrift und Kanten als Variablen für liquid-glass.css
    const dunkel = t.art === "dunkel";
    st.colorScheme = dunkel ? "dark" : "light";
    st.setProperty("--s2g-glas", glas(t.farben.card, dunkel ? 0.58 : 0.62));
    st.setProperty("--s2g-glas-dicht", glas(t.farben.card, dunkel ? 0.78 : 0.8));
    st.setProperty("--s2g-blatt", glas(t.farben.card, dunkel ? 0.86 : 0.9));
    st.setProperty("--s2g-glas-kante", dunkel ? "rgba(255,255,255,.14)" : "rgba(255,255,255,.78)");
    st.setProperty("--s2g-glas-licht", dunkel ? "rgba(255,255,255,.22)" : "rgba(255,255,255,.95)");
    st.setProperty("--s2g-glas-schatten", dunkel ? "rgba(0,0,0,.45)" : glas(t.farben.plum, 0.16));
    st.setProperty("--s2g-card", t.farben.card);
    st.setProperty("--s2g-text", t.farben.espresso);
    st.setProperty("--s2g-leise", t.farben.ink);
    st.setProperty("--s2g-linie", t.farben.line);
    st.setProperty("--s2g-akzent", t.farben.gold);
    st.setProperty("--s2g-plum", t.farben.plum);
    // Design-Standard (design-standard.css): Grund und Schrift auf der Akzentfarbe
    st.setProperty("--s2g-hintergrund", t.farben.cream);
    // Schrift auf der Akzentfarbe braucht 4,5 : 1. Reicht die Themenfarbe
    // nicht (z. B. Weiß auf hellem Rosa bei Nacht), wird sie dunkel.
    st.setProperty("--s2g-auf-akzent", kontrast(t.farben.aufGold, t.farben.gold) >= 4.5 ? t.farben.aufGold : "#1E0A16");
    st.setProperty("--s2g-fuellung", dunkel ? "rgba(255,255,255,.09)" : glas(t.farben.plum, 0.07));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t.farben.cream);
  }
  return t;
}

// ── Eigene Farbe pro Reiter (Wunsch ilho, 11.12.2026) ──────────────────────
// Heute behält die Farbe des Themas (Bordeaux im Standard). Entdecken bekommt
// Aqua Splash (Pantone 2027), Community ein lebendiges Koralle, Mehr Flieder.
// Gilt nur für helle Themen; im Dunklen bleibt alles beim Thema.
// Akzent-Schlüssel: gold = Hauptaktion, plum = Akzentschrift, tief = tiefe Fläche,
// panel/panelZeichen = die eine dunkle Hervorhebungskarte (wie der Energie-Check).
export const REITER_AKZENTE = {
  mehr: { // Entdecken — Aqua Splash 14-4812, für Lesbarkeit abgedunkelt
    gold: "#23757A", goldSoft: "#5FB8BC", goldPale: "#E3F4F4", rose: "#85CED1", roseSoft: "#EFF8F7", plum: "#1D5A5E",
    tief: "#1D5A5E", panel: "linear-gradient(160deg, #3E9EA3 0%, #1D5A5E 100%)", panelZeichen: "#F3E3C8",
  },
  gemeinschaft: { // Community — lebendige Koralle
    gold: "#D2432A", goldSoft: "#FF7A59", goldPale: "#FFE9E2", rose: "#FF9F80", roseSoft: "#FFF3EE", plum: "#9E2A16",
    tief: "#B2341E", panel: "linear-gradient(160deg, #F0603F 0%, #A82C1A 100%)", panelZeichen: "#FFE08A",
  },
  begleitung: { // Mehr — Flieder (Meditationston aus ilhos Designsystem #B9A5CB)
    gold: "#6E4FA0", goldSoft: "#9B7FC4", goldPale: "#EFE9F7", rose: "#B9A5CB", roseSoft: "#F6F2FA", plum: "#4B3275",
    tief: "#4B3275", panel: "linear-gradient(160deg, #8A6BB8 0%, #43296B 100%)", panelZeichen: "#F2D7A6",
  },
};
const AKZENT_SCHLUESSEL = ["gold", "goldSoft", "goldPale", "rose", "roseSoft", "plum"];

// Nach wendeThemaAn aufrufen: setzt erst die Themenfarben zurück, dann (falls
// der Reiter eine eigene Farbe hat) dessen Akzent. Gibt den Akzent oder null zurück.
export function wendeReiterAkzentAn(C, reiter) {
  const t = aktivesThema();
  for (const k of AKZENT_SCHLUESSEL) { C[k] = t.farben[k]; FARBEN[k] = t.farben[k]; }
  const a = t.art === "hell" ? REITER_AKZENTE[reiter] : null;
  if (a) for (const k of AKZENT_SCHLUESSEL) { C[k] = a[k]; FARBEN[k] = a[k]; }
  if (typeof document !== "undefined") {
    const st = document.documentElement.style;
    st.setProperty("--s2g-gold", C.gold);
    st.setProperty("--s2g-rose", C.rose);
    st.setProperty("--s2g-akzent", C.gold);
    st.setProperty("--s2g-plum", C.plum);
    st.setProperty("--s2g-auf-akzent", kontrast(t.farben.aufGold, C.gold) >= 4.5 ? t.farben.aufGold : "#1E0A16");
    document.documentElement.dataset.reiter = a ? reiter : "";
  }
  return a;
}
