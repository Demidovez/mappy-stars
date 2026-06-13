CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.create_mappy_stars_schema(target_schema name)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  table_name text;
BEGIN
  EXECUTE format('CREATE SCHEMA IF NOT EXISTS %I', target_schema);

  IF to_regtype(format('%I.project_elements_type_enum', target_schema)) IS NULL THEN
    EXECUTE format(
      'CREATE TYPE %I.project_elements_type_enum AS ENUM (''star-map'', ''date'', ''divider'', ''text'', ''coordinates'', ''canvas-frame'', ''image'')',
      target_schema
    );
  END IF;

  IF to_regtype(format('%I.subscriptions_tier_enum', target_schema)) IS NULL THEN
    EXECUTE format('CREATE TYPE %I.subscriptions_tier_enum AS ENUM (''FREE'', ''PLUS'', ''PRO'')', target_schema);
  END IF;

  IF to_regtype(format('%I.users_subscription_tier_enum', target_schema)) IS NULL THEN
    EXECUTE format('CREATE TYPE %I.users_subscription_tier_enum AS ENUM (''FREE'', ''PLUS'', ''PRO'')', target_schema);
  END IF;

  EXECUTE format($sql$
    CREATE TABLE IF NOT EXISTS %1$I.users (
      id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE cascade,
      email varchar NOT NULL UNIQUE,
      display_name varchar,
      subscription_tier %1$I.users_subscription_tier_enum DEFAULT 'FREE' NOT NULL,
      credits integer DEFAULT 0 NOT NULL,
      promo_code_activated_at timestamp with time zone,
      created_at timestamp with time zone DEFAULT now() NOT NULL,
      updated_at timestamp with time zone DEFAULT now() NOT NULL
    )
  $sql$, target_schema);

  EXECUTE format($sql$
    CREATE TABLE IF NOT EXISTS %1$I.projects (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      name varchar NOT NULL,
      description text,
      poster_width integer DEFAULT 3508 NOT NULL,
      poster_height integer DEFAULT 4961 NOT NULL,
      background_color varchar DEFAULT '#0f172a' NOT NULL,
      poster_background_user_image_id uuid,
      poster_background_object_fit varchar(16) DEFAULT 'cover' NOT NULL,
      poster_background_object_position varchar(24) DEFAULT 'center' NOT NULL,
      poster_background_image_visible boolean DEFAULT true NOT NULL,
      owner_id uuid REFERENCES %1$I.users(id) ON DELETE cascade,
      guest_token_hash varchar(64),
      guest_token_expires_at timestamp with time zone,
      created_at timestamp with time zone DEFAULT now() NOT NULL,
      updated_at timestamp with time zone DEFAULT now() NOT NULL
    )
  $sql$, target_schema);

  EXECUTE format($sql$
    CREATE TABLE IF NOT EXISTS %1$I.project_elements (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      project_id uuid NOT NULL REFERENCES %1$I.projects(id) ON DELETE cascade,
      type %1$I.project_elements_type_enum NOT NULL,
      name varchar NOT NULL,
      layer_order integer DEFAULT 0 NOT NULL,
      x double precision DEFAULT 0 NOT NULL,
      y double precision DEFAULT 0 NOT NULL,
      width double precision DEFAULT 0 NOT NULL,
      height double precision DEFAULT 0 NOT NULL,
      rotation double precision DEFAULT 0 NOT NULL,
      locked boolean DEFAULT false NOT NULL,
      visible boolean DEFAULT true NOT NULL,
      config jsonb DEFAULT '{}'::jsonb NOT NULL
    )
  $sql$, target_schema);

  EXECUTE format($sql$
    CREATE TABLE IF NOT EXISTS %1$I.user_images (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      user_id uuid NOT NULL REFERENCES %1$I.users(id) ON DELETE cascade,
      display_name varchar(255) NOT NULL,
      storage_file_name varchar(255) NOT NULL,
      mime_type varchar(127) NOT NULL,
      size_bytes integer NOT NULL,
      width_px integer,
      height_px integer,
      created_at timestamp with time zone DEFAULT now() NOT NULL,
      updated_at timestamp with time zone DEFAULT now() NOT NULL
    )
  $sql$, target_schema);

  EXECUTE format($sql$
    CREATE TABLE IF NOT EXISTS %1$I.export_jobs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      project_id uuid NOT NULL REFERENCES %1$I.projects(id) ON DELETE cascade,
      user_id uuid NOT NULL REFERENCES %1$I.users(id) ON DELETE cascade,
      format varchar NOT NULL,
      status varchar DEFAULT 'processing' NOT NULL,
      file_name varchar,
      mime_type varchar,
      payload_base64 text,
      error_message text,
      created_at timestamp with time zone DEFAULT now() NOT NULL,
      updated_at timestamp with time zone DEFAULT now() NOT NULL
    )
  $sql$, target_schema);

  EXECUTE format($sql$
    CREATE TABLE IF NOT EXISTS %1$I.subscriptions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      user_id uuid NOT NULL REFERENCES %1$I.users(id) ON DELETE cascade,
      tier %1$I.subscriptions_tier_enum NOT NULL,
      status varchar DEFAULT 'active' NOT NULL,
      source varchar DEFAULT 'promo_code' NOT NULL,
      promo_code varchar,
      started_at timestamp with time zone DEFAULT now() NOT NULL,
      ended_at timestamp with time zone,
      created_at timestamp with time zone DEFAULT now() NOT NULL
    )
  $sql$, target_schema);

  EXECUTE format($sql$
    CREATE TABLE IF NOT EXISTS %1$I.credit_transactions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      user_id uuid NOT NULL REFERENCES %1$I.users(id) ON DELETE cascade,
      amount integer NOT NULL,
      reason varchar NOT NULL,
      balance_after integer NOT NULL,
      metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
      created_at timestamp with time zone DEFAULT now() NOT NULL
    )
  $sql$, target_schema);

  EXECUTE format($sql$
    CREATE TABLE IF NOT EXISTS %1$I.payments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      user_id uuid NOT NULL REFERENCES %1$I.users(id) ON DELETE cascade,
      kind varchar NOT NULL,
      quantity integer DEFAULT 1 NOT NULL,
      amount_usd_cents integer NOT NULL,
      credits_granted integer NOT NULL,
      provider varchar DEFAULT 'mock' NOT NULL,
      status varchar DEFAULT 'completed' NOT NULL,
      created_at timestamp with time zone DEFAULT now() NOT NULL
    )
  $sql$, target_schema);

  EXECUTE format('CREATE INDEX IF NOT EXISTS projects_owner_id_idx ON %I.projects (owner_id)', target_schema);
  EXECUTE format('CREATE INDEX IF NOT EXISTS project_elements_project_id_idx ON %I.project_elements (project_id)', target_schema);
  EXECUTE format('CREATE INDEX IF NOT EXISTS user_images_user_id_idx ON %I.user_images (user_id)', target_schema);
  EXECUTE format('CREATE INDEX IF NOT EXISTS export_jobs_user_id_idx ON %I.export_jobs (user_id)', target_schema);
  EXECUTE format('CREATE INDEX IF NOT EXISTS export_jobs_project_id_idx ON %I.export_jobs (project_id)', target_schema);
  EXECUTE format('CREATE INDEX IF NOT EXISTS subscriptions_user_id_idx ON %I.subscriptions (user_id)', target_schema);
  EXECUTE format('CREATE INDEX IF NOT EXISTS credit_transactions_user_id_idx ON %I.credit_transactions (user_id)', target_schema);
  EXECUTE format('CREATE INDEX IF NOT EXISTS payments_user_id_idx ON %I.payments (user_id)', target_schema);

  EXECUTE format('ALTER TABLE %I.users ENABLE ROW LEVEL SECURITY', target_schema);
  EXECUTE format('ALTER TABLE %I.projects ENABLE ROW LEVEL SECURITY', target_schema);
  EXECUTE format('ALTER TABLE %I.project_elements ENABLE ROW LEVEL SECURITY', target_schema);
  EXECUTE format('ALTER TABLE %I.user_images ENABLE ROW LEVEL SECURITY', target_schema);
  EXECUTE format('ALTER TABLE %I.export_jobs ENABLE ROW LEVEL SECURITY', target_schema);
  EXECUTE format('ALTER TABLE %I.subscriptions ENABLE ROW LEVEL SECURITY', target_schema);
  EXECUTE format('ALTER TABLE %I.credit_transactions ENABLE ROW LEVEL SECURITY', target_schema);
  EXECUTE format('ALTER TABLE %I.payments ENABLE ROW LEVEL SECURITY', target_schema);

  FOREACH table_name IN ARRAY ARRAY[
    'users',
    'projects',
    'project_elements',
    'user_images',
    'export_jobs',
    'subscriptions',
    'credit_transactions',
    'payments'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_policies
      WHERE schemaname = target_schema::text
        AND tablename = table_name
        AND policyname = 'server_only_no_client_access'
    ) THEN
      EXECUTE format(
        'CREATE POLICY server_only_no_client_access ON %I.%I FOR ALL TO anon, authenticated USING (false) WITH CHECK (false)',
        target_schema,
        table_name
      );
    END IF;
  END LOOP;

  EXECUTE format('GRANT USAGE ON SCHEMA %I TO postgres', target_schema);
  EXECUTE format('GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA %I TO postgres', target_schema);
  EXECUTE format('GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA %I TO postgres', target_schema);
END;
$$;

SELECT public.create_mappy_stars_schema('mappy_stars_dev');
SELECT public.create_mappy_stars_schema('mappy_stars_prod');

DROP FUNCTION public.create_mappy_stars_schema(name);

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('mappy-stars-dev-user-images', 'mappy-stars-dev-user-images', false),
  ('mappy-stars-prod-user-images', 'mappy-stars-prod-user-images', false)
ON CONFLICT (id) DO UPDATE SET public = excluded.public;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'mappy-stars-dev-user-images-own-select'
  ) THEN
    CREATE POLICY "mappy-stars-dev-user-images-own-select" ON storage.objects
      FOR SELECT TO authenticated
      USING (bucket_id = 'mappy-stars-dev-user-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'mappy-stars-dev-user-images-own-insert'
  ) THEN
    CREATE POLICY "mappy-stars-dev-user-images-own-insert" ON storage.objects
      FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'mappy-stars-dev-user-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'mappy-stars-dev-user-images-own-update'
  ) THEN
    CREATE POLICY "mappy-stars-dev-user-images-own-update" ON storage.objects
      FOR UPDATE TO authenticated
      USING (bucket_id = 'mappy-stars-dev-user-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text)
      WITH CHECK (bucket_id = 'mappy-stars-dev-user-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'mappy-stars-dev-user-images-own-delete'
  ) THEN
    CREATE POLICY "mappy-stars-dev-user-images-own-delete" ON storage.objects
      FOR DELETE TO authenticated
      USING (bucket_id = 'mappy-stars-dev-user-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'mappy-stars-prod-user-images-own-select'
  ) THEN
    CREATE POLICY "mappy-stars-prod-user-images-own-select" ON storage.objects
      FOR SELECT TO authenticated
      USING (bucket_id = 'mappy-stars-prod-user-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'mappy-stars-prod-user-images-own-insert'
  ) THEN
    CREATE POLICY "mappy-stars-prod-user-images-own-insert" ON storage.objects
      FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'mappy-stars-prod-user-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'mappy-stars-prod-user-images-own-update'
  ) THEN
    CREATE POLICY "mappy-stars-prod-user-images-own-update" ON storage.objects
      FOR UPDATE TO authenticated
      USING (bucket_id = 'mappy-stars-prod-user-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text)
      WITH CHECK (bucket_id = 'mappy-stars-prod-user-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'mappy-stars-prod-user-images-own-delete'
  ) THEN
    CREATE POLICY "mappy-stars-prod-user-images-own-delete" ON storage.objects
      FOR DELETE TO authenticated
      USING (bucket_id = 'mappy-stars-prod-user-images' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
  END IF;
END;
$$;