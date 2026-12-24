-- ══════════════════════════════════════════════════════════════════════
-- CLEAN UP OLD 4-DIGIT UIDs WHEN A PLAYER CHANGES THEIR UID
-- Run this once in the Supabase SQL editor.
--
-- The profile update now:
--   1. finds every row owned by the signed-in account (linked by
--      auth_user_id or by the legacy email/contact match),
--   2. moves the account to the new UID or updates the already-owned row,
--   3. deletes every other old/duplicate game_uids row for that account.
-- ══════════════════════════════════════════════════════════════════════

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
