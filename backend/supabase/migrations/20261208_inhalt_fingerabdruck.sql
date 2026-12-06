-- Urheberschafts-Register (06.12.2026)
-- Für jeden Inhalt (Video, Foto, Audio, Text, Dokument) wird ein SHA-256-
-- Fingerabdruck mit Zeitpunkt, Urheberin und erteilten Rechten festgehalten.
-- Die Datei selbst wird dafür NICHT gespeichert — nur ihr Fingerabdruck.
-- Optional: OpenTimestamps-Beleg (Zeitstempel in der Bitcoin-Blockchain).
-- Einträge sind Beweismittel: Fingerabdruck, Zeitpunkt und Größe lassen sich
-- nachträglich nicht ändern, und gelöscht wird nichts.

CREATE TABLE IF NOT EXISTS inhalt_fingerabdruck (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sha256           text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  titel            text NOT NULL,
  art              text NOT NULL DEFAULT 'datei',      -- video | foto | audio | text | dokument | datei
  dateiname        text,
  groesse          bigint,
  mime             text,
  urheberin        text,                              -- Name, wie im Vertrag
  urheberin_id     uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  rechte_bei       text NOT NULL DEFAULT 'Urheberin',  -- wer die Rechte hält
  erlaubnis_app    boolean NOT NULL DEFAULT false,     -- Nutzung in smile2go
  erlaubnis_ki     boolean NOT NULL DEFAULT false,     -- KI-Training / ilho lernt daraus
  erlaubnis_werbung boolean NOT NULL DEFAULT false,    -- Ausschnitte für Werbung/Social Media
  umsatz_anteil    smallint CHECK (umsatz_anteil BETWEEN 0 AND 100), -- % für die Urheberin
  vertrag          text,                              -- z. B. „Vereinbarung vom 06.12.2026“
  quelle           text,                              -- z. B. coach-material:<pfad>
  notiz            text,
  erfasst_von      uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  erfasst_am       timestamptz NOT NULL DEFAULT now(),
  ots_beleg        text,                              -- Base64 der .ots-Datei
  ots_kalender     text,
  ots_am           timestamptz
);
CREATE INDEX IF NOT EXISTS inhalt_fingerabdruck_sha ON inhalt_fingerabdruck (sha256);
CREATE INDEX IF NOT EXISTS inhalt_fingerabdruck_zeit ON inhalt_fingerabdruck (erfasst_am DESC);

-- Fingerabdruck, Zeitpunkt, Größe und Erfasserin bleiben unveränderlich.
-- Ausnahme: Wird das Konto der Erfasserin gelöscht, darf erfasst_von auf NULL fallen.
CREATE OR REPLACE FUNCTION inhalt_fingerabdruck_schutz() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.sha256 IS DISTINCT FROM OLD.sha256
     OR NEW.erfasst_am IS DISTINCT FROM OLD.erfasst_am
     OR NEW.groesse IS DISTINCT FROM OLD.groesse
     OR (NEW.erfasst_von IS DISTINCT FROM OLD.erfasst_von AND NEW.erfasst_von IS NOT NULL) THEN
    RAISE EXCEPTION 'Fingerabdruck, Zeitpunkt und Größe sind unveränderlich';
  END IF;
  IF OLD.ots_beleg IS NOT NULL AND NEW.ots_beleg IS DISTINCT FROM OLD.ots_beleg THEN
    RAISE EXCEPTION 'Ein vorhandener Zeitstempel-Beleg wird nicht ersetzt';
  END IF;
  RETURN NEW;
END $$;

-- Der Zeitpunkt kommt immer vom Server, nie vom Gerät — sonst ließe sich zurückdatieren
CREATE OR REPLACE FUNCTION inhalt_fingerabdruck_zeitpunkt() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.erfasst_am := now();
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS inhalt_fingerabdruck_zeitpunkt ON inhalt_fingerabdruck;
CREATE TRIGGER inhalt_fingerabdruck_zeitpunkt BEFORE INSERT ON inhalt_fingerabdruck
  FOR EACH ROW EXECUTE FUNCTION inhalt_fingerabdruck_zeitpunkt();

DROP TRIGGER IF EXISTS inhalt_fingerabdruck_schutz ON inhalt_fingerabdruck;
CREATE TRIGGER inhalt_fingerabdruck_schutz BEFORE UPDATE ON inhalt_fingerabdruck
  FOR EACH ROW EXECUTE FUNCTION inhalt_fingerabdruck_schutz();

ALTER TABLE inhalt_fingerabdruck ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'inhalt_fingerabdruck' AND policyname = 'Fingerabdruck: Admins lesen') THEN
    CREATE POLICY "Fingerabdruck: Admins lesen" ON inhalt_fingerabdruck FOR SELECT USING (ist_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'inhalt_fingerabdruck' AND policyname = 'Fingerabdruck: eigene lesen') THEN
    CREATE POLICY "Fingerabdruck: eigene lesen" ON inhalt_fingerabdruck FOR SELECT
      USING (auth.uid() = erfasst_von OR auth.uid() = urheberin_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'inhalt_fingerabdruck' AND policyname = 'Fingerabdruck: eintragen') THEN
    CREATE POLICY "Fingerabdruck: eintragen" ON inhalt_fingerabdruck FOR INSERT
      WITH CHECK (auth.uid() = erfasst_von);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'inhalt_fingerabdruck' AND policyname = 'Fingerabdruck: Admins ergänzen') THEN
    CREATE POLICY "Fingerabdruck: Admins ergänzen" ON inhalt_fingerabdruck FOR UPDATE
      USING (ist_admin()) WITH CHECK (ist_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'inhalt_fingerabdruck' AND policyname = 'Fingerabdruck: eigenen Beleg ergänzen') THEN
    CREATE POLICY "Fingerabdruck: eigenen Beleg ergänzen" ON inhalt_fingerabdruck FOR UPDATE
      USING (auth.uid() = erfasst_von) WITH CHECK (auth.uid() = erfasst_von);
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE ON inhalt_fingerabdruck TO authenticated;
