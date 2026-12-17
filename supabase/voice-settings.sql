-- ════════════════════════════════════════════════════════════════════════════
-- VOICE CONTROL SETTINGS — Supabase sync for signed-in devices
-- Run this once in the Supabase SQL editor for project ldzlefdklcgvqcbqibtt.
-- Matches the syncSettingsToSupabase() logic in JS/voice/voice.js.
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.voice_settings (
  id bigserial primary key,
  user_id text not null unique,
  voice_name text default 'Default',
  custom_name text default '',
  voice_index integer default 0,
  island_preset text default 'rasengan',
  avatar_index integer default 0,
  avatar_kind text default 'default',
  avatar_src text default '',
  custom_avatars jsonb default '[]'::jsonb,
  reply_voice boolean default true,
  idle_timeout integer default 15,
  auto_listen boolean default false,
  updated_at timestamptz default now()
);

-- If the table already exists from an earlier version, add the missing columns:
alter table public.voice_settings add column if not exists user_id text;
alter table public.voice_settings add column if not exists avatar_kind text default 'default';
alter table public.voice_settings add column if not exists avatar_src text default '';
alter table public.voice_settings add column if not exists custom_avatars jsonb default '[]'::jsonb;
alter table public.voice_settings add column if not exists reply_voice boolean default true;
alter table public.voice_settings add column if not exists idle_timeout integer default 15;
alter table public.voice_settings add column if not exists auto_listen boolean default false;

create unique index if not exists voice_settings_user_id_key on public.voice_settings (user_id);

alter table public.voice_settings enable row level security;

-- The site uses the public anon key for its REST calls (same pattern as the
-- leaderboards). Replace these permissive policies with user-scoped ones if
-- you later send Supabase Auth JWTs instead of the anon key.
drop policy if exists "voice_settings anon read" on public.voice_settings;
create policy "voice_settings anon read" on public.voice_settings
  for select using (true);

drop policy if exists "voice_settings anon insert" on public.voice_settings;
create policy "voice_settings anon insert" on public.voice_settings
  for insert with check (true);

drop policy if exists "voice_settings anon update" on public.voice_settings;
create policy "voice_settings anon update" on public.voice_settings
  for update using (true) with check (true);
