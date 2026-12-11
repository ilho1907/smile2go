-- ─────────────────────────────────────────────────────────────
-- ilho-Wissen mit Quelle: Was ilho aus Inhalten von Expertinnen und
-- Coachinnen weiß, liegt HIER (in der eigenen Datenbank), nie im KI-Modell.
-- Jede Wissenszeile hängt an genau einem Eintrag des Urheberschafts-Registers.
-- Das Modell (Mistral, Claude oder ein späteres) bekommt beim Antworten nur
-- Zeilen, deren Quelle JETZT eine KI-Erlaubnis hat. Nimmt eine Urheberin die
-- Erlaubnis zurück, ist ihr Wissen im selben Moment draußen — ohne Löschlauf.
-- ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS ilho_wissen (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fingerabdruck_id uuid NOT NULL REFERENCES inhalt_fingerabdruck(id) ON DELETE RESTRICT,
  urheberin        text,
  urheberin_id     uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  thema            text NOT NULL,
  inhalt           text NOT NULL CHECK (char_length(inhalt) BETWEEN 20 AND 2000),
  gesperrt_am      timestamptz,
  nutzungen        bigint NOT NULL DEFAULT 0,
  zuletzt_genutzt  timestamptz,
  erstellt_von     uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  erstellt_am      timestamptz NOT NULL DEFAULT now(),
  suche            tsvector GENERATED ALWAYS AS (to_tsvector('german', coalesce(thema, '') || ' ' || coalesce(inhalt, ''))) STORED
);
CREATE INDEX IF NOT EXISTS ilho_wissen_suche ON ilho_wissen USING gin (suche);
CREATE INDEX IF NOT EXISTS ilho_wissen_quelle ON ilho_wissen (fingerabdruck_id);

-- Ohne KI-Erlaubnis der Quelle entsteht kein Wissen. Urheberin kommt aus dem
-- Register, nicht aus der Eingabe.
CREATE OR REPLACE FUNCTION ilho_wissen_pruefen() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE q inhalt_fingerabdruck;
BEGIN
  SELECT * INTO q FROM inhalt_fingerabdruck WHERE id = NEW.fingerabdruck_id;
  IF q.id IS NULL THEN RAISE EXCEPTION 'Quelle nicht im Urheberschafts-Register'; END IF;
  IF NOT q.erlaubnis_ki THEN RAISE EXCEPTION 'Für diese Quelle liegt keine KI-Erlaubnis vor'; END IF;
  NEW.urheberin := q.urheberin;
  NEW.urheberin_id := q.urheberin_id;
  NEW.nutzungen := 0;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS ilho_wissen_pruefen ON ilho_wissen;
CREATE TRIGGER ilho_wissen_pruefen BEFORE INSERT ON ilho_wissen
  FOR EACH ROW EXECUTE FUNCTION ilho_wissen_pruefen();

ALTER TABLE ilho_wissen ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'ilho_wissen' AND policyname = 'ilho-Wissen: Admins verwalten') THEN
    CREATE POLICY "ilho-Wissen: Admins verwalten" ON ilho_wissen FOR ALL USING (ist_admin()) WITH CHECK (ist_admin());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'ilho_wissen' AND policyname = 'ilho-Wissen: eigenes lesen') THEN
    CREATE POLICY "ilho-Wissen: eigenes lesen" ON ilho_wissen FOR SELECT USING (auth.uid() = urheberin_id);
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE ON ilho_wissen TO authenticated;

-- Die EINZIGE Tür, durch die Wissen zum Modell geht (nur Server/service_role).
-- Prüft die Erlaubnis bei jedem Abruf neu und zählt die Nutzung je Zeile —
-- Grundlage für den Umsatzanteil der Urheberin.
CREATE OR REPLACE FUNCTION ilho_wissen_abrufen(p_frage text, p_limit int DEFAULT 3)
RETURNS TABLE (id uuid, thema text, inhalt text, urheberin text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY
  WITH treffer AS (
    SELECT w.id
    FROM ilho_wissen w
    JOIN inhalt_fingerabdruck f ON f.id = w.fingerabdruck_id
    WHERE f.erlaubnis_ki AND w.gesperrt_am IS NULL
      AND w.suche @@ websearch_to_tsquery('german', regexp_replace(coalesce(p_frage, ''), '\s+', ' OR ', 'g'))
    ORDER BY ts_rank(w.suche, websearch_to_tsquery('german', regexp_replace(coalesce(p_frage, ''), '\s+', ' OR ', 'g'))) DESC
    LIMIT LEAST(GREATEST(p_limit, 1), 5)
  ), gezaehlt AS (
    UPDATE ilho_wissen w SET nutzungen = w.nutzungen + 1, zuletzt_genutzt = now()
    FROM treffer t WHERE w.id = t.id
    RETURNING w.id, w.thema, w.inhalt, w.urheberin
  )
  SELECT g.id, g.thema, g.inhalt, g.urheberin FROM gezaehlt g;
END $$;
REVOKE ALL ON FUNCTION ilho_wissen_abrufen(text, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION ilho_wissen_abrufen(text, int) TO service_role;
