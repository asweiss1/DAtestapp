// Static snapshot of the DA Ranch reference lists for ?demo= links.
// Taken from the live project (skpburnqszcrwuftizsw) on 2026-12-08:
// public.blocks (14), public.tasks (10), public.areas (1).
// Names, varieties, row counts, plant counts, and sort order are as stored.
// Every plant_count was null. These ids exist only in the demo, so a demo
// session cannot point at a live row. The demo never reads or writes the database.

const DEMO_BLOCKS = [
  { id: "d1000001-0000-4000-8000-000000000001", name: "DA Tannat", variety: "Tannat", row_count: 40, plant_count: null, acres: 0.52, acres_estimated: true, sort_order: 1, archived: false, deleted_at: null },
  { id: "d1000002-0000-4000-8000-000000000002", name: "DA Cabernet", variety: "Cabernet", row_count: 40, plant_count: null, acres: 0.93, acres_estimated: true, sort_order: 2, archived: false, deleted_at: null },
  { id: "d1000003-0000-4000-8000-000000000003", name: "DA Tempranillo", variety: "Tempranillo", row_count: 40, plant_count: null, acres: 0.75, acres_estimated: true, sort_order: 3, archived: false, deleted_at: null },
  { id: "d1000004-0000-4000-8000-000000000004", name: "DA Malvasia", variety: "Malvasia Bianca", row_count: 40, plant_count: null, acres: 0.32, acres_estimated: true, sort_order: 4, archived: false, deleted_at: null },
  { id: "d1000005-0000-4000-8000-000000000005", name: "DA Greco de Tuffo", variety: "Greco de Tuffo", row_count: 40, plant_count: null, acres: 1.06, acres_estimated: true, sort_order: 5, archived: false, deleted_at: null },
  { id: "d1000006-0000-4000-8000-000000000006", name: "DA Syrah", variety: "Syrah", row_count: 40, plant_count: null, acres: 1.75, acres_estimated: true, sort_order: 6, archived: false, deleted_at: null },
  { id: "d1000007-0000-4000-8000-000000000007", name: "DA Vermentino", variety: "Vermentino", row_count: 40, plant_count: null, acres: 0.88, acres_estimated: true, sort_order: 7, archived: false, deleted_at: null },
  { id: "d1000008-0000-4000-8000-000000000008", name: "DA Counois", variety: "Counois", row_count: 40, plant_count: null, acres: 0.53, acres_estimated: true, sort_order: 8, archived: false, deleted_at: null },
  { id: "d1000009-0000-4000-8000-000000000009", name: "DA Seyval Blanc", variety: "Seyval Blanc", row_count: 40, plant_count: null, acres: 1.39, acres_estimated: true, sort_order: 9, archived: false, deleted_at: null },
  { id: "d1000015-0000-4000-8000-000000000015", name: "DA Petite Sirah", variety: "Petite Sirah", row_count: 40, plant_count: null, acres: null, acres_estimated: false, sort_order: 10, archived: false, deleted_at: null },
  { id: "d1000010-0000-4000-8000-000000000010", name: "HM Petit Sirah", variety: "Petit Sirah", row_count: 40, plant_count: null, acres: 3.12, acres_estimated: true, sort_order: 11, archived: false, deleted_at: null },
  { id: "d1000011-0000-4000-8000-000000000011", name: "HM Toraldego", variety: "Teroldego", row_count: 40, plant_count: null, acres: 0.58, acres_estimated: true, sort_order: 12, archived: false, deleted_at: null },
  { id: "d1000012-0000-4000-8000-000000000012", name: "HM Syrah 525", variety: "Syrah 525", row_count: 40, plant_count: null, acres: 1.78, acres_estimated: true, sort_order: 13, archived: false, deleted_at: null },
  { id: "d1000013-0000-4000-8000-000000000013", name: "HM Syrah 471", variety: "Syrah 471", row_count: 40, plant_count: null, acres: 0.98, acres_estimated: true, sort_order: 14, archived: false, deleted_at: null },
  { id: "d1000014-0000-4000-8000-000000000014", name: "HM Grenach", variety: "Grenach", row_count: 40, plant_count: null, acres: 0.82, acres_estimated: true, sort_order: 15, archived: false, deleted_at: null },
  { id: "d1000016-0000-4000-8000-000000000016", name: "General Vineyard Tasks", variety: "", row_count: 40, plant_count: null, acres: null, acres_estimated: false, sort_order: 16, archived: false, deleted_at: null },
];

const DEMO_TASKS = [
  { id: "d2000001-0000-4000-8000-000000000001", slug: "long-pruning", label: "Long pruning", sort_order: 1, archived: false, deleted_at: null },
  { id: "d2000002-0000-4000-8000-000000000002", slug: "short-pruning", label: "Short pruning", sort_order: 2, archived: false, deleted_at: null },
  { id: "d2000003-0000-4000-8000-000000000003", slug: "shoot-thinning", label: "Shoot thinning", sort_order: 3, archived: false, deleted_at: null },
  { id: "d2000004-0000-4000-8000-000000000004", slug: "lateral-pulling", label: "Lateral pulling", sort_order: 4, archived: false, deleted_at: null },
  { id: "d2000005-0000-4000-8000-000000000005", slug: "leaf-pulling", label: "Leaf pulling", sort_order: 5, archived: false, deleted_at: null },
  { id: "d2000006-0000-4000-8000-000000000006", slug: "fruit-drop", label: "Fruit drop", sort_order: 6, archived: false, deleted_at: null },
  { id: "d2000007-0000-4000-8000-000000000007", slug: "rot-removal", label: "Rot removal", sort_order: 7, archived: false, deleted_at: null },
  { id: "d2000008-0000-4000-8000-000000000008", slug: "bird-nets-up", label: "Bird nets up", sort_order: 8, archived: false, deleted_at: null },
  { id: "d2000009-0000-4000-8000-000000000009", slug: "bird-nets-removed", label: "Bird nets removed", sort_order: 9, archived: false, deleted_at: null },
  { id: "d2000010-0000-4000-8000-000000000010", slug: "harvest", label: "Harvest", sort_order: 10, block_id: null, tracks_rows: true, archived: false, deleted_at: null },
  { id: "d2000013-0000-4000-8000-000000000013", slug: "irrigation-repair", label: "Irrigation repair", sort_order: 13, block_id: null, tracks_rows: false, archived: false, deleted_at: null },
  { id: "d2000014-0000-4000-8000-000000000014", slug: "fence-work", label: "Fence work", sort_order: 14, block_id: null, tracks_rows: false, archived: false, deleted_at: null },
  { id: "d2000015-0000-4000-8000-000000000015", slug: "planting-replanting", label: "Planting/replanting", sort_order: 15, block_id: null, tracks_rows: true, archived: false, deleted_at: null },
  { id: "d2000016-0000-4000-8000-000000000016", slug: "compost-spreading", label: "Compost spreading", sort_order: 16, block_id: null, tracks_rows: true, archived: false, deleted_at: null },
  { id: "d2000011-0000-4000-8000-000000000011", slug: "fence-work-repair", label: "Fence work / repair", sort_order: 11, block_id: "d1000016-0000-4000-8000-000000000016", archived: false, deleted_at: null },
  { id: "d2000012-0000-4000-8000-000000000012", slug: "tree-and-vegetation-removal", label: "Tree and vegetation removal", sort_order: 12, block_id: "d1000016-0000-4000-8000-000000000016", archived: false, deleted_at: null },
];

const DEMO_AREAS = [
  { id: "d3000001-0000-4000-8000-000000000001", name: "Non-field work", kind: "non_field", is_system: true, sort_order: 0, archived: false, deleted_at: null },
];

export function demoCatalog() {
  return {
    blocks: DEMO_BLOCKS.map((row) => ({ ...row })),
    tasks: DEMO_TASKS.map((row) => ({ ...row })),
    areas: DEMO_AREAS.map((row) => ({ ...row })),
  };
}

// Branch previews (raw.githack and similar) are not the installed app.
// Registering the worker there can intercept module loads and blank the page.
// People who can be added to a task. These are names only: no sign-in account.
// Aaron stays a first name. The other three use the same full names as the rest of the app.
export function demoCrew() {
  return [
    { id: "d6000001-0000-4000-8000-000000000001", display_name: "Elliot Stephens" },
    { id: "d6000002-0000-4000-8000-000000000002", display_name: "Holly Howard" },
    { id: "d6000003-0000-4000-8000-000000000003", display_name: "Nick Pecor" },
    { id: "d6000004-0000-4000-8000-000000000004", display_name: "Aaron" },
  ].map((row) => ({ ...row }));
}

export const DEMO_SAM_ID = "66666666-6666-4666-8666-666666666666";

// Sample pay for the demo only. Every person on the crew is $18 an hour.
export function demoPay() {
  const note = "Demo pay, not a real wage. $18 an hour.";
  const people = [
    ["d7000001-0000-4000-8000-000000000001", "d6000001-0000-4000-8000-000000000001"],
    ["d7000002-0000-4000-8000-000000000002", "d6000002-0000-4000-8000-000000000002"],
    ["d7000003-0000-4000-8000-000000000003", "d6000003-0000-4000-8000-000000000003"],
    ["d7000004-0000-4000-8000-000000000004", "d6000004-0000-4000-8000-000000000004"],
    ["w1", DEMO_SAM_ID],
  ];
  return people.map(([id, user_id]) => ({ id, user_id, hourly_rate: 18, effective_from: "2026-01-01", demo_note: note }));
}

export function demoApplicators() {
  return [
    { id: "d5000001-0000-4000-8000-000000000001", name: "Elliot Stephens", az_license: "", license_expires: null, profile_id: null, active: true, sort_order: 1, deleted_at: null },
    { id: "d5000002-0000-4000-8000-000000000002", name: "Holly Howard", az_license: "", license_expires: null, profile_id: null, active: true, sort_order: 2, deleted_at: null },
  ].map((row) => ({ ...row }));
}

const CAB = "d1000002-0000-4000-8000-000000000002";
const PETIT = "d1000010-0000-4000-8000-000000000010";
const TANNAT = "d1000001-0000-4000-8000-000000000001";
const GRENACH = "d1000014-0000-4000-8000-000000000014";
const TORALDEGO = "d1000011-0000-4000-8000-000000000011";
const SYRAH = "d1000006-0000-4000-8000-000000000006";
const LONG = "d2000001-0000-4000-8000-000000000001";
const SHORT = "d2000002-0000-4000-8000-000000000002";
const SHOOT = "d2000003-0000-4000-8000-000000000003";
const LEAF = "d2000005-0000-4000-8000-000000000005";
const NETS = "d2000008-0000-4000-8000-000000000008";
const ELLIOT = "d6000001-0000-4000-8000-000000000001";
const HOLLY = "d6000002-0000-4000-8000-000000000002";
const NICK = "d6000003-0000-4000-8000-000000000003";
const AARON = "d6000004-0000-4000-8000-000000000004";

let sampleSeq = 0;
function span(blockId, taskId, from, to, status) {
  const rows = [];
  for (let n = from; n <= to; n += 1) {
    sampleSeq += 1;
    rows.push({
      id: `d9a${String(sampleSeq).padStart(5, "0")}-0000-4000-8000-${String(sampleSeq).padStart(12, "0")}`,
      season_year: 2026,
      block_id: blockId,
      task_id: taskId,
      row_number: n,
      status,
      deleted_at: null,
    });
  }
  return rows;
}

export function demoPruning() {
  const rows = [];
  for (let n = 1; n <= 40; n += 1) {
    rows.push({ id: `d8c00000-0000-4000-8000-${String(n).padStart(12, "0")}`, block_id: CAB, row_number: n, style: "long", deleted_at: null });
  }
  for (let n = 1; n <= 16; n += 1) {
    rows.push({ id: `d8p00000-0000-4000-8000-${String(n).padStart(12, "0")}`, block_id: PETIT, row_number: n, style: "long", deleted_at: null });
  }
  return rows;
}

function mixProduct(partial) {
  return {
    amount: "",
    unit: "",
    rate_basis: "per_100_gal",
    rei_hours: 0,
    phi_days: 0,
    formulation: "",
    formulation_unverified: true,
    resistance_group: "",
    grape_rate: "",
    active_ingredient: "",
    epa_reg: "",
    signal_word: "",
    ppe: "",
    ...partial,
  };
}

export function demoMixTemplates() {
  const products = [
    mixProduct({
      chemical_id: "c4000021-0000-4000-8000-000000000021",
      product_name: "Fertibuff (likely Ferti-Buff 0-8-0)",
      active_ingredient: "Phosphoric acid (8% P2O5)",
      epa_reg: "Not a registered pesticide (fertilizer/nutrient); no EPA number",
      amount: "1",
      unit: "qt",
      rei_hours: 0,
      phi_days: 0,
      formulation: "water conditioner",
      formulation_unverified: false,
      grape_rate: "1/2 to 2 qt per 100 gal to reach about pH 6.3-7.0 (per web)",
    }),
    mixProduct({
      chemical_id: null,
      product_name: "Puric",
      amount: "8",
      unit: "fl oz",
    }),
    mixProduct({
      chemical_id: null,
      product_name: "Albion Metalosate Zinc Plus",
      amount: "1",
      unit: "qt",
    }),
    mixProduct({
      chemical_id: "c4000019-0000-4000-8000-000000000019",
      product_name: "Solubor (Boron)",
      active_ingredient: "Sodium borate, about 20.5% B",
      epa_reg: "Not a registered pesticide (fertilizer/nutrient); no EPA number",
      amount: "1.25",
      unit: "lb",
      formulation: "fertilizer/nutrient",
      formulation_unverified: false,
      grape_rate: "Not looked up",
    }),
    mixProduct({
      chemical_id: "c4000026-0000-4000-8000-000000000026",
      product_name: "Microthiol Disperss",
      active_ingredient: "Sulfur 80%",
      epa_reg: "70506-187",
      amount: "3",
      unit: "lb",
      rei_hours: 24,
      phi_days: 0,
      formulation: "WDG/DF",
      formulation_unverified: true,
      resistance_group: "FRAC M2",
      grape_rate: "3-10 lb/A; retreat every 7-14 days",
    }),
  ];
  return [{
    id: "d8000001-0000-4000-8000-000000000001",
    name: "Spring nutrients + sulfur (Apr 9, 2026 mix)",
    application_type: "canopy",
    spray_gpa: "50",
    tank_gallons: "100",
    crop: "Wine grapes",
    products_json: JSON.stringify(products),
    deleted_at: null,
  }];
}

function job(id, userId, blockId, taskId, date, hours, rowStart, rowEnd) {
  return {
    id,
    user_id: userId,
    season_year: 2026,
    work_date: date,
    block_id: blockId,
    task_id: taskId,
    entry_kind: "task",
    row_start: rowStart,
    row_end: rowEnd,
    hours,
    started_at: `${date}T15:00:00.000Z`,
    ended_at: `${date}T23:00:00.000Z`,
    source: "manual",
    deleted_at: null,
  };
}

export function demoSample() {
  const rows = [
    ...span(CAB, LONG, 1, 40, "complete"),
    ...span(PETIT, LONG, 1, 16, "complete"),
    ...span(PETIT, SHORT, 17, 40, "complete"),
    ...span(PETIT, SHOOT, 1, 10, "complete"),
    ...span(TANNAT, LEAF, 1, 40, "complete"),
    ...span(GRENACH, NETS, 1, 40, "complete"),
    ...span(SYRAH, SHOOT, 1, 12, "complete"),
  ];
  const labor = [
    job("d9b00001-0000-4000-8000-000000000001", ELLIOT, CAB, LONG, "2026-11-18", 15, 1, 20),
    job("d9b00002-0000-4000-8000-000000000002", HOLLY, CAB, LONG, "2026-11-19", 15, 21, 40),
    job("d9b00003-0000-4000-8000-000000000003", NICK, PETIT, LONG, "2026-12-01", 12.8, 1, 16),
    job("d9b00004-0000-4000-8000-000000000004", AARON, PETIT, SHORT, "2026-12-02", 8.4, 17, 40),
    job("d9b00005-0000-4000-8000-000000000005", ELLIOT, PETIT, SHOOT, "2026-12-05", 4, 1, 10),
    job("d9b00006-0000-4000-8000-000000000006", HOLLY, TANNAT, LEAF, "2026-11-24", 10, 1, 40),
    job("d9b00007-0000-4000-8000-000000000007", NICK, GRENACH, NETS, "2026-11-20", 6, 1, 40),
    job("d9b00008-0000-4000-8000-000000000008", AARON, SYRAH, SHOOT, "2026-11-27", 5, 1, 12),
  ];
  const template = JSON.parse(demoMixTemplates()[0].products_json);
  const sprayId = "d9c00001-0000-4000-8000-000000000001";
  const spray2 = "d9c00002-0000-4000-8000-000000000002";
  const sprays = [
    {
      id: sprayId,
      season_year: 2026,
      spray_date: "2026-04-09",
      started_time: "07:00",
      application_type: "canopy",
      kind: "foliar",
      block_id: GRENACH,
      applicator_id: "d5000001-0000-4000-8000-000000000001",
      applicator_name: "Elliot Stephens",
      az_license: "",
      site_name: "House Mountain: HM Grenach, HM Toraldego",
      total_acres: 1.4,
      spray_gpa: 50,
      tank_gallons: 100,
      tank_count: 1,
      crop: "Wine grapes",
      chemical_name: "Microthiol Disperss",
      notes: "Sample from the Apr 9, 2026 mix.",
      deleted_at: null,
    },
    {
      id: spray2,
      season_year: 2026,
      spray_date: "2026-11-22",
      started_time: "06:30",
      application_type: "canopy",
      kind: "foliar",
      block_id: SYRAH,
      applicator_name: "Holly Howard",
      az_license: "",
      site_name: "DA Ranch: DA Syrah",
      total_acres: 1.75,
      spray_gpa: 50,
      tank_gallons: 100,
      tank_count: 1,
      crop: "Wine grapes",
      chemical_name: "Entrust SC",
      deleted_at: null,
    },
  ];
  const sprayProducts = [
    ...template.map((product, index) => ({ ...product, id: `d9d0000${index + 1}-0000-4000-8000-000000000001`, spray_id: sprayId, sort_order: index + 1, deleted_at: null })),
    { id: "d9d00006-0000-4000-8000-000000000001", spray_id: spray2, product_name: "Entrust SC", chemical_id: "c4000002-0000-4000-8000-000000000002", amount: "6", unit: "fl oz", rate_basis: "per_acre", rei_hours: 4, phi_days: 7, epa_reg: "62719-621", active_ingredient: "spinosad", sort_order: 1, deleted_at: null },
  ];
  const sprayBlocks = [
    { id: "d9e00001-0000-4000-8000-000000000001", spray_id: sprayId, block_id: GRENACH, deleted_at: null },
    { id: "d9e00002-0000-4000-8000-000000000002", spray_id: sprayId, block_id: TORALDEGO, deleted_at: null },
    { id: "d9e00003-0000-4000-8000-000000000003", spray_id: spray2, block_id: SYRAH, deleted_at: null },
  ];
  const water1 = "d9f00001-0000-4000-8000-000000000001";
  const water2 = "d9f00002-0000-4000-8000-000000000002";
  const watering = [
    { id: water1, season_year: 2026, log_date: "2026-11-30", hours: 4, irrigation_type: "water", block_id: TANNAT, notes: "Sample set.", deleted_at: null },
    { id: water2, season_year: 2026, log_date: "2026-12-06", hours: 6, irrigation_type: "water", block_id: PETIT, notes: "Sample set.", deleted_at: null },
  ];
  const waterBlocks = [
    { id: "d9f10001-0000-4000-8000-000000000001", watering_id: water1, block_id: TANNAT, deleted_at: null },
    { id: "d9f10002-0000-4000-8000-000000000002", watering_id: water1, block_id: CAB, deleted_at: null },
    { id: "d9f10003-0000-4000-8000-000000000003", watering_id: water2, block_id: PETIT, deleted_at: null },
    { id: "d9f10004-0000-4000-8000-000000000004", watering_id: water2, block_id: GRENACH, deleted_at: null },
  ];
  return { rows, labor, sprays, sprayProducts, sprayBlocks, watering, waterBlocks };
}

export function allowsServiceWorker(hostname) {
  return hostname === "asweiss1.github.io" || hostname === "localhost" || hostname === "127.0.0.1";
}
