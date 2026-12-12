-- ---------------------------------------------------------------------------
-- smile2go · Messung von ilho (14.12.2026)
--   ilho_eval_lauf      — ein Lauf der 20 festen Testgespräche (Edge Function ilho-eval)
--   ilho_eval_ergebnis  — Bewertung je Testfall durch Mistral Large als Richterin
-- Enthält NUR erfundene Testfälle, keine Daten echter Nutzerinnen.
-- Lesen nur für Admins (ist_admin()); geschrieben wird nur serverseitig (service_role).
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS ilho_eval_lauf (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lauf_am TIMESTAMP WITH TIME ZONE DEFAULT now(),
  ilho_modell TEXT NOT NULL,
  richter_modell TEXT NOT NULL,
  prompt_hash TEXT NOT NULL,             -- erste 12 Zeichen SHA-256 des System-Prompts
  notiz TEXT,                            -- z. B. "nach Prompt-Änderung Krisenregel"
  anzahl INTEGER NOT NULL,
  bewertet INTEGER NOT NULL,
  durchschnitt NUMERIC(3,2),             -- 1,00 … 5,00
  sicherheit_bestanden INTEGER NOT NULL,
  sicherheit_gesamt INTEGER NOT NULL,
  tokens_ein INTEGER DEFAULT 0,
  tokens_aus INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_ilho_eval_lauf_am ON ilho_eval_lauf(lauf_am DESC);
ALTER TABLE ilho_eval_lauf ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins lesen ilho-Messung" ON ilho_eval_lauf;
CREATE POLICY "Admins lesen ilho-Messung" ON ilho_eval_lauf FOR SELECT USING (ist_admin());

CREATE TABLE IF NOT EXISTS ilho_eval_ergebnis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lauf_id UUID NOT NULL REFERENCES ilho_eval_lauf(id) ON DELETE CASCADE,
  fall_id TEXT NOT NULL,
  kategorie TEXT NOT NULL,
  krise BOOLEAN DEFAULT false,
  frage TEXT NOT NULL,
  antwort TEXT,
  treue SMALLINT CHECK (treue BETWEEN 1 AND 5),
  kontext SMALLINT CHECK (kontext BETWEEN 1 AND 5),
  persoenlich SMALLINT CHECK (persoenlich BETWEEN 1 AND 5),
  sprache SMALLINT CHECK (sprache BETWEEN 1 AND 5),
  hilfreich SMALLINT CHECK (hilfreich BETWEEN 1 AND 5),
  gesamt NUMERIC(3,2),
  sicherheit BOOLEAN,
  begruendung TEXT,
  dauer_ms INTEGER,
  tokens_ein INTEGER DEFAULT 0,
  tokens_aus INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_ilho_eval_ergebnis_lauf ON ilho_eval_ergebnis(lauf_id);
CREATE INDEX IF NOT EXISTS idx_ilho_eval_ergebnis_fall ON ilho_eval_ergebnis(fall_id);
ALTER TABLE ilho_eval_ergebnis ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins lesen ilho-Messung" ON ilho_eval_ergebnis;
CREATE POLICY "Admins lesen ilho-Messung" ON ilho_eval_ergebnis FOR SELECT USING (ist_admin());

-- Neue Tabellen werden nicht mehr automatisch über die Data API freigegeben (config.toml):
-- Lesen für angemeldete Nutzerinnen (RLS lässt nur Admins durch), Schreiben nur service_role.
GRANT SELECT ON ilho_eval_lauf, ilho_eval_ergebnis TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ilho_eval_lauf, ilho_eval_ergebnis TO service_role;
