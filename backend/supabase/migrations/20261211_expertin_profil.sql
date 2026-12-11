-- ─────────────────────────────────────────────────────────────
-- Expertinnen-Profil: Rechte und Umsatzanteil einmal je Expertin festlegen.
-- Jeder neue Eintrag im Urheberschafts-Register (inhalt_fingerabdruck), der
-- zu einer Expertin gehört, übernimmt diese Werte automatisch — serverseitig,
-- damit niemand beim Hochladen eigene Rechte setzen kann.
-- Zusätzlich: Blockchain-Siegel per Edge Function "zeitstempel" alle 10 Minuten.
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS expertin_profil (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name              text NOT NULL,
  user_id           uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  email             text,
  rechte_bei        text NOT NULL DEFAULT 'Urheberin',
  erlaubnis_app     boolean NOT NULL DEFAULT true,
  erlaubnis_ki      boolean NOT NULL DEFAULT false,
  erlaubnis_werbung boolean NOT NULL DEFAULT false,
  umsatz_anteil     smallint CHECK (umsatz_anteil BETWEEN 0 AND 100),
  vertrag           text,
  notiz             text,
  erstellt_am       timestamptz NOT NULL DEFAULT now(),
  geaendert_am      timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS expertin_profil_name ON expertin_profil (lower(name));

ALTER TABLE expertin_profil ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'expertin_profil' AND policyname = 'Expertin-Profil: Admins verwalten') THEN
    CREATE POLICY "Expertin-Profil: Admins verwalten" ON expertin_profil FOR ALL USING (ist_admin()) WITH CHECK (ist_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'expertin_profil' AND policyname = 'Expertin-Profil: eigenes lesen') THEN
    CREATE POLICY "Expertin-Profil: eigenes lesen" ON expertin_profil FOR SELECT USING (auth.uid() = user_id);
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE ON expertin_profil TO authenticated;

-- Neuer Register-Eintrag: passendes Profil suchen (über Konto, sonst über Namen)
-- und dessen Rechte übernehmen. Ohne Profil bleibt alles, wie es eingetragen wurde.
CREATE OR REPLACE FUNCTION inhalt_fingerabdruck_profil() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p expertin_profil; admin boolean := COALESCE(ist_admin(), false);
BEGIN
  -- Nur Admins dürfen fremde Profile treffen (über Konto oder Namen). Alle
  -- anderen bekommen ausschließlich ihr eigenes Profil — sonst könnte jede
  -- Angemeldete über den Namen einer Expertin deren Umsatzanteil auslesen.
  IF admin THEN
    IF NEW.urheberin_id IS NOT NULL THEN
      SELECT * INTO p FROM expertin_profil WHERE user_id = NEW.urheberin_id;
    END IF;
    IF p.id IS NULL AND NEW.urheberin IS NOT NULL THEN
      SELECT * INTO p FROM expertin_profil WHERE lower(name) = lower(trim(NEW.urheberin));
    END IF;
  ELSIF auth.uid() IS NOT NULL AND NEW.urheberin_id = auth.uid() THEN
    SELECT * INTO p FROM expertin_profil WHERE user_id = auth.uid();
  END IF;
  IF p.id IS NOT NULL THEN
    NEW.urheberin         := p.name;
    NEW.urheberin_id      := COALESCE(NEW.urheberin_id, p.user_id);
    NEW.rechte_bei        := p.rechte_bei;
    NEW.erlaubnis_app     := p.erlaubnis_app;
    NEW.erlaubnis_ki      := p.erlaubnis_ki;
    NEW.erlaubnis_werbung := p.erlaubnis_werbung;
    NEW.umsatz_anteil     := p.umsatz_anteil;
    NEW.vertrag           := p.vertrag;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS inhalt_fingerabdruck_profil ON inhalt_fingerabdruck;
CREATE TRIGGER inhalt_fingerabdruck_profil BEFORE INSERT ON inhalt_fingerabdruck
  FOR EACH ROW EXECUTE FUNCTION inhalt_fingerabdruck_profil();

-- Blockchain-Siegel automatisch: offene Einträge alle 10 Minuten versiegeln.
-- Die Function ist idempotent (versiegelt nur Einträge ohne Beleg).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule('zeitstempel') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'zeitstempel');
    PERFORM cron.schedule('zeitstempel', '*/10 * * * *', $c$
      SELECT net.http_post(
        url := 'https://bquqghnxlvszvxrygiyc.supabase.co/functions/v1/zeitstempel',
        headers := '{"Content-Type": "application/json"}'::jsonb,
        body := '{}'::jsonb
      );
    $c$);
  END IF;
END $$;
