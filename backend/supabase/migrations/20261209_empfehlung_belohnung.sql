-- Weiterempfehlen mit Dankeschön (Wunsch ilho, 09.12.2026)
--
-- Regel: Meldet sich eine Frau über einen persönlichen Link (?von=CODE) an,
-- bekommt sie 20 Lichtpunkte zur Begrüßung. Die Empfehlende bekommt 50
-- Lichtpunkte, sobald die neue Frau freigeschaltet ist — höchstens für 10
-- Empfehlungen (500 Lichtpunkte).
--
-- Datenschutz: Die Empfehlende sieht nur eine Zahl, nie wer sich angemeldet hat.
-- Eintragen nur über die RPC empfehlung_anmelden (nur neue Konten).

CREATE TABLE IF NOT EXISTS empfehlung_anmeldungen (
  neu_user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  code        TEXT NOT NULL CHECK (code ~ '^[A-Z0-9]{3,12}$'),
  angemeldet  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE empfehlung_anmeldungen ENABLE ROW LEVEL SECURITY;

-- Kein direktes Eintragen: nur über empfehlung_anmelden() (prüft, ob das
-- Konto wirklich neu ist). Lesen nur die eigene Zeile.
DROP POLICY IF EXISTS "Eigene Anmeldung eintragen" ON empfehlung_anmeldungen;

DROP POLICY IF EXISTS "Eigene Anmeldung lesen" ON empfehlung_anmeldungen;
CREATE POLICY "Eigene Anmeldung lesen" ON empfehlung_anmeldungen
  FOR SELECT TO authenticated USING (neu_user_id = auth.uid());

-- Trägt die Anmeldung über einen Link ein — nur für Konten, die höchstens
-- 3 Tage alt sind (ein bestehendes Mitglied, das einen Link öffnet, zählt nicht)
-- und nicht über den eigenen Code. Gibt true zurück, wenn neu eingetragen.
CREATE OR REPLACE FUNCTION empfehlung_anmelden(p_code TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  uid UUID := auth.uid();
  c TEXT := upper(trim(p_code));
BEGIN
  IF uid IS NULL OR c !~ '^[A-Z0-9]{3,12}$' THEN RETURN false; END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = uid AND u.created_at > now() - interval '3 days') THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM einladungen e WHERE e.von_user_id = uid AND e.code = c) THEN RETURN false; END IF;
  INSERT INTO empfehlung_anmeldungen (neu_user_id, code) VALUES (uid, c) ON CONFLICT (neu_user_id) DO NOTHING;
  RETURN FOUND;
END $$;

REVOKE ALL ON FUNCTION empfehlung_anmelden(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION empfehlung_anmelden(TEXT) TO authenticated;

-- Zählt die freigeschalteten Frauen (wie mein_konto_status: Freischaltung,
-- Coach-Rolle oder Admin; gesperrte nicht), die sich über einen Code der
-- Aufrufenden angemeldet haben. Eigene Anmeldung zählt nicht. Höchstens 10.
CREATE OR REPLACE FUNCTION meine_empfehlungen_anzahl()
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT LEAST(10, count(*))::int
  FROM empfehlung_anmeldungen a
  LEFT JOIN mitglied_status s ON s.user_id = a.neu_user_id
  WHERE a.neu_user_id <> auth.uid()
    AND a.code IN (SELECT e.code FROM einladungen e WHERE e.von_user_id = auth.uid())
    AND NOT COALESCE(s.gesperrt, false)
    AND (COALESCE(s.freigeschaltet, false)
         OR EXISTS (SELECT 1 FROM coaches c WHERE c.id = a.neu_user_id AND c.ist_coach)
         OR EXISTS (SELECT 1 FROM admins ad WHERE ad.user_id = a.neu_user_id));
$$;

REVOKE ALL ON FUNCTION meine_empfehlungen_anzahl() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION meine_empfehlungen_anzahl() TO authenticated;
