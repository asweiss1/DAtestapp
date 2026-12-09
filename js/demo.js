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

// Example rates so the masked-pay control can be tried. Not real wages.
export function demoPay() {
  const note = "Demo pay, not a real wage.";
  return [
    { id: "d7000001-0000-4000-8000-000000000001", user_id: "d6000001-0000-4000-8000-000000000001", hourly_rate: 22, effective_from: "2026-01-01", demo_note: note },
    { id: "d7000002-0000-4000-8000-000000000002", user_id: "d6000002-0000-4000-8000-000000000002", hourly_rate: 20, effective_from: "2026-01-01", demo_note: note },
    { id: "d7000003-0000-4000-8000-000000000003", user_id: "d6000003-0000-4000-8000-000000000003", hourly_rate: 19.5, effective_from: "2026-01-01", demo_note: note },
    { id: "d7000004-0000-4000-8000-000000000004", user_id: "d6000004-0000-4000-8000-000000000004", hourly_rate: 24, effective_from: "2026-01-01", demo_note: note },
    { id: "w1", user_id: DEMO_SAM_ID, hourly_rate: 18, effective_from: "2026-01-01", demo_note: note },
  ].map((row) => ({ ...row }));
}

export function demoApplicators() {
  return [
    { id: "d5000001-0000-4000-8000-000000000001", name: "Elliot Stephens", az_license: "", license_expires: null, profile_id: null, active: true, sort_order: 1, deleted_at: null },
    { id: "d5000002-0000-4000-8000-000000000002", name: "Holly Howard", az_license: "", license_expires: null, profile_id: null, active: true, sort_order: 2, deleted_at: null },
  ].map((row) => ({ ...row }));
}

export function allowsServiceWorker(hostname) {
  return hostname === "asweiss1.github.io" || hostname === "localhost" || hostname === "127.0.0.1";
}
