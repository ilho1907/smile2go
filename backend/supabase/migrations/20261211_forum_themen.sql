-- ---------------------------------------------------------------------------
-- smile2go · Forum nach Themen (11.12.2026, Wunsch ilho)
--
-- In der Community wird aus „Themen“ das Forum: jedes Thema hat sein eigenes
-- Forum. Der Kanal heißt „thema-<id>“ (z. B. thema-schlaflos). Die bisherigen
-- Kanäle bleiben erlaubt. RLS und die Sicht community_feed bleiben unverändert.
-- ---------------------------------------------------------------------------
ALTER TABLE community_posts DROP CONSTRAINT IF EXISTS community_posts_kanal_check;
ALTER TABLE community_posts
  ADD CONSTRAINT community_posts_kanal_check
  CHECK (kanal IN ('allgemein', 'chat', 'fahrgemeinschaft') OR kanal ~ '^thema-[a-z]{2,30}$');
