-- Not applied. Per-row pruning style, and saved spray mixes.
-- Run after supabase/migrations/20261209010000_roster_and_pay_read.sql.

create table if not exists public.row_pruning (
  id uuid primary key default gen_random_uuid(),
  vineyard_id uuid not null references public.vineyards (id) on delete cascade,
  block_id uuid not null references public.blocks (id) on delete cascade,
  row_number integer not null,
  style text not null default 'spur',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint row_pruning_style_chk check (style in ('long', 'spur')),
  constraint row_pruning_row_chk check (row_number between 1 and 500),
  constraint row_pruning_natural_uq unique (vineyard_id, block_id, row_number)
);

create table if not exists public.spray_templates (
  id uuid primary key default gen_random_uuid(),
  vineyard_id uuid not null references public.vineyards (id) on delete cascade,
  name text not null,
  application_type text not null default 'canopy',
  spray_gpa numeric,
  tank_gallons numeric,
  crop text not null default 'Wine grapes',
  products_json text not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint spray_templates_name_chk check (char_length(btrim(name)) between 1 and 120),
  constraint spray_templates_type_chk check (application_type in ('canopy', 'fertigation', 'herbicide'))
);

alter table public.spray_logs add column if not exists spray_gpa numeric;
alter table public.spray_products add column if not exists rate_note text not null default '';
alter table public.spray_products add column if not exists rate_off_label boolean not null default false;
alter table public.spray_products add column if not exists resistance_group text not null default '';

alter table public.row_pruning enable row level security;
alter table public.row_pruning force row level security;
revoke all on public.row_pruning from anon, public;
grant select, insert, update, delete on public.row_pruning to authenticated;

alter table public.spray_templates enable row level security;
alter table public.spray_templates force row level security;
revoke all on public.spray_templates from anon, public;
grant select, insert, update, delete on public.spray_templates to authenticated;

drop policy if exists row_pruning_select on public.row_pruning;
create policy row_pruning_select on public.row_pruning
  for select to authenticated using ((select private.is_member(vineyard_id)));
drop policy if exists row_pruning_insert on public.row_pruning;
create policy row_pruning_insert on public.row_pruning
  for insert to authenticated with check ((select private.is_member(vineyard_id)));
drop policy if exists row_pruning_update on public.row_pruning;
create policy row_pruning_update on public.row_pruning
  for update to authenticated
  using ((select private.can_edit_catalog(vineyard_id)))
  with check ((select private.can_edit_catalog(vineyard_id)));

drop policy if exists spray_templates_select on public.spray_templates;
create policy spray_templates_select on public.spray_templates
  for select to authenticated using ((select private.is_member(vineyard_id)));
drop policy if exists spray_templates_insert on public.spray_templates;
create policy spray_templates_insert on public.spray_templates
  for insert to authenticated with check ((select private.is_member(vineyard_id)));
drop policy if exists spray_templates_update on public.spray_templates;
create policy spray_templates_update on public.spray_templates
  for update to authenticated
  using ((select private.is_member(vineyard_id)))
  with check ((select private.is_member(vineyard_id)));

drop trigger if exists row_pruning_a_touch on public.row_pruning;
create trigger row_pruning_a_touch before insert or update on public.row_pruning
  for each row execute function private.touch_row();
drop trigger if exists spray_templates_a_touch on public.spray_templates;
create trigger spray_templates_a_touch before insert or update on public.spray_templates
  for each row execute function private.touch_row();
