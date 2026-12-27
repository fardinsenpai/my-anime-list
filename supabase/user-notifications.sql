-- ═══════════════════════════════════════════════════════════════════════════
--  FARDIN'S ANIME HUB · Notification Center
--  Run once in Supabase: SQL Editor → New query → paste → Run.
--  Safe to run again (idempotent).
--
--  Creates / updates:
--    user_notifications   - one row per notification per account
--    notification_replies - a player's reply to a notification (sent to Telegram)
--  Adds game_challenges.user_auth_id so a challenge can notify the account.
--  Turns on Realtime for user_notifications (live duel-style popups).
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ───────────────────────────────────────────── 1. the feed
create table if not exists public.user_notifications (
  id           uuid primary key default gen_random_uuid(),
  user_auth_id uuid not null references auth.users(id) on delete cascade,
  type         text not null default 'admin',
  title        text not null,
  body         text not null,
  data         jsonb not null default '{}'::jsonb,
  is_read      boolean not null default false,
  allow_reply  boolean not null default true,
  replied      boolean not null default false,
  reply_text   text,
  replied_at   timestamptz,
  reaction     text,
  created_at   timestamptz not null default now()
);

-- columns for older copies of the table from the first draft
alter table public.user_notifications add column if not exists allow_reply boolean not null default true;
alter table public.user_notifications add column if not exists replied boolean not null default false;
alter table public.user_notifications add column if not exists reply_text text;
alter table public.user_notifications add column if not exists replied_at timestamptz;
alter table public.user_notifications add column if not exists reaction text;

create index if not exists user_notifications_owner_idx
  on public.user_notifications (user_auth_id, created_at desc);
create index if not exists user_notifications_type_idx
  on public.user_notifications (user_auth_id, type);

-- ───────────────────────────────────────────── 2. replies
create table if not exists public.notification_replies (
  id                 uuid primary key default gen_random_uuid(),
  notification_id    uuid not null references public.user_notifications(id) on delete cascade,
  user_auth_id       uuid not null references auth.users(id) on delete cascade,
  user_name          text not null default '',
  notification_title text not null default '',
  reply_text         text not null,
  replied_at         timestamptz not null default now(),
  admin_acknowledged boolean not null default false,
  admin_reaction     text, -- 'like' or 'dislike'
  admin_replied_at   timestamptz,
  telegram_message_id bigint,
  telegram_chat_id   text
);
alter table public.notification_replies add column if not exists user_name text not null default '';
alter table public.notification_replies add column if not exists notification_title text not null default '';
alter table public.notification_replies add column if not exists telegram_message_id bigint;
alter table public.notification_replies add column if not exists telegram_chat_id text;

create index if not exists notification_replies_notif_idx
  on public.notification_replies (notification_id);
create index if not exists notification_replies_owner_idx
  on public.notification_replies (user_auth_id, replied_at desc);

-- ───────────────────────────────────────────── 3. RLS
alter table public.user_notifications enable row level security;
alter table public.notification_replies enable row level security;

-- users read / delete their own notifications and mark them read
drop policy if exists "Users can view own notifications" on public.user_notifications;
create policy "Users can view own notifications"
  on public.user_notifications for select
  using (auth.uid() = user_auth_id);

drop policy if exists "Users can delete own notifications" on public.user_notifications;
create policy "Users can delete own notifications"
  on public.user_notifications for delete
  using (auth.uid() = user_auth_id);

drop policy if exists "Users can mark own notifications read" on public.user_notifications;
create policy "Users can mark own notifications read"
  on public.user_notifications for update
  using (auth.uid() = user_auth_id)
  with check (auth.uid() = user_auth_id);

-- The Edge Function uses the service role key, which bypasses RLS.
-- No direct browser INSERT is needed: welcome, broadcast, new-card, reaction
-- and challenge notifications are all written server-side.

drop policy if exists "Users can view own replies" on public.notification_replies;
create policy "Users can view own replies"
  on public.notification_replies for select
  using (auth.uid() = user_auth_id);

-- replies are inserted by the Edge Function (service role)

-- ───────────────────────────────────────────── 4. challenge link
create table if not exists public.game_challenges (
  id bigserial primary key,
  user_name text not null default '',
  user_email text not null,
  game_key text not null default '',
  game_name text not null default '',
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz
);
alter table public.game_challenges add column if not exists user_auth_id uuid;
alter table public.game_challenges add column if not exists ip text;
alter table public.game_challenges add column if not exists telegram_message_id bigint;
alter table public.game_challenges add column if not exists telegram_chat_id text;
alter table public.game_challenges add column if not exists email_sent boolean not null default false;
alter table public.game_challenges enable row level security;

-- ───────────────────────────────────────────── 5. realtime
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'user_notifications'
  ) then
    alter publication supabase_realtime add table public.user_notifications;
  end if;
exception when undefined_object then
  -- publication does not exist yet (very old project) - try to create it
  begin
    create publication supabase_realtime;
    alter publication supabase_realtime add table public.user_notifications;
  exception when others then null;
  end;
end $$;
