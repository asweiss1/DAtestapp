import assert from "node:assert/strict";
import test from "node:test";
import { demoChemicals } from "../js/chemicals.js";
import { demoApplicators } from "../js/demo.js";
import { renderApp } from "../js/ui.js";
import {
  applyChemical,
  buildReports,
  filterSprays,
  mixLimits,
  parsePhiDays,
  parseReiHours,
  reentryUntil,
  sprayApplicatorSnapshot,
  sprayBlockIds,
  totalApplied,
  validateSpray,
} from "../js/logic.js";

const tannat = "d1000001-0000-4000-8000-000000000001";
const cab = "d1000002-0000-4000-8000-000000000002";
const malvasia = "d1000004-0000-4000-8000-000000000004";

test("the demo chemical list is every reviewed label row", () => {
  const rows = demoChemicals();
  assert.equal(rows.length, 47);
  assert.equal(new Set(rows.map((row) => row.name)).size, 47);
  assert.ok(rows.some((row) => row.label_source === "DA" && row.name === "M-Pede Insecticidal Soap"));
  assert.ok(rows.some((row) => row.label_source === "Merkin" && row.name === "Alias 4F"));
  assert.ok(rows.some((row) => row.label_source === "both" && row.name === "Switch 62.5WG"));
  assert.ok(rows.some((row) => row.name === "Honcho Plus (glyphosate 41%)"));
  const entrust = rows.find((row) => row.name === "Entrust SC");
  assert.equal(entrust.epa_reg, "62719-621");
  assert.equal(entrust.rei_hours, 4);
  assert.equal(entrust.phi_days, 7);
});

test("picking a chemical copies its label fields and they can be edited", () => {
  const venom = demoChemicals().find((row) => row.name.startsWith("Venom"));
  const canopy = applyChemical(venom, "canopy");
  const drip = applyChemical(venom, "fertigation");
  assert.equal(canopy.active_ingredient, venom.active_ingredient);
  assert.equal(canopy.epa_reg, venom.epa_reg);
  assert.equal(canopy.signal_word, "CAUTION");
  assert.equal(canopy.ppe, venom.ppe);
  assert.equal(canopy.rei_hours, 12);
  assert.equal(canopy.phi_days, 1);
  assert.equal(drip.phi_days, 28);
  canopy.rei_hours = 18;
  assert.equal(venom.rei_hours, 12);
});

test("demo applicators are Elliot Stephens and Holly Howard, with the license still blank", () => {
  const people = demoApplicators();
  assert.deepEqual(people.map((row) => [row.name, row.az_license]), [
    ["Elliot Stephens", ""],
    ["Holly Howard", ""],
  ]);
  const saved = sprayApplicatorSnapshot(people[0]);
  people[0].name = "Someone else";
  people[0].az_license = "AZ-999";
  assert.equal(saved.applicator_name, "Elliot Stephens");
  assert.equal(saved.az_license, "");
});

test("one spray can cover several blocks and the longest REI sets re-entry", () => {
  const spray = {
    id: "s1",
    spray_date: "2026-06-01",
    started_time: "06:00",
    application_type: "canopy",
    kind: "foliar",
    block_id: tannat,
  };
  const links = [
    { spray_id: "s1", block_id: tannat },
    { spray_id: "s1", block_id: cab },
    { spray_id: "s1", block_id: malvasia },
  ];
  assert.deepEqual(sprayBlockIds(spray, links), [tannat, cab, malvasia]);
  const products = [
    { spray_id: "s1", product_name: "Entrust SC", rei_hours: 4, phi_days: 7 },
    { spray_id: "s1", product_name: "Pristine", rei_hours: parseReiHours("12 hours (5 days for cane tying/leaf pulling on grapes)"), phi_days: 14 },
    { spray_id: "s1", product_name: "Microthiol Disperss", rei_hours: 24, phi_days: 0 },
  ];
  const limits = mixLimits(products);
  assert.equal(limits.reiHours, 120);
  assert.equal(limits.reiName, "Pristine");
  assert.equal(limits.phiDays, 14);
  const until = reentryUntil(spray.spray_date, spray.started_time, limits.reiHours);
  assert.equal(until, "2026-06-06T13:00:00.000Z");
  const found = filterSprays([spray], { blockId: cab, product: "pristine", type: "canopy" }, { links, products });
  assert.equal(found.length, 1);
  assert.equal(filterSprays([spray], { blockId: "other" }, { links, products }).length, 0);
});

test("a spray is not saved until the Arizona log fields are filled", () => {
  const empty = validateSpray({ products: [{}], blockIds: [] });
  assert.equal(empty.ok, false);
  assert.ok(empty.errors.some((line) => /applicator/i.test(line)));
  assert.equal(empty.errors.some((line) => /license/i.test(line)), false);
  assert.ok(empty.warnings.some((line) => line === "AZ license # is missing."));
  assert.ok(empty.errors.some((line) => /acres/i.test(line)));
  const full = validateSpray({
    applicator_name: "Elliot Stephens",
    az_license: "",
    spray_date: "2026-06-01",
    started_time: "06:00",
    blockIds: [tannat, cab],
    total_acres: 3.5,
    crop: "Wine grapes",
    tank_gallons: 100,
    tank_count: 2,
    products: [{
      product_name: "Entrust SC",
      active_ingredient: "Spinosad 22.5%",
      epa_reg: "62719-621",
      amount: 6,
      unit: "fl oz",
      rate_basis: "per_acre",
      rei_hours: 4,
      phi_days: 7,
    }],
  });
  assert.deepEqual(full.errors, []);
  assert.deepEqual(full.warnings, ["AZ license # is missing."]);
  assert.equal(totalApplied(full && {
    amount: 6,
    unit: "fl oz",
    rate_basis: "per_acre",
  }, { total_acres: 3.5 }), "21 fl oz");
});

test("the Arizona export has one row per product and every required column", () => {
  const reports = buildReports({
    year: 2026,
    blocks: [
      { id: tannat, name: "DA Tannat", variety: "Tannat", row_count: 40 },
      { id: cab, name: "DA Cabernet", variety: "Cabernet", row_count: 40 },
      { id: malvasia, name: "DA Malvasia", variety: "Malvasia Bianca", row_count: 40 },
    ],
    tasks: [],
    passes: [],
    rows: [],
    sprays: [{
      id: "s1",
      season_year: 2026,
      block_id: tannat,
      kind: "foliar",
      application_type: "canopy",
      spray_date: "2026-06-01",
      started_time: "06:00",
      ended_time: "09:00",
      applicator_name: "Holly Howard",
      az_license: "",
      site_name: "DA Ranch",
      total_acres: 6,
      crop: "Wine grapes",
      tank_gallons: 100,
      tank_count: 1,
      notes: "morning mix",
      rec_number: "R-9",
      photo_path: "v/s/f",
      chemical_name: "should not be the only row",
      rate: "",
      rows_done: {},
    }],
    sprayBlocks: [
      { spray_id: "s1", block_id: tannat },
      { spray_id: "s1", block_id: cab },
      { spray_id: "s1", block_id: malvasia },
    ],
    sprayProducts: [
      { spray_id: "s1", sort_order: 1, product_name: "Entrust SC", active_ingredient: "Spinosad 22.5%", epa_reg: "62719-621", amount: "6", unit: "fl oz", rate_basis: "per_acre", rei_hours: 4, phi_days: 7 },
      { spray_id: "s1", sort_order: 2, product_name: "Pristine", active_ingredient: "Pyraclostrobin + boscalid", epa_reg: "7969-199", amount: "10", unit: "oz", rate_basis: "per_acre", rei_hours: 120, phi_days: 14 },
    ],
    watering: [],
    weeds: [],
    samples: [],
    labor: [],
    contractors: [],
    photoLinks: { s1: "https://example.test/photo" },
  });
  const csv = reports.sprays.csv;
  for (const column of [
    "Applicator", "AZ Lic #", "Date", "Time", "Site/Ranch", "Blocks", "Total Acres",
    "Product Name", "Active Ingredient", "EPA Registration #", "Total Applied", "Crop", "REI hours",
  ]) {
    assert.ok(csv.includes(column), column);
  }
  assert.equal(csv.split("Entrust SC").length - 1, 1);
  assert.equal(csv.split("Pristine").length - 1, 1);
  assert.match(csv, /Holly Howard/);
  assert.match(csv, /AZ license # is missing/);
  assert.match(reports.sprays.text, /AZ license # is missing/);
  assert.match(csv, /DA Tannat; DA Cabernet; DA Malvasia/);
  assert.match(csv, /62719-621/);
  assert.match(csv, /7969-199/);
  assert.match(csv, /R-9/);
  assert.match(csv, /https:\/\/example\.test\/photo/);
  assert.match(reports.sprays.text, /Re-entry 120 h/);
});

test("a saved spray warns on screen when the AZ license is still blank", () => {
  const html = renderApp({
    route: "spray",
    param: "s1",
    session: { user: { id: "u" } },
    userId: "u",
    vineyard: { timezone: "America/Phoenix", eod_time: "14:25:00" },
    role: "employee",
    year: 2026,
    online: true,
    notice: "",
    syncError: "",
    outbox: 0,
    syncing: false,
    data: {
      blocks: [{ id: tannat, name: "DA Tannat", row_count: 40, sort_order: 1 }],
      tasks: [],
      labor: [],
      passes: [],
      passTasks: [],
      areas: [],
      chemicals: [],
      sprays: [{
        id: "s1",
        season_year: 2026,
        spray_date: "2026-06-01",
        started_time: "06:00",
        applicator_name: "Elliot Stephens",
        az_license: "",
        application_type: "canopy",
        kind: "foliar",
        block_id: tannat,
        crop: "Wine grapes",
        total_acres: 2,
      }],
      sprayBlocks: [{ spray_id: "s1", block_id: tannat }],
      sprayProducts: [{ spray_id: "s1", product_name: "Entrust SC", active_ingredient: "Spinosad 22.5%", epa_reg: "62719-621", rei_hours: 4, phi_days: 7, sort_order: 1 }],
      applicators: demoApplicators(),
      watering: [],
      waterBlocks: [],
      weeds: [],
      profiles: [],
      members: [],
    },
  });
  assert.match(html, /Elliot Stephens/);
  assert.match(html, /AZ license # is missing/);
  const manager = renderApp({
    route: "sprays",
    param: "",
    session: { user: { id: "u" } },
    userId: "u",
    vineyard: { timezone: "America/Phoenix" },
    role: "manager",
    year: 2026,
    online: true,
    notice: "",
    syncError: "",
    outbox: 0,
    syncing: false,
    sprayFilter: {},
    data: {
      blocks: [],
      sprays: [],
      sprayBlocks: [],
      sprayProducts: [],
      chemicals: [],
      applicators: demoApplicators(),
      profiles: [],
      labor: [],
    },
  });
  assert.match(manager, /Elliot Stephens/);
  assert.match(manager, /Holly Howard/);
});

test("foliar and soil PHI lines stay distinct", () => {
  assert.equal(parsePhiDays("Foliar: 1 day. Soil/drip: 28 days.", "canopy"), 1);
  assert.equal(parsePhiDays("Foliar: 1 day. Soil/drip: 28 days.", "fertigation"), 28);
  assert.equal(parsePhiDays("0 days (label: may be applied up to harvest)"), 0);
  assert.equal(parseReiHours("n/a (not a pesticide; no federal REI)"), null);
});
