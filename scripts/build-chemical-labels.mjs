// Builds js/chemicals.js and supabase/seed-chemical-labels.sql from the reviewed CSV.
// The seed file is not a migration and is not applied to the live database.
import { readFileSync, writeFileSync } from "node:fs";
import { parsePhiDays, parseReiHours } from "../js/logic.js";

const csvPath = new URL("../supabase/chemical-labels-review.csv", import.meta.url);
const text = readFileSync(csvPath, "utf8");

function parseCsv(source) {
  const rows = [];
  let row = [];
  let cell = "";
  let quote = false;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (ch === '"') {
        if (source[i + 1] === '"') {
          cell += '"';
          i++;
        } else quote = false;
      } else cell += ch;
    } else if (ch === '"') quote = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") cell += ch;
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const [header, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  return body.map((r) => Object.fromEntries(header.map((key, i) => [key, r[i] || ""])));
}

function categoryFor(type) {
  const t = String(type || "").toLowerCase();
  if (t.includes("herbicide")) return "herbicide";
  if (t.includes("insecticide")) return "insecticide";
  if (t.includes("fungicide") || t.includes("bactericide")) return "fungicide";
  if (t.includes("nutrient") || t.includes("fertil") || t.includes("adjuvant") || t.includes("inoculant") || t.includes("tea") || t.includes("biofert")) return "foliar";
  return "other";
}

function idFor(n) {
  return `c40000${String(n).padStart(2, "0")}-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

const products = parseCsv(text).map((row, index) => {
  const n = index + 1;
  const reiNote = row["REI (grapes)"] || "";
  const phiNote = row["PHI (grapes)"] || "";
  return {
    id: idFor(n),
    name: row.Product.trim(),
    category: categoryFor(row.Type),
    maker: row.Maker || "",
    active_ingredient: row["Active ingredient(s) and %"] || "",
    epa_reg: row["EPA reg no"] || "",
    resistance_group: row["FRAC/IRAC/HRAC"] || "",
    signal_word: row["Signal word"] || "",
    rei_note: reiNote,
    phi_note: phiNote,
    phi_days: parsePhiDays(phiNote) ?? 0,
    rei_hours: parseReiHours(reiNote) ?? 0,
    rei_blank: parseReiHours(reiNote) == null && !/n\/a|not a pesticide|not required/i.test(reiNote),
    phi_blank: parsePhiDays(phiNote) == null && !/n\/a|not a pesticide|not required|^none\b|day of harvest|up to harvest/i.test(phiNote),
    grape_rate: row["Grape rate range"] || "",
    season_max: row["Max per season"] || "",
    omri: row.OMRI || "",
    ppe: row["PPE summary"] || "",
    registration_status: row["Registration status"] || "",
    label_url: row["Current label PDF"] || "",
    sds_url: row["SDS / product page"] || "",
    label_source: row.Source || "",
    sort_order: n * 10,
    is_system: true,
    archived: false,
    deleted_at: null,
  };
});

const FORM = {
  "M-Pede Insecticidal Soap": ["SL/S", true],
  "Entrust SC": ["SC/F", false],
  "Regalia Bioprotectant Concentrate": ["SC/F", true],
  "Suppress Herbicide EC": ["EC", false],
  "Venom Insecticide (dinotefuran 70 SG)": ["SP", true],
  "Switch 62.5WG": ["WDG/DF", false],
  "Acronyx 4 F": ["SC/F", false],
  "Fusilade DX Herbicide": ["EC", true],
  "Sonata ASO": ["SC/F", false],
  "OxiDate 5.0": ["SL/S", true],
  "Stargus Biofungicide (MBI-110 EP)": ["SC/F", true],
  "Serenade ASO": ["SC/F", false],
  "MetaGrow F (fungal-dominant microbe inoculant)": ["fertilizer/nutrient", true],
  "Elevate 50 WDG": ["WDG/DF", false],
  "TriTek (Brandt STS Horticultural Crop Pest Oil)": ["oil", false],
  "Brandt Lime Sulfur": ["sulfur/lime sulfur", false],
  "FE 20% Ferrous Sulfate (likely Brandt Ferrous Sulfate Crystal)": ["fertilizer/nutrient", false],
  "Maximo 360 Zinc Sulfate (log says 'Maxim(o) 360')": ["fertilizer/nutrient", false],
  "Solubor (Boron)": ["fertilizer/nutrient", false],
  "Oroboost": ["adjuvant/surfactant", false],
  "Fertibuff (likely Ferti-Buff 0-8-0)": ["water conditioner", false],
  "Illustria (ProFarm biofertilizer)": ["fertilizer/nutrient", true],
  "Compost tea": ["fertilizer/nutrient", true],
  "Boost (ambiguous)": ["unverified", true],
  "TEP Proven": ["fertilizer/nutrient", true],
  "Microthiol Disperss": ["WDG/DF", true],
  "Brandt 20-20-20 Micro": ["fertilizer/nutrient", false],
  "Alias 4F": ["SC/F", false],
  "Baythroid XL": ["EC", true],
  "Delegate WG": ["WDG/DF", false],
  "Fanfare EC (current EPA name Fanfare II E)": ["EC", false],
  "Gly Star Plus (glyphosate 41%)": ["SL/S", true],
  "Honcho Plus (glyphosate 41%)": ["SL/S", true],
  "Satellite HydroCap (Pendi HydroCap)": ["SC/F", true],
  "Inspire Super": ["EC", true],
  "Luna Experience": ["SC/F", true],
  "Luna Tranquility": ["SC/F", true],
  "MilStop": ["WP", true],
  "Movento": ["SC/F", true],
  "Pristine": ["WDG/DF", true],
  "Quintec": ["SC/F", true],
  "Rally 40 WSP": ["WSP", false],
  "Rhyme": ["SC/F", true],
  "SuffOil-X": ["oil", false],
  "Surflan A.S.": ["SC/F", false],
  "Trellis SC": ["SC/F", false],
  "Vintre (VINTRE 1e)": ["adjuvant/surfactant", false],
};
for (const product of products) {
  const found = FORM[product.name];
  if (!found) {
    console.error(`no formulation for ${product.name}`);
    process.exit(1);
  }
  product.formulation = found[0];
  product.formulation_unverified = found[1];
}
const blanks = products.filter((p) => p.rei_blank || p.phi_blank).map((p) => p.name);
console.log("blank REI or PHI label text:", blanks.join(", ") || "(none)");

if (products.length !== 47) {
  console.error(`expected 47 products, got ${products.length}`);
  process.exit(1);
}
const sources = new Set(products.map((p) => p.label_source));
for (const source of ["DA", "Merkin", "both"]) {
  if (!sources.has(source)) {
    console.error(`missing source ${source}`);
    process.exit(1);
  }
}
const long = products.filter((p) => p.name.length > 200);
if (long.length) {
  console.error(long.map((p) => p.name));
  process.exit(1);
}

writeFileSync(new URL("../js/chemicals.js", import.meta.url), `// Reviewed label list for the demo picker. All ${products.length} rows from
// supabase/chemical-labels-review.csv (DA, Merkin, and both).
// Not loaded into the live database until Aaron runs supabase/seed-chemical-labels.sql.

export const LABEL_CHEMICALS = ${JSON.stringify(products, null, 2)};

export function demoChemicals() {
  return LABEL_CHEMICALS.map((row) => ({ ...row }));
}
`);

function sqlText(value) {
  return `$$${String(value ?? "").replaceAll("$$", "$ $")}$$`;
}

function sqlValue(key, value) {
  if (key === "rei_hours" || key === "phi_days") {
    return value == null || value === "" ? "null" : String(Number(value));
  }
  if (key === "formulation_unverified") return value ? "true" : "false";
  return sqlText(value);
}

const columns = [
  "maker", "active_ingredient", "epa_reg", "resistance_group", "signal_word",
  "rei_hours", "phi_days", "rei_note", "phi_note", "grape_rate", "season_max",
  "omri", "ppe", "registration_status", "label_url", "sds_url", "label_source",
  "formulation", "formulation_unverified",
];

const values = products.map((p) => `    (${[
  sqlText(p.name),
  sqlText(p.category),
  ...columns.map((key) => sqlValue(key, p[key])),
  p.sort_order,
].join(", ")})`).join(",\n");

const update = columns.map((key) => `    ${key} = excluded.${key}`).join(",\n");

writeFileSync(new URL("../supabase/seed-chemical-labels.sql", import.meta.url), `-- NOT APPLIED. Run this only after Aaron approves loading the reviewed labels.
-- It writes the full 47-row list (DA, Merkin, and both) onto the DA Ranch vineyard.
-- Run the spray migration, then supabase/migrations/20261208230000_block_acres.sql, first.
-- This does not remove the older generic chemical rows already in the app.

insert into public.chemicals (
  vineyard_id, name, category,
  ${columns.join(", ")},
  sort_order, is_system
)
select v.id, x.name, x.category,
  ${columns.map((key) => `x.${key}`).join(", ")},
  x.sort_order, true
from public.vineyards v
join (
  values
${values}
) as x(
  name, category,
  ${columns.join(", ")},
  sort_order
) on true
where v.name = 'DA Ranch'
on conflict (vineyard_id, name) do update
set
  category = excluded.category,
${update},
  sort_order = excluded.sort_order,
  is_system = true;
`);

console.log(`wrote ${products.length} chemicals`);
