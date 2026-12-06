-- Mitglieder-Seiten (Wunsch ilho, 06.12.2026)
-- Jedes Mitglied bekommt eine eigene Seite in der Community: Profil,
-- Social-Media-Links, Homepage, Fotos & Videos, eigene Angebote
-- (Paket, Online-Kurs, Event) und Events, an denen sie teilnimmt.
-- Bewusst KEINE Partnersuche und keine intimen Angaben.

CREATE TABLE IF NOT EXISTS mitglied_seiten (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  anzeigename TEXT NOT NULL CHECK (char_length(anzeigename) BETWEEN 2 AND 60),
  ort TEXT CHECK (ort IS NULL OR char_length(ort) <= 80),
  spruch TEXT CHECK (spruch IS NULL OR char_length(spruch) <= 200),
  ueber_mich TEXT CHECK (ueber_mich IS NULL OR char_length(ueber_mich) <= 1500),
  titelbild_pfad TEXT,
  -- { homepage, instagram, tiktok, youtube, facebook, linkedin }
  links JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- [{ typ: paket|kurs|event, titel, text, preis, link }]
  angebote JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(angebote) = 'array' AND jsonb_array_length(angebote) <= 20),
  -- [{ art: eigen|teilnahme, titel, datum, ort, link }]
  events JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(events) = 'array' AND jsonb_array_length(events) <= 30),
  -- [{ typ: foto|video, pfad, url, titel }]
  medien JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(medien) = 'array' AND jsonb_array_length(medien) <= 40),
  sichtbar BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE mitglied_seiten ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Angemeldete sehen sichtbare Seiten" ON mitglied_seiten;
CREATE POLICY "Angemeldete sehen sichtbare Seiten" ON mitglied_seiten
  FOR SELECT TO authenticated USING (sichtbar OR user_id = auth.uid() OR ist_admin());

DROP POLICY IF EXISTS "Jede legt ihre Seite an" ON mitglied_seiten;
CREATE POLICY "Jede legt ihre Seite an" ON mitglied_seiten
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Jede pflegt ihre Seite" ON mitglied_seiten;
CREATE POLICY "Jede pflegt ihre Seite" ON mitglied_seiten
  FOR UPDATE TO authenticated USING (user_id = auth.uid() OR ist_admin()) WITH CHECK (user_id = auth.uid() OR ist_admin());

DROP POLICY IF EXISTS "Jede loescht ihre Seite" ON mitglied_seiten;
CREATE POLICY "Jede loescht ihre Seite" ON mitglied_seiten
  FOR DELETE TO authenticated USING (user_id = auth.uid() OR ist_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON mitglied_seiten TO authenticated;

-- Fotos der Mitglieder-Seiten: oeffentlich lesbar (per Link), hochladen und
-- loeschen nur im eigenen Ordner <user_id>/…
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('profil-medien', 'profil-medien', true, 8388608, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Profil-Medien: eigene hochladen" ON storage.objects;
CREATE POLICY "Profil-Medien: eigene hochladen" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'profil-medien' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Profil-Medien: eigene loeschen" ON storage.objects;
CREATE POLICY "Profil-Medien: eigene loeschen" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'profil-medien' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.ist_admin()));
