-- Incremental migration for player profiles, room creation, entry requests,
-- and lobby moderation. Safe to run after the existing room and UID scripts.
alter table public.game_rooms add column if not exists room_name text not null default 'Anime Room';
alter table public.game_rooms add column if not exists approval_required boolean not null default false;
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

grant select (room_name, approval_required, chat_paused) on public.game_rooms to authenticated;
grant insert (room_name, approval_required) on public.game_rooms to authenticated;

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

create or replace function public.can_access_game_room_topic(p_topic text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and exists (
    select 1 from public.game_rooms as room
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
  if auth.uid() is null then raise exception 'Sign in to join a room.'; end if;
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
    'spectators_enabled', room.spectators_enabled, 'spectator_limit', room.spectator_limit,
    'reactions_enabled', room.reactions_enabled, 'chat_paused', room.chat_paused,
    'inactivity_minutes', room.inactivity_minutes, 'created_at', room.created_at, 'updated_at', room.updated_at
  );
  if not found then raise exception 'Room is unavailable, full, started, banned, or the password is incorrect.'; end if;
end;
$$;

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
  if auth.uid() is null then raise exception 'Sign in to update a room.'; end if;
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' or p_patch = '{}'::jsonb then
    raise exception 'Room update is empty or invalid.';
  end if;
  select room.host_auth_id = auth.uid(), room.guest_auth_id = auth.uid()
    into v_host, v_guest from public.game_rooms as room where room.id = p_room_id;
  if not found then raise exception 'Room is unavailable.'; end if;
  if v_host then
    if exists (
      select 1 from jsonb_object_keys(p_patch) as item(key)
      where item.key <> all (array[
        'privacy', 'room_name', 'game_key', 'game_keys', 'room_mode', 'series_size',
        'host_ready', 'password_hash', 'password_salt', 'password_required', 'approval_required',
        'spectators_enabled', 'spectator_limit', 'reactions_enabled', 'inactivity_minutes', 'chat_paused'
      ])
    ) then raise exception 'This room update contains fields the host cannot change.'; end if;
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
      inactivity_minutes = case when p_patch ? 'inactivity_minutes' then (p_patch->>'inactivity_minutes')::smallint else room.inactivity_minutes end,
      chat_paused = case when p_patch ? 'chat_paused' then (p_patch->>'chat_paused')::boolean else room.chat_paused end,
      updated_at = now()
    where room.id = p_room_id;
  elsif v_guest then
    if p_patch - 'guest_ready' <> '{}'::jsonb or not (p_patch ? 'guest_ready') then
      raise exception 'A guest may only change their own ready status.';
    end if;
    update public.game_rooms set guest_ready = (p_patch->>'guest_ready')::boolean, updated_at = now()
      where id = p_room_id;
  else raise exception 'You are not a player in this room.';
  end if;
end;
$$;

create or replace function public.request_game_room_entry(
  p_room_id char(4), p_player_uid char(4), p_player_name text, p_player_avatar text,
  p_role text, p_password text default null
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
    v_room.id, auth.uid(), p_player_uid, left(coalesce(p_player_name, 'Player'), 40),
    left(coalesce(p_player_avatar, ''), 500), p_role, 'pending', now()
  )
  on conflict (room_id, requester_auth_id) do update set
    requester_uid = excluded.requester_uid, requester_name = excluded.requester_name,
    requester_avatar = excluded.requester_avatar, requested_role = excluded.requested_role,
    status = 'pending', created_at = now()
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
    if v_request.requester_auth_id = any(v_room.banned_auth_ids) then raise exception 'This account is banned from the room.'; end if;
    if v_request.requested_role = 'gamer' then
      if v_room.status <> 'waiting' or v_room.guest_auth_id is not null then raise exception 'The Gamer position is no longer available.'; end if;
      update public.game_rooms set
        guest_uid = v_request.requester_uid, guest_auth_id = v_request.requester_auth_id,
        guest_name = v_request.requester_name, guest_avatar = v_request.requester_avatar,
        guest_ready = false, updated_at = now()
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
  else update public.game_room_requests set status = 'declined' where id = v_request.id;
  end if;
  return jsonb_build_object('id', v_request.id, 'status', case when p_accept then 'accepted' else 'declined' end);
end;
$$;

create or replace function public.moderate_game_room(
  p_room_id char(4), p_action text, p_target_auth_id uuid default null,
  p_target_uid char(4) default null, p_target_name text default null, p_target_avatar text default ''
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
  if p_action in ('pause_chat', 'resume_chat') then
    update public.game_rooms set chat_paused = (p_action = 'pause_chat'), updated_at = now() where id = p_room_id;
  elsif p_target_auth_id is null or p_target_auth_id = auth.uid() then raise exception 'Choose another room member.';
  elsif p_action = 'ban' then
    update public.game_rooms set
      banned_auth_ids = case when p_target_auth_id = any(banned_auth_ids) then banned_auth_ids else array_append(banned_auth_ids, p_target_auth_id) end,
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
      guest_uid = null, guest_auth_id = null, guest_name = '',
      guest_avatar = '', guest_ready = false, updated_at = now() where id = p_room_id;
  elsif p_action = 'move_to_gamer' then
    if v_room.status <> 'waiting' or v_room.guest_auth_id is not null then raise exception 'The Gamer position is not available.'; end if;
    if p_target_uid is null or p_target_uid !~ '^[0-9]{4}$' or p_target_name is null or char_length(p_target_name) = 0 then
      raise exception 'The selected room member has invalid profile details.';
    end if;
    if p_target_auth_id = any(v_room.banned_auth_ids) then raise exception 'This account is banned from the room.'; end if;
    update public.game_rooms set guest_uid = p_target_uid, guest_auth_id = p_target_auth_id,
      guest_name = left(p_target_name, 40), guest_avatar = left(coalesce(p_target_avatar, ''), 500),
      guest_ready = false, updated_at = now() where id = p_room_id;
  else raise exception 'Unknown room moderation action.';
  end if;
end;
$$;

alter table public.game_uids add column if not exists auth_user_id uuid;
create unique index if not exists game_uids_auth_user_id_idx
  on public.game_uids (auth_user_id) where auth_user_id is not null;
drop policy if exists "game_uids public insert" on public.game_uids;
create policy "game_uids public insert" on public.game_uids
  for insert with check (auth_user_id is null or auth_user_id = auth.uid());
grant insert (uid, name, avatar, contact, pin, created_at, auth_user_id)
  on public.game_uids to anon, authenticated;

create or replace function public.update_game_uid_profile(p_uid char(4), p_name text, p_avatar text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_name text;
  v_old_uid char(4);
  v_target_uid char(4);
begin
  if auth.uid() is null then raise exception 'Sign in to update your player profile.'; end if;
  if p_uid !~ '^[0-9]{4}$' or char_length(trim(coalesce(p_name, ''))) = 0 then
    raise exception 'Enter a player name and a 4-digit UID.';
  end if;
  v_email := lower(coalesce(auth.jwt()->>'email', ''));
  v_name := left(trim(p_name), 40);

  -- Lock every row that belongs to this account, including legacy rows linked by email.
  perform 1
    from public.game_uids
    where auth_user_id = auth.uid()
       or (auth_user_id is null and v_email <> '' and lower(contact) = v_email)
    for update;

  -- Target UID must be free or already owned by this account.
  if exists (
    select 1 from public.game_uids
    where uid = p_uid
      and not (
        auth_user_id = auth.uid()
        or (auth_user_id is null and v_email <> '' and lower(contact) = v_email)
      )
  ) then
    raise exception 'That UID is already in use.';
  end if;

  select uid into v_target_uid
    from public.game_uids
    where uid = p_uid
      and (
        auth_user_id = auth.uid()
        or (auth_user_id is null and v_email <> '' and lower(contact) = v_email)
      )
    limit 1;

  if v_target_uid is not null then
    -- The new UID already exists on this account: delete older duplicates first.
    delete from public.game_uids
      where uid <> p_uid
        and (
          auth_user_id = auth.uid()
          or (auth_user_id is null and v_email <> '' and lower(contact) = v_email)
        );
    update public.game_uids
      set name = v_name,
          avatar = left(coalesce(p_avatar, ''), 500),
          contact = v_email,
          pin = p_uid,
          auth_user_id = auth.uid()
      where uid = p_uid;
  else
    select uid into v_old_uid
      from public.game_uids
      where auth_user_id = auth.uid()
         or (auth_user_id is null and v_email <> '' and lower(contact) = v_email)
      order by (auth_user_id = auth.uid()) desc
      limit 1;

    if v_old_uid is null then
      insert into public.game_uids (uid, name, avatar, contact, pin, auth_user_id)
      values (p_uid, v_name, left(coalesce(p_avatar, ''), 500), v_email, p_uid, auth.uid());
    else
      -- Move the account's row to the new UID, then remove any stale duplicates.
      update public.game_uids
        set uid = p_uid,
            name = v_name,
            avatar = left(coalesce(p_avatar, ''), 500),
            contact = v_email,
            pin = p_uid,
            auth_user_id = auth.uid()
        where uid = v_old_uid;
      delete from public.game_uids
        where uid <> p_uid
          and (
            auth_user_id = auth.uid()
            or (auth_user_id is null and v_email <> '' and lower(contact) = v_email)
          );
    end if;
  end if;

  return jsonb_build_object('uid', p_uid, 'name', v_name, 'avatar', left(coalesce(p_avatar, ''), 500));
end;
$$;

revoke all on function public.request_game_room_entry(char(4), char(4), text, text, text, text) from public, anon, authenticated;
revoke all on function public.resolve_game_room_entry(uuid, boolean) from public, anon, authenticated;
revoke all on function public.moderate_game_room(char(4), text, uuid, char(4), text, text) from public, anon, authenticated;
revoke all on function public.update_game_uid_profile(char(4), text, text) from public, anon, authenticated;
grant execute on function public.request_game_room_entry(char(4), char(4), text, text, text, text) to authenticated;
grant execute on function public.resolve_game_room_entry(uuid, boolean) to authenticated;
grant execute on function public.moderate_game_room(char(4), text, uuid, char(4), text, text) to authenticated;
grant execute on function public.update_game_uid_profile(char(4), text, text) to authenticated;

revoke all on function public.claim_game_room(char(4), char(4), text, text, text) from public, anon, authenticated;
grant execute on function public.claim_game_room(char(4), char(4), text, text, text) to authenticated;
revoke all on function public.update_game_room(char(4), jsonb) from public, anon, authenticated;
grant execute on function public.update_game_room(char(4), jsonb) to authenticated;
