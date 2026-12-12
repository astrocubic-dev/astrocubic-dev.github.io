create table public.ascii_drop_matches (
  id uuid primary key,
  player_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  mode text not null,
  score integer not null check (score >= 0),
  lines integer not null check (lines >= 0),
  level integer not null check (level >= 1),
  finished_at timestamptz not null,
  outcome text,
  ai_lines integer,
  constraint match_result check (
    (mode = 'solo' and outcome is null and ai_lines is null)
    or (mode = 'duel' and outcome is not null and outcome in ('win', 'loss')
      and ai_lines is not null and ai_lines >= 0)
  )
);

create index ascii_drop_matches_player_idx on public.ascii_drop_matches (player_id);
alter table public.ascii_drop_matches enable row level security;
revoke all on public.ascii_drop_matches from anon, authenticated;
grant select, insert on public.ascii_drop_matches to authenticated;

create policy "Players read their matches" on public.ascii_drop_matches
  for select to authenticated using ((select auth.uid()) = player_id);
create policy "Players insert their matches" on public.ascii_drop_matches
  for insert to authenticated with check ((select auth.uid()) = player_id);
