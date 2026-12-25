alter table public.orders add column if not exists discount numeric not null default 0;
