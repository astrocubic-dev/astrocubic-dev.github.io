alter table public.ascii_drop_matches add column country text
  check (country is null or (mode = 'duel' and country ~ '^[A-Z]{2}$'));

create view public.ascii_drop_country_results as
select coalesce(country, 'ZZ') as country,
       count(*) filter (where outcome = 'win') as wins,
       count(*) filter (where outcome = 'loss') as losses
from public.ascii_drop_matches
where mode = 'duel'
group by coalesce(country, 'ZZ');

revoke all on public.ascii_drop_country_results from public, anon, authenticated;
grant select on public.ascii_drop_country_results to service_role;
