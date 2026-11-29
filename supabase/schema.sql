-- ============================================================================
-- SUPABASE POSTGRESQL SCHEMA & INITIAL SEED FOR HOMEWORK MANAGEMENT APP
-- Run this script in the Supabase SQL Editor to set up all tables, RLS policies,
-- realtime publications, and sample seed data.
-- ============================================================================

-- 1. EXTENSIONS
create extension if not exists "uuid-ossp";

-- 2. TABLES

-- Schools Table
create table if not exists public.schools (
  id text primary key,
  name text not null,
  short_name text,
  city text,
  code text,
  board text,
  principal text,
  phone text,
  academic_year text,
  admin_username text,
  admin_password text,
  status text default 'Active',
  logo_url text,
  created_at timestamptz default now()
);

-- Migration check for existing installations
alter table public.schools add column if not exists logo_url text;

-- Classes Table
create table if not exists public.classes (
  id text primary key,
  school_id text references public.schools(id) on delete cascade,
  name text not null,
  grade text,
  section text,
  room text,
  class_teacher_id text,
  created_at timestamptz default now()
);

-- Teachers Table
create table if not exists public.teachers (
  id text primary key,
  school_id text references public.schools(id) on delete cascade,
  name text not null,
  email text,
  mobile text,
  username text,
  password text,
  subjects text[] default '{}',
  assigned_classes text[] default '{}',
  is_class_teacher_for text,
  created_at timestamptz default now()
);

-- Students Table
create table if not exists public.students (
  id text primary key,
  school_id text references public.schools(id) on delete cascade,
  name text not null,
  roll_no text,
  class_section text,
  parent_name text,
  parent_mobile text,
  parent_username text,
  parent_password text,
  created_at timestamptz default now()
);

-- Homework Table
create table if not exists public.homework (
  id text primary key,
  school_id text references public.schools(id) on delete cascade,
  class_section text not null,
  subject text not null,
  title text not null,
  instructions text,
  due_date text,
  timeframe text default 'Today',
  teacher text,
  teacher_id text,
  allow_doubts boolean default true,
  attachment jsonb default null,
  voice_note_duration text default null,
  viewed_by_parents text[] default '{}',
  completed_by_students text[] default '{}',
  submissions jsonb default '{}'::jsonb,
  student_progress jsonb default '{}'::jsonb,
  translations jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

-- Notices Table
create table if not exists public.notices (
  id text primary key,
  school_id text references public.schools(id) on delete cascade,
  title text not null,
  category text default 'General',
  audience text default 'All Classes',
  date text,
  body text,
  acknowledged_by text[] default '{}',
  created_at timestamptz default now()
);

-- Templates Table
create table if not exists public.templates (
  id text primary key,
  label text,
  subject text,
  title text,
  instructions text,
  created_at timestamptz default now()
);

-- Doubt Messages Table
create table if not exists public.doubt_messages (
  id text primary key,
  homework_id text references public.homework(id) on delete cascade,
  sender text not null, -- 'parent' or 'teacher'
  sender_name text not null,
  text text not null,
  time text not null,
  created_at timestamptz default now()
);

-- School Settings Table
create table if not exists public.school_settings (
  id text primary key default 'default',
  school_name text,
  city text,
  auto_translate_enabled boolean default true,
  doubt_hours_label text default '4:00 PM – 7:30 PM',
  whatsapp_digest_enabled boolean default true,
  updated_at timestamptz default now()
);

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
alter table public.schools enable row level security;
alter table public.classes enable row level security;
alter table public.teachers enable row level security;
alter table public.students enable row level security;
alter table public.homework enable row level security;
alter table public.notices enable row level security;
alter table public.templates enable row level security;
alter table public.doubt_messages enable row level security;
alter table public.school_settings enable row level security;

-- Drop existing policies if any
drop policy if exists "Enable all for public schools" on public.schools;
drop policy if exists "Enable all for public classes" on public.classes;
drop policy if exists "Enable all for public teachers" on public.teachers;
drop policy if exists "Enable all for public students" on public.students;
drop policy if exists "Enable all for public homework" on public.homework;
drop policy if exists "Enable all for public notices" on public.notices;
drop policy if exists "Enable all for public templates" on public.templates;
drop policy if exists "Enable all for public doubt_messages" on public.doubt_messages;
drop policy if exists "Enable all for public school_settings" on public.school_settings;

-- Allow public read/write access via Supabase anon key
create policy "Enable all for public schools" on public.schools for all using (true) with check (true);
create policy "Enable all for public classes" on public.classes for all using (true) with check (true);
create policy "Enable all for public teachers" on public.teachers for all using (true) with check (true);
create policy "Enable all for public students" on public.students for all using (true) with check (true);
create policy "Enable all for public homework" on public.homework for all using (true) with check (true);
create policy "Enable all for public notices" on public.notices for all using (true) with check (true);
create policy "Enable all for public templates" on public.templates for all using (true) with check (true);
create policy "Enable all for public doubt_messages" on public.doubt_messages for all using (true) with check (true);
create policy "Enable all for public school_settings" on public.school_settings for all using (true) with check (true);

-- ============================================================================
-- 4. REALTIME REPLICATION (Safe, idempotent member addition)
-- ============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'homework'
  ) then
    alter publication supabase_realtime add table public.homework;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'doubt_messages'
  ) then
    alter publication supabase_realtime add table public.doubt_messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notices'
  ) then
    alter publication supabase_realtime add table public.notices;
  end if;

  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'students'
  ) then
    alter publication supabase_realtime add table public.students;
  end if;
end $$;
