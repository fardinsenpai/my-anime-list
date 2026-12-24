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
  auth_user_id uuid,
  created_at timestamptz not null default now()
);

alter table public.game_uids add column if not exists auth_user_id uuid;
create unique index if not exists game_uids_auth_user_id_idx
  on public.game_uids (auth_user_id) where auth_user_id is not null;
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
  with check (
    auth_user_id is null or auth_user_id = auth.uid()
  );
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

revoke all on function public.update_game_uid_profile(char(4), text, text) from public, anon, authenticated;
grant execute on function public.update_game_uid_profile(char(4), text, text) to authenticated;

comment on table public.game_uids is
  'Unique 4-digit player IDs for pass-and-play / play-with-friends matches.';
