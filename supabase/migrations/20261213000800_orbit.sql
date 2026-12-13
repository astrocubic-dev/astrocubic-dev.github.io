begin;
create table public.orbit_best (
 day date, player uuid references auth.users on delete cascade, country text,
 points int not null, trace jsonb not null, saved timestamptz default now(),
 primary key(day,player)
);
create index orbit_player on public.orbit_best(player,day desc);
alter table public.orbit_best enable row level security;
revoke all on public.orbit_best from anon, authenticated, public;
create function public.orbit_daily(d date,p uuid,c text,s int,t jsonb)
returns jsonb language plpgsql set search_path=public as $$
begin
 if s is not null then
 insert into orbit_best(day,player,country,points,trace) values(d,p,c,s,t)
 on conflict(day,player) do update set points=s,trace=t,saved=now()
 where orbit_best.points<s;
 end if;
 return (
 with ranked as (
 select *,row_number() over(order by points desc,saved,player) pos from orbit_best where day=d
 ), me as (select * from ranked where player=p),
 stats as (select count(*) total,avg(points) av from ranked),
 nations as (
 select country,count(*) games,round((sum(points)+10*max(av))/(count(*)+10)) rating
 from ranked cross join stats where country<>'XX' group by country
 ), countries as (select *,row_number() over(order by rating desc,country) pos from nations),
 days as (select day,row_number() over(order by day desc)::int n from orbit_best where player=p and day<=d),
 previous as (select day, row_number() over(partition by day order by points desc,saved,player) pos, player from orbit_best where day<=d)
 select jsonb_build_object(
 'day',d,'total',total,'rank',(select pos from me),'best',(select points from me),
 'gap',(select points-(select points from me)+1 from ranked where pos=(select pos-1 from me)),
 'record',(select min(pos) from previous where player=p),
 'streak',(select count(*) from days where day=(select max(day) from days)-n+1 and (select max(day) from days)>=d-1),
 'rival',(select jsonb_build_object('rank',pos,'name',country||' / '||upper(left(md5(player::text||d::text),5)),'trace',trace,'self',player=p)
 from ranked where pos=coalesce((select greatest(1,pos-1) from me),(total+1)/2)),
 'countries',(select jsonb_agg(to_jsonb(a) order by pos) from countries a where pos<=5 or country=c)
 ) from stats);
end $$;
revoke all on function public.orbit_daily from public,anon,authenticated;
grant execute on function public.orbit_daily to service_role;
commit;
