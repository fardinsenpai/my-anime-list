-- Password & Security storage for Admin Panel PINs.
-- Only the service-role Edge Function can read/write this table.
create table if not exists public.site_security (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.site_security enable row level security;

insert into public.site_security (key, value) values
  ('admin_pin', '114477'),
  ('hot_takes_pin', '112233'),
  ('game_pin', '112233'),
  ('login_pin', '112233')
on conflict (key) do nothing;

-- the test-login PIN was 112233; fix an old untouched default row
update public.site_security set value = '112233', updated_at = now()
  where key = 'login_pin' and value = '114477';
