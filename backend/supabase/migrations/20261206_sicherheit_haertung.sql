-- ---------------------------------------------------------------------------
-- smile2go · Sicherheits-Haertung vor dem Start (06.12.2026)
--
-- Antwort auf die Hinweise des Supabase-Advisors (Security-Lints):
--   1. function_search_path_mutable  → fester search_path fuer 11 Funktionen
--   2. anon_security_definer_function_executable → EXECUTE fuer `anon`
--      entziehen, wo die App die Funktion nur angemeldet aufruft
--   3. Trigger- und reine Server-Funktionen → niemand ruft sie direkt auf
--
-- Bewusst NICHT angefasst (sonst bricht etwas):
--   · ist_admin(), dokument_fuer_mich(uuid), darf_coach_sehen(uuid)
--       stehen in RLS-Policies, die auch fuer `anon` ausgewertet werden
--       (u. a. storage.objects, web_inhalte, radio_stuecke). Ohne EXECUTE
--       gaebe es dort "permission denied" statt einer leeren Antwort.
--   · coach_code_pruefen(text)  → Registrierformular, noch keine Sitzung.
--   · web_anfrage_senden(...)   → oeffentliches Website-Formular.
--   · alle admin_*/support_*    → pruefen ist_admin()/ist_support() selbst.
--
-- Aendert nur Rechte und Funktions-Einstellungen, keine Daten, keine
-- Funktionskoerper. Mehrfach ausfuehrbar; fehlt eine Funktion, wird der
-- Schritt uebersprungen.
-- ---------------------------------------------------------------------------


-- ── 1. Fester search_path ───────────────────────────────────────────────────
-- Ohne festen Pfad koennte eine gleichnamige Tabelle/Funktion in einem anderen
-- Schema untergeschoben werden. pg_catalog wird immer zuerst durchsucht.

-- Trigger app_state
DO $$ BEGIN
  ALTER FUNCTION public.app_state_set_updated_at() SET search_path = public;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

-- Trigger coach_dossier
DO $$ BEGIN
  ALTER FUNCTION public.coach_dossier_set_updated_at() SET search_path = public;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

-- Trigger coaches · ruft ist_admin()
DO $$ BEGIN
  ALTER FUNCTION public.coaches_rolle_schuetzen() SET search_path = public;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

-- Altbestand · in RLS von ziele/aufgaben
DO $$ BEGIN
  ALTER FUNCTION public.darf_coach_sehen(uuid) SET search_path = public;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

-- Trigger interessentinnen
DO $$ BEGIN
  ALTER FUNCTION public.interessentinnen_set_updated_at() SET search_path = public;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

-- Trigger klientinnen
DO $$ BEGIN
  ALTER FUNCTION public.klientinnen_schluessel_fest() SET search_path = public;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

-- pgvector-Operator <=> · extensions fuer einen spaeteren Umzug
DO $$ BEGIN
  ALTER FUNCTION public.suche_inhalte(public.vector, integer, double precision) SET search_path = public, extensions;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

-- Volltextsuche
DO $$ BEGIN
  ALTER FUNCTION public.suche_inhalte_text(text, integer) SET search_path = public;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

-- Support
DO $$ BEGIN
  ALTER FUNCTION public.support_status_label(text) SET search_path = public;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

-- Support
DO $$ BEGIN
  ALTER FUNCTION public.support_wissen_fingerabdruck(text, text) SET search_path = public;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

-- Support
DO $$ BEGIN
  ALTER FUNCTION public.support_wissen_query(text) SET search_path = public;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;


-- ── 2. Nur fuer Angemeldete: `anon` raus ────────────────────────────────────
-- Jede dieser Funktionen arbeitet mit auth.uid() und tut ohne Sitzung nichts
-- (oder wirft "nicht angemeldet"). Die App ruft sie erst nach dem Login auf.
-- REVOKE FROM PUBLIC ist noetig, weil `anon` das Recht sonst ueber PUBLIC erbt;
-- deshalb danach ausdruecklich wieder an authenticated und service_role.

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.beduerfnis_merken(text, numeric) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.beduerfnis_merken(text, numeric) TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.beduerfnis_vergessen(text) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.beduerfnis_vergessen(text) TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.bindung_beenden() FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.bindung_beenden() TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.coach_code_einloesen(text) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.coach_code_einloesen(text) TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.coach_klientin_analyse(uuid, integer) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.coach_klientin_analyse(uuid, integer) TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.dokument_markieren(uuid, boolean) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.dokument_markieren(uuid, boolean) TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.freigabe_setzen(text, boolean) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.freigabe_setzen(text, boolean) TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.ki_qualitaet(integer) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.ki_qualitaet(integer) TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.mein_konto_status() FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.mein_konto_status() TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.meine_beduerfnisse() FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.meine_beduerfnisse() TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.meine_daten_export() FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.meine_daten_export() TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.mit_coach_verbinden(text, text) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.mit_coach_verbinden(text, text) TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.team_nachrichten_gelesen() FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.team_nachrichten_gelesen() TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.termin_buchen(uuid) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.termin_buchen(uuid) TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.termin_stornieren(uuid) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.termin_stornieren(uuid) TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

-- hat_freigabe: Hilfsfunktion von coach_klientin_analyse, prueft auth.uid()
-- nicht selbst. Unangemeldet darf niemand fremde Freigaben abfragen.
-- (authenticated bleibt vorerst – siehe Bericht.)
DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.hat_freigabe(uuid, text) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.hat_freigabe(uuid, text) TO authenticated, service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;


-- ── 3. Nie direkt aufrufbar ─────────────────────────────────────────────────
-- Trigger-Funktionen: Postgres prueft EXECUTE nur beim Anlegen des Triggers,
-- nicht beim Ausloesen. Die Trigger laufen also unveraendert weiter.

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.community_auto_ausblenden() FROM PUBLIC, anon, authenticated;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.gem_gesehen_zaehlen() FROM PUBLIC, anon, authenticated;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.gem_herz_zaehlen() FROM PUBLIC, anon, authenticated;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.punkte_verlust_merken() FROM PUBLIC, anon, authenticated;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;

-- ki_zaehlen: zaehlt die KI-Anfragen einer BELIEBIGEN user_id hoch, ohne
-- auth.uid() zu pruefen. Bisher konnte jede (auch unangemeldet) das Tageslimit
-- einer anderen Nutzerin aufbrauchen. Aufgerufen wird sie nur von der Edge
-- Function `ai` mit dem Service-Role-Key.
DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION public.ki_zaehlen(uuid) FROM PUBLIC, anon, authenticated;
  GRANT EXECUTE ON FUNCTION public.ki_zaehlen(uuid) TO service_role;
EXCEPTION WHEN undefined_function OR undefined_object THEN NULL; END $$;
