-- Block acreage and chemical formulation. Not applied to the live project.
-- Run after supabase/migrations/20261208194500_spray_irrigation.sql.

alter table public.blocks add column if not exists acres numeric;
alter table public.blocks add column if not exists acres_estimated boolean not null default false;
alter table public.blocks drop constraint if exists blocks_acres_chk;
alter table public.blocks add constraint blocks_acres_chk check (acres is null or acres >= 0);

alter table public.chemicals add column if not exists formulation text not null default '';
alter table public.chemicals add column if not exists formulation_unverified boolean not null default false;

alter table public.spray_products add column if not exists formulation text not null default '';
alter table public.spray_products add column if not exists formulation_unverified boolean not null default false;

-- A task with a block_id belongs only to that block. Null stays the shared vine list.
-- tracks_rows false is a whole-block job (done, date, hours, notes). True keeps the row grid.
alter table public.tasks add column if not exists block_id uuid references public.blocks (id);
alter table public.tasks add column if not exists tracks_rows boolean not null default true;
