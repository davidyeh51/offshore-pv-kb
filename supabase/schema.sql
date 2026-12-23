-- 離岸光電知識庫 (Offshore PV KB) Supabase Schema & RLS
-- 僅限在 Supabase SQL Editor 執行；前端只使用公開 anon key

CREATE TABLE IF NOT EXISTS public.opvkb_members (
  email text PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.opvkb_events (
  id text PRIMARY KEY,
  title text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  event_date date NOT NULL,
  folder_label text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  organizer text NOT NULL DEFAULT '',
  summary text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'planned', 'archived')),
  tags text[] NOT NULL DEFAULT '{}',
  agenda_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.opvkb_decks (
  id text PRIMARY KEY,
  event_id text NOT NULL REFERENCES public.opvkb_events(id) ON DELETE CASCADE,
  session_no text NOT NULL DEFAULT '',
  title text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  speaker text NOT NULL DEFAULT '',
  affiliation text NOT NULL DEFAULT '',
  source_file text NOT NULL DEFAULT '',
  source_pages int NOT NULL DEFAULT 0,
  deck_path text NOT NULL DEFAULT '',
  duration_min int NOT NULL DEFAULT 10,
  slide_count int NOT NULL DEFAULT 12,
  summary text NOT NULL DEFAULT '',
  key_takeaways text[] NOT NULL DEFAULT '{}',
  tags text[] NOT NULL DEFAULT '{}',
  sort_order int NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.opvkb_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deck_id text NOT NULL,
  slide_no int NOT NULL DEFAULT 1,
  author_email text NOT NULL,
  author_name text NOT NULL DEFAULT '',
  content text NOT NULL,
  is_pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.opvkb_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_email text NOT NULL,
  deck_id text NOT NULL,
  slide_no int NOT NULL DEFAULT 1,
  label text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_email, deck_id, slide_no)
);

CREATE TABLE IF NOT EXISTS public.opvkb_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_email text NOT NULL,
  action text NOT NULL,
  target text NOT NULL DEFAULT '',
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Seed 預設管理者（請依實際管理者 Google 帳號調整）
INSERT INTO public.opvkb_members (email, name, role, active)
VALUES ('davidyeh51@gmail.com', '大衛（管理者）', 'admin', true)
ON CONFLICT (email) DO UPDATE SET role = 'admin', active = true, updated_at = now();

-- SECURITY DEFINER 角色判斷函式
CREATE OR REPLACE FUNCTION public.opvkb_current_email()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

CREATE OR REPLACE FUNCTION public.opvkb_is_member()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.opvkb_members
    WHERE lower(email) = public.opvkb_current_email() AND active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.opvkb_is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.opvkb_members
    WHERE lower(email) = public.opvkb_current_email() AND active = true AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.opvkb_whoami()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(
    (SELECT jsonb_build_object('email', m.email, 'name', m.name, 'role', m.role, 'active', m.active, 'authorized', m.active)
     FROM public.opvkb_members m
     WHERE lower(m.email) = public.opvkb_current_email()
     LIMIT 1),
    jsonb_build_object('email', public.opvkb_current_email(), 'name', '', 'role', 'guest', 'active', false, 'authorized', false)
  );
$$;

-- RLS Policies
ALTER TABLE public.opvkb_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opvkb_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opvkb_decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opvkb_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opvkb_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opvkb_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS opvkb_members_select_self_or_admin ON public.opvkb_members;
CREATE POLICY opvkb_members_select_self_or_admin ON public.opvkb_members
  FOR SELECT TO authenticated
  USING (lower(email) = public.opvkb_current_email() OR public.opvkb_is_admin());

DROP POLICY IF EXISTS opvkb_members_admin_all ON public.opvkb_members;
CREATE POLICY opvkb_members_admin_all ON public.opvkb_members
  FOR ALL TO authenticated
  USING (public.opvkb_is_admin()) WITH CHECK (public.opvkb_is_admin());

DROP POLICY IF EXISTS opvkb_events_member_read ON public.opvkb_events;
CREATE POLICY opvkb_events_member_read ON public.opvkb_events
  FOR SELECT TO authenticated USING (public.opvkb_is_member());

DROP POLICY IF EXISTS opvkb_events_admin_write ON public.opvkb_events;
CREATE POLICY opvkb_events_admin_write ON public.opvkb_events
  FOR ALL TO authenticated USING (public.opvkb_is_admin()) WITH CHECK (public.opvkb_is_admin());

DROP POLICY IF EXISTS opvkb_decks_member_read ON public.opvkb_decks;
CREATE POLICY opvkb_decks_member_read ON public.opvkb_decks
  FOR SELECT TO authenticated USING (public.opvkb_is_member());

DROP POLICY IF EXISTS opvkb_decks_admin_write ON public.opvkb_decks;
CREATE POLICY opvkb_decks_admin_write ON public.opvkb_decks
  FOR ALL TO authenticated USING (public.opvkb_is_admin()) WITH CHECK (public.opvkb_is_admin());

DROP POLICY IF EXISTS opvkb_notes_member_read ON public.opvkb_notes;
CREATE POLICY opvkb_notes_member_read ON public.opvkb_notes
  FOR SELECT TO authenticated USING (public.opvkb_is_member());

DROP POLICY IF EXISTS opvkb_notes_member_insert ON public.opvkb_notes;
CREATE POLICY opvkb_notes_member_insert ON public.opvkb_notes
  FOR INSERT TO authenticated
  WITH CHECK (public.opvkb_is_member() AND lower(author_email) = public.opvkb_current_email());

DROP POLICY IF EXISTS opvkb_notes_owner_or_admin_update ON public.opvkb_notes;
CREATE POLICY opvkb_notes_owner_or_admin_update ON public.opvkb_notes
  FOR UPDATE TO authenticated
  USING (lower(author_email) = public.opvkb_current_email() OR public.opvkb_is_admin())
  WITH CHECK (lower(author_email) = public.opvkb_current_email() OR public.opvkb_is_admin());

DROP POLICY IF EXISTS opvkb_notes_owner_or_admin_delete ON public.opvkb_notes;
CREATE POLICY opvkb_notes_owner_or_admin_delete ON public.opvkb_notes
  FOR DELETE TO authenticated
  USING (lower(author_email) = public.opvkb_current_email() OR public.opvkb_is_admin());

DROP POLICY IF EXISTS opvkb_bookmarks_owner_all ON public.opvkb_bookmarks;
CREATE POLICY opvkb_bookmarks_owner_all ON public.opvkb_bookmarks
  FOR ALL TO authenticated
  USING (public.opvkb_is_member() AND lower(user_email) = public.opvkb_current_email())
  WITH CHECK (public.opvkb_is_member() AND lower(user_email) = public.opvkb_current_email());

DROP POLICY IF EXISTS opvkb_audit_member_insert ON public.opvkb_audit_logs;
CREATE POLICY opvkb_audit_member_insert ON public.opvkb_audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (lower(actor_email) = public.opvkb_current_email());

DROP POLICY IF EXISTS opvkb_audit_admin_read ON public.opvkb_audit_logs;
CREATE POLICY opvkb_audit_admin_read ON public.opvkb_audit_logs
  FOR SELECT TO authenticated USING (public.opvkb_is_admin());

-- 新聞報導資料表 (opvkb_news) 與 RLS
CREATE TABLE IF NOT EXISTS public.opvkb_news (
  id text PRIMARY KEY,
  title_zh text NOT NULL,
  title_orig text NOT NULL DEFAULT '',
  source_name text NOT NULL DEFAULT '',
  source_url text NOT NULL DEFAULT '',
  published_date date NOT NULL,
  region text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT '示範專案',
  summary_zh text NOT NULL DEFAULT '',
  key_points text[] NOT NULL DEFAULT '{}',
  metrics_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  takeaway_zh text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  created_by text DEFAULT 'davidyeh51@gmail.com',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.opvkb_news ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS opvkb_news_public_read ON public.opvkb_news;
CREATE POLICY opvkb_news_public_read ON public.opvkb_news
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS opvkb_news_admin_write ON public.opvkb_news;
CREATE POLICY opvkb_news_admin_write ON public.opvkb_news
  FOR ALL TO authenticated
  USING (public.opvkb_is_admin()) WITH CHECK (public.opvkb_is_admin());
