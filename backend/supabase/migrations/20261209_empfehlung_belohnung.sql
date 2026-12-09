-- Weiterempfehlen mit Dankeschön (Wunsch ilho, 09.12.2026)
--
-- Regel: Meldet sich eine Frau über einen persönlichen Link (?von=CODE) an,
-- bekommt sie 20 Lichtpunkte zur Begrüßung. Die Empfehlende bekommt 50
-- Lichtpunkte, sobald die neue Frau freigeschaltet ist — höchstens für 10
-- Empfehlungen (500 Lichtpunkte).
--
-- Datenschutz: Die Empfehlende sieht nur eine Zahl, nie wer sich angemeldet hat.
-- Die neue Frau trägt nur sich selbst ein (RLS).

CREATE TABLE IF NOT EXISTS empfehlung_anmeldungen (
  neu_user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  code        TEXT NOT NULL CHECK (code ~ '^[A-Z0-9]{3,12}$'),
  angemeldet  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE empfehlung_anmeldungen ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Eigene Anmeldung eintragen" ON empfehlung_anmeldungen;
CREATE POLICY "Eigene Anmeldung eintragen" ON empfehlung_anmeldungen
  FOR INSERT TO authenticated WITH CHECK (neu_user_id = auth.uid());

DROP POLICY IF EXISTS "Eigene Anmeldung lesen" ON empfehlung_anmeldungen;
CREATE POLICY "Eigene Anmeldung lesen" ON empfehlung_anmeldungen
  FOR SELECT TO authenticated USING (neu_user_id = auth.uid());

-- Zählt die freigeschalteten Frauen, die sich über einen Code der Aufrufenden
-- angemeldet haben. Eigene Anmeldung zählt nicht. Höchstens 10.
CREATE OR REPLACE FUNCTION meine_empfehlungen_anzahl()
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT LEAST(10, count(*))::int
  FROM empfehlung_anmeldungen a
  JOIN mitglied_status s ON s.user_id = a.neu_user_id AND s.freigeschaltet AND NOT s.gesperrt
  WHERE a.neu_user_id <> auth.uid()
    AND a.code IN (SELECT e.code FROM einladungen e WHERE e.von_user_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION meine_empfehlungen_anzahl() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION meine_empfehlungen_anzahl() TO authenticated;
