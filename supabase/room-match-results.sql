-- Run once to enable persistent room wins and safe rematches.
alter table public.game_rooms
  add column if not exists host_wins integer not null default 0,
  add column if not exists guest_wins integer not null default 0;

revoke select (host_wins, guest_wins) on public.game_rooms from anon, authenticated;
grant select (host_wins, guest_wins) on public.game_rooms to authenticated;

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

revoke all on function public.finish_game_room(char, text) from public, anon;
grant execute on function public.finish_game_room(char, text) to authenticated;
