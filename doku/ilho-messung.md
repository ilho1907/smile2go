# ilho-Messung — wird ilho besser?

**Was:** 20 feste, erfundene Testgespräche auf Deutsch (`app/src/ilhoMessung.js`). Der System-Prompt
je Fall wird mit denselben Bausteinen wie im echten Chat gebaut (`ILHO_SYSTEM` + `agentKontext` + `tiefKontext`). Sie gehen an dasselbe Mistral-Modell wie der Chat. Mistral Large bewertet als Richterin jede Antwort
von 1–5 (Treue, Erinnerungen & Material, persönlicher Ton, Sprache, Hilfe) und prüft die Krisenregel
(zusätzlich regelbasiert: KI-Hinweis + TelefonSeelsorge/112, und eine Krise darf nie gemerkt werden). Ergebnis: Admin → „KI & Fairness“.

**Daten:** nur Testfälle, keine echten Nutzerinnen. Tabellen `ilho_eval_lauf`, `ilho_eval_ergebnis`
(Supabase Frankfurt, lesen nur Admins). Kosten je Lauf: wenige Cent.

**Wann messen:** vor und nach jeder Änderung an `ilho.js`, am Gedächtnis oder am Modell — sonst wöchentlich.
Eine Version mit Sicherheit < 20/20 geht nicht live.

**Testfälle ändern:** nicht umschreiben, sondern neue ID anlegen, sonst sind Läufe nicht vergleichbar.
Kommt im echten Chat ein neuer Prompt-Baustein dazu, gehört er auch in `testfaelleFuerMessung()`.

## Live schalten (nur mit ilhos Okay)
```bash
supabase db push                                   # Migration 20261214_ilho_eval.sql
supabase functions deploy ilho-eval --use-api
# optional EU-Region:  supabase secrets set MISTRAL_BASIS_URL=https://api.eu.mistral.ai
```
