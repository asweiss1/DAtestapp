-- NOT APPLIED. Four shared vine tasks. Not on General Vineyard Tasks.
-- Run after supabase/migrations/20261208230000_block_acres.sql.
-- Irrigation repair and Fence work are the whole block. Planting and compost use rows.

insert into public.tasks (vineyard_id, block_id, slug, label, tracks_rows, sort_order)
select v.id, null, x.slug, x.label, x.tracks_rows, x.sort_order
from public.vineyards v
join (
  values
    ('irrigation-repair', 'Irrigation repair', false, 13),
    ('fence-work', 'Fence work', false, 14),
    ('planting-replanting', 'Planting/replanting', true, 15),
    ('compost-spreading', 'Compost spreading', true, 16)
) as x(slug, label, tracks_rows, sort_order) on true
where v.name = 'DA Ranch'
on conflict (vineyard_id, slug) do update
set label = excluded.label,
    tracks_rows = excluded.tracks_rows,
    block_id = null;
