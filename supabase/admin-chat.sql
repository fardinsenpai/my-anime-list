-- Chat to Admin: user messages + admin replies (Telegram -> site).
-- Only the Edge Functions use this table (service role), so RLS stays on with no
-- public policies: the browser can never read the table directly.
create table if not exists public.admin_chat_messages (
  id                  uuid primary key default gen_random_uuid(),
  user_auth_id        uuid not null,
  user_name           text,
  user_email          text,
  message             text not null,
  telegram_message_id bigint unique,
  telegram_chat_id    text,
  created_at          timestamptz not null default now(),
  reply_text          text,
  replied_at          timestamptz
);

create index if not exists admin_chat_messages_user_idx
  on public.admin_chat_messages (user_auth_id, created_at desc);

create index if not exists admin_chat_messages_tg_idx
  on public.admin_chat_messages (telegram_message_id);

alter table public.admin_chat_messages enable row level security;
