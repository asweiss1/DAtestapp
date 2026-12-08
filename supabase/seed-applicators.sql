-- NOT APPLIED. Run after supabase/migrations/20261208194500_spray_irrigation.sql.
-- Elliot Stephens and Holly Howard spray at DA Ranch. The AZ license number
-- is blank until a manager types it in the app.

insert into public.applicators (vineyard_id, name, az_license, active, sort_order)
select v.id, x.name, '', true, x.sort_order
from public.vineyards v
join (
  values
    ('Elliot Stephens', 1),
    ('Holly Howard', 2)
) as x(name, sort_order) on true
where v.name = 'DA Ranch'
on conflict (vineyard_id, name) do update
set active = true,
    sort_order = excluded.sort_order;
