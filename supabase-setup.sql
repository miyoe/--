-- Supabase 대시보드 → SQL Editor에 전체를 붙여넣고 한 번 실행하세요.

-- 세이브: 1인당 한 줄
create table public.saves (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null check (pg_column_size(data) < 200000),
  rev integer not null default 1
);
alter table public.saves enable row level security;
create policy "내 세이브 읽기" on public.saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "내 세이브 만들기" on public.saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "내 세이브 고치기" on public.saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update on public.saves to authenticated;

-- 랭킹: 1인당 전장마다 최고 기록 하나
create table public.ranks (
  user_id uuid not null references auth.users on delete cascade,
  map text not null check (char_length(map) <= 40),
  name text not null check (char_length(name) <= 10),
  wave integer not null check (wave between 1 and 999),
  date text not null check (char_length(date) <= 14),
  primary key (user_id, map)
);
alter table public.ranks enable row level security;
create policy "랭킹 보기" on public.ranks for select to authenticated using (true);
create policy "내 기록 올리기" on public.ranks for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "내 기록 고치기" on public.ranks for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update on public.ranks to authenticated;

-- 더 낮은 기록으로는 덮어쓰지 않음
create function public.keep_best() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.wave < old.wave then return old; end if;
  return new;
end $$;
create trigger ranks_keep_best before update on public.ranks for each row execute function public.keep_best();
