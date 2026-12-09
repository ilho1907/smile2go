-- ---------------------------------------------------------------------------
-- smile2go · Freischaltung auch in der Datenbank durchsetzen (09.12.2026)
--
-- Bisher hat nur die App die Warteseite gezeigt. Wer sich registriert hatte,
-- aber noch nicht freigeschaltet war, konnte mit ihrer Sitzung direkt über die
-- Supabase-API trotzdem die gemeinsamen Inhalte lesen und schreiben
-- (Community, Herzen, Mitglieder-Seiten, Gemeinschaft, Expertinnen, Angebote,
-- Wunschliste, Audio). Gesperrte Konten ebenso, solange ihr Token galt.
--
-- Jetzt: eine RESTRICTIVE Policy pro gemeinsamer Tabelle verlangt
-- ist_freigeschaltet(). Restrictive heißt: sie kommt ZU den bestehenden
-- Policies dazu (UND), ersetzt keine. Eigene Daten (Journal, Energie,
-- App-Zustand …), Team-Nachrichten und Dokumente bleiben unberührt — die
-- Warteseite braucht Team-Nachrichten und Dokumente.
--
-- Freigeschaltet = Admin, Coachin (Coach-Code) oder mitglied_status.freigeschaltet,
-- und nicht gesperrt. Gleiche Regel wie mein_konto_status().
--
-- Ändert keine Daten. Mehrfach ausführbar.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.ist_freigeschaltet()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM mitglied_status s WHERE s.user_id = auth.uid() AND s.gesperrt)
     AND (
          ist_admin()
       OR EXISTS (SELECT 1 FROM coaches c WHERE c.id = auth.uid() AND c.ist_coach)
       OR EXISTS (SELECT 1 FROM mitglied_status s WHERE s.user_id = auth.uid() AND s.freigeschaltet)
     );
$$;

REVOKE ALL ON FUNCTION public.ist_freigeschaltet() FROM public;
-- anon braucht EXECUTE, weil Policies auch für anon ausgewertet werden
-- (liefert für anon immer false).
GRANT EXECUTE ON FUNCTION public.ist_freigeschaltet() TO anon, authenticated, service_role;


-- ── Gemeinsame Tabellen: nur für Freigeschaltete ───────────────────────────
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'community_posts', 'community_herzen',
    'mitglied_seiten',
    'gemeinschaft', 'gemeinschaft_herz', 'gemeinschaft_gesehen',
    'web_feature_requests', 'web_feature_votes',
    'audio_cache'
  ] LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS "Nur freigeschaltete Konten" ON public.%I', t);
      EXECUTE format(
        'CREATE POLICY "Nur freigeschaltete Konten" ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (ist_freigeschaltet()) WITH CHECK (ist_freigeschaltet())', t);
    END IF;
  END LOOP;
END $$;

-- Expertinnen und ihre Angebote: Lesen nur freigeschaltet. Die Coachin selbst
-- darf ihre eigene Zeile immer sehen/anlegen (Coach-Code-Weg vor der Rolle).
DROP POLICY IF EXISTS "Nur freigeschaltete Konten lesen" ON public.coaches;
CREATE POLICY "Nur freigeschaltete Konten lesen" ON public.coaches
  AS RESTRICTIVE FOR SELECT TO authenticated
  USING (id = auth.uid() OR ist_freigeschaltet());

DROP POLICY IF EXISTS "Nur freigeschaltete Konten lesen" ON public.angebote;
CREATE POLICY "Nur freigeschaltete Konten lesen" ON public.angebote
  AS RESTRICTIVE FOR SELECT TO authenticated
  USING (coach_id = auth.uid() OR ist_freigeschaltet());


-- ── Community-Sicht ────────────────────────────────────────────────────────
-- community_feed läuft mit den Rechten der Besitzerin (umgeht RLS), deshalb
-- die Prüfung direkt in der Sicht. Spalten unverändert.
CREATE OR REPLACE VIEW community_feed AS
SELECT p.id, p.alias, p.text, p.created_at,
       CASE WHEN p.alias = 'Anonym' AND p.user_id IS DISTINCT FROM auth.uid() THEN NULL ELSE p.user_id END AS user_id,
       (SELECT count(*) FROM community_herzen h WHERE h.post_id = p.id) AS herzen,
       p.kanal
FROM community_posts p
WHERE p.sichtbar AND ist_freigeschaltet();

ALTER VIEW community_feed SET (security_invoker = false);
REVOKE ALL ON community_feed FROM anon;
GRANT SELECT ON community_feed TO authenticated;


-- ── Bild-Upload in die Gemeinschaft ────────────────────────────────────────
DROP POLICY IF EXISTS "Gemeinschaft: nur freigeschaltet hochladen" ON storage.objects;
CREATE POLICY "Gemeinschaft: nur freigeschaltet hochladen" ON storage.objects
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (bucket_id <> 'gemeinschaft' OR ist_freigeschaltet());
