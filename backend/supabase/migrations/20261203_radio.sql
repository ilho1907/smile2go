-- s2go Radio: Stückliste, im Admin-Dashboard pflegbar (03.12.2026)
-- Jede darf die Liste lesen (das Radio spielt sie für alle); ändern dürfen nur Admins.
CREATE TABLE IF NOT EXISTS radio_stuecke (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titel       text NOT NULL,
  src         text NOT NULL,               -- öffentliche Adresse der Audiodatei
  pfad        text,                        -- Pfad im Bucket „radio“, falls hochgeladen
  position    integer NOT NULL DEFAULT 0,
  vol         real NOT NULL DEFAULT 1,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS radio_stuecke_position ON radio_stuecke (position);

ALTER TABLE radio_stuecke ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'radio_stuecke' AND policyname = 'Radio: alle lesen') THEN
    CREATE POLICY "Radio: alle lesen" ON radio_stuecke FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'radio_stuecke' AND policyname = 'Radio: Admins ändern') THEN
    CREATE POLICY "Radio: Admins ändern" ON radio_stuecke FOR ALL USING (ist_admin()) WITH CHECK (ist_admin());
  END IF;
END $$;

GRANT SELECT ON radio_stuecke TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON radio_stuecke TO authenticated;

-- ── Speicher: öffentlicher Bucket „radio“ (50 MB je Datei, nur Audio) ──
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('radio', 'radio', true, 52428800, ARRAY['audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a','audio/aac','audio/wav','audio/x-wav','audio/ogg'])
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Radio: Admins verwalten') THEN
    CREATE POLICY "Radio: Admins verwalten" ON storage.objects FOR ALL
      USING (bucket_id = 'radio' AND ist_admin()) WITH CHECK (bucket_id = 'radio' AND ist_admin());
  END IF;
END $$;
