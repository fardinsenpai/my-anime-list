-- ══════════════════════════════════════════════════════════════════════
-- 4-DIGIT UID + PLAY-WITH-FRIENDS REGISTRY
-- Run this in the Supabase SQL editor once, then the games can check and
-- register unique 4-digit UIDs through the public anon key.
-- ══════════════════════════════════════════════════════════════════════

create table if not exists public.game_uids (
  uid        char(4) primary key check (uid ~ '^[0-9]{4}$'),
  name       text not null default 'Player',
  avatar     text default '',
  contact    text default '',
  pin        char(4),
  created_at timestamptz not null default now()
);

create index if not exists game_uids_created_idx on public.game_uids (created_at desc);

alter table public.game_uids enable row level security;

-- Public read so two devices can look up a friend's UID.
drop policy if exists "game_uids public read" on public.game_uids;
create policy "game_uids public read"
  on public.game_uids for select
  using (true);

-- Public insert: the site uses its public anon key; the primary key rejects
-- duplicate UIDs, and the client also checks before inserting.
drop policy if exists "game_uids public insert" on public.game_uids;
create policy "game_uids public insert"
  on public.game_uids for insert
  with check (true);

comment on table public.game_uids is
  'Unique 4-digit player IDs for pass-and-play / play-with-friends matches.';
