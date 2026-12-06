-- Community-Start (Wunsch ilho, 06.12.2026)
-- 1 · Foren: Beitraege bekommen einen Kanal (Allgemein, Chat, Fahrgemeinschaft).
-- 2 · „Kennst du eine Coachin?" — Empfehlungen mit 10 € Dankeschoen,
--     sobald die Coachin Mitglied mit Paket ist und drei Monate bleibt.

-- ---------------------------------------------------------------------------
-- 1 · Kanal fuer Community-Beitraege
-- ---------------------------------------------------------------------------
ALTER TABLE community_posts
  ADD COLUMN IF NOT EXISTS kanal TEXT NOT NULL DEFAULT 'allgemein';

DO $$ BEGIN
  ALTER TABLE community_posts
    ADD CONSTRAINT community_posts_kanal_check
    CHECK (kanal IN ('allgemein', 'chat', 'fahrgemeinschaft'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS idx_community_posts_kanal ON community_posts(kanal, created_at DESC);

-- Neue Spalte am Ende, damit CREATE OR REPLACE die bestehende Sicht behaelt.
CREATE OR REPLACE VIEW community_feed
WITH (security_invoker = true) AS
SELECT p.id, p.alias, p.text, p.created_at, p.user_id,
       (SELECT count(*) FROM community_herzen h WHERE h.post_id = p.id) AS herzen,
       p.kanal
FROM community_posts p
WHERE p.sichtbar;

GRANT SELECT ON community_feed TO authenticated;

-- ---------------------------------------------------------------------------
-- 2 · Empfehlungen: Mitglied empfiehlt eine Coachin
-- ---------------------------------------------------------------------------
-- Status:
--   empfohlen  → eingetragen, das Team meldet sich bei der Coachin
--   mitglied   → Coachin ist Mitglied mit Paket (Datum in mitglied_seit)
--   faellig    → drei Monate geblieben, 10 € werden ausgezahlt
--   ausgezahlt → erledigt
--   abgelehnt  → kein Abschluss
CREATE TABLE IF NOT EXISTS empfehlungen (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  coachin_name TEXT NOT NULL CHECK (char_length(coachin_name) BETWEEN 2 AND 120),
  kontakt TEXT CHECK (kontakt IS NULL OR char_length(kontakt) <= 200),
  thema TEXT CHECK (thema IS NULL OR char_length(thema) <= 120),
  status TEXT NOT NULL DEFAULT 'empfohlen'
    CHECK (status IN ('empfohlen', 'mitglied', 'faellig', 'ausgezahlt', 'abgelehnt')),
  mitglied_seit DATE,
  praemie_cent INTEGER NOT NULL DEFAULT 1000,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_empfehlungen_user ON empfehlungen(user_id, created_at DESC);

ALTER TABLE empfehlungen ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Jede sieht ihre Empfehlungen" ON empfehlungen;
CREATE POLICY "Jede sieht ihre Empfehlungen" ON empfehlungen
  FOR SELECT USING (user_id = auth.uid() OR ist_admin());

-- Mitglieder tragen nur neue Empfehlungen ein — Status und Praemie
-- bleiben dabei auf den Standardwerten.
DROP POLICY IF EXISTS "Jede empfiehlt unter eigenem Konto" ON empfehlungen;
CREATE POLICY "Jede empfiehlt unter eigenem Konto" ON empfehlungen
  FOR INSERT WITH CHECK (
    user_id = auth.uid() AND status = 'empfohlen' AND praemie_cent = 1000 AND mitglied_seit IS NULL
  );

-- Status pflegt nur das Team.
DROP POLICY IF EXISTS "Team pflegt Empfehlungen" ON empfehlungen;
CREATE POLICY "Team pflegt Empfehlungen" ON empfehlungen
  FOR UPDATE USING (ist_admin()) WITH CHECK (ist_admin());

GRANT SELECT, INSERT ON empfehlungen TO authenticated;
GRANT UPDATE ON empfehlungen TO authenticated;
