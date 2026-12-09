-- Spray mixes, irrigation sets, applicator list, and chemical label columns.
-- Not applied to the live project. Run this file in the SQL editor when ready.
-- Older spray_logs and watering_logs rows stay. A new mix still stores the first
-- block on spray_logs.block_id so an older app can see it, and spray_blocks
-- holds every block in the mix.

alter table public.chemicals drop constraint if exists chemicals_name_chk;
alter table public.chemicals add constraint chemicals_name_chk
  check (char_length(btrim(name)) between 1 and 200);

alter table public.chemicals add column if not exists maker text not null default '';
alter table public.chemicals add column if not exists active_ingredient text not null default '';
alter table public.chemicals add column if not exists epa_reg text not null default '';
alter table public.chemicals add column if not exists resistance_group text not null default '';
alter table public.chemicals add column if not exists signal_word text not null default '';
alter table public.chemicals add column if not exists rei_hours numeric;
alter table public.chemicals add column if not exists phi_days numeric;
alter table public.chemicals add column if not exists rei_note text not null default '';
alter table public.chemicals add column if not exists phi_note text not null default '';
alter table public.chemicals add column if not exists grape_rate text not null default '';
alter table public.chemicals add column if not exists season_max text not null default '';
alter table public.chemicals add column if not exists omri text not null default '';
alter table public.chemicals add column if not exists ppe text not null default '';
alter table public.chemicals add column if not exists registration_status text not null default '';
alter table public.chemicals add column if not exists label_url text not null default '';
alter table public.chemicals add column if not exists label_source text not null default '';

alter table public.spray_logs add column if not exists application_type text;
alter table public.spray_logs add column if not exists started_time text not null default '';
alter table public.spray_logs add column if not exists ended_time text not null default '';
alter table public.spray_logs add column if not exists applicator_name text not null default '';
alter table public.spray_logs add column if not exists az_license text not null default '';
alter table public.spray_logs add column if not exists site_name text not null default '';
alter table public.spray_logs add column if not exists total_acres numeric;
alter table public.spray_logs add column if not exists tank_gallons numeric;
alter table public.spray_logs add column if not exists tank_count numeric;
alter table public.spray_logs add column if not exists crop text not null default '';

alter table public.spray_logs drop constraint if exists spray_application_type_chk;
alter table public.spray_logs add constraint spray_application_type_chk
  check (application_type is null or application_type in ('canopy', 'fertigation', 'herbicide'));

alter table public.watering_logs add column if not exists irrigation_type text not null default 'water';
alter table public.watering_logs drop constraint if exists watering_type_chk;
alter table public.watering_logs add constraint watering_type_chk
  check (irrigation_type in ('water', 'fertigation'));

create table if not exists public.applicators (
  id uuid primary key default gen_random_uuid(),
  vineyard_id uuid not null references public.vineyards (id) on delete cascade,
  profile_id uuid references public.profiles (id),
  name text not null,
  az_license text not null default '',
  license_expires date,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint applicators_name_chk check (char_length(btrim(name)) between 1 and 120),
  constraint applicators_name_uq unique (vineyard_id, name)
);

alter table public.spray_logs add column if not exists applicator_id uuid references public.applicators (id);

create table if not exists public.spray_blocks (
  id uuid primary key default gen_random_uuid(),
  vineyard_id uuid not null references public.vineyards (id) on delete cascade,
  spray_id uuid not null references public.spray_logs (id) on delete cascade,
  block_id uuid not null references public.blocks (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint spray_blocks_pair_uq unique (spray_id, block_id)
);

create table if not exists public.spray_products (
  id uuid primary key default gen_random_uuid(),
  vineyard_id uuid not null references public.vineyards (id) on delete cascade,
  spray_id uuid not null references public.spray_logs (id) on delete cascade,
  chemical_id uuid references public.chemicals (id),
  product_name text not null,
  active_ingredient text not null default '',
  epa_reg text not null default '',
  amount text not null default '',
  unit text not null default '',
  rate_basis text not null default '',
  total_applied text not null default '',
  rei_hours numeric,
  phi_days numeric,
  rei_note text not null default '',
  phi_note text not null default '',
  signal_word text not null default '',
  ppe text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint spray_products_name_chk check (char_length(btrim(product_name)) between 1 and 200),
  constraint spray_products_basis_chk check (rate_basis in ('', 'per_acre', 'per_100_gal', 'per_tank'))
);

create table if not exists public.water_blocks (
  id uuid primary key default gen_random_uuid(),
  vineyard_id uuid not null references public.vineyards (id) on delete cascade,
  watering_id uuid not null references public.watering_logs (id) on delete cascade,
  block_id uuid not null references public.blocks (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  client_updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint water_blocks_pair_uq unique (watering_id, block_id)
);

create index if not exists applicators_sync_idx on public.applicators (vineyard_id, updated_at);
create index if not exists spray_blocks_sync_idx on public.spray_blocks (vineyard_id, updated_at);
create index if not exists spray_products_sync_idx on public.spray_products (vineyard_id, updated_at);
create index if not exists water_blocks_sync_idx on public.water_blocks (vineyard_id, updated_at);

do $$
declare
  t text;
begin
  foreach t in array array['applicators', 'spray_blocks', 'spray_products', 'water_blocks']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop trigger if exists %I on public.%I', t || '_a_touch', t);
    execute format(
      'create trigger %I before insert or update on public.%I for each row execute function private.touch_row()',
      t || '_a_touch', t
    );
  end loop;
end $$;

drop policy if exists applicators_select on public.applicators;
create policy applicators_select on public.applicators
  for select to authenticated
  using ((select private.is_member(vineyard_id)));

drop policy if exists applicators_insert on public.applicators;
create policy applicators_insert on public.applicators
  for insert to authenticated
  with check ((select private.can_edit_catalog(vineyard_id)));

drop policy if exists applicators_update on public.applicators;
create policy applicators_update on public.applicators
  for update to authenticated
  using ((select private.can_edit_catalog(vineyard_id)))
  with check ((select private.can_edit_catalog(vineyard_id)));

do $$
declare
  t text;
begin
  foreach t in array array['spray_blocks', 'spray_products', 'water_blocks']
  loop
    execute format('drop policy if exists %I on public.%I', t || '_select', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select private.is_member(vineyard_id)))',
      t || '_select', t
    );
    execute format('drop policy if exists %I on public.%I', t || '_insert', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select private.is_member(vineyard_id)))',
      t || '_insert', t
    );
    execute format('drop policy if exists %I on public.%I', t || '_update', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select private.is_member(vineyard_id))) with check ((select private.is_member(vineyard_id)))',
      t || '_update', t
    );
  end loop;
end $$;
