-- NOT APPLIED. Map estimates from blocks-elevation.csv (area_acres).
-- Run after supabase/migrations/20261208230000_block_acres.sql.
-- Names stay as stored. Six CSV names did not match the app exactly;
-- each still belongs to one stored block, and the acres are written there:
--   DA Cabernet Sauvignon -> DA Cabernet (0.93)
--   DA Malvasia Bianca -> DA Malvasia (0.32)
--   DA Counoise -> DA Counois (0.53)
--   HM Petite Sirah -> HM Petit Sirah (3.12)
--   HM Teroldego -> HM Toraldego (0.58)
--   HM Grenache -> HM Grenach (0.82)
-- acres_estimated stays true until a manager saves a different number.

update public.blocks b
set acres = x.acres,
    acres_estimated = true
from public.vineyards v
join (
  values
    ('DA Tannat', 0.52),
    ('DA Cabernet', 0.93),
    ('DA Tempranillo', 0.75),
    ('DA Malvasia', 0.32),
    ('DA Greco de Tuffo', 1.06),
    ('DA Syrah', 1.75),
    ('DA Vermentino', 0.88),
    ('DA Counois', 0.53),
    ('DA Seyval Blanc', 1.39),
    ('HM Petit Sirah', 3.12),
    ('HM Toraldego', 0.58),
    ('HM Syrah 525', 1.78),
    ('HM Syrah 471', 0.98),
    ('HM Grenach', 0.82)
) as x(name, acres) on true
where v.name = 'DA Ranch'
  and b.vineyard_id = v.id
  and b.name = x.name;
