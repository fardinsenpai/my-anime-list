-- Tournament modes (Best of 3 / 5 / 7 / 9), host-ordered picks and
-- lobby player count. Run this once in the Supabase SQL editor.
--
-- The client keeps working even before this migration is applied: it mirrors
-- the host's plan in localStorage + Realtime Broadcast. Applying this file
-- makes the new values persist in the database and survive a full refresh.

alter table public.game_rooms
  add column if not exists player_count smallint not null default 2;
alter table public.game_rooms
  add column if not exists tournament_auto boolean not null default true;

do $$
declare
  v_constraint record;
begin
  -- allow 1..9 games in a tournament order
  for v_constraint in
    select conname
      from pg_constraint
      where conrelid = 'public.game_rooms'::regclass
        and contype = 'c'
        and pg_get_constraintdef(oid) like '%jsonb_array_length(game_keys)%'
  loop
    execute format('alter table public.game_rooms drop constraint %I', v_constraint.conname);
  end loop;

  -- allow series/tournament lengths 3, 5, 7 and 9
  for v_constraint in
    select conname
      from pg_constraint
      where conrelid = 'public.game_rooms'::regclass
        and contype = 'c'
        and pg_get_constraintdef(oid) like '%series_size%'
  loop
    execute format('alter table public.game_rooms drop constraint %I', v_constraint.conname);
  end loop;

  -- player count must stay within 2..8
  for v_constraint in
    select conname
      from pg_constraint
      where conrelid = 'public.game_rooms'::regclass
        and contype = 'c'
        and pg_get_constraintdef(oid) like '%player_count%'
  loop
    execute format('alter table public.game_rooms drop constraint %I', v_constraint.conname);
  end loop;
end;
$$;

alter table public.game_rooms
  add constraint game_rooms_game_keys_len_check
  check (jsonb_typeof(game_keys) = 'array' and jsonb_array_length(game_keys) between 1 and 9);
alter table public.game_rooms
  add constraint game_rooms_series_size_check
  check (series_size in (3, 5, 7, 9));
alter table public.game_rooms
  add constraint game_rooms_player_count_check
  check (player_count between 2 and 8);

create or replace function public.update_game_room(p_room_id char(4), p_patch jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_host boolean;
  v_guest boolean;
begin
  if auth.uid() is null then
    raise exception 'Sign in to update a room.';
  end if;
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' or p_patch = '{}'::jsonb then
    raise exception 'Room update is empty or invalid.';
  end if;

  select room.host_auth_id = auth.uid(), room.guest_auth_id = auth.uid()
    into v_host, v_guest
    from public.game_rooms as room
    where room.id = p_room_id;
  if not found then
    raise exception 'Room is unavailable.';
  end if;

  if v_host then
    if exists (
      select 1 from jsonb_object_keys(p_patch) as item(key)
      where item.key <> all (array[
        'privacy', 'room_name', 'game_key', 'game_keys', 'room_mode', 'series_size',
        'host_ready', 'password_hash', 'password_salt', 'password_required',
        'approval_required', 'spectators_enabled', 'spectator_limit', 'reactions_enabled',
        'inactivity_minutes', 'chat_paused', 'player_count', 'tournament_auto'
      ])
    ) then
      raise exception 'This room update contains fields the host cannot change.';
    end if;

    update public.game_rooms as room set
      privacy = case when p_patch ? 'privacy' then p_patch->>'privacy' else room.privacy end,
      room_name = case when p_patch ? 'room_name' then left(p_patch->>'room_name', 40) else room.room_name end,
      game_key = case when p_patch ? 'game_key' then p_patch->>'game_key' else room.game_key end,
      game_keys = case when p_patch ? 'game_keys' then p_patch->'game_keys' else room.game_keys end,
      room_mode = case when p_patch ? 'room_mode' then p_patch->>'room_mode' else room.room_mode end,
      series_size = case when p_patch ? 'series_size' then (p_patch->>'series_size')::smallint else room.series_size end,
      host_ready = case when p_patch ? 'host_ready' then (p_patch->>'host_ready')::boolean else room.host_ready end,
      password_hash = case when p_patch ? 'password_hash' then p_patch->>'password_hash' else room.password_hash end,
      password_salt = case when p_patch ? 'password_salt' then p_patch->>'password_salt' else room.password_salt end,
      password_required = case when p_patch ? 'password_required' then (p_patch->>'password_required')::boolean else room.password_required end,
      approval_required = case when p_patch ? 'approval_required' then (p_patch->>'approval_required')::boolean else room.approval_required end,
      spectators_enabled = case when p_patch ? 'spectators_enabled' then (p_patch->>'spectators_enabled')::boolean else room.spectators_enabled end,
      spectator_limit = case when p_patch ? 'spectator_limit' then (p_patch->>'spectator_limit')::smallint else room.spectator_limit end,
      reactions_enabled = case when p_patch ? 'reactions_enabled' then (p_patch->>'reactions_enabled')::boolean else room.reactions_enabled end,
      chat_paused = case when p_patch ? 'chat_paused' then (p_patch->>'chat_paused')::boolean else room.chat_paused end,
      inactivity_minutes = case when p_patch ? 'inactivity_minutes' then (p_patch->>'inactivity_minutes')::smallint else room.inactivity_minutes end,
      player_count = case when p_patch ? 'player_count' then greatest(2, least(8, (p_patch->>'player_count')::smallint)) else room.player_count end,
      tournament_auto = case when p_patch ? 'tournament_auto' then (p_patch->>'tournament_auto')::boolean else room.tournament_auto end,
      updated_at = now()
    where room.id = p_room_id;
  elsif v_guest then
    if p_patch - 'guest_ready' <> '{}'::jsonb or not (p_patch ? 'guest_ready') then
      raise exception 'A guest may only change their own ready status.';
    end if;
    update public.game_rooms as room
      set guest_ready = (p_patch->>'guest_ready')::boolean,
          updated_at = now()
      where room.id = p_room_id;
  else
    raise exception 'You are not a player in this room.';
  end if;
end;
$$;

revoke all on function public.update_game_room(char(4), jsonb) from public, anon, authenticated;
grant execute on function public.update_game_room(char(4), jsonb) to authenticated;
