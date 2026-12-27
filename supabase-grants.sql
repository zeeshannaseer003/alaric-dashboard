-- Alaric: fix "permission denied for table ..." (run in Supabase SQL Editor)
-- Table-level privileges (RLS still applies)

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT ON TABLES TO anon;

-- Ensure RLS policies allow authenticated users
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles','posts','comments','likes','bookmarks','chat_messages',
    'learning_videos','reviews','service_requests','notifications','activity_logs'
  ]
  LOOP
    BEGIN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXCEPTION WHEN undefined_table THEN
      NULL;
    END;
    BEGIN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_auth_all', t);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)',
        t || '_auth_all', t
      );
    EXCEPTION WHEN undefined_table THEN
      NULL;
    WHEN duplicate_object THEN
      NULL;
    END;
  END LOOP;
END $$;
