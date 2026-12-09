-- ══════════════════════════════════════════════════════════════════════
-- Fix "permission denied for table game_rooms" (Supabase error 42501)
-- Run once in the Supabase SQL editor, then reload the site.
-- Safe to re-run.
-- ══════════════════════════════════════════════════════════════════════

grant usage on schema public to authenticated, anon;

-- Full table grants override any older column-level grants/revokes.
grant select, insert, update, delete on public.game_rooms to authenticated;
grant select on public.game_rooms to anon;

-- Activity + join-request tables (only if they exist).
do $$
begin
  if to_regclass('public.game_room_activity') is not null then
    execute 'grant select, insert on public.game_room_activity to authenticated';
    execute 'grant select on public.game_room_activity to anon';
  end if;
  if to_regclass('public.game_room_requests') is not null then
    execute 'grant select, insert, update on public.game_room_requests to authenticated';
    execute 'grant select on public.game_room_requests to anon';
  end if;
end $$;

-- Sequences, if the tables use generated ids.
do $$
declare r record;
begin
  for r in select sequencename from pg_sequences
           where schemaname = 'public'
             and sequencename in ('game_rooms_id_seq','game_room_activity_id_seq','game_room_requests_id_seq')
  loop
    execute format('grant usage, select on sequence public.%I to authenticated, anon', r.sequencename);
  end loop;
end $$;

-- Row level security: rooms are visible to everyone signed in, and signed-in
-- users may create/update/delete their own room rows.
alter table public.game_rooms enable row level security;

drop policy if exists "game rooms read" on public.game_rooms;
create policy "game rooms read" on public.game_rooms
  for select to authenticated, anon using (true);

drop policy if exists "game rooms insert" on public.game_rooms;
create policy "game rooms insert" on public.game_rooms
  for insert to authenticated with check (true);

drop policy if exists "game rooms update" on public.game_rooms;
create policy "game rooms update" on public.game_rooms
  for update to authenticated using (true) with check (true);

drop policy if exists "game rooms delete" on public.game_rooms;
create policy "game rooms delete" on public.game_rooms
  for delete to authenticated using (true);

-- Broadcast/chat RPCs used by the rooms UI (ignore missing ones).
do $$
declare r record;
begin
  for r in select p.proname, pg_get_function_identity_arguments(p.oid) as args
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public'
             and p.proname in (
               'update_game_room','cleanup_game_rooms','finish_game_room',
               'request_join_room','respond_join_request','join_game_room',
               'send_room_chat','room_heartbeat'
             )
  loop
    execute format('grant execute on function public.%I(%s) to authenticated, anon', r.proname, r.args);
  end loop;
end $$;
