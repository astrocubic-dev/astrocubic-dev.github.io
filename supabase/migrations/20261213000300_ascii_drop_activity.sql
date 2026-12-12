create table public.ascii_drop_visits (
  id uuid primary key,
  visited_at timestamptz not null default now(),
  country text check (country ~ '^[A-Z]{2}$')
);

create index ascii_drop_visits_time_idx on public.ascii_drop_visits (visited_at desc);
create index ascii_drop_matches_time_idx on public.ascii_drop_matches (finished_at desc);
alter table public.ascii_drop_visits enable row level security;
revoke all on public.ascii_drop_visits from public, anon, authenticated;
grant select on public.ascii_drop_visits to service_role;

create function public.ascii_drop_log_visit(visit_id uuid, country_code text)
returns void language sql security definer set search_path = '' as $$
  insert into public.ascii_drop_visits (id, country)
  values (visit_id, country_code)
  on conflict (id) do nothing;
$$;

create function public.ascii_drop_public_results()
returns table (country text, wins bigint, losses bigint, win_rate numeric)
language sql stable security definer set search_path = '' as $$
  select r.country, r.wins, r.losses, round(100.0 * r.wins / (r.wins + r.losses), 1)
  from public.ascii_drop_country_results as r
  order by (r.wins + r.losses) desc, r.country;
$$;

revoke all on function public.ascii_drop_log_visit(uuid, text) from public;
revoke all on function public.ascii_drop_public_results() from public;
grant execute on function public.ascii_drop_log_visit(uuid, text) to anon;
grant execute on function public.ascii_drop_public_results() to anon, service_role;
