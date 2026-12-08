-- Online rooms, spectator settings, and lightweight admin activity history.
create extension if not exists pgcrypto;

create table if not exists public.game_rooms (
  id char(4) primary key check (id ~ '^[0-9]{4}$'),
  privacy text not null default 'Public' check (privacy in ('Public', 'Private')),
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'closed')),
  host_uid char(4) not null check (host_uid ~ '^[0-9]{4}$'),
  host_auth_id uuid not null,
  host_name text not null default 'Player' check (char_length(host_name) <= 40),
  host_avatar text not null default '' check (char_length(host_avatar) <= 500),
  room_name text not null default 'Anime Room' check (char_length(room_name) <= 40),
  guest_uid char(4) check (guest_uid is null or guest_uid ~ '^[0-9]{4}$'),
  guest_auth_id uuid,
  guest_name text not null default '' check (char_length(guest_name) <= 40),
  guest_avatar text not null default '' check (char_length(guest_avatar) <= 500),
  game_key text not null default 'card' check (char_length(game_key) <= 40),
  game_keys jsonb not null default '["card"]'::jsonb
    check (jsonb_typeof(game_keys) = 'array' and jsonb_array_length(game_keys) between 1 and 5),
  room_mode text not null default 'single' check (room_mode in ('single', 'series', 'tournament')),
  series_size smallint not null default 3 check (series_size in (3, 5)),
  host_ready boolean not null default false,
  guest_ready boolean not null default false,
  host_wins integer not null default 0 check (host_wins >= 0),
  guest_wins integer not null default 0 check (guest_wins >= 0),
  password_hash text,
  password_salt text,
  password_required boolean not null default false,
  approval_required boolean not null default false,
  spectators_enabled boolean not null default true,
  spectator_limit smallint not null default 10 check (spectator_limit in (0, 5, 10, 20)),
  reactions_enabled boolean not null default true,
  chat_paused boolean not null default false,
  banned_auth_ids uuid[] not null default '{}'::uuid[],
  approved_spectator_auth_ids uuid[] not null default '{}'::uuid[],
  inactivity_minutes smallint not null default 8 check (inactivity_minutes in (5, 8, 10)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((spectators_enabled and spectator_limit > 0) or (not spectators_enabled and spectator_limit = 0)),
  check ((password_hash is null) = (password_salt is null))
);

alter table public.game_rooms add column if not exists game_keys jsonb not null default '["card"]'::jsonb;
alter table public.game_rooms add column if not exists host_auth_id uuid;
alter table public.game_rooms add column if not exists guest_auth_id uuid;
alter table public.game_rooms add column if not exists room_name text not null default 'Anime Room';
alter table public.game_rooms add column if not exists host_wins integer not null default 0;
alter table public.game_rooms add column if not exists guest_wins integer not null default 0;
alter table public.game_rooms add column if not exists room_mode text not null default 'single';
alter table public.game_rooms add column if not exists series_size smallint not null default 3;
alter table public.game_rooms add column if not exists password_hash text;
alter table public.game_rooms add column if not exists password_salt text;
alter table public.game_rooms add column if not exists password_required boolean not null default false;
alter table public.game_rooms add column if not exists approval_required boolean not null default false;
alter table public.game_rooms add column if not exists spectators_enabled boolean not null default true;
alter table public.game_rooms add column if not exists spectator_limit smallint not null default 10;
alter table public.game_rooms add column if not exists reactions_enabled boolean not null default true;
alter table public.game_rooms add column if not exists chat_paused boolean not null default false;
alter table public.game_rooms add column if not exists banned_auth_ids uuid[] not null default '{}'::uuid[];
alter table public.game_rooms add column if not exists approved_spectator_auth_ids uuid[] not null default '{}'::uuid[];

do $$
declare
  v_constraint record;
begin
  for v_constraint in
    select conname
      from pg_constraint
      where conrelid = 'public.game_rooms'::regclass
        and contype = 'c'
        and pg_get_constraintdef(oid) like '%id = host_uid%'
  loop
    execute format('alter table public.game_rooms drop constraint %I', v_constraint.conname);
  end loop;
end;
$$;
alter table public.game_rooms add column if not exists inactivity_minutes smallint not null default 8;

create index if not exists game_rooms_public_recent_idx
  on public.game_rooms (privacy, status, updated_at desc);
create index if not exists game_rooms_expiry_idx
  on public.game_rooms (updated_at);
create index if not exists game_rooms_host_auth_idx on public.game_rooms (host_auth_id);
create index if not exists game_rooms_guest_auth_idx on public.game_rooms (guest_auth_id);

create table if not exists public.game_room_activity (
  id bigint generated by default as identity primary key,
  action text not null check (action in ('room_created', 'match_started', 'match_result')),
  room_id char(4) not null,
  host_uid char(4),
  host_name text,
  guest_uid char(4),
  guest_name text,
  player_uid char(4),
  player_name text,
  opponent_name text,
  game_key text,
  score integer,
  max_score integer,
  created_at timestamptz not null default now()
);

create index if not exists game_room_activity_created_idx
  on public.game_room_activity (created_at desc);
create index if not exists game_room_activity_action_idx
  on public.game_room_activity (action, created_at desc);

alter table public.game_rooms enable row level security;
alter table public.game_room_activity enable row level security;

drop policy if exists "game rooms public access" on public.game_rooms;
drop policy if exists "game rooms authenticated read" on public.game_rooms;
create policy "game rooms authenticated read" on public.game_rooms
  for select to authenticated using (true);
drop policy if exists "game rooms authenticated insert" on public.game_rooms;
create policy "game rooms authenticated insert" on public.game_rooms
  for insert to authenticated
  with check (host_auth_id = auth.uid() and guest_auth_id is null);

drop policy if exists "game room activity read" on public.game_room_activity;
create policy "game room activity read" on public.game_room_activity
  for select to authenticated using (true);

drop policy if exists "game room activity insert" on public.game_room_activity;
drop policy if exists "game room activity authenticated insert" on public.game_room_activity;

revoke all on table public.game_rooms from anon, authenticated;
revoke select (
  id, privacy, status, host_uid, host_name, host_avatar, guest_uid, guest_name,
  guest_avatar, room_name, game_key, game_keys, room_mode, series_size, host_ready, guest_ready,
  host_wins, guest_wins, password_required, approval_required, spectators_enabled, spectator_limit, reactions_enabled,
  chat_paused,
  inactivity_minutes, created_at, updated_at
) on public.game_rooms from anon, authenticated;
revoke all on table public.game_room_activity from anon, authenticated;
revoke all on sequence public.game_room_activity_id_seq from anon, authenticated;

-- Clients may read room state but never password hashes or salts.
grant select (
  id, privacy, status, host_uid, host_name, host_avatar, guest_uid, guest_name,
  guest_avatar, room_name, game_key, game_keys, room_mode, series_size, host_ready, guest_ready,
  host_wins, guest_wins, password_required, approval_required, spectators_enabled, spectator_limit, reactions_enabled,
  chat_paused,
  inactivity_minutes, created_at, updated_at
) on public.game_rooms to authenticated;
grant insert (
  id, privacy, host_uid, host_auth_id, host_name, host_avatar, game_key, game_keys,
  room_name, room_mode, series_size, password_hash, password_salt, password_required, approval_required,
  spectators_enabled, spectator_limit, reactions_enabled, inactivity_minutes
) on public.game_rooms to authenticated;
grant select (
  id, action, room_id, host_name, guest_name, player_name, opponent_name,
  game_key, score, max_score, created_at
) on public.game_room_activity to authenticated;

create or replace function public.can_access_game_room_topic(p_topic text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and exists (
    select 1
      from public.game_rooms as room
      where p_topic = 'room:' || room.id::text
        and (
          room.host_auth_id = auth.uid()
          or room.guest_auth_id = auth.uid()
          or (room.spectators_enabled and auth.uid() = any(room.approved_spectator_auth_ids))
          or (room.privacy = 'Public' and room.spectators_enabled
            and not room.password_required and not room.approval_required)
        )
        and not (auth.uid() = any(room.banned_auth_ids))
  );
$$;

revoke all on function public.can_access_game_room_topic(text) from public, anon, authenticated;
grant execute on function public.can_access_game_room_topic(text) to authenticated;

-- Disable "Allow public access" in Supabase Realtime settings for these policies to apply.
drop policy if exists "authenticated room channel receive" on realtime.messages;
create policy "authenticated room channel receive" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension in ('broadcast', 'presence')
    and public.can_access_game_room_topic(realtime.topic())
  );

drop policy if exists "authenticated room channel send" on realtime.messages;
create policy "authenticated room channel send" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension in ('broadcast', 'presence')
    and public.can_access_game_room_topic(realtime.topic())
  );

create or replace function public.claim_game_room(
  p_room_id char(4),
  p_player_uid char(4),
  p_player_name text,
  p_player_avatar text,
  p_room_password text default null
)
returns setof jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in to join a room.';
  end if;

  return query
  update public.game_rooms as room
  set guest_uid = p_player_uid,
      guest_auth_id = auth.uid(),
      guest_name = left(coalesce(p_player_name, 'Player'), 40),
      guest_avatar = left(coalesce(p_player_avatar, ''), 500),
      guest_ready = false,
      updated_at = now()
  where room.id = p_room_id
    and room.status = 'waiting'
    and room.guest_uid is null
    and room.guest_auth_id is null
    and room.host_auth_id is not null
    and room.host_auth_id <> auth.uid()
    and room.host_uid <> p_player_uid
    and not (auth.uid() = any(room.banned_auth_ids))
    and not room.password_required
    and not room.approval_required
    and (
      not room.password_required
      or (
        room.password_hash is not null
        and room.password_salt is not null
        and encode(digest(convert_to(room.password_salt || ':' || coalesce(p_room_password, ''), 'UTF8'), 'sha256'), 'hex') = room.password_hash
      )
    )
  returning jsonb_build_object(
    'id', room.id, 'privacy', room.privacy, 'status', room.status,
    'host_uid', room.host_uid, 'host_name', room.host_name, 'host_avatar', room.host_avatar,
    'room_name', room.room_name,
    'guest_uid', room.guest_uid, 'guest_name', room.guest_name, 'guest_avatar', room.guest_avatar,
    'game_key', room.game_key, 'game_keys', room.game_keys, 'room_mode', room.room_mode,
    'series_size', room.series_size, 'host_ready', room.host_ready, 'guest_ready', room.guest_ready,
    'password_required', room.password_required, 'approval_required', room.approval_required,
    'spectators_enabled', room.spectators_enabled,
    'spectator_limit', room.spectator_limit, 'reactions_enabled', room.reactions_enabled,
    'chat_paused', room.chat_paused, 'inactivity_minutes', room.inactivity_minutes,
    'created_at', room.created_at, 'updated_at', room.updated_at
  );
  if not found then
    raise exception 'Room is unavailable, full, started, or the password is incorrect.';
  end if;
end;
$$;

revoke all on function public.claim_game_room(char(4), char(4), text, text, text) from public;
revoke all on function public.claim_game_room(char(4), char(4), text, text, text) from anon, authenticated;
grant execute on function public.claim_game_room(char(4), char(4), text, text, text) to authenticated;

create table if not exists public.game_room_requests (
  id uuid primary key default gen_random_uuid(),
  room_id char(4) not null references public.game_rooms(id) on delete cascade,
  requester_auth_id uuid not null,
  requester_uid char(4) not null check (requester_uid ~ '^[0-9]{4}$'),
  requester_name text not null check (char_length(requester_name) between 1 and 40),
  requester_avatar text not null default '' check (char_length(requester_avatar) <= 500),
  requested_role text not null check (requested_role in ('gamer', 'spectator')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique (room_id, requester_auth_id)
);

alter table public.game_room_requests enable row level security;
drop policy if exists "room request participants read" on public.game_room_requests;
create policy "room request participants read" on public.game_room_requests
  for select to authenticated using (
    requester_auth_id = auth.uid()
    or exists (
      select 1 from public.game_rooms as room
      where room.id = room_id and room.host_auth_id = auth.uid()
    )
  );
revoke all on table public.game_room_requests from anon, authenticated;
grant select (id, room_id, requester_auth_id, requester_uid, requester_name, requester_avatar, requested_role, status, created_at)
  on public.game_room_requests to authenticated;

create or replace function public.request_game_room_entry(
  p_room_id char(4),
  p_player_uid char(4),
  p_player_name text,
  p_player_avatar text,
  p_role text,
  p_password text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_room public.game_rooms%rowtype;
  v_request_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in to request room access.'; end if;
  if p_role not in ('gamer', 'spectator') or p_player_uid !~ '^[0-9]{4}$' then
    raise exception 'Room request details are invalid.';
  end if;
  select * into v_room from public.game_rooms where id = p_room_id for update;
  if not found or v_room.status = 'closed' or v_room.privacy <> 'Public' then
    raise exception 'This room is unavailable.';
  end if;
  if v_room.host_auth_id = auth.uid() or v_room.host_uid = p_player_uid then
    raise exception 'You cannot join your own room.';
  end if;
  if auth.uid() = any(v_room.banned_auth_ids) then raise exception 'You are banned from this room.'; end if;
  if p_role = 'gamer' and (v_room.status <> 'waiting' or v_room.guest_auth_id is not null) then
    raise exception 'This room already has a Gamer or has started.';
  end if;
  if p_role = 'spectator' and not v_room.spectators_enabled then
    raise exception 'Spectating is disabled for this room.';
  end if;
  if v_room.password_required and (
    v_room.password_hash is null or v_room.password_salt is null or
    encode(digest(convert_to(v_room.password_salt || ':' || coalesce(p_password, ''), 'UTF8'), 'sha256'), 'hex') <> v_room.password_hash
  ) then raise exception 'The room password is incorrect.'; end if;

  insert into public.game_room_requests (
    room_id, requester_auth_id, requester_uid, requester_name, requester_avatar, requested_role, status, created_at
  ) values (
    v_room.id, auth.uid(), p_player_uid, left(p_player_name, 40), left(coalesce(p_player_avatar, ''), 500), p_role, 'pending', now()
  )
  on conflict (room_id, requester_auth_id) do update set
    requester_uid = excluded.requester_uid,
    requester_name = excluded.requester_name,
    requester_avatar = excluded.requester_avatar,
    requested_role = excluded.requested_role,
    status = 'pending',
    created_at = now()
  returning id into v_request_id;
  return v_request_id;
end;
$$;

create or replace function public.resolve_game_room_entry(p_request_id uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.game_room_requests%rowtype;
  v_room public.game_rooms%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in to manage room requests.'; end if;
  select * into v_request from public.game_room_requests where id = p_request_id for update;
  if not found then raise exception 'This room request is unavailable.'; end if;
  select * into v_room from public.game_rooms where id = v_request.room_id for update;
  if not found or v_room.host_auth_id <> auth.uid() then raise exception 'Only the host can resolve room requests.'; end if;
  if v_request.status <> 'pending' then raise exception 'This request has already been resolved.'; end if;

  if p_accept then
    if auth.uid() = any(v_room.banned_auth_ids) then raise exception 'This account is banned from the room.'; end if;
    if v_request.requested_role = 'gamer' then
      if v_room.status <> 'waiting' or v_room.guest_auth_id is not null then
        raise exception 'The Gamer position is no longer available.';
      end if;
      update public.game_rooms set
        guest_uid = v_request.requester_uid,
        guest_auth_id = v_request.requester_auth_id,
        guest_name = v_request.requester_name,
        guest_avatar = v_request.requester_avatar,
        guest_ready = false,
        updated_at = now()
      where id = v_room.id;
    else
      if not v_room.spectators_enabled then raise exception 'Spectating is disabled for this room.'; end if;
      update public.game_rooms set
        approved_spectator_auth_ids = case when v_request.requester_auth_id = any(approved_spectator_auth_ids)
          then approved_spectator_auth_ids else array_append(approved_spectator_auth_ids, v_request.requester_auth_id) end,
        updated_at = now()
      where id = v_room.id;
    end if;
    update public.game_room_requests set status = 'accepted' where id = v_request.id;
  else
    update public.game_room_requests set status = 'declined' where id = v_request.id;
  end if;
  return jsonb_build_object('id', v_request.id, 'status', case when p_accept then 'accepted' else 'declined' end);
end;
$$;

create or replace function public.moderate_game_room(
  p_room_id char(4),
  p_action text,
  p_target_auth_id uuid default null,
  p_target_uid char(4) default null,
  p_target_name text default null,
  p_target_avatar text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.game_rooms%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in to moderate a room.'; end if;
  select * into v_room from public.game_rooms where id = p_room_id for update;
  if not found or v_room.host_auth_id <> auth.uid() then raise exception 'Only the host can moderate this room.'; end if;

  if p_action = 'pause_chat' or p_action = 'resume_chat' then
    update public.game_rooms set chat_paused = (p_action = 'pause_chat'), updated_at = now() where id = p_room_id;
  elsif p_target_auth_id is null or p_target_auth_id = auth.uid() then
    raise exception 'Choose another room member.';
  elsif p_action = 'ban' then
    update public.game_rooms set
      banned_auth_ids = case when p_target_auth_id = any(banned_auth_ids)
        then banned_auth_ids else array_append(banned_auth_ids, p_target_auth_id) end,
      approved_spectator_auth_ids = array_remove(approved_spectator_auth_ids, p_target_auth_id),
      guest_uid = case when guest_auth_id = p_target_auth_id then null else guest_uid end,
      guest_auth_id = case when guest_auth_id = p_target_auth_id then null else guest_auth_id end,
      guest_name = case when guest_auth_id = p_target_auth_id then '' else guest_name end,
      guest_avatar = case when guest_auth_id = p_target_auth_id then '' else guest_avatar end,
      guest_ready = case when guest_auth_id = p_target_auth_id then false else guest_ready end,
      updated_at = now()
    where id = p_room_id;
  elsif p_action = 'move_to_spectator' then
    if not v_room.spectators_enabled then raise exception 'Spectators are disabled for this room.'; end if;
    if v_room.guest_auth_id <> p_target_auth_id then raise exception 'Only the current Gamer can be moved to Spectators.'; end if;
    update public.game_rooms set
      approved_spectator_auth_ids = case when p_target_auth_id = any(approved_spectator_auth_ids)
        then approved_spectator_auth_ids else array_append(approved_spectator_auth_ids, p_target_auth_id) end,
      guest_uid = null, guest_auth_id = null, guest_name = '', guest_avatar = '',
      guest_ready = false, updated_at = now()
    where id = p_room_id;
  elsif p_action = 'move_to_gamer' then
    if v_room.status <> 'waiting' or v_room.guest_auth_id is not null then raise exception 'The Gamer position is not available.'; end if;
    if p_target_uid !~ '^[0-9]{4}$' or p_target_name is null or char_length(p_target_name) = 0 then
      raise exception 'The selected room member has invalid profile details.';
    end if;
    if p_target_auth_id = any(v_room.banned_auth_ids) then raise exception 'This account is banned from the room.'; end if;
    update public.game_rooms set
      guest_uid = p_target_uid, guest_auth_id = p_target_auth_id,
      guest_name = left(p_target_name, 40), guest_avatar = left(coalesce(p_target_avatar, ''), 500),
      guest_ready = false, updated_at = now()
    where id = p_room_id;
  else
    raise exception 'Unknown room moderation action.';
  end if;
end;
$$;

revoke all on function public.request_game_room_entry(char(4), char(4), text, text, text, text) from public, anon, authenticated;
revoke all on function public.resolve_game_room_entry(uuid, boolean) from public, anon, authenticated;
revoke all on function public.moderate_game_room(char(4), text, uuid, char(4), text, text) from public, anon, authenticated;
grant execute on function public.request_game_room_entry(char(4), char(4), text, text, text, text) to authenticated;
grant execute on function public.resolve_game_room_entry(uuid, boolean) to authenticated;
grant execute on function public.moderate_game_room(char(4), text, uuid, char(4), text, text) to authenticated;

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
        'inactivity_minutes', 'chat_paused'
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

create or replace function public.start_game_room(p_room_id char(4))
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in to start a room.';
  end if;
  update public.game_rooms
    set status = 'playing', updated_at = now()
    where id = p_room_id
      and host_auth_id = auth.uid()
      and status = 'waiting'
      and guest_auth_id is not null
      and host_ready
      and guest_ready;
  if not found then
    raise exception 'Both players must be ready before the match can start.';
  end if;
end;
$$;

create or replace function public.leave_game_room(p_room_id char(4))
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in to leave a room.';
  end if;

  delete from public.game_rooms
    where id = p_room_id and host_auth_id = auth.uid();
  if found then
    return;
  end if;

  update public.game_rooms
    set guest_uid = null, guest_auth_id = null, guest_name = '',
        guest_avatar = '', guest_ready = false, updated_at = now()
    where id = p_room_id and guest_auth_id = auth.uid();
  if not found then
    raise exception 'You are not a player in this room.';
  end if;
end;
$$;

create or replace function public.touch_game_room(p_room_id char(4))
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in to update room activity.';
  end if;
  update public.game_rooms
    set updated_at = now()
    where id = p_room_id
      and (host_auth_id = auth.uid() or guest_auth_id = auth.uid());
  if not found then
    raise exception 'You are not a player in this room.';
  end if;
end;
$$;

create or replace function public.cleanup_game_rooms()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer;
begin
  if auth.uid() is null then
    raise exception 'Sign in to clean up rooms.';
  end if;
  delete from public.game_rooms
    where updated_at <= now() - make_interval(mins => inactivity_minutes);
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

create or replace function public.log_game_room_activity(p_entry jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.game_rooms%rowtype;
  v_action text;
  v_player_uid char(4);
  v_player_name text;
  v_opponent_name text;
begin
  if auth.uid() is null then
    raise exception 'Sign in to log room activity.';
  end if;
  v_action := p_entry->>'action';
  select * into v_room from public.game_rooms where id = (p_entry->>'room_id')::char(4);
  if not found then
    raise exception 'Room is unavailable.';
  end if;

  if v_action in ('room_created', 'match_started') and v_room.host_auth_id = auth.uid() then
    null;
  elsif v_action = 'match_result' and v_room.host_auth_id = auth.uid() then
    v_player_uid := v_room.host_uid;
    v_player_name := v_room.host_name;
    v_opponent_name := coalesce(nullif(v_room.guest_name, ''), 'Second Player');
  elsif v_action = 'match_result' and v_room.guest_auth_id = auth.uid() then
    v_player_uid := v_room.guest_uid;
    v_player_name := v_room.guest_name;
    v_opponent_name := v_room.host_name;
  else
    raise exception 'You cannot log this room activity.';
  end if;

  insert into public.game_room_activity (
    action, room_id, host_uid, host_name, guest_uid, guest_name,
    player_uid, player_name, opponent_name, game_key, score, max_score
  ) values (
    v_action, v_room.id, v_room.host_uid, v_room.host_name,
    v_room.guest_uid, v_room.guest_name, v_player_uid, v_player_name,
    v_opponent_name, left(p_entry->>'game_key', 40),
    case when p_entry ? 'score' then round((p_entry->>'score')::numeric)::integer else null end,
    case when p_entry ? 'max_score' then round((p_entry->>'max_score')::numeric)::integer else null end
  );
end;
$$;

create or replace function public.finish_game_room(p_room_id char(4), p_winner_side text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or p_winner_side is null or p_winner_side not in ('host', 'guest', 'tie') then
    raise exception 'Invalid room result';
  end if;

  update public.game_rooms
  set status = 'waiting',
      host_ready = false,
      guest_ready = false,
      host_wins = host_wins + case when p_winner_side = 'host' then 1 else 0 end,
      guest_wins = guest_wins + case when p_winner_side = 'guest' then 1 else 0 end,
      updated_at = now()
  where id = p_room_id
    and host_auth_id = auth.uid()
    and status = 'playing';

  if not found then
    raise exception 'Room is not active or caller is not the host';
  end if;
end;
$$;

revoke all on function public.update_game_room(char(4), jsonb) from public, anon, authenticated;
revoke all on function public.start_game_room(char(4)) from public, anon, authenticated;
revoke all on function public.leave_game_room(char(4)) from public, anon, authenticated;
revoke all on function public.touch_game_room(char(4)) from public, anon, authenticated;
revoke all on function public.cleanup_game_rooms() from public, anon, authenticated;
revoke all on function public.log_game_room_activity(jsonb) from public, anon, authenticated;
revoke all on function public.finish_game_room(char(4), text) from public, anon, authenticated;
grant execute on function public.update_game_room(char(4), jsonb) to authenticated;
grant execute on function public.start_game_room(char(4)) to authenticated;
grant execute on function public.leave_game_room(char(4)) to authenticated;
grant execute on function public.touch_game_room(char(4)) to authenticated;
grant execute on function public.cleanup_game_rooms() to authenticated;
grant execute on function public.log_game_room_activity(jsonb) to authenticated;
grant execute on function public.finish_game_room(char(4), text) to authenticated;
