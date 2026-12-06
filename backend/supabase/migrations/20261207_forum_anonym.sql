-- Forum: „Anonym" ist wirklich anonym (06.12.2026)
-- Bisher lieferte community_feed die user_id jedes Beitrags an alle
-- Angemeldeten — auch bei Alias „Anonym". Jetzt:
--   · die Sicht gibt die user_id anonymer Beiträge nur noch der Autorin selbst
--   · die Tabelle community_posts ist nicht mehr direkt lesbar (nur die Spalten
--     ohne user_id), gelesen wird über die Sicht
-- ERST einspielen, wenn die App-Version mit schreibeBeitrag ohne user_id im
-- RETURNING live ist — sonst schlägt das Posten in der alten Version fehl.

CREATE OR REPLACE VIEW community_feed AS
SELECT p.id, p.alias, p.text, p.created_at,
       CASE WHEN p.alias = 'Anonym' AND p.user_id IS DISTINCT FROM auth.uid() THEN NULL ELSE p.user_id END AS user_id,
       (SELECT count(*) FROM community_herzen h WHERE h.post_id = p.id) AS herzen,
       p.kanal
FROM community_posts p
WHERE p.sichtbar;

-- Die Sicht läuft mit den Rechten ihrer Besitzerin, damit sie trotz
-- gesperrter Tabelle lesen kann. Sie zeigt nur sichtbare Beiträge.
ALTER VIEW community_feed SET (security_invoker = false);
REVOKE ALL ON community_feed FROM anon;
GRANT SELECT ON community_feed TO authenticated;

REVOKE SELECT ON community_posts FROM anon, authenticated;
GRANT SELECT (id, alias, text, created_at, kanal, sichtbar) ON community_posts TO authenticated;
