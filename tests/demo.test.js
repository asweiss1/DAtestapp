import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { allowsServiceWorker, demoCatalog, demoCrew, demoPay } from "../js/demo.js";
import { laborCostFromWages } from "../js/logic.js";
import { renderApp } from "../js/ui.js";

// Copied from public.blocks / public.tasks / public.areas on project
// skpburnqszcrwuftizsw. Spellings stay as stored. plant_count is null on every block.
const BLOCKS = [
  ["DA Tannat", "Tannat", 40, null, 1],
  ["DA Cabernet", "Cabernet", 40, null, 2],
  ["DA Tempranillo", "Tempranillo", 40, null, 3],
  ["DA Malvasia", "Malvasia Bianca", 40, null, 4],
  ["DA Greco de Tuffo", "Greco de Tuffo", 40, null, 5],
  ["DA Syrah", "Syrah", 40, null, 6],
  ["DA Vermentino", "Vermentino", 40, null, 7],
  ["DA Counois", "Counois", 40, null, 8],
  ["DA Seyval Blanc", "Seyval Blanc", 40, null, 9],
  ["DA Petite Sirah", "Petite Sirah", 40, null, 10],
  ["HM Petit Sirah", "Petit Sirah", 40, null, 11],
  ["HM Toraldego", "Teroldego", 40, null, 12],
  ["HM Syrah 525", "Syrah 525", 40, null, 13],
  ["HM Syrah 471", "Syrah 471", 40, null, 14],
  ["HM Grenach", "Grenach", 40, null, 15],
  ["General Vineyard Tasks", "", 40, null, 16],
];

const TASKS = [
  ["long-pruning", "Long pruning", 1],
  ["short-pruning", "Short pruning", 2],
  ["shoot-thinning", "Shoot thinning", 3],
  ["lateral-pulling", "Lateral pulling", 4],
  ["leaf-pulling", "Leaf pulling", 5],
  ["fruit-drop", "Fruit drop", 6],
  ["rot-removal", "Rot removal", 7],
  ["bird-nets-up", "Bird nets up", 8],
  ["bird-nets-removed", "Bird nets removed", 9],
  ["harvest", "Harvest", 10],
  ["irrigation-repair", "Irrigation repair", 13],
  ["fence-work", "Fence work", 14],
  ["planting-replanting", "Planting/replanting", 15],
  ["compost-spreading", "Compost spreading", 16],
];

function screen(role, route, extra = {}) {
  const catalog = demoCatalog();
  return {
    route,
    param: extra.param || (route === "block" ? catalog.blocks[0]?.id || "" : ""),
    session: { user: { id: "u1", email: "crew@da.test" } },
    userId: "u1",
    profile: { id: "u1", display_name: role === "manager" ? "Morgan" : role === "developer" ? "Aaron" : "Ada", theme: "sage" },
    vineyard: { id: "v1", name: "DA Ranch", timezone: "America/Phoenix", eod_time: "14:25:00", edit_window_days: 3 },
    role,
    year: 2026,
    tab: "tasks",
    online: true,
    outbox: 0,
    syncing: false,
    notice: "",
    syncError: "",
    payShown: extra.payShown || false,
    modal: null,
    flow: extra.flow || { step: "place", crew: {} },
    data: {
      blocks: catalog.blocks,
      tasks: catalog.tasks,
      areas: catalog.areas,
      passes: [],
      passTasks: [],
      chemicals: [],
      labor: [],
      rows: [],
      sprays: [],
      watering: [],
      weeds: [],
      samples: [],
      equipment: [],
      serviceTypes: [],
      serviceLogs: [],
      contractors: [],
      members: [
        { id: "m1", user_id: "u1", role, active: true },
        { id: "m2", user_id: "sam", role: "employee", active: true },
      ],
      profiles: [
        { id: "u1", display_name: role === "manager" ? "Morgan" : role === "developer" ? "Aaron" : "Ada" },
        { id: "sam", display_name: "Sam" },
      ],
      invites: [],
      wages: role === "manager" ? [{ id: "w1", user_id: "sam", hourly_rate: 18, effective_from: "2026-01-01" }] : [],
      bugs: [],
      seasons: [],
      quotes: [],
      facts: [],
      notes: [],
    },
  };
}

test("demo catalog is the stored block, task, and area lists", () => {
  const catalog = demoCatalog();
  assert.deepEqual(
    catalog.blocks.map((row) => [row.name, row.variety, row.row_count, row.plant_count, row.sort_order]),
    BLOCKS,
  );
  assert.deepEqual(
    catalog.tasks.filter((row) => !row.block_id).map((row) => [row.slug, row.label, row.sort_order]),
    TASKS,
  );
  assert.deepEqual(
    catalog.tasks.filter((row) => row.block_id).map((row) => row.label),
    ["Fence work / repair", "Tree and vegetation removal"],
  );
  assert.deepEqual(
    catalog.areas.map((row) => [row.name, row.kind, row.is_system, row.sort_order]),
    [["Non-field work", "non_field", true, 0]],
  );
  const dumped = JSON.stringify(catalog);
  assert.doesNotMatch(dumped, /hourly_rate|email|display_name|wage/i);
  for (const row of [...catalog.blocks, ...catalog.tasks, ...catalog.areas]) {
    assert.equal(row.archived, false);
    assert.equal(row.deleted_at, null);
    assert.equal(row.vineyard_id, undefined);
  }
});

test("employee, manager, and developer demo screens list every block and task", () => {
  const { blocks, tasks } = demoCatalog();
  for (const role of ["employee", "manager", "developer"]) {
    const home = renderApp(screen(role, "home"));
    const place = renderApp(screen(role, "work"));
    const taskStep = renderApp(screen(role, "work", {
      flow: { step: "task", blockId: blocks[0].id, crew: {} },
    }));
    const block = renderApp(screen(role, "block", { param: blocks[0].id }));
    for (const [name, variety, rows] of BLOCKS) {
      assert.ok(home.includes(name), `${role} home missing ${name}`);
      assert.ok(home.includes(`${rows} rows`), `${role} home missing row count`);
      assert.ok(home.includes(variety), `${role} home missing ${variety}`);
      assert.ok(place.includes(name), `${role} place picker missing ${name}`);
    }
    assert.ok(place.includes("Non-field work"), `${role} place picker missing area`);
    const vineTasks = tasks.filter((row) => !row.block_id);
    const taskButtons = taskStep.match(/data-act="pick-task"/g) || [];
    assert.equal(taskButtons.length, vineTasks.length, `${role} task picker count`);
    for (const [, label] of TASKS) {
      assert.ok(taskStep.includes(`>${label}<`) || taskStep.includes(`>${label}</strong>`), `${role} task picker missing ${label}`);
      assert.ok(block.includes(label), `${role} block tasks tab missing ${label}`);
    }
    assert.equal(block.includes("Fence work / repair"), false);
    assert.equal(home.includes("Current wage"), false);
    assert.equal(taskStep.includes("Current wage"), false);
    assert.equal(taskStep.includes("$18"), false);
  }
  const crew = renderApp(screen("manager", "crew"));
  assert.match(crew, /Sam/);
  assert.match(crew, /\$ ••••/);
  assert.doesNotMatch(crew, /\$18\.00/);
  const shown = renderApp(screen("manager", "crew", { payShown: true }));
  assert.match(shown, /\$18\.00/);
  const employeeCrew = renderApp(screen("employee", "crew"));
  assert.doesNotMatch(employeeCrew, /\$18|Current wage|Hourly wage|Show pay/);
});

test("the task crew list has Elliot, Holly, Nick Pecor, and Aaron, with demo pay hidden", () => {
  assert.deepEqual(demoCrew().map((row) => row.display_name), ["Elliot Stephens", "Holly Howard", "Nick Pecor", "Aaron"]);
  assert.ok(demoPay().every((row) => /Demo pay, not a real wage/.test(row.demo_note)));
  const people = demoCrew();
  const data = {
    ...screen("manager", "home").data,
    members: people.map((row, index) => ({ id: `m${index}`, user_id: row.id, role: "employee", active: true })),
    profiles: people.map((row) => ({ id: row.id, display_name: row.display_name })),
    wages: demoPay().filter((row) => row.user_id !== "66666666-6666-4666-8666-666666666666"),
    labor: [{
      id: "job",
      user_id: "u1",
      entry_kind: "open",
      ended_at: null,
      task_id: "t1",
      block_id: people[0].id,
      started_at: "2026-06-15T15:00:00.000Z",
      pause_seconds: 0,
    }],
  };
  const home = renderApp({ ...screen("manager", "home"), userId: "u1", data });
  for (const name of ["Elliot Stephens", "Holly Howard", "Nick Pecor", "Aaron"]) {
    assert.match(home, new RegExp(name));
  }
  const crew = renderApp({ ...screen("manager", "crew"), userId: "u1", data });
  assert.match(crew, /\$ ••••/);
  assert.match(crew, /Show pay/);
  assert.match(crew, /Demo pay, not a real wage/);
  assert.doesNotMatch(crew, /\$18\.00/);
  const open = renderApp({ ...screen("manager", "crew", { payShown: true }), userId: "u1", data });
  assert.match(open, /\$18\.00/);
  const employee = renderApp({ ...screen("employee", "crew"), userId: "u1", data });
  assert.doesNotMatch(employee, /\$18|Show pay|Current wage|\$ ••••/);
});

test("demo crew pay is $18 an hour and labor cost uses it", () => {
  const pay = demoPay();
  assert.equal(pay.length, 5);
  for (const row of pay) assert.equal(row.hourly_rate, 18);
  const elliot = "d6000001-0000-4000-8000-000000000001";
  const rows = laborCostFromWages({
    year: 2026,
    labor: [{ season_year: 2026, entry_kind: "task", task_id: "t1", user_id: elliot, work_date: "2026-11-20", hours: 2.5 }],
    wages: pay,
  });
  assert.equal(rows[0].group_kind, "task");
  assert.equal(rows[0].cost, 45);
  const hidden = renderApp(screen("manager", "crew"));
  assert.match(hidden, /\$ ••••/);
  assert.doesNotMatch(hidden, /\$18\.00/);
  const employee = renderApp(screen("employee", "export"));
  assert.match(employee, /hours, not wages or cost/);
  assert.doesNotMatch(employee, /\$18\.00/);
});

test("demo loads the catalog in memory and skips the service worker off GitHub Pages", () => {
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const start = app.slice(app.indexOf("function startDemo"), app.indexOf("async function startAuth"));
  assert.match(start, /demoCatalog\(/);
  assert.match(start, /demoPay\(/);
  assert.match(readFileSync(new URL("../js/demo.js", import.meta.url), "utf8"), /hourly_rate: 18/);
  assert.match(start, /"Ada"/);
  assert.match(start, /"Morgan"/);
  assert.match(start, /"Aaron"/);
  assert.match(start, /"Sam"/);
  assert.doesNotMatch(start, /\.from\(|\.select\(|rpc\(/);
  assert.match(app, /allowsServiceWorker\(location\.hostname\)/);
  assert.equal(allowsServiceWorker("asweiss1.github.io"), true);
  assert.equal(allowsServiceWorker("localhost"), true);
  assert.equal(allowsServiceWorker("127.0.0.1"), true);
  assert.equal(allowsServiceWorker("raw.githack.com"), false);
  assert.equal(allowsServiceWorker("cdn.jsdelivr.net"), false);
});
