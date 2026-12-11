-- ---------------------------------------------------------------------------
-- smile2go · Kurse: Freigabe, Kurswünsche, Berichte, Nachweis (11.12.2026)
--
-- Wunsch ilho: drei Dinge, vollständig und ohne Lücken.
--
--   1 · FREIGABE      Ein Angebot (Kurs, Paket, Retreat, Sonstiges) ist für
--                     Mitglieder erst sichtbar, wenn das smile2go-Team es
--                     geprüft und freigegeben hat. Jede inhaltliche Änderung
--                     danach braucht eine neue Prüfung. Jeder Schritt steht
--                     im Freigabe-Protokoll (nur anfügen, nie ändern).
--   2 · KURSWÜNSCHE   „Zu diesem Thema wünsche ich mir einen Kurs." Mitglieder
--                     wünschen und stimmen ab, Coachinnen übernehmen, das Team
--                     moderiert.
--   3 · BERICHTE      Fortschritt, Abschlussquote, Kompetenzen — für Mitglied,
--                     Coachin und Team. Dazu ein Lern-Nachweis mit Hash-Kette:
--                     jeder Eintrag enthält den Hash des vorigen, eine
--                     nachträgliche Änderung fällt bei der Prüfung auf.
--
-- Begriffe (überall gleich gerechnet):
--   begonnen       mindestens ein Modul des Kurses erledigt
--   abgeschlossen  alle heutigen Module des Kurses erledigt (mind. 1 Modul)
--   Abschlussquote abgeschlossen / begonnen
--
-- Datenschutz: Der Nachweis speichert keine Konto-ID, sondern nur eine
-- Kennung (SHA-256 der Konto-ID). Solange das Konto besteht, lässt sich die
-- Kennung zuordnen; ist das Konto gelöscht, führt sie zu niemandem mehr.
--
-- Mehrfach ausführbar.
-- ---------------------------------------------------------------------------


-- ═══════════════════════════════════════════════════════════════════════════
-- 1 · FREIGABE
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE neu BOOLEAN;
BEGIN
  neu := NOT EXISTS (SELECT 1 FROM information_schema.columns
                      WHERE table_schema = 'public' AND table_name = 'angebote' AND column_name = 'freigabe_status');
  IF neu THEN
    ALTER TABLE public.angebote
      ADD COLUMN freigabe_status TEXT NOT NULL DEFAULT 'entwurf'
        CHECK (freigabe_status IN ('entwurf','eingereicht','freigegeben','ueberarbeiten','abgelehnt')),
      ADD COLUMN eingereicht_am TIMESTAMPTZ,
      ADD COLUMN geprueft_am    TIMESTAMPTZ,
      ADD COLUMN geprueft_von   UUID REFERENCES auth.users(id) ON DELETE SET NULL,
      ADD COLUMN pruef_hinweis  TEXT,
      ADD COLUMN kompetenzen    TEXT[] NOT NULL DEFAULT '{}'
        CHECK (cardinality(kompetenzen) <= 6);
    -- Bestand: was vor dieser Regel schon sichtbar war, bleibt sichtbar.
    UPDATE public.angebote SET freigabe_status = 'freigegeben', geprueft_am = now(),
           pruef_hinweis = 'Bestand vor Einführung der Freigabe' WHERE aktiv;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_angebote_freigabe ON public.angebote(freigabe_status, eingereicht_am);

-- Freigabe-Protokoll: wer hat wann was entschieden. Nur anfügen.
CREATE TABLE IF NOT EXISTS public.angebot_freigabe_protokoll (
  id            BIGSERIAL PRIMARY KEY,
  zeit          TIMESTAMPTZ NOT NULL DEFAULT now(),
  angebot_id    UUID NOT NULL,              -- bewusst ohne Fremdschlüssel: bleibt, auch wenn das Angebot gelöscht wird
  angebot_titel TEXT NOT NULL,
  coach_id      UUID,
  akteur        UUID,
  rolle         TEXT NOT NULL CHECK (rolle IN ('coachin','team','system')),
  aktion        TEXT NOT NULL CHECK (aktion IN ('eingereicht','zurueckgezogen','freigegeben','ueberarbeiten','abgelehnt','geaendert','geloescht')),
  von_status    TEXT,
  nach_status   TEXT,
  hinweis       TEXT
);
CREATE INDEX IF NOT EXISTS idx_freigabe_protokoll_angebot ON public.angebot_freigabe_protokoll(angebot_id, zeit DESC);
ALTER TABLE public.angebot_freigabe_protokoll ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Protokoll lesen: Team und betroffene Coachin" ON public.angebot_freigabe_protokoll;
CREATE POLICY "Protokoll lesen: Team und betroffene Coachin" ON public.angebot_freigabe_protokoll
  FOR SELECT TO authenticated USING (ist_admin() OR coach_id = auth.uid());
-- Kein INSERT/UPDATE/DELETE über die Tabelle — nur die Funktionen unten schreiben.

CREATE OR REPLACE FUNCTION public.nur_anfuegen() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RAISE EXCEPTION 'Dieser Nachweis lässt sich nicht ändern oder löschen (%).', TG_TABLE_NAME;
END $$;

DROP TRIGGER IF EXISTS freigabe_protokoll_fest ON public.angebot_freigabe_protokoll;
CREATE TRIGGER freigabe_protokoll_fest BEFORE UPDATE OR DELETE ON public.angebot_freigabe_protokoll
  FOR EACH ROW EXECUTE FUNCTION public.nur_anfuegen();
DROP TRIGGER IF EXISTS freigabe_protokoll_fest_leeren ON public.angebot_freigabe_protokoll;
CREATE TRIGGER freigabe_protokoll_fest_leeren BEFORE TRUNCATE ON public.angebot_freigabe_protokoll
  FOR EACH STATEMENT EXECUTE FUNCTION public.nur_anfuegen();

-- Die Coachin darf die Freigabe-Spalten nicht selbst setzen. Ändert sie den
-- Inhalt eines eingereichten oder freigegebenen Angebots, fällt es zurück auf
-- „Entwurf" — sichtbar wird es erst wieder nach neuer Prüfung.
CREATE OR REPLACE FUNCTION public.angebot_freigabe_schutz() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  darf BOOLEAN := auth.uid() IS NULL                                   -- Dienst-Schlüssel / SQL-Editor
               OR COALESCE(current_setting('s2g.freigabe', true), '') = '1';  -- unsere Funktionen
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT darf THEN
      NEW.freigabe_status := 'entwurf';
      NEW.eingereicht_am := NULL; NEW.geprueft_am := NULL; NEW.geprueft_von := NULL; NEW.pruef_hinweis := NULL;
    END IF;
    RETURN NEW;
  END IF;

  IF darf THEN RETURN NEW; END IF;

  NEW.freigabe_status := OLD.freigabe_status;
  NEW.eingereicht_am  := OLD.eingereicht_am;
  NEW.geprueft_am     := OLD.geprueft_am;
  NEW.geprueft_von    := OLD.geprueft_von;
  NEW.pruef_hinweis   := OLD.pruef_hinweis;

  IF OLD.freigabe_status IN ('eingereicht','freigegeben') AND (
       NEW.titel        IS DISTINCT FROM OLD.titel
    OR NEW.untertitel   IS DISTINCT FROM OLD.untertitel
    OR NEW.beschreibung IS DISTINCT FROM OLD.beschreibung
    OR NEW.thema        IS DISTINCT FROM OLD.thema
    OR NEW.typ          IS DISTINCT FROM OLD.typ
    OR NEW.preis_cent   IS DISTINCT FROM OLD.preis_cent
    OR NEW.einheiten    IS DISTINCT FROM OLD.einheiten
    OR NEW.bild_pfad    IS DISTINCT FROM OLD.bild_pfad
    OR NEW.kompetenzen  IS DISTINCT FROM OLD.kompetenzen) THEN
    NEW.freigabe_status := 'entwurf';
    NEW.eingereicht_am  := NULL;
    INSERT INTO angebot_freigabe_protokoll (angebot_id, angebot_titel, coach_id, akteur, rolle, aktion, von_status, nach_status, hinweis)
    VALUES (NEW.id, NEW.titel, NEW.coach_id, auth.uid(), 'coachin', 'geaendert', OLD.freigabe_status, 'entwurf',
            'Inhalt geändert — neue Prüfung nötig');
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS angebot_freigabe_schutz ON public.angebote;
CREATE TRIGGER angebot_freigabe_schutz BEFORE INSERT OR UPDATE ON public.angebote
  FOR EACH ROW EXECUTE FUNCTION public.angebot_freigabe_schutz();

CREATE OR REPLACE FUNCTION public.angebot_geloescht_protokoll() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO angebot_freigabe_protokoll (angebot_id, angebot_titel, coach_id, akteur, rolle, aktion, von_status, nach_status)
  VALUES (OLD.id, OLD.titel, OLD.coach_id, auth.uid(),
          CASE WHEN auth.uid() IS NULL THEN 'system' WHEN auth.uid() = OLD.coach_id THEN 'coachin' ELSE 'team' END,
          'geloescht', OLD.freigabe_status, NULL);
  RETURN OLD;
END $$;

DROP TRIGGER IF EXISTS angebot_geloescht_protokoll ON public.angebote;
CREATE TRIGGER angebot_geloescht_protokoll AFTER DELETE ON public.angebote
  FOR EACH ROW EXECUTE FUNCTION public.angebot_geloescht_protokoll();

-- Module gehören zum Inhalt: neues, geändertes oder gelöschtes Modul → neue Prüfung.
CREATE OR REPLACE FUNCTION public.kurs_modul_aendert_freigabe() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id UUID := COALESCE(NEW.angebot_id, OLD.angebot_id);
  a angebote;
BEGIN
  IF auth.uid() IS NULL OR COALESCE(current_setting('s2g.freigabe', true), '') = '1' THEN RETURN NULL; END IF;
  SELECT * INTO a FROM angebote WHERE id = v_id;
  IF NOT FOUND OR a.freigabe_status NOT IN ('eingereicht','freigegeben') THEN RETURN NULL; END IF;

  PERFORM set_config('s2g.freigabe', '1', true);
  UPDATE angebote SET freigabe_status = 'entwurf', eingereicht_am = NULL WHERE id = v_id;
  PERFORM set_config('s2g.freigabe', '', true);

  INSERT INTO angebot_freigabe_protokoll (angebot_id, angebot_titel, coach_id, akteur, rolle, aktion, von_status, nach_status, hinweis)
  VALUES (a.id, a.titel, a.coach_id, auth.uid(), 'coachin', 'geaendert', a.freigabe_status, 'entwurf',
          CASE TG_OP WHEN 'INSERT' THEN 'Modul hinzugefügt' WHEN 'DELETE' THEN 'Modul gelöscht' ELSE 'Modul geändert' END
          || ' — neue Prüfung nötig');
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS kurs_modul_aendert_freigabe ON public.kurs_module;
CREATE TRIGGER kurs_modul_aendert_freigabe AFTER INSERT OR UPDATE OR DELETE ON public.kurs_module
  FOR EACH ROW EXECUTE FUNCTION public.kurs_modul_aendert_freigabe();

-- Sichtbarkeit: Mitglieder sehen nur Freigegebenes. Die Coachin sieht ihre
-- eigenen Angebote weiterhin immer („Coachin verwaltet ihre Angebote").
DROP POLICY IF EXISTS "Angebote einer sichtbaren Coachin" ON public.angebote;
CREATE POLICY "Angebote einer sichtbaren Coachin" ON public.angebote
  FOR SELECT USING (
    aktiv AND freigabe_status = 'freigegeben'
    AND EXISTS (SELECT 1 FROM gemeinschaft g WHERE g.coach_id = angebote.coach_id AND g.freigegeben)
  );

DROP POLICY IF EXISTS "Klientin sieht die Angebote ihrer Coachin" ON public.angebote;
CREATE POLICY "Klientin sieht die Angebote ihrer Coachin" ON public.angebote
  FOR SELECT USING (
    aktiv AND freigabe_status = 'freigegeben'
    AND EXISTS (SELECT 1 FROM klientinnen k WHERE k.user_id = auth.uid() AND k.coach_id = angebote.coach_id)
  );

DROP POLICY IF EXISTS "Klientin sieht Module ihrer Coachin" ON public.kurs_module;
CREATE POLICY "Klientin sieht Module ihrer Coachin" ON public.kurs_module
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM angebote a
      JOIN klientinnen k ON k.coach_id = a.coach_id
      WHERE a.id = kurs_module.angebot_id AND a.aktiv AND a.freigabe_status = 'freigegeben'
        AND k.user_id = auth.uid()
    )
  );

-- Das Team prüft: lesen ja, ändern nur über admin_angebot_pruefen().
DROP POLICY IF EXISTS "Team prüft Angebote" ON public.angebote;
CREATE POLICY "Team prüft Angebote" ON public.angebote
  FOR SELECT TO authenticated USING (ist_admin());

DROP POLICY IF EXISTS "Team prüft Module" ON public.kurs_module;
CREATE POLICY "Team prüft Module" ON public.kurs_module
  FOR SELECT TO authenticated USING (ist_admin());

-- Dateien eines Moduls darf das Team zur Prüfung öffnen — nur diese, nicht
-- das übrige Material der Coachin.
DROP POLICY IF EXISTS "Team prüft Kursdateien" ON storage.objects;
CREATE POLICY "Team prüft Kursdateien" ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'coach-material' AND public.ist_admin()
    AND EXISTS (SELECT 1 FROM public.kurs_module m WHERE m.datei_pfad = storage.objects.name)
  );

-- Nachricht vom Team an ein Konto (Freigabe-Entscheid, erfüllter Wunsch).
CREATE OR REPLACE FUNCTION public.team_hinweis_senden(p_user UUID, p_text TEXT) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
BEGIN
  IF p_user IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user) THEN RETURN; END IF;
  INSERT INTO team_nachrichten (user_id, absender, text) VALUES (p_user, 'team', left(btrim(p_text), 4000));
END $$;
REVOKE ALL ON FUNCTION public.team_hinweis_senden(UUID, TEXT) FROM public, anon, authenticated;

-- ── Coachin: einreichen / zurückziehen ─────────────────────────────────────
CREATE OR REPLACE FUNCTION public.angebot_einreichen(p_id UUID) RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a angebote;
BEGIN
  SELECT * INTO a FROM angebote WHERE id = p_id AND coach_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Angebot nicht gefunden.'; END IF;
  IF a.freigabe_status = 'eingereicht' THEN RAISE EXCEPTION 'Das Angebot liegt schon zur Prüfung beim Team.'; END IF;
  IF a.freigabe_status = 'freigegeben' THEN RAISE EXCEPTION 'Das Angebot ist bereits freigegeben.'; END IF;
  IF length(btrim(COALESCE(a.beschreibung, ''))) < 40 THEN
    RAISE EXCEPTION 'Bitte beschreibe das Angebot in mindestens 40 Zeichen — das Team und die Frauen müssen wissen, worum es geht.';
  END IF;
  IF a.typ = 'kurs' AND NOT EXISTS (SELECT 1 FROM kurs_module WHERE angebot_id = p_id) THEN
    RAISE EXCEPTION 'Ein Kurs braucht mindestens ein Modul, bevor er geprüft werden kann.';
  END IF;

  PERFORM set_config('s2g.freigabe', '1', true);
  UPDATE angebote SET freigabe_status = 'eingereicht', eingereicht_am = now() WHERE id = p_id;
  PERFORM set_config('s2g.freigabe', '', true);

  INSERT INTO angebot_freigabe_protokoll (angebot_id, angebot_titel, coach_id, akteur, rolle, aktion, von_status, nach_status)
  VALUES (a.id, a.titel, a.coach_id, auth.uid(), 'coachin', 'eingereicht', a.freigabe_status, 'eingereicht');
  RETURN 'eingereicht';
END $$;
REVOKE ALL ON FUNCTION public.angebot_einreichen(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.angebot_einreichen(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.angebot_zurueckziehen(p_id UUID) RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a angebote;
BEGIN
  SELECT * INTO a FROM angebote WHERE id = p_id AND coach_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Angebot nicht gefunden.'; END IF;
  IF a.freigabe_status <> 'eingereicht' THEN RAISE EXCEPTION 'Nur ein eingereichtes Angebot lässt sich zurückziehen.'; END IF;

  PERFORM set_config('s2g.freigabe', '1', true);
  UPDATE angebote SET freigabe_status = 'entwurf', eingereicht_am = NULL WHERE id = p_id;
  PERFORM set_config('s2g.freigabe', '', true);

  INSERT INTO angebot_freigabe_protokoll (angebot_id, angebot_titel, coach_id, akteur, rolle, aktion, von_status, nach_status)
  VALUES (a.id, a.titel, a.coach_id, auth.uid(), 'coachin', 'zurueckgezogen', 'eingereicht', 'entwurf');
  RETURN 'entwurf';
END $$;
REVOKE ALL ON FUNCTION public.angebot_zurueckziehen(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.angebot_zurueckziehen(UUID) TO authenticated;

-- ── Team: Liste, Einzelansicht, Entscheidung ───────────────────────────────
CREATE OR REPLACE FUNCTION public.admin_freigabe_liste(p_status TEXT DEFAULT 'eingereicht')
RETURNS TABLE (id UUID, typ TEXT, titel TEXT, untertitel TEXT, coach_id UUID, coach_name TEXT,
               freigabe_status TEXT, eingereicht_am TIMESTAMPTZ, geprueft_am TIMESTAMPTZ,
               pruef_hinweis TEXT, module BIGINT, aktiv BOOLEAN, created_at TIMESTAMPTZ)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT ist_admin() THEN RAISE EXCEPTION 'nur für Admins'; END IF;
  RETURN QUERY
    SELECT a.id, a.typ, a.titel, a.untertitel, a.coach_id, c.name, a.freigabe_status, a.eingereicht_am,
           a.geprueft_am, a.pruef_hinweis,
           (SELECT count(*) FROM kurs_module m WHERE m.angebot_id = a.id), a.aktiv, a.created_at
      FROM angebote a LEFT JOIN coaches c ON c.id = a.coach_id
     WHERE p_status = 'alle' OR a.freigabe_status = p_status
     ORDER BY (a.freigabe_status = 'eingereicht') DESC, a.eingereicht_am ASC NULLS LAST, a.created_at DESC
     LIMIT 300;
END $$;
REVOKE ALL ON FUNCTION public.admin_freigabe_liste(TEXT) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_freigabe_liste(TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_freigabe_detail(p_id UUID) RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE erg JSONB;
BEGIN
  IF NOT ist_admin() THEN RAISE EXCEPTION 'nur für Admins'; END IF;
  SELECT jsonb_build_object(
    'angebot', to_jsonb(a) || jsonb_build_object('coach_name', c.name),
    'module', COALESCE((SELECT jsonb_agg(to_jsonb(m) ORDER BY m.nr) FROM kurs_module m WHERE m.angebot_id = a.id), '[]'::jsonb),
    'protokoll', COALESCE((SELECT jsonb_agg(to_jsonb(p) ORDER BY p.zeit DESC)
                             FROM angebot_freigabe_protokoll p WHERE p.angebot_id = a.id), '[]'::jsonb)
  ) INTO erg
  FROM angebote a LEFT JOIN coaches c ON c.id = a.coach_id WHERE a.id = p_id;
  RETURN erg;
END $$;
REVOKE ALL ON FUNCTION public.admin_freigabe_detail(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_freigabe_detail(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_freigabe_offen() RETURNS BIGINT
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT ist_admin() THEN RETURN 0; END IF;
  RETURN (SELECT count(*) FROM angebote WHERE freigabe_status = 'eingereicht');
END $$;
REVOKE ALL ON FUNCTION public.admin_freigabe_offen() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_freigabe_offen() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_angebot_pruefen(p_id UUID, p_entscheidung TEXT, p_hinweis TEXT DEFAULT NULL)
RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  a angebote;
  v_hinweis TEXT := NULLIF(btrim(COALESCE(p_hinweis, '')), '');
  w RECORD;
BEGIN
  IF NOT ist_admin() THEN RAISE EXCEPTION 'nur für Admins'; END IF;
  IF p_entscheidung NOT IN ('freigegeben','ueberarbeiten','abgelehnt') THEN
    RAISE EXCEPTION 'Unbekannte Entscheidung.';
  END IF;
  SELECT * INTO a FROM angebote WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Angebot nicht gefunden.'; END IF;
  -- Geprüft wird, was eingereicht ist. Eine erteilte Freigabe lässt sich entziehen.
  IF NOT (a.freigabe_status = 'eingereicht'
          OR (a.freigabe_status = 'freigegeben' AND p_entscheidung IN ('ueberarbeiten','abgelehnt'))) THEN
    RAISE EXCEPTION 'Dieses Angebot liegt gerade nicht zur Prüfung vor (Stand: %).', a.freigabe_status;
  END IF;
  IF p_entscheidung <> 'freigegeben' AND length(COALESCE(v_hinweis, '')) < 10 THEN
    RAISE EXCEPTION 'Bitte schreib der Coachin in mindestens 10 Zeichen, was fehlt oder warum.';
  END IF;

  PERFORM set_config('s2g.freigabe', '1', true);
  UPDATE angebote SET freigabe_status = p_entscheidung, geprueft_am = now(), geprueft_von = auth.uid(),
         pruef_hinweis = v_hinweis WHERE id = p_id;
  PERFORM set_config('s2g.freigabe', '', true);

  INSERT INTO angebot_freigabe_protokoll (angebot_id, angebot_titel, coach_id, akteur, rolle, aktion, von_status, nach_status, hinweis)
  VALUES (a.id, a.titel, a.coach_id, auth.uid(), 'team', p_entscheidung, a.freigabe_status, p_entscheidung, v_hinweis);

  INSERT INTO admin_protokoll (admin_id, user_id, aktion, details)
  VALUES (auth.uid(), a.coach_id, 'angebot_' || p_entscheidung,
          jsonb_build_object('angebot_id', a.id, 'titel', a.titel, 'hinweis', v_hinweis));

  PERFORM team_hinweis_senden(a.coach_id, CASE p_entscheidung
    WHEN 'freigegeben'   THEN 'Dein Angebot „' || a.titel || '" ist freigegeben und jetzt für die Frauen sichtbar.'
                              || COALESCE(E'\n\n' || v_hinweis, '')
    WHEN 'ueberarbeiten' THEN 'Zu deinem Angebot „' || a.titel || '" haben wir eine Bitte, bevor wir es freigeben:'
                              || E'\n\n' || v_hinweis || E'\n\nÄndere es im Coach-Bereich und reiche es danach wieder ein.'
    ELSE                      'Dein Angebot „' || a.titel || '" können wir so nicht freigeben:' || E'\n\n' || v_hinweis
  END);

  -- Hing ein Kurswunsch an diesem Angebot, ist er jetzt erfüllt.
  IF p_entscheidung = 'freigegeben' THEN
    FOR w IN SELECT id FROM kurs_wuensche WHERE angebot_id = p_id AND status = 'geplant' LOOP
      PERFORM kurs_wunsch_erfuellen(w.id);
    END LOOP;
  END IF;
  RETURN p_entscheidung;
END $$;
REVOKE ALL ON FUNCTION public.admin_angebot_pruefen(UUID, TEXT, TEXT) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_angebot_pruefen(UUID, TEXT, TEXT) TO authenticated;


-- ═══════════════════════════════════════════════════════════════════════════
-- 2 · KURSWÜNSCHE
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.kurs_wuensche (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  thema         TEXT NOT NULL CHECK (length(btrim(thema)) BETWEEN 3 AND 80),
  beschreibung  TEXT CHECK (beschreibung IS NULL OR length(beschreibung) <= 500),
  status        TEXT NOT NULL DEFAULT 'offen' CHECK (status IN ('offen','geplant','umgesetzt','geschlossen')),
  coach_id      UUID REFERENCES public.coaches(id) ON DELETE SET NULL,     -- wer ihn übernommen hat
  angebot_id    UUID REFERENCES public.angebote(id) ON DELETE SET NULL,    -- der Kurs, der daraus wurde
  antwort       TEXT CHECK (antwort IS NULL OR length(antwort) <= 600),    -- Antwort des Teams
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  aktualisiert  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_kurs_wuensche_status ON public.kurs_wuensche(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_kurs_wuensche_user ON public.kurs_wuensche(user_id);
CREATE INDEX IF NOT EXISTS idx_kurs_wuensche_angebot ON public.kurs_wuensche(angebot_id);

CREATE TABLE IF NOT EXISTS public.kurs_wunsch_stimmen (
  wunsch_id  UUID NOT NULL REFERENCES public.kurs_wuensche(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (wunsch_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_kurs_wunsch_stimmen_user ON public.kurs_wunsch_stimmen(user_id);

ALTER TABLE public.kurs_wuensche ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kurs_wunsch_stimmen ENABLE ROW LEVEL SECURITY;

-- Direkt liest jede nur das Eigene (und das Team alles). Die gemeinsame Liste
-- kommt über kurs_wuensche_liste() — ohne die Konto-ID der Wünschenden.
DROP POLICY IF EXISTS "Eigene Kurswünsche lesen" ON public.kurs_wuensche;
CREATE POLICY "Eigene Kurswünsche lesen" ON public.kurs_wuensche
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR ist_admin());
DROP POLICY IF EXISTS "Eigene Stimmen lesen" ON public.kurs_wunsch_stimmen;
CREATE POLICY "Eigene Stimmen lesen" ON public.kurs_wunsch_stimmen
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR ist_admin());
-- Schreiben nur über die Funktionen unten.

CREATE OR REPLACE FUNCTION public.kurs_wuensche_liste()
RETURNS TABLE (id UUID, thema TEXT, beschreibung TEXT, status TEXT, stimmen BIGINT, meine_stimme BOOLEAN,
               mein_wunsch BOOLEAN, coach_name TEXT, ich_uebernehme BOOLEAN, angebot_id UUID, angebot_titel TEXT,
               antwort TEXT, created_at TIMESTAMPTZ)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT ist_freigeschaltet() THEN RETURN; END IF;
  RETURN QUERY
    SELECT w.id, w.thema, w.beschreibung, w.status,
           1 + (SELECT count(*) FROM kurs_wunsch_stimmen s WHERE s.wunsch_id = w.id),
           EXISTS (SELECT 1 FROM kurs_wunsch_stimmen s WHERE s.wunsch_id = w.id AND s.user_id = auth.uid()),
           w.user_id = auth.uid(),
           c.name, w.coach_id = auth.uid(),
           w.angebot_id,
           (SELECT a.titel FROM angebote a WHERE a.id = w.angebot_id AND a.freigabe_status = 'freigegeben'),
           w.antwort, w.created_at
      FROM kurs_wuensche w LEFT JOIN coaches c ON c.id = w.coach_id
     WHERE w.status <> 'geschlossen' OR w.user_id = auth.uid()
     ORDER BY (w.status = 'umgesetzt'), 5 DESC, w.created_at DESC
     LIMIT 200;
END $$;
REVOKE ALL ON FUNCTION public.kurs_wuensche_liste() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.kurs_wuensche_liste() TO authenticated;

CREATE OR REPLACE FUNCTION public.kurs_wunsch_anlegen(p_thema TEXT, p_beschreibung TEXT DEFAULT NULL) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_thema TEXT := regexp_replace(btrim(COALESCE(p_thema, '')), '\s+', ' ', 'g');
  v_text  TEXT := NULLIF(btrim(COALESCE(p_beschreibung, '')), '');
  v_id UUID;
BEGIN
  IF NOT ist_freigeschaltet() THEN RAISE EXCEPTION 'Dein Konto ist noch nicht freigeschaltet.'; END IF;
  IF length(v_thema) < 3 OR length(v_thema) > 80 THEN RAISE EXCEPTION 'Das Thema braucht 3 bis 80 Zeichen.'; END IF;
  IF length(COALESCE(v_text, '')) > 500 THEN RAISE EXCEPTION 'Die Beschreibung darf höchstens 500 Zeichen haben.'; END IF;
  IF (SELECT count(*) FROM kurs_wuensche WHERE user_id = auth.uid() AND status = 'offen') >= 3 THEN
    RAISE EXCEPTION 'Du hast schon drei offene Wünsche. Sobald einer übernommen ist, kannst du den nächsten äußern.';
  END IF;
  IF EXISTS (SELECT 1 FROM kurs_wuensche WHERE lower(thema) = lower(v_thema) AND status IN ('offen','geplant')) THEN
    RAISE EXCEPTION 'Diesen Wunsch gibt es schon — gib ihm in der Liste deine Stimme.';
  END IF;
  INSERT INTO kurs_wuensche (user_id, thema, beschreibung) VALUES (auth.uid(), v_thema, v_text) RETURNING id INTO v_id;
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.kurs_wunsch_anlegen(TEXT, TEXT) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.kurs_wunsch_anlegen(TEXT, TEXT) TO authenticated;

-- Stimme geben oder zurücknehmen. Gibt zurück, ob die Stimme jetzt gesetzt ist.
CREATE OR REPLACE FUNCTION public.kurs_wunsch_stimme(p_id UUID) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE w kurs_wuensche;
BEGIN
  IF NOT ist_freigeschaltet() THEN RAISE EXCEPTION 'Dein Konto ist noch nicht freigeschaltet.'; END IF;
  SELECT * INTO w FROM kurs_wuensche WHERE id = p_id;
  IF NOT FOUND OR w.status NOT IN ('offen','geplant') THEN RAISE EXCEPTION 'Für diesen Wunsch kann nicht mehr abgestimmt werden.'; END IF;
  IF w.user_id = auth.uid() THEN RAISE EXCEPTION 'Dein eigener Wunsch zählt schon mit.'; END IF;
  DELETE FROM kurs_wunsch_stimmen WHERE wunsch_id = p_id AND user_id = auth.uid();
  IF FOUND THEN RETURN false; END IF;
  INSERT INTO kurs_wunsch_stimmen (wunsch_id, user_id) VALUES (p_id, auth.uid());
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.kurs_wunsch_stimme(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.kurs_wunsch_stimme(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.kurs_wunsch_zurueckziehen(p_id UUID) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM kurs_wuensche WHERE id = p_id AND user_id = auth.uid() AND status = 'offen';
  IF NOT FOUND THEN RAISE EXCEPTION 'Nur ein eigener, noch offener Wunsch lässt sich zurückziehen.'; END IF;
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.kurs_wunsch_zurueckziehen(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.kurs_wunsch_zurueckziehen(UUID) TO authenticated;

-- Wunsch erfüllt: Status setzen und der Wünschenden + allen Stimmen Bescheid geben.
CREATE OR REPLACE FUNCTION public.kurs_wunsch_erfuellen(p_id UUID) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE w kurs_wuensche; v_titel TEXT; r RECORD;
BEGIN
  SELECT * INTO w FROM kurs_wuensche WHERE id = p_id FOR UPDATE;
  IF NOT FOUND OR w.status = 'umgesetzt' THEN RETURN; END IF;
  SELECT titel INTO v_titel FROM angebote WHERE id = w.angebot_id AND freigabe_status = 'freigegeben';
  IF v_titel IS NULL THEN RETURN; END IF;
  UPDATE kurs_wuensche SET status = 'umgesetzt', aktualisiert = now() WHERE id = p_id;
  FOR r IN SELECT w.user_id AS uid UNION SELECT s.user_id FROM kurs_wunsch_stimmen s WHERE s.wunsch_id = p_id LOOP
    PERFORM team_hinweis_senden(r.uid, 'Dein Kurswunsch „' || w.thema || '" ist da: „' || v_titel
      || '". Du findest ihn unter Kurse & Angebote.');
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.kurs_wunsch_erfuellen(UUID) FROM public, anon, authenticated;

-- Coachin: Wunsch übernehmen („daran arbeite ich") oder wieder freigeben.
CREATE OR REPLACE FUNCTION public.coach_wunsch_uebernehmen(p_id UUID, p_uebernehmen BOOLEAN DEFAULT true) RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE w kurs_wuensche;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM coaches WHERE id = auth.uid() AND ist_coach) THEN
    RAISE EXCEPTION 'Nur für Coachinnen und Expertinnen.';
  END IF;
  SELECT * INTO w FROM kurs_wuensche WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Wunsch nicht gefunden.'; END IF;
  IF p_uebernehmen THEN
    IF w.status <> 'offen' THEN RAISE EXCEPTION 'Dieser Wunsch ist nicht mehr offen.'; END IF;
    UPDATE kurs_wuensche SET status = 'geplant', coach_id = auth.uid(), aktualisiert = now() WHERE id = p_id;
    RETURN 'geplant';
  END IF;
  IF w.status <> 'geplant' OR w.coach_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Du kannst nur einen Wunsch freigeben, den du selbst übernommen hast.';
  END IF;
  UPDATE kurs_wuensche SET status = 'offen', coach_id = NULL, angebot_id = NULL, aktualisiert = now() WHERE id = p_id;
  RETURN 'offen';
END $$;
REVOKE ALL ON FUNCTION public.coach_wunsch_uebernehmen(UUID, BOOLEAN) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.coach_wunsch_uebernehmen(UUID, BOOLEAN) TO authenticated;

-- Coachin: den eigenen Kurs mit dem Wunsch verbinden. Ist der Kurs schon
-- freigegeben, gilt der Wunsch sofort als erfüllt — sonst mit der Freigabe.
CREATE OR REPLACE FUNCTION public.coach_wunsch_verknuepfen(p_id UUID, p_angebot UUID) RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE w kurs_wuensche; a angebote;
BEGIN
  SELECT * INTO w FROM kurs_wuensche WHERE id = p_id FOR UPDATE;
  IF NOT FOUND OR w.status <> 'geplant' OR w.coach_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Verbinden kannst du nur einen Wunsch, den du übernommen hast.';
  END IF;
  SELECT * INTO a FROM angebote WHERE id = p_angebot AND coach_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Angebot nicht gefunden.'; END IF;
  UPDATE kurs_wuensche SET angebot_id = p_angebot, aktualisiert = now() WHERE id = p_id;
  IF a.freigabe_status = 'freigegeben' THEN
    PERFORM kurs_wunsch_erfuellen(p_id);
    RETURN 'umgesetzt';
  END IF;
  RETURN 'geplant';
END $$;
REVOKE ALL ON FUNCTION public.coach_wunsch_verknuepfen(UUID, UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.coach_wunsch_verknuepfen(UUID, UUID) TO authenticated;

-- Team: alle Wünsche mit Absenderin; Status setzen (z. B. schließen mit Antwort).
CREATE OR REPLACE FUNCTION public.admin_kurs_wuensche()
RETURNS TABLE (id UUID, thema TEXT, beschreibung TEXT, status TEXT, stimmen BIGINT, user_id UUID, email TEXT,
               coach_name TEXT, angebot_id UUID, angebot_titel TEXT, angebot_status TEXT, antwort TEXT,
               created_at TIMESTAMPTZ, aktualisiert TIMESTAMPTZ)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
BEGIN
  IF NOT ist_admin() THEN RAISE EXCEPTION 'nur für Admins'; END IF;
  RETURN QUERY
    SELECT w.id, w.thema, w.beschreibung, w.status,
           1 + (SELECT count(*) FROM kurs_wunsch_stimmen s WHERE s.wunsch_id = w.id),
           w.user_id, u.email::text, c.name, w.angebot_id, a.titel, a.freigabe_status, w.antwort,
           w.created_at, w.aktualisiert
      FROM kurs_wuensche w
      JOIN auth.users u ON u.id = w.user_id
      LEFT JOIN coaches c ON c.id = w.coach_id
      LEFT JOIN angebote a ON a.id = w.angebot_id
     ORDER BY (w.status = 'offen') DESC, 5 DESC, w.created_at DESC
     LIMIT 500;
END $$;
REVOKE ALL ON FUNCTION public.admin_kurs_wuensche() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_kurs_wuensche() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_wunsch_setzen(p_id UUID, p_status TEXT, p_antwort TEXT DEFAULT NULL) RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE w kurs_wuensche; v_antwort TEXT := NULLIF(btrim(COALESCE(p_antwort, '')), '');
BEGIN
  IF NOT ist_admin() THEN RAISE EXCEPTION 'nur für Admins'; END IF;
  IF p_status NOT IN ('offen','geplant','geschlossen') THEN
    RAISE EXCEPTION 'Erlaubt sind: offen, geplant, geschlossen. „Umgesetzt" entsteht mit der Freigabe des Kurses.';
  END IF;
  SELECT * INTO w FROM kurs_wuensche WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Wunsch nicht gefunden.'; END IF;
  IF w.status = 'umgesetzt' THEN RAISE EXCEPTION 'Ein erfüllter Wunsch bleibt erfüllt.'; END IF;
  IF p_status = 'geschlossen' AND length(COALESCE(v_antwort, '')) < 10 THEN
    RAISE EXCEPTION 'Bitte schreib in mindestens 10 Zeichen, warum der Wunsch geschlossen wird — die Frau liest das.';
  END IF;
  UPDATE kurs_wuensche
     SET status = p_status, antwort = COALESCE(v_antwort, antwort), aktualisiert = now(),
         coach_id = CASE WHEN p_status = 'offen' THEN NULL ELSE coach_id END,
         angebot_id = CASE WHEN p_status = 'offen' THEN NULL ELSE angebot_id END
   WHERE id = p_id;
  INSERT INTO admin_protokoll (admin_id, user_id, aktion, details)
  VALUES (auth.uid(), w.user_id, 'kurswunsch_' || p_status, jsonb_build_object('wunsch_id', w.id, 'thema', w.thema, 'antwort', v_antwort));
  IF p_status = 'geschlossen' THEN
    PERFORM team_hinweis_senden(w.user_id, 'Zu deinem Kurswunsch „' || w.thema || '":' || E'\n\n' || v_antwort);
  END IF;
  RETURN p_status;
END $$;
REVOKE ALL ON FUNCTION public.admin_wunsch_setzen(UUID, TEXT, TEXT) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_wunsch_setzen(UUID, TEXT, TEXT) TO authenticated;


-- ═══════════════════════════════════════════════════════════════════════════
-- 3 · LERN-NACHWEIS (Hash-Kette) UND BERICHTE
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.person_kennung(p_user UUID) RETURNS TEXT
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE WHEN p_user IS NULL THEN '' ELSE encode(sha256(convert_to(p_user::text, 'UTF8')), 'hex') END;
$$;
REVOKE ALL ON FUNCTION public.person_kennung(UUID) FROM public, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.kurs_nachweis (
  id              BIGINT PRIMARY KEY,
  zeit            TIMESTAMPTZ NOT NULL,
  ereignis        TEXT NOT NULL CHECK (ereignis IN ('modul_erledigt','modul_zurueckgenommen','kurs_abgeschlossen','fortschritt_entfernt')),
  person_kennung  TEXT NOT NULL DEFAULT '',     -- SHA-256 der Konto-ID, keine Konto-ID
  angebot_id      UUID,
  angebot_titel   TEXT,
  modul_id        UUID,
  modul_nr        INTEGER,
  modul_titel     TEXT,
  module_erledigt INTEGER,
  module_gesamt   INTEGER,
  vorher_hash     TEXT,
  hash            TEXT NOT NULL CHECK (hash ~ '^[0-9a-f]{64}$')
);
CREATE SEQUENCE IF NOT EXISTS public.kurs_nachweis_id_seq OWNED BY public.kurs_nachweis.id;
CREATE INDEX IF NOT EXISTS idx_kurs_nachweis_angebot ON public.kurs_nachweis(angebot_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_kurs_nachweis_person ON public.kurs_nachweis(person_kennung, id DESC);
ALTER TABLE public.kurs_nachweis ENABLE ROW LEVEL SECURITY;
-- Keine Policy: gelesen wird nur über die Funktionen unten.

CREATE OR REPLACE FUNCTION public.kurs_nachweis_hash(n public.kurs_nachweis) RETURNS TEXT
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT encode(sha256(convert_to(concat_ws('|',
    COALESCE(n.vorher_hash, ''), n.id::text,
    to_char(n.zeit AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
    n.ereignis, n.person_kennung,
    COALESCE(n.angebot_id::text, ''), COALESCE(n.angebot_titel, ''),
    COALESCE(n.modul_id::text, ''), COALESCE(n.modul_nr::text, ''), COALESCE(n.modul_titel, ''),
    COALESCE(n.module_erledigt::text, ''), COALESCE(n.module_gesamt::text, '')
  ), 'UTF8')), 'hex');
$$;
REVOKE ALL ON FUNCTION public.kurs_nachweis_hash(public.kurs_nachweis) FROM public, anon, authenticated;

-- Nummer, Zeit und Hash vergibt immer der Server — einer nach dem anderen.
CREATE OR REPLACE FUNCTION public.kurs_nachweis_ketten() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('s2g.kurs_nachweis'));
  NEW.id := nextval('public.kurs_nachweis_id_seq');
  NEW.zeit := clock_timestamp();
  SELECT hash INTO NEW.vorher_hash FROM kurs_nachweis ORDER BY id DESC LIMIT 1;
  NEW.hash := kurs_nachweis_hash(NEW);
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS kurs_nachweis_ketten ON public.kurs_nachweis;
CREATE TRIGGER kurs_nachweis_ketten BEFORE INSERT ON public.kurs_nachweis
  FOR EACH ROW EXECUTE FUNCTION public.kurs_nachweis_ketten();
DROP TRIGGER IF EXISTS kurs_nachweis_fest ON public.kurs_nachweis;
CREATE TRIGGER kurs_nachweis_fest BEFORE UPDATE OR DELETE ON public.kurs_nachweis
  FOR EACH ROW EXECUTE FUNCTION public.nur_anfuegen();
DROP TRIGGER IF EXISTS kurs_nachweis_fest_leeren ON public.kurs_nachweis;
CREATE TRIGGER kurs_nachweis_fest_leeren BEFORE TRUNCATE ON public.kurs_nachweis
  FOR EACH STATEMENT EXECUTE FUNCTION public.nur_anfuegen();

-- Jede Bewegung im Fortschritt wird festgehalten.
CREATE OR REPLACE FUNCTION public.kurs_fortschritt_nachweis() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  z RECORD;            -- die betroffene Fortschritts-Zeile
  v_user UUID; m kurs_module; v_titel TEXT;
  v_gesamt INTEGER; v_erledigt INTEGER;
BEGIN
  IF TG_OP = 'DELETE' THEN z := OLD; ELSE z := NEW; END IF;
  SELECT user_id INTO v_user FROM klientinnen WHERE id = z.klientin_id;
  SELECT * INTO m FROM kurs_module WHERE id = z.modul_id;
  IF m.id IS NULL OR (TG_OP = 'DELETE' AND v_user IS NULL) THEN
    -- Modul, Angebot, Bindung oder Konto wurde gelöscht und hat den Fortschritt mitgenommen.
    INSERT INTO kurs_nachweis (ereignis, person_kennung, modul_id)
    VALUES ('fortschritt_entfernt', person_kennung(v_user), z.modul_id);
    RETURN NULL;
  END IF;
  SELECT titel INTO v_titel FROM angebote WHERE id = m.angebot_id;
  SELECT count(*) INTO v_gesamt FROM kurs_module WHERE angebot_id = m.angebot_id;
  SELECT count(*) INTO v_erledigt FROM kurs_fortschritt f JOIN kurs_module mm ON mm.id = f.modul_id
   WHERE f.klientin_id = z.klientin_id AND mm.angebot_id = m.angebot_id;

  INSERT INTO kurs_nachweis (ereignis, person_kennung, angebot_id, angebot_titel, modul_id, modul_nr, modul_titel, module_erledigt, module_gesamt)
  VALUES (CASE TG_OP WHEN 'DELETE' THEN 'modul_zurueckgenommen' ELSE 'modul_erledigt' END,
          person_kennung(v_user), m.angebot_id, v_titel, m.id, m.nr, m.titel, v_erledigt, v_gesamt);

  IF TG_OP = 'INSERT' AND v_gesamt > 0 AND v_erledigt = v_gesamt THEN
    INSERT INTO kurs_nachweis (ereignis, person_kennung, angebot_id, angebot_titel, module_erledigt, module_gesamt)
    VALUES ('kurs_abgeschlossen', person_kennung(v_user), m.angebot_id, v_titel, v_erledigt, v_gesamt);
  END IF;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS kurs_fortschritt_nachweis ON public.kurs_fortschritt;
CREATE TRIGGER kurs_fortschritt_nachweis AFTER INSERT OR DELETE ON public.kurs_fortschritt
  FOR EACH ROW EXECUTE FUNCTION public.kurs_fortschritt_nachweis();

-- Fortschritt je Klientin und Kurs — die eine Rechnung, die alle Berichte nutzen.
-- Nur für die Funktionen unten (läuft mit deren Rechten, kein direkter Zugriff).
CREATE OR REPLACE VIEW public.kurs_stand WITH (security_invoker = true) AS
SELECT a.id AS angebot_id, a.coach_id, a.titel, a.freigabe_status, a.kompetenzen,
       k.id AS klientin_id, k.user_id, k.anzeigename, k.status AS bindung_status,
       (SELECT count(*) FROM kurs_module m WHERE m.angebot_id = a.id)::int AS module_gesamt,
       count(f.modul_id)::int AS module_erledigt,
       min(f.erledigt_am) AS begonnen_am,
       max(f.erledigt_am) AS zuletzt_am
  FROM angebote a
  JOIN klientinnen k ON k.coach_id = a.coach_id
  LEFT JOIN kurs_module m ON m.angebot_id = a.id
  LEFT JOIN kurs_fortschritt f ON f.modul_id = m.id AND f.klientin_id = k.id
 WHERE a.typ = 'kurs'
 GROUP BY a.id, k.id;
REVOKE ALL ON public.kurs_stand FROM public, anon, authenticated;

-- ── Mitglied: mein Lernstand und meine Kompetenzen ─────────────────────────
CREATE OR REPLACE FUNCTION public.mein_lernstand()
RETURNS TABLE (angebot_id UUID, titel TEXT, coach_name TEXT, module_gesamt INTEGER, module_erledigt INTEGER,
               prozent INTEGER, begonnen_am TIMESTAMPTZ, zuletzt_am TIMESTAMPTZ, abgeschlossen_am TIMESTAMPTZ,
               kompetenzen TEXT[])
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN; END IF;
  RETURN QUERY
    SELECT s.angebot_id, s.titel, c.name, s.module_gesamt, s.module_erledigt,
           CASE WHEN s.module_gesamt > 0 THEN round(100.0 * s.module_erledigt / s.module_gesamt)::int ELSE 0 END,
           s.begonnen_am, s.zuletzt_am,
           CASE WHEN s.module_gesamt > 0 AND s.module_erledigt = s.module_gesamt THEN s.zuletzt_am END,
           s.kompetenzen
      FROM kurs_stand s LEFT JOIN coaches c ON c.id = s.coach_id
     WHERE s.user_id = auth.uid()
       AND (s.freigabe_status = 'freigegeben' OR s.module_erledigt > 0)
     ORDER BY s.zuletzt_am DESC NULLS LAST, s.titel;
END $$;
REVOKE ALL ON FUNCTION public.mein_lernstand() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.mein_lernstand() TO authenticated;

-- ── Coachin: Bericht über ihre Kurse ───────────────────────────────────────
CREATE OR REPLACE FUNCTION public.coach_kurs_bericht()
RETURNS TABLE (angebot_id UUID, titel TEXT, freigabe_status TEXT, kompetenzen TEXT[], module_gesamt INTEGER,
               klientinnen BIGINT, begonnen BIGINT, abgeschlossen BIGINT, abschlussquote NUMERIC,
               fortschritt_schnitt NUMERIC, zuletzt_am TIMESTAMPTZ)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN; END IF;
  RETURN QUERY
    SELECT a.id, a.titel, a.freigabe_status, a.kompetenzen,
           (SELECT count(*) FROM kurs_module m WHERE m.angebot_id = a.id)::int,
           count(s.klientin_id) FILTER (WHERE s.bindung_status = 'aktiv'),
           count(s.klientin_id) FILTER (WHERE s.module_erledigt > 0),
           count(s.klientin_id) FILTER (WHERE s.module_gesamt > 0 AND s.module_erledigt = s.module_gesamt),
           CASE WHEN count(s.klientin_id) FILTER (WHERE s.module_erledigt > 0) > 0 THEN
             round(100.0 * count(s.klientin_id) FILTER (WHERE s.module_gesamt > 0 AND s.module_erledigt = s.module_gesamt)
                   / count(s.klientin_id) FILTER (WHERE s.module_erledigt > 0), 1) END,
           round(avg(100.0 * s.module_erledigt / NULLIF(s.module_gesamt, 0)) FILTER (WHERE s.module_erledigt > 0), 1),
           max(s.zuletzt_am)
      FROM angebote a LEFT JOIN kurs_stand s ON s.angebot_id = a.id
     WHERE a.coach_id = auth.uid() AND a.typ = 'kurs'
     GROUP BY a.id
     ORDER BY a.reihenfolge, a.created_at;
END $$;
REVOKE ALL ON FUNCTION public.coach_kurs_bericht() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.coach_kurs_bericht() TO authenticated;

CREATE OR REPLACE FUNCTION public.coach_kurs_teilnehmerinnen(p_angebot UUID)
RETURNS TABLE (klientin_id UUID, name TEXT, bindung_status TEXT, module_erledigt INTEGER, module_gesamt INTEGER,
               prozent INTEGER, begonnen_am TIMESTAMPTZ, zuletzt_am TIMESTAMPTZ, abgeschlossen_am TIMESTAMPTZ)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY
    SELECT s.klientin_id, s.anzeigename, s.bindung_status, s.module_erledigt, s.module_gesamt,
           CASE WHEN s.module_gesamt > 0 THEN round(100.0 * s.module_erledigt / s.module_gesamt)::int ELSE 0 END,
           s.begonnen_am, s.zuletzt_am,
           CASE WHEN s.module_gesamt > 0 AND s.module_erledigt = s.module_gesamt THEN s.zuletzt_am END
      FROM kurs_stand s
     WHERE s.angebot_id = p_angebot AND s.coach_id = auth.uid()
       AND (s.bindung_status = 'aktiv' OR s.module_erledigt > 0)
     ORDER BY s.module_erledigt DESC, s.anzeigename;
END $$;
REVOKE ALL ON FUNCTION public.coach_kurs_teilnehmerinnen(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.coach_kurs_teilnehmerinnen(UUID) TO authenticated;

-- Kompetenzen ihrer Klientinnen: eine Zeile je Klientin × Kompetenz × Kurs.
-- erworben_am ist leer, solange der Kurs nicht abgeschlossen ist.
CREATE OR REPLACE FUNCTION public.coach_kompetenzen()
RETURNS TABLE (klientin_id UUID, name TEXT, kompetenz TEXT, angebot_id UUID, angebot_titel TEXT,
               prozent INTEGER, erworben_am TIMESTAMPTZ)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY
    SELECT s.klientin_id, s.anzeigename, x.kompetenz, s.angebot_id, s.titel,
           CASE WHEN s.module_gesamt > 0 THEN round(100.0 * s.module_erledigt / s.module_gesamt)::int ELSE 0 END,
           CASE WHEN s.module_gesamt > 0 AND s.module_erledigt = s.module_gesamt THEN s.zuletzt_am END
      FROM kurs_stand s CROSS JOIN LATERAL unnest(s.kompetenzen) AS x(kompetenz)
     WHERE s.coach_id = auth.uid() AND s.module_erledigt > 0
     ORDER BY s.anzeigename, x.kompetenz;
END $$;
REVOKE ALL ON FUNCTION public.coach_kompetenzen() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.coach_kompetenzen() TO authenticated;

-- Nachweis zu einem eigenen Kurs (für die Coachin, mit dem Namen ihrer Klientin).
CREATE OR REPLACE FUNCTION public.coach_kurs_nachweis(p_angebot UUID, p_limit INTEGER DEFAULT 500)
RETURNS TABLE (id BIGINT, zeit TIMESTAMPTZ, ereignis TEXT, name TEXT, modul_nr INTEGER, modul_titel TEXT,
               module_erledigt INTEGER, module_gesamt INTEGER, hash TEXT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM angebote a WHERE a.id = p_angebot AND a.coach_id = auth.uid()) THEN RETURN; END IF;
  RETURN QUERY
    SELECT n.id, n.zeit, n.ereignis,
           (SELECT k.anzeigename FROM klientinnen k
             WHERE k.coach_id = auth.uid() AND person_kennung(k.user_id) = n.person_kennung LIMIT 1),
           n.modul_nr, n.modul_titel, n.module_erledigt, n.module_gesamt, n.hash
      FROM kurs_nachweis n
     WHERE n.angebot_id = p_angebot
     ORDER BY n.id DESC
     LIMIT LEAST(GREATEST(COALESCE(p_limit, 500), 1), 2000);
END $$;
REVOKE ALL ON FUNCTION public.coach_kurs_nachweis(UUID, INTEGER) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.coach_kurs_nachweis(UUID, INTEGER) TO authenticated;

-- ── Team: Bericht über die ganze Plattform ─────────────────────────────────
CREATE OR REPLACE FUNCTION public.admin_kurs_bericht() RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE erg JSONB;
BEGIN
  IF NOT ist_admin() THEN RAISE EXCEPTION 'nur für Admins'; END IF;
  WITH je_kurs AS (
    SELECT a.id, a.titel, a.freigabe_status, a.kompetenzen, a.coach_id, c.name AS coach_name,
           (SELECT count(*) FROM kurs_module m WHERE m.angebot_id = a.id)::int AS module_gesamt,
           count(s.klientin_id) FILTER (WHERE s.bindung_status = 'aktiv') AS klientinnen,
           count(s.klientin_id) FILTER (WHERE s.module_erledigt > 0) AS begonnen,
           count(s.klientin_id) FILTER (WHERE s.module_gesamt > 0 AND s.module_erledigt = s.module_gesamt) AS abgeschlossen,
           round(avg(100.0 * s.module_erledigt / NULLIF(s.module_gesamt, 0)) FILTER (WHERE s.module_erledigt > 0), 1) AS fortschritt_schnitt,
           max(s.zuletzt_am) AS zuletzt_am
      FROM angebote a
      LEFT JOIN coaches c ON c.id = a.coach_id
      LEFT JOIN kurs_stand s ON s.angebot_id = a.id
     WHERE a.typ = 'kurs'
     GROUP BY a.id, c.name
  ), komp AS (
    SELECT x.kompetenz,
           count(DISTINCT s.angebot_id) AS kurse,
           count(*) FILTER (WHERE s.module_erledigt > 0) AS in_arbeit,
           count(*) FILTER (WHERE s.module_gesamt > 0 AND s.module_erledigt = s.module_gesamt) AS erworben
      FROM kurs_stand s CROSS JOIN LATERAL unnest(s.kompetenzen) AS x(kompetenz)
     GROUP BY x.kompetenz
  )
  SELECT jsonb_build_object(
    'stand', now(),
    'summen', jsonb_build_object(
      'kurse',           (SELECT count(*) FROM je_kurs),
      'freigegeben',     (SELECT count(*) FROM je_kurs WHERE freigabe_status = 'freigegeben'),
      'in_pruefung',     (SELECT count(*) FROM angebote WHERE freigabe_status = 'eingereicht'),
      'entwurf',         (SELECT count(*) FROM je_kurs WHERE freigabe_status IN ('entwurf','ueberarbeiten','abgelehnt')),
      'module',          (SELECT COALESCE(sum(module_gesamt), 0) FROM je_kurs),
      'begonnen',        (SELECT COALESCE(sum(begonnen), 0) FROM je_kurs),
      'abgeschlossen',   (SELECT COALESCE(sum(abgeschlossen), 0) FROM je_kurs),
      'abschlussquote',  (SELECT CASE WHEN sum(begonnen) > 0 THEN round(100.0 * sum(abgeschlossen) / sum(begonnen), 1) END FROM je_kurs),
      'wuensche_offen',  (SELECT count(*) FROM kurs_wuensche WHERE status = 'offen'),
      'wuensche_geplant',(SELECT count(*) FROM kurs_wuensche WHERE status = 'geplant'),
      'wuensche_umgesetzt',(SELECT count(*) FROM kurs_wuensche WHERE status = 'umgesetzt'),
      'nachweis_eintraege',(SELECT count(*) FROM kurs_nachweis)
    ),
    'kurse', COALESCE((SELECT jsonb_agg(to_jsonb(j) || jsonb_build_object('abschlussquote',
                 CASE WHEN j.begonnen > 0 THEN round(100.0 * j.abgeschlossen / j.begonnen, 1) END)
                 ORDER BY j.begonnen DESC, j.titel) FROM je_kurs j), '[]'::jsonb),
    'kompetenzen', COALESCE((SELECT jsonb_agg(to_jsonb(k) ORDER BY k.erworben DESC, k.kompetenz) FROM komp k), '[]'::jsonb)
  ) INTO erg;
  RETURN erg;
END $$;
REVOKE ALL ON FUNCTION public.admin_kurs_bericht() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_kurs_bericht() TO authenticated;

-- Nachweis lesen: wer (solange das Konto besteht), was, wann — mit Hash.
CREATE OR REPLACE FUNCTION public.admin_kurs_nachweis(p_limit INTEGER DEFAULT 200, p_angebot UUID DEFAULT NULL, p_user UUID DEFAULT NULL)
RETURNS TABLE (id BIGINT, zeit TIMESTAMPTZ, ereignis TEXT, email TEXT, angebot_id UUID, angebot_titel TEXT,
               modul_nr INTEGER, modul_titel TEXT, module_erledigt INTEGER, module_gesamt INTEGER,
               vorher_hash TEXT, hash TEXT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
BEGIN
  IF NOT ist_admin() THEN RAISE EXCEPTION 'nur für Admins'; END IF;
  RETURN QUERY
    SELECT n.id, n.zeit, n.ereignis,
           (SELECT u.email::text FROM klientinnen k JOIN auth.users u ON u.id = k.user_id
             WHERE person_kennung(k.user_id) = n.person_kennung LIMIT 1),
           n.angebot_id, n.angebot_titel, n.modul_nr, n.modul_titel, n.module_erledigt, n.module_gesamt,
           n.vorher_hash, n.hash
      FROM kurs_nachweis n
     WHERE (p_angebot IS NULL OR n.angebot_id = p_angebot)
       AND (p_user IS NULL OR n.person_kennung = person_kennung(p_user))
     ORDER BY n.id DESC
     LIMIT LEAST(GREATEST(COALESCE(p_limit, 200), 1), 5000);
END $$;
REVOKE ALL ON FUNCTION public.admin_kurs_nachweis(INTEGER, UUID, UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_kurs_nachweis(INTEGER, UUID, UUID) TO authenticated;

-- Kette prüfen: rechnet jeden Hash nach und vergleicht mit dem Vorgänger.
CREATE OR REPLACE FUNCTION public.admin_kurs_nachweis_pruefen() RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  n kurs_nachweis; v_vorher TEXT := NULL; v_anzahl BIGINT := 0; v_fehler BIGINT := NULL; v_grund TEXT := NULL;
BEGIN
  IF NOT ist_admin() THEN RAISE EXCEPTION 'nur für Admins'; END IF;
  FOR n IN SELECT * FROM kurs_nachweis ORDER BY id LOOP
    v_anzahl := v_anzahl + 1;
    IF n.vorher_hash IS DISTINCT FROM v_vorher THEN
      v_fehler := n.id; v_grund := 'Der Verweis auf den vorigen Eintrag stimmt nicht — davor fehlt etwas oder wurde vertauscht.'; EXIT;
    END IF;
    IF kurs_nachweis_hash(n) <> n.hash THEN
      v_fehler := n.id; v_grund := 'Der Inhalt dieses Eintrags passt nicht mehr zu seinem Hash.'; EXIT;
    END IF;
    v_vorher := n.hash;
  END LOOP;
  RETURN jsonb_build_object('ok', v_fehler IS NULL, 'eintraege', (SELECT count(*) FROM kurs_nachweis),
    'geprueft', v_anzahl, 'fehler_bei', v_fehler, 'grund', v_grund, 'letzter_hash', v_vorher, 'geprueft_am', now());
END $$;
REVOKE ALL ON FUNCTION public.admin_kurs_nachweis_pruefen() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_kurs_nachweis_pruefen() TO authenticated;

-- Freigabe-Protokoll der ganzen Plattform (für den Export).
CREATE OR REPLACE FUNCTION public.admin_freigabe_protokoll(p_limit INTEGER DEFAULT 300)
RETURNS TABLE (id BIGINT, zeit TIMESTAMPTZ, angebot_id UUID, angebot_titel TEXT, coach_name TEXT, akteur_email TEXT,
               rolle TEXT, aktion TEXT, von_status TEXT, nach_status TEXT, hinweis TEXT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
BEGIN
  IF NOT ist_admin() THEN RAISE EXCEPTION 'nur für Admins'; END IF;
  RETURN QUERY
    SELECT p.id, p.zeit, p.angebot_id, p.angebot_titel, c.name, u.email::text, p.rolle, p.aktion,
           p.von_status, p.nach_status, p.hinweis
      FROM angebot_freigabe_protokoll p
      LEFT JOIN coaches c ON c.id = p.coach_id
      LEFT JOIN auth.users u ON u.id = p.akteur
     ORDER BY p.id DESC
     LIMIT LEAST(GREATEST(COALESCE(p_limit, 300), 1), 5000);
END $$;
REVOKE ALL ON FUNCTION public.admin_freigabe_protokoll(INTEGER) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_freigabe_protokoll(INTEGER) TO authenticated;
