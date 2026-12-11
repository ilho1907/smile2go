-- ─────────────────────────────────────────────────────────────
-- Einstiegswerk, Plattform und Namensnennung (11.12.2026)
--
-- Regel von ilho, nach deutschem Recht gebaut:
--  • Das Wissen liegt bei ilhova.ai; smile2go und starkefrauenwiedu.de sind
--    Plattformen. Jeder Register-Eintrag trägt deshalb seine Plattform.
--  • Zieht eine Expertin ihre Erlaubnis zurück oder löscht sie ihr Konto,
--    ist ihr Wissen sofort draußen und wird nach 30 Tagen gelöscht.
--  • Ausnahme ist genau EIN Werk je Expertin: das Einstiegswerk. Dafür hat
--    sie in der Vereinbarung (§ 4a) ein einfaches, unbefristetes Nutzungsrecht
--    eingeräumt. Ohne eingetragene Vereinbarung gibt es kein Einstiegswerk
--    (§ 31 Abs. 5 UrhG: nur ausdrücklich vereinbarte Nutzungen gelten).
--  • Der Name ist ein personenbezogenes Datum. Nach Kontolöschung nennt ilho
--    ihn nicht mehr (Art. 17 DSGVO); das Register behält ihn nur als Nachweis
--    (Art. 17 Abs. 3 lit. e DSGVO).
-- ─────────────────────────────────────────────────────────────

ALTER TABLE inhalt_fingerabdruck
  ADD COLUMN IF NOT EXISTS einstiegswerk  boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS plattform      text NOT NULL DEFAULT 'smile2go' CHECK (plattform ~ '^[a-z0-9.-]{2,60}$'),
  ADD COLUMN IF NOT EXISTS namensnennung  boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS ki_entzogen_am timestamptz;

-- Höchstens ein Einstiegswerk je Urheberin
CREATE UNIQUE INDEX IF NOT EXISTS inhalt_fingerabdruck_ein_einstieg
  ON inhalt_fingerabdruck (lower(urheberin)) WHERE einstiegswerk;

CREATE OR REPLACE FUNCTION inhalt_fingerabdruck_einstieg() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE konto_geloescht boolean := false;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    konto_geloescht := OLD.urheberin_id IS NOT NULL AND NEW.urheberin_id IS NULL
      AND NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = OLD.urheberin_id);

    IF konto_geloescht THEN
      -- Konto weg: Name wird nicht mehr genannt. Alles außer dem Einstiegswerk
      -- verliert seine Erlaubnisse.
      NEW.namensnennung := false;
      NEW.einstiegswerk := OLD.einstiegswerk;
      IF NOT OLD.einstiegswerk THEN
        NEW.erlaubnis_app := false; NEW.erlaubnis_ki := false; NEW.erlaubnis_werbung := false;
      END IF;
    ELSIF NOT ist_admin() THEN
      -- Nur das Team markiert oder löst ein Einstiegswerk; seine Erlaubnisse
      -- sind für alle anderen eingefroren.
      NEW.einstiegswerk := OLD.einstiegswerk;
      NEW.plattform := OLD.plattform;
      IF OLD.einstiegswerk THEN
        NEW.erlaubnis_app := OLD.erlaubnis_app; NEW.erlaubnis_ki := OLD.erlaubnis_ki; NEW.erlaubnis_werbung := OLD.erlaubnis_werbung;
      END IF;
    END IF;

    IF OLD.erlaubnis_ki AND NOT NEW.erlaubnis_ki THEN NEW.ki_entzogen_am := now();
    ELSIF NEW.erlaubnis_ki THEN NEW.ki_entzogen_am := NULL;
    ELSE NEW.ki_entzogen_am := OLD.ki_entzogen_am;
    END IF;
  ELSE
    IF NOT ist_admin() THEN NEW.einstiegswerk := false; END IF;
    NEW.ki_entzogen_am := NULL;
  END IF;

  IF NEW.einstiegswerk AND NOT konto_geloescht THEN
    IF coalesce(btrim(NEW.urheberin), '') = '' THEN
      RAISE EXCEPTION 'Ein Einstiegswerk braucht den Namen der Urheberin';
    END IF;
    IF coalesce(btrim(NEW.vertrag), '') = '' THEN
      RAISE EXCEPTION 'Ein Einstiegswerk braucht eine eingetragene Vereinbarung (Feld „Vereinbarung“)';
    END IF;
  END IF;
  RETURN NEW;
END $$;

-- „z_…“: läuft nach dem Profil-Trigger, der die Vereinbarung aus dem Profil übernimmt
DROP TRIGGER IF EXISTS inhalt_fingerabdruck_z_einstieg ON inhalt_fingerabdruck;
CREATE TRIGGER inhalt_fingerabdruck_z_einstieg BEFORE INSERT OR UPDATE ON inhalt_fingerabdruck
  FOR EACH ROW EXECUTE FUNCTION inhalt_fingerabdruck_einstieg();

-- Abruf: Erlaubnis wird wie bisher bei jedem Abruf geprüft. Neu: Der Name geht
-- nur mit, solange die Quelle eine Namensnennung trägt.
CREATE OR REPLACE FUNCTION ilho_wissen_abrufen(p_frage text, p_limit int DEFAULT 3)
RETURNS TABLE (id uuid, thema text, inhalt text, urheberin text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY
  WITH treffer AS (
    SELECT w.id, f.namensnennung
    FROM ilho_wissen w
    JOIN inhalt_fingerabdruck f ON f.id = w.fingerabdruck_id
    WHERE f.erlaubnis_ki AND w.gesperrt_am IS NULL
      AND w.suche @@ websearch_to_tsquery('german', regexp_replace(coalesce(p_frage, ''), '\s+', ' OR ', 'g'))
    ORDER BY ts_rank(w.suche, websearch_to_tsquery('german', regexp_replace(coalesce(p_frage, ''), '\s+', ' OR ', 'g'))) DESC
    LIMIT LEAST(GREATEST(p_limit, 1), 5)
  ), gezaehlt AS (
    UPDATE ilho_wissen w SET nutzungen = w.nutzungen + 1, zuletzt_genutzt = now()
    FROM treffer t WHERE w.id = t.id
    RETURNING w.id, w.thema, w.inhalt, CASE WHEN t.namensnennung THEN w.urheberin END AS urheberin
  )
  SELECT g.id, g.thema, g.inhalt, g.urheberin FROM gezaehlt g;
END $$;
REVOKE ALL ON FUNCTION ilho_wissen_abrufen(text, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION ilho_wissen_abrufen(text, int) TO service_role;

-- Löschlauf: Wissen, dessen Quelle seit 30 Tagen keine KI-Erlaubnis mehr hat,
-- wird endgültig gelöscht (Frist wie in § 8 der Vereinbarung). Einstiegswerke
-- sind nie betroffen, weil ihre Erlaubnis bestehen bleibt.
CREATE OR REPLACE FUNCTION ilho_wissen_bereinigen() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  DELETE FROM ilho_wissen w USING inhalt_fingerabdruck f
  WHERE f.id = w.fingerabdruck_id AND NOT f.erlaubnis_ki
    AND f.ki_entzogen_am IS NOT NULL AND f.ki_entzogen_am < now() - interval '30 days';
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION ilho_wissen_bereinigen() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION ilho_wissen_bereinigen() TO service_role;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule('ilho-wissen-bereinigen') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'ilho-wissen-bereinigen');
    PERFORM cron.schedule('ilho-wissen-bereinigen', '17 3 * * *', $c$ SELECT ilho_wissen_bereinigen(); $c$);
  END IF;
END $$;
