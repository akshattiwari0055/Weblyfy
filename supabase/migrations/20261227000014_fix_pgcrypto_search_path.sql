-- ============================================================================
-- WEBLYFY RESTAURANT OS — FIX: PGCRYPTO IN SUPABASE EXTENSIONS SCHEMA
-- Migration: 20261227000014_fix_pgcrypto_search_path.sql
-- ============================================================================
-- Supabase installs pgcrypto into the `extensions` schema by default, while
-- SECURITY DEFINER RPCs use `SET search_path = public`. Exposing thin SQL
-- wrappers in `public` (and including `extensions` in RPC search_path) fixes
-- both column DEFAULTs and RPC calls everywhere.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'gen_random_bytes'
  ) THEN
    EXECUTE '
      CREATE FUNCTION public.gen_random_bytes(len integer)
      RETURNS bytea
      LANGUAGE sql
      VOLATILE
      SECURITY DEFINER
      AS $fn$ SELECT extensions.gen_random_bytes(len); $fn$;
    ';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'digest'
  ) THEN
    EXECUTE '
      CREATE FUNCTION public.digest(data text, type text)
      RETURNS bytea
      LANGUAGE sql
      IMMUTABLE
      SECURITY DEFINER
      AS $fn$ SELECT extensions.digest(data, type); $fn$;
    ';
  END IF;
END $$;

REVOKE ALL ON FUNCTION public.gen_random_bytes(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gen_random_bytes(integer) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.digest(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.digest(text, text) TO anon, authenticated;
