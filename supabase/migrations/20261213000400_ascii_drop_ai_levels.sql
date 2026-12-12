begin;

alter table public.ascii_drop_matches add column ai_level smallint
  check (ai_level is null or (mode = 'duel' and ai_level between 1 and 5));

create function public.ascii_drop_ai_level(completed bigint)
returns smallint language sql immutable strict set search_path = '' as $$
  select case
    when completed >= 1000 then 5
    when completed >= 300 then 4
    when completed >= 100 then 3
    when completed >= 25 then 2
    else 1
  end::smallint;
$$;

revoke all on function public.ascii_drop_ai_level(bigint) from public, anon, authenticated;

drop function public.ascii_drop_public_results();
create function public.ascii_drop_public_results()
returns table (country text, wins bigint, losses bigint, win_rate numeric, ai_level smallint)
language sql stable security definer set search_path = '' as $$
  select r.country, r.wins, r.losses, round(100.0 * r.wins / (r.wins + r.losses), 1),
    case when r.country = 'ZZ' then 1::smallint else public.ascii_drop_ai_level(r.wins + r.losses) end
  from public.ascii_drop_country_results as r
  order by (r.wins + r.losses) desc, r.country;
$$;

revoke all on function public.ascii_drop_public_results() from public;
grant execute on function public.ascii_drop_public_results() to anon, service_role;

notify pgrst, 'reload schema';

commit;
