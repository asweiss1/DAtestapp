-- NOT APPLIED. The Apr 9, 2026 canopy mix, saved so it can be started again.
-- Run after supabase/migrations/20261209040000_pruning_and_templates.sql.
-- Run supabase/seed-chemical-labels.sql first if the three known products should link.
-- Not in the chemical list, so they stay unlinked: Puric, Albion Metalosate Zinc Plus.
-- Linked when present: Fertibuff (likely Ferti-Buff 0-8-0), Solubor (Boron),
-- Microthiol Disperss (EPA 70506-187, REI 24 hours).
-- Rates are per 100 gal, as on the sheet. Microthiol's label range is per acre.

do $$
declare
  v_id uuid;
  fert uuid;
  solu uuid;
  micro uuid;
  products jsonb;
begin
  select id into v_id from public.vineyards where name = 'DA Ranch' limit 1;
  if v_id is null then
    raise exception 'DA Ranch vineyard is missing';
  end if;
  select id into fert from public.chemicals
    where vineyard_id = v_id and name = 'Fertibuff (likely Ferti-Buff 0-8-0)' and deleted_at is null limit 1;
  select id into solu from public.chemicals
    where vineyard_id = v_id and name = 'Solubor (Boron)' and deleted_at is null limit 1;
  select id into micro from public.chemicals
    where vineyard_id = v_id and epa_reg = '70506-187' and deleted_at is null limit 1;

  products := jsonb_build_array(
    jsonb_build_object(
      'chemical_id', fert, 'product_name', 'Fertibuff (likely Ferti-Buff 0-8-0)',
      'amount', '1', 'unit', 'qt', 'rate_basis', 'per_100_gal', 'rei_hours', 0, 'phi_days', 0,
      'formulation', 'water conditioner', 'formulation_unverified', false
    ),
    jsonb_build_object(
      'chemical_id', null, 'product_name', 'Puric',
      'amount', '8', 'unit', 'fl oz', 'rate_basis', 'per_100_gal', 'rei_hours', 0, 'phi_days', 0
    ),
    jsonb_build_object(
      'chemical_id', null, 'product_name', 'Albion Metalosate Zinc Plus',
      'amount', '1', 'unit', 'qt', 'rate_basis', 'per_100_gal', 'rei_hours', 0, 'phi_days', 0
    ),
    jsonb_build_object(
      'chemical_id', solu, 'product_name', 'Solubor (Boron)',
      'amount', '1.25', 'unit', 'lb', 'rate_basis', 'per_100_gal', 'rei_hours', 0, 'phi_days', 0,
      'formulation', 'fertilizer/nutrient', 'formulation_unverified', false
    ),
    jsonb_build_object(
      'chemical_id', micro, 'product_name', 'Microthiol Disperss', 'epa_reg', '70506-187',
      'amount', '3', 'unit', 'lb', 'rate_basis', 'per_100_gal', 'rei_hours', 24, 'phi_days', 0,
      'formulation', 'WDG/DF', 'formulation_unverified', true, 'resistance_group', 'FRAC M2'
    )
  );

  if exists (
    select 1 from public.spray_templates
    where vineyard_id = v_id and name = 'Spring nutrients + sulfur (Apr 9, 2026 mix)' and deleted_at is null
  ) then
    update public.spray_templates
      set application_type = 'canopy', spray_gpa = 50, tank_gallons = 100, crop = 'Wine grapes',
          products_json = products::text, deleted_at = null
      where vineyard_id = v_id and name = 'Spring nutrients + sulfur (Apr 9, 2026 mix)' and deleted_at is null;
  else
    insert into public.spray_templates (vineyard_id, name, application_type, spray_gpa, tank_gallons, crop, products_json)
    values (v_id, 'Spring nutrients + sulfur (Apr 9, 2026 mix)', 'canopy', 50, 100, 'Wine grapes', products::text);
  end if;
end $$;
