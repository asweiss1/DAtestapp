-- NOT APPLIED. Long vs spur pruning by row.
-- Run after supabase/migrations/20261209040000_pruning_and_templates.sql.
-- DA Cabernet is cane pruned: every row is long.
-- HM Petit Sirah: rows 1-16 are long. Aaron approved that as a stand-in
-- until the real row numbers are confirmed. The rest stay spur (no row stored).
-- Stored block names are used. DA Cabernet is not renamed to Cabernet Sauvignon.
-- HM Petit Sirah stays spelled Petit.

insert into public.row_pruning (vineyard_id, block_id, row_number, style)
select v.id, b.id, n.row_number, 'long'
from public.vineyards v
join public.blocks b on b.vineyard_id = v.id and b.name = 'DA Cabernet' and b.deleted_at is null
cross join lateral generate_series(1, b.row_count) as n(row_number)
where v.name = 'DA Ranch'
on conflict (vineyard_id, block_id, row_number) do update
set style = 'long', deleted_at = null;

insert into public.row_pruning (vineyard_id, block_id, row_number, style)
select v.id, b.id, n.row_number, 'long'
from public.vineyards v
join public.blocks b on b.vineyard_id = v.id and b.name = 'HM Petit Sirah' and b.deleted_at is null
cross join lateral generate_series(1, least(16, b.row_count)) as n(row_number)
where v.name = 'DA Ranch'
on conflict (vineyard_id, block_id, row_number) do update
set style = 'long', deleted_at = null;
