begin;

alter table public.ascii_drop_matches
  drop constraint ascii_drop_matches_check1,
  add column ai_level_scale smallint,
  add constraint ascii_drop_matches_ai_level_range check (
    (ai_level is null and ai_level_scale is null)
    or (mode = 'duel' and ai_level is not null
      and (ai_level_scale is null or ai_level_scale = 99)
      and ai_level between 1 and coalesce(ai_level_scale, 5))
  );

create function public.ascii_drop_ai_level_v2(completed bigint)
returns smallint language sql immutable strict set search_path = '' as $$
  select case
    when completed >= 1000 then 99
    when completed < 25 then 1
    else 2 + (completed - 25) * 97 / 975
  end::smallint;
$$;

revoke all on function public.ascii_drop_ai_level_v2(bigint) from public, anon, authenticated;

create function public.ascii_drop_public_results_v2()
returns table (country text, wins bigint, losses bigint, win_rate numeric, ai_level smallint)
language sql stable security definer set search_path = '' as $$
  select r.country, r.wins, r.losses, round(100.0 * r.wins / (r.wins + r.losses), 1),
    case when r.country = 'ZZ' then 1::smallint else public.ascii_drop_ai_level_v2(r.wins + r.losses) end
  from public.ascii_drop_country_results as r
  order by (r.wins + r.losses) desc, r.country;
$$;

revoke all on function public.ascii_drop_public_results_v2() from public;
grant execute on function public.ascii_drop_public_results_v2() to anon, service_role;

notify pgrst, 'reload schema';

commit;
