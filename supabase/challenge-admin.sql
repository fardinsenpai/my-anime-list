-- ================================================================
--  Challenge Admin — table used by the challenge-admin Edge Function
--  Run once in Supabase: SQL Editor -> paste -> Run.
--  RLS is on and there is NO public policy, so only the service role
--  (the Edge Function) can read or write it.
-- ================================================================

create table if not exists public.game_challenges (
  id bigserial primary key,
  user_name text not null default '',
  user_email text not null,
  game_key text not null default '',
  game_name text not null default '',
  note text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined')),
  ip text,
  telegram_message_id bigint,
  telegram_chat_id text,
  email_sent boolean not null default false,
  created_at timestamptz not null default now(),
  responded_at timestamptz
);

create index if not exists game_challenges_email_idx
  on public.game_challenges (user_email, created_at desc);
create index if not exists game_challenges_ip_idx
  on public.game_challenges (ip, created_at desc);

alter table public.game_challenges enable row level security;

-- No policies on purpose: the browser never touches this table directly.
-- The challenge-admin Edge Function uses the service role key.
