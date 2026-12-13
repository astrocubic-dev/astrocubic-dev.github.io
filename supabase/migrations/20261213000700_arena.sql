begin;
create schema if not exists arena;
revoke all on schema arena from public, anon, authenticated;
create function arena.month() returns date language sql stable as $$
  select date_trunc('month',now() at time zone 'UTC')::date
$$;

-- Immutable season ledger. Previous, pre-season matches count only toward lifetime AI.
create table arena.games (
  id uuid primary key, season date not null, player uuid not null,
  country text, won boolean not null, lines int not null,
  received timestamptz not null default now(), prior_rank int, final_rank int
);
create index on arena.games(season,country);
create index on arena.games(player,season);
create view arena.standings as
with totals as (
  select season,country,count(*) games,count(*) filter(where won) wins,
    count(distinct player) players
  from arena.games where country is not null group by season,country
), rates as (
  select *,100.0*(wins+10)/(games+20) adjusted from totals
)
select season,country,players,games,wins,games-wins losses,
  round(100.0*wins/games,1) raw,round(adjusted,2) adjusted,
  case when games>=10 then row_number() over
    (partition by season,games>=10 order by adjusted desc,wins desc,country) end as position
from rates;

create function arena.record() returns trigger language plpgsql security definer set search_path='' as $$
declare
  month_id date := arena.month();
  code text := nullif(new.country,'ZZ');
  previous int;
begin
  if new.level <> 1 + new.lines/10 or new.lines > 100000
    or new.score > 1000000::bigint + new.lines::bigint*300*new.level
    or new.score < new.lines::bigint*100 or new.ai_lines > 100000 then
    raise exception 'Invalid match stats' using errcode='23514';
  end if;
  if new.mode <> 'duel' then return new; end if;
  perform pg_advisory_xact_lock(6730412);
  select position into previous from arena.standings where season=month_id and country=code;
  insert into arena.games(id,season,player,country,won,lines,prior_rank)
    values(new.id,month_id,new.player_id,code,new.outcome='win',new.lines,previous);
  update arena.games set final_rank=(select position from arena.standings
    where season=month_id and country=code) where id=new.id;
  return new;
end $$;
create trigger arena_match after insert on public.ascii_drop_matches
  for each row execute function arena.record();

create function public.arena_season() returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('season',arena.month(),'countries',coalesce(jsonb_agg(
    jsonb_build_object('country',r.country,'level',r.ai_level,'total',r.wins+r.losses,
      'rank',s.position,'wins',coalesce(s.wins,0),'losses',coalesce(s.losses,0),
      'raw',s.raw,'adjusted',s.adjusted)
    order by s.position nulls last,s.games desc nulls last,r.country),'[]'))
  from public.ascii_drop_public_results_v3() r left join arena.standings s
    on s.country=r.country and s.season=arena.month() where r.country <> 'ZZ'
$$;

create function public.arena_personal(game_id uuid default null) returns jsonb
language sql stable security definer set search_path='' as $$
  with mine as (select * from arena.games where player=auth.uid()),
  progress as (
    select m.season,count(*) filter(where won) wins,max(lines) best,
      bool_or(m.season < arena.month() and s.position<=3) hero
    from mine m left join arena.standings s using(season,country) group by m.season
  )
  select jsonb_build_object('history',coalesce((select jsonb_agg(p order by season desc) from progress p),'[]'),
    'impact',(select jsonb_build_object('before',prior_rank,'after',final_rank,'country',country,
      'season',season) from mine where id=game_id))
$$;

alter table public.ascii_drop_visits add column visitor uuid;
create function public.arena_visit(visit_id uuid,country_code text,browser_id uuid)
returns void language sql security definer set search_path='' as $$
  insert into public.ascii_drop_visits(id,country,visitor) values(visit_id,country_code,browser_id)
    on conflict(id) do nothing
$$;

create function public.arena_ops() returns jsonb language sql stable security definer set search_path='' as $$
  with visitors as (
    select visitor,count(distinct (visited_at at time zone 'UTC')::date) days
    from public.ascii_drop_visits where visitor is not null and visited_at >= (arena.month()::timestamp at time zone 'UTC')
    group by visitor
  )
  select jsonb_build_object('season',arena.month(),'visitors',count(*),
    'returning',count(*) filter(where days>1),
    'rows',coalesce((select jsonb_agg(to_jsonb(s)||jsonb_build_object('level',r.ai_level,
      'previous',p.position) order by s.position nulls last,s.games desc)
      from arena.standings s join public.ascii_drop_public_results_v3() r using(country)
      left join arena.standings p on p.country=s.country and p.season=s.season-interval '1 month'
      where s.season=arena.month()),'[]')) from visitors
$$;
revoke all on function public.arena_ops(),public.arena_personal(uuid),public.arena_visit(uuid,text,uuid),public.arena_season() from public,anon,authenticated;
grant execute on function public.arena_ops() to service_role;
grant execute on function public.arena_personal(uuid) to authenticated;
grant execute on function public.arena_visit(uuid,text,uuid),public.arena_season() to anon;
notify pgrst,'reload schema';
commit;
