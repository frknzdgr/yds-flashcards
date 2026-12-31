create table if not exists public.cards (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  deck text not null,
  term text not null,
  meaning_tr text not null,
  example text not null default '',
  box int not null default 0,
  review_count int not null default 0,
  last_rating text check (last_rating in ('unknown','hard','easy')),
  next_review_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  synced_at timestamptz not null default now()
);
create index if not exists cards_sync_idx on public.cards (user_id, synced_at, id);
create index if not exists cards_deck_idx on public.cards (user_id, deck);

-- Eski bir cihazdan gelen veri yenisini ezmesin; sunucu eşitleme zamanını damgalasın
create or replace function public.cards_touch() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then return old; end if;
  new.synced_at := clock_timestamp();
  return new;
end $$;
drop trigger if exists cards_touch on public.cards;
create trigger cards_touch before insert or update on public.cards
  for each row execute function public.cards_touch();

alter table public.cards enable row level security;
drop policy if exists "own select" on public.cards;
drop policy if exists "own insert" on public.cards;
drop policy if exists "own update" on public.cards;
create policy "own select" on public.cards for select to authenticated using (user_id = auth.uid());
create policy "own insert" on public.cards for insert to authenticated with check (user_id = auth.uid());
create policy "own update" on public.cards for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.cards to authenticated;
