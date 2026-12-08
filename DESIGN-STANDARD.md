# smile2go · Design-Standard

Feste Regeln für die ganze App (Mitglieder-App, Coach, Admin). Stand 08.12.2026,
Fassung 2 nach ilhos Maßtabelle (ersetzt die erste Fassung, wo Werte abweichen). Umgesetzt in `app/src/design-standard.css`,
`app/src/standardNetz.js`, `app/src/Zustand.jsx` und dem `Btn` in `App.jsx`.
Eigene Umsetzung — keine Apple-Schriften, -Symbole oder -Grafiken.

## Rahmen und Raster
- Entwurfsrahmen **iOS 393 × 852 pt / Android 360 × 800 dp** (1 pt = 1 CSS-Pixel) — die sichere
  Mitte, die nach oben und unten mitwächst. Die App füllt den Bildschirm bis 440 pt Breite (`--s2g-rahmen`).
- Seitenrand **20 pt** überall (`var(--s2g-rand)`) — Zeitschriften-Luft statt der üblichen 16.
- Abstand zwischen Karten **20–24 pt** (`--s2g-karten-abstand`), Innenabstand in Karten **20 pt**.
- Abstände auf dem **4-pt-Raster**: `--s2g-a1` … `--s2g-a8` = 8, 12, 16, 20, 24, 32, 40, 48.

## Tippen und Knöpfe
- Tippfläche mindestens **48 × 48 pt** (über Apples 44). Kleinere Knöpfe bekommen automatisch
  eine unsichtbare 48-pt-Fläche (`standardNetz.js`, Ausnahme: `data-standard-aus`).
- **12–16 pt** zwischen Knöpfen (`--s2g-knopf-abstand: 14px`, Klasse `.s2g-knopf-reihe`).
- Hierarchie (`<Btn art=…>` bzw. Klasse `.s2g-knopf`):
  - `primaer` – gefüllt, Akzentfarbe. **Eine** Hauptaktion pro Ansicht.
  - `sekundaer` – leicht gefüllt mit Kante (früher `ghost`).
  - `tertiaer` – nur Text.
  - `warnung` – zerstörend (Löschen), Warnrot; `leise` = rote Schrift ohne Fläche (Abmelden).
- Hauptknopf (`primaer`) **54 pt** hoch (52–56), volle Breite (`full`) oder mindestens **200 pt** breit.
  Andere Knöpfe 52 pt, klein 48. Kapselform, Beschriftung **17 pt halbfett**, 1–2 Wörter.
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
- Fließtext **17–18 pt**, Zeilenhöhe **1,45** (Absätze mit 14–16,9 pt hebt das Netz auf 17).
- Überschriften: **H1 28–32**, **H2 22–24**, **Kartentitel 18–20** (`<H size>` begrenzt automatisch).
- Navigation und Knöpfe 17 pt; Fußnoten 13; **nie unter 11 pt** (das Netz hebt Ausreißer auf 11).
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
Bildschirmfotos mit deckendem Grund ohne Alpha, Faktor 3:
iOS 393 × 852 → **1179 × 2556 px**, Android 360 × 800 → **1080 × 2400 px**, groß 440 × 956 → 1320 × 2868 px.
`cd app && node scripts/bildschirmfotos.mjs http://localhost:4173 ./fotos [hell|dunkel] [ios|android|gross]`.
