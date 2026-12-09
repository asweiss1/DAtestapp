import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { demoChemicals } from "../js/chemicals.js";
import { demoApplicators, demoCatalog, demoMixTemplates } from "../js/demo.js";
import { renderApp } from "../js/ui.js";
import {
  applyChemical,
  applyMixTemplate,
  buildReports,
  filterSprays,
  acreageSum,
  defaultRateUnit,
  sprayAcresFromTicks,
  spraySavedNotice,
  intervalCaption,
  mixPlan,
  mixLimits,
  parsePhiDays,
  parseReiHours,
  rateMath,
  reentryUntil,
  vineyardTimeNow,
  spraySite,
  tasksForBlock,
  tracksRows,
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
    spray_gpa: 50,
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

test("a missing rate is listed by the save button, and a complete spray is saved in demo", () => {
  const partial = validateSpray({
    applicator_name: "Holly Howard",
    spray_date: "2026-06-01",
    started_time: "06:00",
    blockIds: [tannat],
    total_acres: 0.52,
    crop: "Wine grapes",
    tank_gallons: 100,
    tank_count: 1,
    products: [{
      product_name: "Switch 62.5WG",
      active_ingredient: "cyprodinil",
      epa_reg: "100-953",
      amount: "",
      unit: "fl oz",
      rate_basis: "per_acre",
      rei_hours: 12,
      phi_days: 7,
      formulation: "WDG/DF",
    }],
  });
  assert.equal(partial.ok, false);
  assert.ok(partial.errors.includes("Product 1 rate is missing."));
  assert.ok(partial.fields.includes("rate_0"));
  const base = {
    session: { user: { id: "u" } },
    userId: "u",
    vineyard: { id: "v", name: "DA Ranch", timezone: "America/Phoenix", eod_time: "14:25:00" },
    role: "employee",
    year: 2026,
    online: true,
    notice: "",
    syncError: "",
    outbox: 0,
    syncing: false,
  };
  const blocks = [{ id: tannat, name: "DA Tannat", row_count: 40, acres: 0.52, sort_order: 1 }];
  const form = renderApp({
    ...base,
    route: "spray",
    param: "new",
    sprayErrors: partial.errors,
    sprayFields: partial.fields,
    sprayDraft: {
      applicator_name: "Holly Howard",
      az_license: "",
      spray_date: "2026-06-01",
      started_time: "06:00",
      blockIds: [tannat],
      site_name: "DA Ranch: DA Tannat",
      total_acres: "0.52",
      tank_gallons: "100",
      tank_count: "1",
      crop: "Wine grapes",
      application_type: "canopy",
      products: [{
        product_name: "Switch 62.5WG",
        active_ingredient: "cyprodinil",
        epa_reg: "100-953",
        amount: "",
        formulation: "WDG/DF",
        rei_hours: 12,
        phi_days: 7,
      }],
    },
    data: {
      blocks,
      tasks: [],
      labor: [],
      passes: [],
      passTasks: [],
      areas: [],
      chemicals: demoChemicals(),
      sprays: [],
      sprayBlocks: [],
      sprayProducts: [],
      applicators: demoApplicators(),
      watering: [],
      waterBlocks: [],
      weeds: [],
      profiles: [],
      members: [],
    },
  });
  assert.ok(form.indexOf("spray-save-errors") < form.indexOf("Save spray"));
  assert.match(form, /Product 1 rate is missing/);
  assert.match(form, /name="rate_0" class="bad"/);
  assert.match(form, /<form class="form" id="spray-record" novalidate>/);
  assert.match(form, /<option selected>oz<\/option>/);
  assert.equal(defaultRateUnit("WDG/DF"), "oz");
  assert.equal(defaultRateUnit("WP"), "oz");
  assert.equal(defaultRateUnit("SP"), "oz");
  assert.equal(defaultRateUnit("SC/F"), "fl oz");
  const done = validateSpray({
    applicator_name: "Holly Howard",
    az_license: "",
    spray_date: "2026-06-01",
    started_time: "06:00",
    blockIds: [tannat],
    total_acres: 0.52,
    crop: "Wine grapes",
    spray_gpa: 50,
    tank_gallons: 100,
    tank_count: 1,
    products: [{
      product_name: "Switch 62.5WG",
      active_ingredient: "cyprodinil",
      epa_reg: "100-953",
      amount: 5,
      unit: "oz",
      rate_basis: "per_acre",
      rei_hours: 12,
      phi_days: 7,
    }],
  });
  assert.equal(done.ok, true);
  const saved = renderApp({
    ...base,
    route: "sprays",
    param: "",
    notice: spraySavedNotice(true, "AZ license # is missing."),
    sprayFilter: {},
    data: {
      blocks,
      tasks: [],
      labor: [],
      sprays: [{ id: "s9", spray_date: "2026-06-01", application_type: "canopy", kind: "foliar", deleted_at: null, block_id: tannat }],
      sprayBlocks: [{ spray_id: "s9", block_id: tannat }],
      sprayProducts: [{ spray_id: "s9", product_name: "Switch 62.5WG", sort_order: 1 }],
      chemicals: [],
      applicators: demoApplicators(),
      profiles: [],
      members: [],
      passes: [],
      areas: [],
      watering: [],
      weeds: [],
    },
  });
  assert.match(saved, /Saved \(demo, not stored\)/);
  assert.match(saved, /Switch 62.5WG/);
  const src = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const mix = src.slice(src.indexOf("async function saveSprayMix"), src.indexOf("function searchSprays"));
  assert.match(mix, /paint\(\{ force: true \}\)/);
  assert.match(mix, /spraySavedNotice\(state\.demo/);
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

test("the site and the acres come from the ticked blocks", () => {
  const tannat = { name: "DA Tannat", acres: 0.52 };
  const grenach = { name: "HM Grenach", acres: 0.82 };
  const petite = { name: "DA Petite Sirah", acres: null };
  assert.equal(spraySite([tannat, grenach]), "DA Ranch: DA Tannat; House Mountain: HM Grenach");
  const summed = acreageSum([tannat, grenach, petite]);
  assert.equal(summed.acres, 1.34);
  assert.deepEqual(summed.missing, ["DA Petite Sirah"]);
});

test("ticking blocks fills total acres and skips blocks with no acreage", () => {
  const blocks = [
    { id: "tannat", name: "DA Tannat", acres: 0.52, acres_estimated: true, row_count: 40, sort_order: 1 },
    { id: "cab", name: "DA Cabernet", acres: 0.93, acres_estimated: true, row_count: 40, sort_order: 2 },
    { id: "petite", name: "DA Petite Sirah", acres: null, acres_estimated: false, row_count: 40, sort_order: 10 },
  ];
  const one = sprayAcresFromTicks(blocks, ["tannat"]);
  assert.equal(one.acres, "0.52");
  assert.deepEqual(one.missing, []);
  assert.equal(one.estimated, true);
  const mixed = sprayAcresFromTicks(blocks, ["tannat", "cab", "petite"]);
  assert.equal(mixed.acres, "1.45");
  assert.deepEqual(mixed.missing, ["DA Petite Sirah"]);
  const html = renderApp({
    route: "spray",
    param: "new",
    session: { user: { id: "u" } },
    userId: "u",
    vineyard: { id: "v", name: "DA Ranch", timezone: "America/Phoenix", eod_time: "14:25:00" },
    role: "employee",
    year: 2026,
    online: true,
    notice: "",
    syncError: "",
    outbox: 0,
    syncing: false,
    sprayDraft: {
      blockIds: ["tannat", "petite"],
      site_name: "DA Ranch: DA Tannat, DA Petite Sirah",
      total_acres: mixed.acres === "1.45" ? sprayAcresFromTicks(blocks, ["tannat", "petite"]).acres : "",
      missingAcres: ["DA Petite Sirah"],
      estimatedAcres: true,
      products: [{}],
      application_type: "canopy",
      crop: "Wine grapes",
    },
    data: {
      blocks,
      tasks: [],
      labor: [],
      passes: [],
      passTasks: [],
      areas: [],
      chemicals: [],
      sprays: [],
      sprayBlocks: [],
      sprayProducts: [],
      applicators: [],
      watering: [],
      waterBlocks: [],
      weeds: [],
      profiles: [],
      members: [],
    },
  });
  assert.match(html, /id="spray-acres"[^>]*value="0\.52"/);
  assert.match(html, /id="acres-note"[^>]*>DA Petite Sirah: no acreage\./);
  assert.match(html, /id="acres-estimate"[^>]*>approx\. from map/);
  assert.match(html, /value="tannat"[^>]*checked/);
  const src = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.match(src, /raw\?\.name === "block"/);
  assert.match(src, /act === "ranch-all"[\s\S]*paint\(\{ force: true \}\)/);
  assert.match(src, /function applyTemplate[\s\S]*syncDraftAcres/);
});

test("new time fields are labeled and start is rounded to five minutes", () => {
  assert.equal(vineyardTimeNow("America/Phoenix", new Date("2026-06-01T19:02:00.000Z")), "12:00");
  assert.equal(vineyardTimeNow("America/Phoenix", new Date("2026-06-01T19:03:00.000Z")), "12:05");
  const base = {
    session: { user: { id: "u" } },
    userId: "u",
    vineyard: { id: "v", name: "DA Ranch", timezone: "America/Phoenix", eod_time: "14:25:00" },
    year: 2026,
    online: true,
    notice: "",
    syncError: "",
    outbox: 0,
    syncing: false,
    sprayDraft: { products: [{}], blockIds: [], application_type: "canopy", crop: "Wine grapes" },
    data: {
      blocks: [{ id: "b", name: "DA Tannat", row_count: 40, acres: 0.52, sort_order: 1 }],
      tasks: [],
      labor: [],
      passes: [],
      areas: [],
      chemicals: [],
      sprays: [],
      sprayBlocks: [],
      sprayProducts: [],
      sprayTemplates: [{ id: "t1", name: "Spring nutrients + sulfur (Apr 9, 2026 mix)", deleted_at: null }],
      applicators: [],
      watering: [],
      weeds: [],
      profiles: [],
      members: [],
    },
  };
  for (const role of ["employee", "manager"]) {
    const html = renderApp({ ...base, route: "spray", param: "new", role });
    const license = html.indexOf('name="az_license"');
    const button = html.indexOf("Use a saved mix");
    const blocks = html.indexOf('id="spray-blocks"');
    assert.ok(license >= 0 && license < button && button < blocks, role);
    assert.match(html, /class="big template-open"/);
    assert.match(html, />Start time</);
    assert.match(html, />End time</);
    assert.match(html, /name="start" type="time" value="\d{2}:\d{2}"/);
    const open = renderApp({ ...base, route: "spray", param: "new", role, showTemplates: true });
    assert.match(open, /data-act="use-template" data-id="t1"/);
    assert.match(open, /Spring nutrients \+ sulfur/);
  }
  const water = renderApp({ ...base, route: "irrigation", role: "employee" });
  assert.match(water, />Hours</);
  assert.match(water, /Choose hours/);
});

test("choosing a saved mix fills the products and keeps the ticked blocks", () => {
  const next = applyMixTemplate({
    blockIds: ["b-grenach"],
    applicator_id: "elliot",
    products: [{}],
    application_type: "herbicide",
    spray_gpa: "",
    tank_gallons: "",
    crop: "Wine grapes",
  }, demoMixTemplates()[0]);
  assert.deepEqual(next.blockIds, ["b-grenach"]);
  assert.equal(next.applicator_id, "elliot");
  assert.equal(next.application_type, "canopy");
  assert.equal(next.spray_gpa, "50");
  assert.equal(next.tank_gallons, "100");
  assert.deepEqual(next.products.map((row) => [row.product_name, row.amount, row.unit, row.rate_basis]), [
    ["Fertibuff (likely Ferti-Buff 0-8-0)", "1", "qt", "per_100_gal"],
    ["Puric", "8", "fl oz", "per_100_gal"],
    ["Albion Metalosate Zinc Plus", "1", "qt", "per_100_gal"],
    ["Solubor (Boron)", "1.25", "lb", "per_100_gal"],
    ["Microthiol Disperss", "3", "lb", "per_100_gal"],
  ]);
  const filled = renderApp({
    session: { user: { id: "u" } },
    userId: "u",
    role: "employee",
    vineyard: { id: "v", name: "DA Ranch", timezone: "America/Phoenix", eod_time: "14:25:00" },
    year: 2026,
    online: true,
    notice: "",
    syncError: "",
    outbox: 0,
    syncing: false,
    route: "spray",
    param: "new",
    sprayDraft: next,
    data: {
      blocks: [{ id: "b-grenach", name: "HM Grenach", row_count: 20, acres: 0.7, sort_order: 1 }],
      tasks: [],
      labor: [],
      passes: [],
      areas: [],
      chemicals: [],
      sprays: [],
      sprayBlocks: [],
      sprayProducts: [],
      sprayTemplates: demoMixTemplates(),
      applicators: [],
      watering: [],
      weeds: [],
      profiles: [],
      members: [],
    },
  });
  assert.match(filled, /name="spray_gpa"[^>]*value="50"/);
  assert.match(filled, /name="tank_gallons"[^>]*value="100"/);
  assert.match(filled, /value="Fertibuff \(likely Ferti-Buff 0-8-0\)"/);
  assert.match(filled, /value="Microthiol Disperss"/);
  assert.match(filled, /value="b-grenach"[^>]*checked/);
  const src = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.match(src, /act === "use-template"[\s\S]*applyTemplate\(el\.dataset\.id/);
  assert.match(src, /function applyTemplate[\s\S]*readSprayDraft\(\)/);
});

test("the rate is multiplied by acres, by tank water, or by tank count", () => {
  const perAcre = rateMath({ amount: 32, unit: "fl oz", rate_basis: "per_acre" }, { total_acres: 4.2 });
  assert.equal(perAcre.line, "32 fl oz/acre × 4.2 acres = 134.4 fl oz (1.05 gal)");
  const perHundred = rateMath({ amount: 2, unit: "fl oz", rate_basis: "per_100_gal" }, { tank_gallons: 100, tank_count: 2 });
  assert.equal(perHundred.totalQty, 4);
  assert.equal(perHundred.perTankQty, 2);
  const perTank = rateMath({ amount: 3, unit: "oz", rate_basis: "per_tank" }, { tank_count: 4 });
  assert.equal(perTank.totalQty, 12);
  assert.match(perTank.line, /3 oz\/tank × 4 tanks/);
  assert.match(rateMath({ amount: 1, unit: "fl oz", rate_basis: "per_100_gal" }, {}).message, /tank size and number of tanks/);
});

test("the final mix follows the tank-mixing order and keeps the water steps", () => {
  const steps = mixPlan([
    { product_name: "Oroboost", formulation: "adjuvant/surfactant" },
    { product_name: "Rally", formulation: "WSP" },
    { product_name: "Switch", formulation: "WDG/DF" },
    { product_name: "Entrust", formulation: "SC/F" },
    { product_name: "Fanfare", formulation: "EC" },
    { product_name: "Boost", formulation: "unverified", formulation_unverified: true },
  ]);
  assert.deepEqual(steps.filter((step) => step.kind === "product").map((step) => step.text), [
    "Rally", "Switch", "Entrust", "Fanfare", "Oroboost", "Boost",
  ]);
  assert.match(steps[0].text, /1\/2 to 2\/3/);
  assert.match(steps.at(-1).text, /Top off/);
  assert.equal(steps.find((step) => step.text === "Boost").unverified, true);
});

test("every label row has an REI and PHI number, and a blank label is reported", () => {
  const rows = demoChemicals();
  assert.ok(rows.every((row) => Number.isFinite(row.rei_hours) && Number.isFinite(row.phi_days)));
  assert.deepEqual(rows.filter((row) => row.rei_blank || row.phi_blank).map((row) => row.name), ["Boost (ambiguous)"]);
  const oro = rows.find((row) => row.name === "Oroboost");
  assert.equal(oro.rei_hours, 0);
  assert.equal(oro.phi_days, 0);
  assert.equal(intervalCaption(oro, "rei"), "None on label (adjuvant)");
  assert.equal(parseReiHours("4 h"), 4);
  assert.equal(parsePhiDays("0"), 0);
});

test("a block's foliar tab is history, with a link that pre-ticks that block", () => {
  const html = renderApp({
    route: "block",
    param: tannat,
    tab: "foliar",
    session: { user: { id: "u" } },
    userId: "u",
    vineyard: { id: "v", name: "DA Ranch", timezone: "America/Phoenix", eod_time: "14:25:00" },
    role: "employee",
    year: 2026,
    online: true,
    notice: "",
    syncError: "",
    outbox: 0,
    syncing: false,
    data: {
      blocks: [{ id: tannat, name: "DA Tannat", variety: "Tannat", row_count: 40, sort_order: 1 }],
      tasks: [],
      labor: [],
      passes: [],
      passTasks: [],
      areas: [],
      chemicals: [],
      sprays: [{
        id: "old",
        season_year: 2026,
        block_id: tannat,
        kind: "foliar",
        spray_date: "2026-05-01",
        chemical_name: "Sulfur",
        rate: "3 lb",
        applicator_name: "Holly Howard",
      }],
      sprayBlocks: [],
      sprayProducts: [],
      watering: [{ id: "w", season_year: 2026, block_id: tannat, log_date: "2026-06-02", hours: 4, irrigation_type: "fertigation", notes: "" }],
      waterBlocks: [],
      weeds: [],
      profiles: [],
      members: [],
      quotes: [],
      facts: [],
    },
  });
  assert.match(html, /Sulfur/);
  assert.match(html, /Holly Howard/);
  assert.match(html, /Log a spray/);
  assert.match(html, new RegExp(`#/spray/new\\?block=${tannat}`));
  assert.doesNotMatch(html, /id="spray-form"/);
  assert.doesNotMatch(html, /Log pass/);
  const water = renderApp({
    route: "block",
    param: tannat,
    tab: "water",
    session: { user: { id: "u" } },
    userId: "u",
    vineyard: { id: "v", name: "DA Ranch", timezone: "America/Phoenix", eod_time: "14:25:00" },
    role: "employee",
    year: 2026,
    online: true,
    notice: "",
    syncError: "",
    outbox: 0,
    syncing: false,
    data: {
      blocks: [{ id: tannat, name: "DA Tannat", row_count: 40 }],
      tasks: [],
      labor: [],
      sprays: [],
      watering: [{ id: "w", season_year: 2026, block_id: tannat, log_date: "2026-06-02", hours: 4, irrigation_type: "fertigation", notes: "" }],
      waterBlocks: [],
      weeds: [],
      quotes: [],
      facts: [],
    },
  });
  assert.match(water, /Fertigation \(older record\)/);
  assert.match(water, /Log irrigation/);
  assert.doesNotMatch(water, /id="add-water"/);
  assert.doesNotMatch(water, /fertigation"><option|name="irrigation_type"/);
});

test("General Vineyard Tasks has its own tasks and is outside select-all", () => {
  const catalog = demoCatalog();
  const general = catalog.blocks.find((row) => row.name === "General Vineyard Tasks");
  const vine = catalog.blocks.find((row) => row.name === "DA Tannat");
  assert.deepEqual(tasksForBlock(catalog.tasks, general.id).map((row) => row.label), [
    "Fence work / repair",
    "Tree and vegetation removal",
  ]);
  assert.equal(tasksForBlock(catalog.tasks, vine.id).some((row) => row.label === "Leaf pulling"), true);
  assert.equal(tasksForBlock(catalog.tasks, vine.id).some((row) => row.label === "Fence work / repair"), false);
  const summed = acreageSum([vine, general]);
  assert.equal(summed.acres, 0.52);
  assert.deepEqual(summed.missing, ["General Vineyard Tasks"]);
  const html = renderApp({
    route: "irrigation",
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
    preBlock: "",
    data: {
      blocks: catalog.blocks,
      tasks: catalog.tasks,
      labor: [],
      areas: [],
      sprays: [],
      watering: [],
      weeds: [],
    },
  });
  assert.match(html, /General Vineyard Tasks/);
  assert.match(html, /Select all DA Ranch/);
  assert.match(html, /data-ranch="Other"/);
  assert.doesNotMatch(html, /Select all Other/);
  assert.doesNotMatch(html, /name="irrigation_type"/);
  const weeds = renderApp({
    route: "block",
    param: vine.id,
    tab: "weeds",
    session: { user: { id: "u" } },
    userId: "u",
    vineyard: { id: "v", name: "DA Ranch", timezone: "America/Phoenix", eod_time: "14:25:00" },
    role: "employee",
    year: 2026,
    online: true,
    notice: "",
    syncError: "",
    outbox: 0,
    syncing: false,
    data: {
      blocks: [vine],
      tasks: catalog.tasks,
      labor: [],
      sprays: [],
      watering: [],
      weeds: [],
      quotes: [],
      facts: [],
    },
  });
  assert.match(weeds, /Weed Whacking/);
  const report = buildReports({
    year: 2026,
    blocks: [vine],
    tasks: [{ id: "d2000011-0000-4000-8000-000000000011", label: "Fence work / repair", slug: "fence-work-repair" }],
    passes: [],
    rows: [],
    sprays: [],
    watering: [],
    weeds: [{ block_id: vine.id, season_year: 2026, log_date: "2026-06-01", hours: 1, notes: "" }],
    samples: [],
    labor: [{ entry_kind: "task", task_id: "d2000011-0000-4000-8000-000000000011", block_id: general.id, user_id: "u", season_year: 2026, work_date: "2026-06-01", hours: 2 }],
    contractors: [],
  });
  assert.match(report.blocks.text, /Weed whacking/);
  assert.match(report.blocks.csv, /Weed Whacking/);
  assert.match(report.labor.text, /Fence work \/ repair|2/);
});

test("vine blocks share row tasks and two whole-block tasks", () => {
  const catalog = demoCatalog();
  const vine = catalog.blocks.find((row) => row.name === "DA Tannat");
  const general = catalog.blocks.find((row) => row.name === "General Vineyard Tasks");
  const labels = tasksForBlock(catalog.tasks, vine.id).map((row) => row.label);
  for (const label of ["Irrigation repair", "Fence work", "Planting/replanting", "Compost spreading", "Leaf pulling"]) {
    assert.equal(labels.includes(label), true, label);
  }
  assert.equal(labels.includes("Fence work / repair"), false);
  assert.equal(tasksForBlock(catalog.tasks, general.id).some((row) => row.label === "Irrigation repair"), false);
  const repair = catalog.tasks.find((row) => row.label === "Irrigation repair");
  const planting = catalog.tasks.find((row) => row.label === "Planting/replanting");
  assert.equal(tracksRows(repair), false);
  assert.equal(tracksRows(planting), true);
  assert.equal(tracksRows(catalog.tasks.find((row) => row.label === "Leaf pulling")), true);
  const page = renderApp({
    route: "task",
    param: `${vine.id}/${repair.id}`,
    session: { user: { id: "u" } },
    userId: "u",
    vineyard: { id: "v", name: "DA Ranch", timezone: "America/Phoenix", eod_time: "14:25:00" },
    role: "employee",
    year: 2026,
    online: true,
    notice: "",
    syncError: "",
    outbox: 0,
    syncing: false,
    data: {
      blocks: [vine],
      tasks: catalog.tasks,
      labor: [],
      rows: [],
      contractors: [],
      samples: [],
      quotes: [],
      facts: [],
    },
  });
  assert.match(page, /whole block/i);
  assert.match(page, /Mark done/);
  assert.match(page, /name="hours"/);
  assert.match(page, /name="notes"/);
  assert.doesNotMatch(page, /class="row-btn"/);
  const plantingPage = renderApp({
    route: "task",
    param: `${vine.id}/${planting.id}`,
    session: { user: { id: "u" } },
    userId: "u",
    vineyard: { id: "v", name: "DA Ranch", timezone: "America/Phoenix", eod_time: "14:25:00" },
    role: "employee",
    year: 2026,
    online: true,
    notice: "",
    syncError: "",
    outbox: 0,
    syncing: false,
    data: {
      blocks: [vine],
      tasks: catalog.tasks,
      labor: [],
      rows: [],
      contractors: [],
      samples: [],
      quotes: [],
      facts: [],
    },
  });
  assert.match(plantingPage, /row-btn/);
  assert.match(plantingPage, /of 40 complete/);
});

test("foliar and soil PHI lines stay distinct", () => {
  assert.equal(parsePhiDays("Foliar: 1 day. Soil/drip: 28 days.", "canopy"), 1);
  assert.equal(parsePhiDays("Foliar: 1 day. Soil/drip: 28 days.", "fertigation"), 28);
  assert.equal(parsePhiDays("0 days (label: may be applied up to harvest)"), 0);
  assert.equal(parseReiHours("n/a (not a pesticide; no federal REI)"), null);
});
