alter table public.menu_items add column if not exists featured boolean not null default false;
alter table public.menu_items add column if not exists featured_side text not null default 'left';
