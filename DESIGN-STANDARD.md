# smile2go · Design-Standard

Feste Regeln für die ganze App (Mitglieder-App, Coach, Admin). Stand 08.12.2026,
auf Wunsch von ilho. Umgesetzt in `app/src/design-standard.css`,
`app/src/standardNetz.js`, `app/src/Zustand.jsx` und dem `Btn` in `App.jsx`.
Eigene Umsetzung — keine Apple-Schriften, -Symbole oder -Grafiken.

## Rahmen und Raster
- Referenz: großes iPhone, **440 × 956 pt** (1 pt = 1 CSS-Pixel). App-Breite `--s2g-rahmen: 440px`.
- Seitenrand **16 pt**, ab 400 pt Breite **20 pt** → `var(--s2g-rand)`.
- Abstände auf dem **4-pt-Raster** (Grundeinheit 8): `--s2g-a1` … `--s2g-a8` = 8, 12, 16, 20, 24, 32, 40, 48.

## Tippen und Knöpfe
- Tippfläche mindestens **44 × 44 pt**. Kleinere Knöpfe bekommen automatisch eine
  unsichtbare 44-pt-Fläche (`standardNetz.js`, Ausnahme: `data-standard-aus`).
- **8–12 pt** zwischen Knöpfen (`--s2g-knopf-abstand`, Klasse `.s2g-knopf-reihe`).
- Hierarchie (`<Btn art=…>` bzw. Klasse `.s2g-knopf`):
  - `primaer` – gefüllt, Akzentfarbe. **Eine** Hauptaktion pro Ansicht.
  - `sekundaer` – leicht gefüllt mit Kante (früher `ghost`).
  - `tertiaer` – nur Text.
  - `warnung` – zerstörend (Löschen), Warnrot; `leise` = rote Schrift ohne Fläche (Abmelden).
- Höhe **50 pt** (klein 44), Kapselform, Beschriftung **17 pt halbfett**, 1–2 Wörter.
- Zeichen in Knöpfen 16–20 pt, Strichzeichen im Stil der App (`Ikon.jsx`).
- **Passiv** (`disabled`): überall 42 % Deckkraft, kein Schatten, Cursor „nicht erlaubt“.
  **Arbeitet** (`busy` / `aria-busy`): gesperrt, aber deutlich sichtbar.

## Farben (semantisch, aus dem Thema)
| Token | Bedeutung | Quelle im Thema |
|---|---|---|
| `--s2g-farbe-hintergrund` | Grund | `cream` |
| `--s2g-farbe-flaeche` | ruhige Fläche | `beige` |
| `--s2g-farbe-karte` | Karte | `card` |
| `--s2g-farbe-primaer` | Primär (Knöpfe) | `gold` |
| `--s2g-farbe-auf-primaer` | Schrift auf Primär | `aufGold`, automatisch dunkel wenn < 4,5 : 1 |
| `--s2g-farbe-marke` | Marke | `plum` |
| `--s2g-farbe-text` / `-text-2` | Text / Nebentext | `espresso` / `ink` |
| `--s2g-farbe-kante` / `-trenner` | Kante / Trennlinie | `line` |
| `--s2g-farbe-warnung` / `-fehler` | Warnung / Fehler | fest, hell+dunkel |

**Kontrast** mindestens 4,5 : 1 für Schrift und Zeichen, 3 : 1 für große Schrift
(≥ 18 pt bzw. 14 pt fett). Prüfen: `cd app && node scripts/kontrast.mjs` — jedes neue
Farbthema muss hier grün sein.

## Schrift
- Grundgröße und Navigation **17 pt**; Titel **20–34 pt** (`--s2g-t-titel3` … `--s2g-t-gross`);
  Fließtext **13–15 pt**; **nie unter 11 pt** (das Netz hebt Ausreißer auf 11).
- Eingabefelder mindestens 16 pt (sonst zoomt iOS hinein).
- Karten, Listen, Sheets brechen lange Wörter um statt überzulaufen.

## Navigation und Formulare
- Tab-Leiste mit **3–5 Reitern** (jetzt 5: Heute, Entdecken, Meine Reise, Community, Profil).
- Jedes Feld mit passender Tastatur: `type="email" inputMode="email"`, `inputMode="numeric"`
  (PLZ, Zahlen), `inputMode="decimal"` (Beträge), `autoComplete` für Name, Adresse, Passwort.

## Zustände jeder Ansicht (`Zustand.jsx`)
- **Inhalt** – der glückliche Fall.
- **Laden** – `<Laden>` Skelett in der Form des Inhalts, oder `art="kreisel"`.
- **Leer** – `<Leer titel=… aktion=…>`: warum nichts da ist und was man tun kann.
- **Fehler** – `<Fehler onNochmal=…>`: was schiefging + „Erneut versuchen“.
- **Passiv** – siehe Knöpfe.

## Export
Bildschirmfotos 440 × 956 pt × 3 = **1320 × 2868 px**, deckender Grund ohne Alpha:
`cd app && node scripts/bildschirmfotos.mjs http://localhost:4173 ./fotos [hell|dunkel]`.
