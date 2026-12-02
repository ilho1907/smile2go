-- 02.12.2026 · bereits auf Supabase angewendet (Migration "sicherheit_luecken_schliessen")

-- 1) Alte, ungenutzte Tabelle aus der Anfangszeit: war ohne RLS für jeden mit dem öffentlichen Schlüssel les- und schreibbar.
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.users FROM anon, authenticated;

-- 2) Ansicht v_wohlbefinden lief mit den Rechten ihres Erstellers (umging RLS) und war für anon lesbar.
ALTER VIEW public.v_wohlbefinden SET (security_invoker = on);
REVOKE ALL ON public.v_wohlbefinden FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.v_wohlbefinden FROM authenticated;

-- 3) Admin- und Support-Funktionen: prüfen schon selbst ist_admin()/ist_support(),
--    zusätzlich jetzt ganz ohne Anmeldung nicht mehr aufrufbar.
DO $$
DECLARE f record;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS sig
      FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND (p.proname LIKE 'admin\_%' OR p.proname LIKE 'support\_admin\_%')
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', f.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f.sig);
  END LOOP;
END $$;
