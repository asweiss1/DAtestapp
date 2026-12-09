-- NOT APPLIED. New DA block, separate from HM Petit Sirah.
-- It is being replanted; the name will change later. Acreage is blank.
-- Run after supabase/migrations/20261208230000_block_acres.sql.
-- Row count 40 matches the other blocks until someone changes it.

insert into public.blocks (vineyard_id, name, variety, row_count, plant_count, acres, acres_estimated, sort_order)
select v.id, 'DA Petite Sirah', 'Petite Sirah', 40, null, null, false, 10
from public.vineyards v
where v.name = 'DA Ranch'
on conflict (vineyard_id, name) do nothing;

update public.blocks b
set sort_order = b.sort_order + 1
from public.vineyards v
where v.name = 'DA Ranch'
  and b.vineyard_id = v.id
  and b.name like 'HM %'
  and b.sort_order < 15
  and exists (
    select 1 from public.blocks d
    where d.vineyard_id = v.id and d.name = 'DA Petite Sirah' and d.sort_order = 10
  )
  and not exists (
    select 1 from public.blocks h
    where h.vineyard_id = v.id and h.name = 'HM Grenach' and h.sort_order = 15
  );
