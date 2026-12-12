begin;

alter table public.ascii_drop_matches
  drop constraint ascii_drop_matches_ai_level_range,
  add constraint ascii_drop_matches_ai_level_range check (
    (ai_level is null and ai_level_scale is null)
    or (mode = 'duel' and ai_level is not null
      and (ai_level_scale is null or ai_level_scale in (99, 999))
      and ai_level between 1 and coalesce(ai_level_scale, 5))
  );

create function public.ascii_drop_ai_level_v3(completed bigint)
returns smallint language sql immutable strict set search_path = '' as $$
  select case
    when completed >= 10000 then 999
    when completed < 25 then 1
    else 2 + (completed - 25) * 997 / 9975
  end::smallint;
$$;

revoke all on function public.ascii_drop_ai_level_v3(bigint) from public, anon, authenticated;

create function public.ascii_drop_public_results_v3()
returns table (country text, wins bigint, losses bigint, win_rate numeric, ai_level smallint)
language sql stable security definer set search_path = '' as $$
  select r.country, r.wins, r.losses, round(100.0 * r.wins / (r.wins + r.losses), 1),
    case when r.country = 'ZZ' then 1::smallint else public.ascii_drop_ai_level_v3(r.wins + r.losses) end
  from public.ascii_drop_country_results as r
  order by (r.wins + r.losses) desc, r.country;
$$;

revoke all on function public.ascii_drop_public_results_v3() from public;
grant execute on function public.ascii_drop_public_results_v3() to anon, service_role;

notify pgrst, 'reload schema';

commit;
