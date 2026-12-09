-- NOT APPLIED. Names for the task crew list. Does not create auth accounts or wages.
-- Run after supabase/migrations/20261209010000_roster_and_pay_read.sql.
-- A name that is already an active member of DA Ranch is left as it is.

insert into public.profiles (id, display_name)
select x.id, x.display_name
from (
  values
    ('d6000001-0000-4000-8000-000000000001'::uuid, 'Elliot Stephens'),
    ('d6000002-0000-4000-8000-000000000002'::uuid, 'Holly Howard'),
    ('d6000003-0000-4000-8000-000000000003'::uuid, 'Nick Pecor'),
    ('d6000004-0000-4000-8000-000000000004'::uuid, 'Aaron')
) as x(id, display_name)
where not exists (
  select 1
  from public.profiles p
  join public.memberships m on m.user_id = p.id and m.active
  join public.vineyards v on v.id = m.vineyard_id and v.name = 'DA Ranch'
  where p.display_name = x.display_name
)
on conflict (id) do nothing;

insert into public.memberships (vineyard_id, user_id, role, active)
select v.id, p.id, 'employee', true
from public.vineyards v
join public.profiles p on p.id in (
  'd6000001-0000-4000-8000-000000000001'::uuid,
  'd6000002-0000-4000-8000-000000000002'::uuid,
  'd6000003-0000-4000-8000-000000000003'::uuid,
  'd6000004-0000-4000-8000-000000000004'::uuid
)
where v.name = 'DA Ranch'
on conflict (vineyard_id, user_id) do nothing;
