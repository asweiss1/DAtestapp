-- NOT APPLIED. Ranch-wide block with its own task list.
-- Run after supabase/migrations/20261208230000_block_acres.sql.
-- Acreage stays blank. The two starter tasks are not on the vine blocks.

insert into public.blocks (vineyard_id, name, variety, row_count, plant_count, acres, acres_estimated, sort_order)
select v.id, 'General Vineyard Tasks', '', 40, null, null, false, 16
from public.vineyards v
where v.name = 'DA Ranch'
on conflict (vineyard_id, name) do nothing;

insert into public.tasks (vineyard_id, block_id, slug, label, sort_order)
select v.id, b.id, x.slug, x.label, x.sort_order
from public.vineyards v
join public.blocks b on b.vineyard_id = v.id and b.name = 'General Vineyard Tasks'
join (
  values
    ('fence-work-repair', 'Fence work / repair', 11),
    ('tree-and-vegetation-removal', 'Tree and vegetation removal', 12)
) as x(slug, label, sort_order) on true
where v.name = 'DA Ranch'
on conflict (vineyard_id, slug) do nothing;
