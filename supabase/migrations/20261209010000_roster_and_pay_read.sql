-- Not applied. Roster names can exist without a login, and a developer can read pay.
-- Run after the earlier unapplied migrations. A manager still writes wages and contractor amounts.

do $$
declare
  r record;
begin
  for r in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'profiles'
      and c.contype = 'f'
      and c.confrelid = 'auth.users'::regclass
  loop
    execute format('alter table public.profiles drop constraint %I', r.conname);
  end loop;
end $$;

drop policy if exists wage_rates_developer_read on public.wage_rates;
create policy wage_rates_developer_read on public.wage_rates
  for select to authenticated
  using ((select private.is_developer(vineyard_id)));

drop policy if exists contractor_costs_developer_read on public.contractor_costs;
create policy contractor_costs_developer_read on public.contractor_costs
  for select to authenticated
  using ((select private.is_developer(vineyard_id)));

create or replace function public.labor_cost_summary(p_vineyard uuid, p_season integer)
returns table (
  group_kind text,
  group_id uuid,
  group_label text,
  hours numeric,
  cost numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (private.is_manager(p_vineyard) or private.is_developer(p_vineyard)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  with labor_rate as (
    select
      le.id,
      le.task_id,
      le.pass_id,
      le.entry_kind,
      le.hours,
      (
        select w.hourly_rate
        from public.wage_rates w
        where w.vineyard_id = le.vineyard_id
          and w.user_id = le.user_id
          and w.effective_from <= le.work_date
        order by w.effective_from desc
        limit 1
      ) as rate
    from public.labor_entries le
    where le.vineyard_id = p_vineyard
      and le.season_year = p_season
      and le.deleted_at is null
      and le.ended_at is not null
  ),
  labor_by_task as (
    select lr.task_id,
           sum(lr.hours) as hours,
           sum(lr.hours * coalesce(lr.rate, 0)) as cost
    from labor_rate lr
    where lr.entry_kind in ('task', 'pass_slice')
      and lr.task_id is not null
    group by lr.task_id
  ),
  contractor_by_task as (
    select c.task_id,
           sum(coalesce(c.hours, 0)) as hours,
           sum(coalesce(cc.amount, 0)) as cost
    from public.contractors c
    left join public.contractor_costs cc on cc.entry_id = c.id
    where c.vineyard_id = p_vineyard
      and c.season_year = p_season
      and c.deleted_at is null
      and c.task_id is not null
    group by c.task_id
  ),
  labor_by_pass as (
    select lr.pass_id,
           sum(lr.hours) as hours,
           sum(lr.hours * coalesce(lr.rate, 0)) as cost
    from labor_rate lr
    where lr.entry_kind = 'pass_total'
      and lr.pass_id is not null
    group by lr.pass_id
  ),
  loose_contractor as (
    select sum(coalesce(c.hours, 0)) as hours,
           sum(coalesce(cc.amount, 0)) as cost
    from public.contractors c
    left join public.contractor_costs cc on cc.entry_id = c.id
    where c.vineyard_id = p_vineyard
      and c.season_year = p_season
      and c.deleted_at is null
      and c.task_id is null
  )
  select 'task'::text,
         t.id,
         t.label,
         round(coalesce(l.hours, 0) + coalesce(c.hours, 0), 3),
         round(coalesce(l.cost, 0) + coalesce(c.cost, 0), 2)
  from public.tasks t
  left join labor_by_task l on l.task_id = t.id
  left join contractor_by_task c on c.task_id = t.id
  where t.vineyard_id = p_vineyard
    and (coalesce(l.hours, 0) + coalesce(c.hours, 0) > 0 or coalesce(l.cost, 0) + coalesce(c.cost, 0) > 0)
  union all
  select 'pass'::text,
         p.id,
         p.name,
         round(coalesce(lp.hours, 0), 3),
         round(coalesce(lp.cost, 0), 2)
  from public.passes p
  join labor_by_pass lp on lp.pass_id = p.id
  where p.vineyard_id = p_vineyard
  union all
  select 'contractor'::text,
         null::uuid,
         'Contractors with no task'::text,
         round(coalesce(lc.hours, 0), 3),
         round(coalesce(lc.cost, 0), 2)
  from loose_contractor lc
  where coalesce(lc.hours, 0) > 0 or coalesce(lc.cost, 0) > 0;
end;
$$;
