DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'autoreply_app') THEN
    CREATE ROLE autoreply_app LOGIN NOINHERIT;
  END IF;
END
$$;--> statement-breakpoint
DO $$
DECLARE
  r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON SCHEMA autoreply FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA autoreply FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA autoreply FROM %I', r);
    END IF;
  END LOOP;
END
$$;--> statement-breakpoint
REVOKE ALL ON SCHEMA autoreply FROM PUBLIC;--> statement-breakpoint
GRANT USAGE ON SCHEMA autoreply TO autoreply_app;--> statement-breakpoint
DO $$
DECLARE
  t record;
BEGIN
  FOR t IN
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'autoreply' AND tablename <> '__migrations'
  LOOP
    EXECUTE format('ALTER TABLE autoreply.%I ENABLE ROW LEVEL SECURITY', t.tablename);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON autoreply.%I TO autoreply_app', t.tablename);
    EXECUTE format('DROP POLICY IF EXISTS autoreply_app_all ON autoreply.%I', t.tablename);
    EXECUTE format(
      'CREATE POLICY autoreply_app_all ON autoreply.%I FOR ALL TO autoreply_app USING (true) WITH CHECK (true)',
      t.tablename
    );
  END LOOP;
END
$$;--> statement-breakpoint
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA autoreply TO autoreply_app;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA autoreply GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO autoreply_app;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA autoreply GRANT USAGE, SELECT ON SEQUENCES TO autoreply_app;--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'autoreply' AND tablename = '__migrations') THEN
    ALTER TABLE autoreply.__migrations ENABLE ROW LEVEL SECURITY;
  END IF;
END
$$;
