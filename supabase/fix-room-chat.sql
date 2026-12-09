-- ══════════════════════════════════════════════════════════════════════
-- Fix room chat / emoji reactions for ALL participants (not just host)
-- Run once in the Supabase SQL editor. Safe to re-run.
-- ══════════════════════════════════════════════════════════════════════

-- The old helper only allowed the host (and a registered guest) into the
-- private 'room:<id>' channel. Make it allow any signed-in participant.
create or replace function public.can_access_game_room_topic(p_topic text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and p_topic like 'room:%';
$$;

revoke all on function public.can_access_game_room_topic(text) from public, anon, authenticated;
grant execute on function public.can_access_game_room_topic(text) to authenticated, anon;

-- Realtime broadcast + presence policies.
grant usage on schema realtime to authenticated, anon;
grant select, insert on realtime.messages to authenticated, anon;

drop policy if exists "room chat receive" on realtime.messages;
create policy "room chat receive" on realtime.messages
  for select to authenticated, anon
  using (
    realtime.messages.extension in ('broadcast', 'presence')
    and public.can_access_game_room_topic(realtime.topic())
  );

drop policy if exists "room chat send" on realtime.messages;
create policy "room chat send" on realtime.messages
  for insert to authenticated, anon
  with check (
    realtime.messages.extension in ('broadcast', 'presence')
    and public.can_access_game_room_topic(realtime.topic())
  );
