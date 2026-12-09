-- Mitglieder-Profil im Community-Stil (Wunsch ilho, 08.12.2026)
-- Rundes Profilfoto, Interessen, „Aktuell“-Zeile und die Herkunft
-- (Coachin / Expertin / Klientin / Mitglied) aus dem eingelösten Code.
-- Auf Supabase angewendet am 08.12.2026 (beendete Verbindungen zählen nicht).

ALTER TABLE mitglied_seiten
  ADD COLUMN IF NOT EXISTS profilbild_pfad TEXT,
  ADD COLUMN IF NOT EXISTS interessen JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(interessen) = 'array' AND jsonb_array_length(interessen) <= 12),
  ADD COLUMN IF NOT EXISTS aktuell TEXT CHECK (aktuell IS NULL OR char_length(aktuell) <= 200);

-- Rolle ist nicht selbst wählbar: Coachin über coaches.ist_coach (nur per
-- Coach-Code), Expertin wenn die Notiz des eingelösten Codes „Expert…“ enthält,
-- Klientin über eine Verbindung zu einer Coachin. Den Namen der Coachin sieht
-- nur die Frau selbst.
CREATE OR REPLACE FUNCTION mitglied_herkunft(p_user UUID)
RETURNS JSONB LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN auth.uid() IS NULL THEN NULL ELSE jsonb_build_object(
    'rolle', CASE
      WHEN EXISTS (SELECT 1 FROM coaches c WHERE c.id = p_user AND c.ist_coach) THEN
        CASE WHEN EXISTS (SELECT 1 FROM coach_codes cc WHERE cc.eingeloest_von = p_user AND cc.notiz ILIKE '%expert%') THEN 'expertin' ELSE 'coachin' END
      WHEN EXISTS (SELECT 1 FROM klientinnen k WHERE k.user_id = p_user AND k.coach_id IS NOT NULL AND k.status IS DISTINCT FROM 'beendet') THEN 'klientin'
      ELSE 'mitglied' END,
    'bei', CASE WHEN p_user = auth.uid() THEN (
      SELECT c.name FROM klientinnen k JOIN coaches c ON c.id = k.coach_id
      WHERE k.user_id = p_user AND k.coach_id IS NOT NULL AND k.status IS DISTINCT FROM 'beendet' ORDER BY k.verbunden_am DESC NULLS LAST LIMIT 1) END,
    'seit', (SELECT u.created_at FROM auth.users u WHERE u.id = p_user)
  ) END
$$;
REVOKE ALL ON FUNCTION mitglied_herkunft(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION mitglied_herkunft(UUID) TO authenticated;
