// Pure vineyard rules: time, closing a job, legacy import, and exports.
// No network and no DOM, so the phone and the tests share one copy.

export function slugify(label) {
  const s = String(label || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return s || "item";
}

export function zonedParts(date, timeZone) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts = {};
  for (const p of fmt.formatToParts(date)) parts[p.type] = p.value;
  let hour = Number(parts.hour);
  let day = Number(parts.day);
  let month = Number(parts.month);
  let year = Number(parts.year);
  if (hour === 24) {
    hour = 0;
    const next = addCalendarDays(year, month, day, 1);
    year = next.y;
    month = next.m;
    day = next.d;
  }
  return {
    year,
    month,
    day,
    hour,
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

export function addCalendarDays(year, month, day, n) {
  const dt = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day) + Number(n)));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

export function zonedTimeToUtc(year, month, day, hour, minute, second, timeZone) {
  let utc = Date.UTC(year, month - 1, day, hour, minute, second || 0);
  for (let i = 0; i < 4; i++) {
    const p = zonedParts(new Date(utc), timeZone);
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    const desired = Date.UTC(year, month - 1, day, hour, minute, second || 0);
    const diff = desired - asUtc;
    if (diff === 0) break;
    utc += diff;
  }
  return new Date(utc);
}

export function parseEod(eodTime) {
  const bits = String(eodTime || "14:25").split(":");
  return {
    h: Number(bits[0]) || 0,
    m: Number(bits[1]) || 0,
    s: Number(bits[2]) || 0,
  };
}

export function vineyardToday(timeZone, now = new Date()) {
  const p = zonedParts(now, timeZone);
  return isoDate(p.year, p.month, p.day);
}

export function applyMixTemplate(draft, template) {
  if (!draft || !template) return draft;
  let products = [];
  const raw = template.products_json;
  if (Array.isArray(raw)) products = raw;
  else {
    try { products = JSON.parse(raw || "[]"); } catch { products = []; }
  }
  if (!Array.isArray(products)) products = [];
  return {
    ...draft,
    application_type: template.application_type || draft.application_type,
    spray_gpa: template.spray_gpa || draft.spray_gpa,
    tank_gallons: template.tank_gallons || draft.tank_gallons,
    crop: template.crop || draft.crop,
    blockIds: [...(draft.blockIds || [])],
    products: products.length ? products.map((row) => ({ ...row })) : (draft.products || []).map((row) => ({ ...row })),
  };
}

export function vineyardTimeNow(timeZone, now = new Date()) {
  const p = zonedParts(now, timeZone);
  const rounded = Math.round((p.hour * 60 + p.minute) / 5) * 5;
  const minutes = ((rounded % 1440) + 1440) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function seasonYear(timeZone, now = new Date()) {
  return zonedParts(now, timeZone).year;
}

export function isoDate(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function eodCloseInstant(startedAt, timeZone, eodTime) {
  const start = new Date(startedAt);
  const parts = zonedParts(start, timeZone);
  const eod = parseEod(eodTime);
  let close = zonedTimeToUtc(parts.year, parts.month, parts.day, eod.h, eod.m, eod.s, timeZone);
  if (start.getTime() >= close.getTime()) {
    const next = addCalendarDays(parts.year, parts.month, parts.day, 1);
    close = zonedTimeToUtc(next.y, next.m, next.d, eod.h, eod.m, eod.s, timeZone);
  }
  return close;
}

export function editCutoffDate(timeZone, windowDays, now = new Date()) {
  const p = zonedParts(now, timeZone);
  const cut = addCalendarDays(p.year, p.month, p.day, -Number(windowDays || 0));
  return isoDate(cut.y, cut.m, cut.d);
}

export function hoursBetween(startIso, endIso, pauseSeconds = 0) {
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  const hours = ms / 3600000 - Number(pauseSeconds || 0) / 3600;
  return round3(Math.max(0, hours));
}

export function round3(n) {
  return Math.round((Number(n) + Number.EPSILON) * 1000) / 1000;
}

export function effectivePauseSeconds(job, at) {
  let pause = Number(job.pause_seconds || 0);
  if (job.paused_at) {
    const extra = (new Date(at).getTime() - new Date(job.paused_at).getTime()) / 1000;
    if (extra > 0) pause += extra;
  }
  return Math.round(pause);
}

export function elapsedSeconds(job, now = new Date()) {
  const end = job.paused_at ? new Date(job.paused_at) : new Date(now);
  const start = new Date(job.started_at);
  const pause = Number(job.pause_seconds || 0);
  return Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000) - pause);
}

export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function formatHours(hours) {
  if (hours == null || hours === "") return "";
  const n = round3(hours);
  if (!Number.isFinite(n)) return "";
  const text = n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  return text;
}

export function splitHours(total, count) {
  const n = Number(count);
  const t = round3(total || 0);
  if (!n || n < 1) return [];
  const base = Math.floor((t / n) * 1000) / 1000;
  const slices = Array(n).fill(base);
  const used = round3(base * (n - 1));
  slices[n - 1] = round3(t - used);
  return slices;
}

export function jobsToAutoclose(jobs, now, timeZone, eodTime) {
  const out = [];
  const nowMs = new Date(now).getTime();
  for (const job of jobs || []) {
    if (job.deleted_at || job.ended_at || job.entry_kind !== "open") continue;
    const closeAt = eodCloseInstant(job.started_at, timeZone, eodTime);
    if (nowMs >= closeAt.getTime()) out.push({ job, at: closeAt.toISOString() });
  }
  return out;
}

export function closeOpenJob({
  job,
  at,
  completion = null,
  rowEnd = null,
  passTaskIds = [],
  reason = "tap",
  markProgress = true,
  uuid = () => crypto.randomUUID(),
}) {
  const pause = effectivePauseSeconds(job, at);
  const total = hoursBetween(job.started_at, at, pause);
  const closedAt = new Date(at).toISOString();
  const endRow = rowEnd == null || rowEnd === "" ? null : Number(rowEnd);
  const status = completion || null;
  const crewJobId = job.crew_job_id || job.id;
  const common = {
    vineyard_id: job.vineyard_id,
    user_id: job.user_id,
    logged_by: job.logged_by || job.user_id,
    season_year: job.season_year,
    work_date: job.work_date,
    block_id: job.block_id || null,
    area_id: job.area_id || null,
    pass_id: job.pass_id || null,
    crew_job_id: crewJobId,
    row_start: job.row_start == null ? null : Number(job.row_start),
    row_end: endRow,
    row_status: status,
    started_at: job.started_at,
    ended_at: closedAt,
    pause_seconds: pause,
    paused_at: null,
    close_reason: reason,
    source: job.source || "taps",
    notes: job.notes || "",
    deleted_at: null,
    client_updated_at: closedAt,
  };

  let labor;
  if (!job.pass_id) {
    labor = [{
      ...common,
      id: job.id,
      task_id: job.task_id,
      pass_group_id: null,
      entry_kind: "task",
      hours: total,
    }];
  } else {
    const ids = passTaskIds.slice();
    const slices = splitHours(total, ids.length || 1);
    const groupId = job.id;
    labor = [{
      ...common,
      id: job.id,
      task_id: null,
      pass_group_id: groupId,
      entry_kind: "pass_total",
      hours: total,
    }];
    ids.forEach((taskId, i) => {
      labor.push({
        ...common,
        id: uuid(),
        task_id: taskId,
        pass_group_id: groupId,
        entry_kind: "pass_slice",
        hours: slices[i] ?? 0,
      });
    });
  }

  const taskIds = job.pass_id ? passTaskIds.slice() : job.task_id ? [job.task_id] : [];
  const progress = [];
  if (markProgress && job.block_id && status && job.row_start != null && endRow != null) {
    const lo = Math.min(Number(job.row_start), endRow);
    const hi = Math.max(Number(job.row_start), endRow);
    for (const taskId of taskIds) {
      for (let n = lo; n <= hi; n++) {
        progress.push({
          id: uuid(),
          vineyard_id: job.vineyard_id,
          season_year: job.season_year,
          block_id: job.block_id,
          task_id: taskId,
          row_number: n,
          status,
          updated_by: job.user_id,
          client_updated_at: closedAt,
        });
      }
    }
  }
  return { labor, progress, hours: total };
}

function uuidBytes(id) {
  const hex = String(id || "").replace(/-/g, "");
  if (!/^[0-9a-fA-F]{32}$/.test(hex)) return null;
  const out = [];
  for (let i = 0; i < 16; i++) out.push(parseInt(hex.slice(i * 2, i * 2 + 2), 16));
  return out;
}

function bytesToUuid(bytes) {
  const hex = bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// Same id on every phone for one person on one shared job.
export function crewMemberEntryId(crewJobId, userId) {
  const a = uuidBytes(crewJobId);
  const b = uuidBytes(userId);
  if (!a || !b) return null;
  const out = a.map((byte, i) => byte ^ b[i]);
  out[6] = (out[6] & 0x0f) | 0x50;
  out[8] = (out[8] & 0x3f) | 0x80;
  return bytesToUuid(out);
}

function earlierIso(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  return String(a) <= String(b) ? a : b;
}

function laterIso(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  return String(a) >= String(b) ? a : b;
}

// Two phones may both add, check off, or end the same person. Keep one interval:
// the earlier join and the earlier leave. A later leave does not add time.
export function mergeCrewEntry(current, incoming) {
  if (!current) return incoming;
  if (!incoming) return current;
  if (current.entry_kind === "pass_slice" || incoming.entry_kind === "pass_slice") return incoming.id === current.id ? incoming : current;
  if (!current.crew_job_id && !incoming.crew_job_id) return incoming;
  const started = earlierIso(current.started_at, incoming.started_at);
  const ended = earlierIso(current.ended_at, incoming.ended_at);
  const pause = Math.max(Number(current.pause_seconds) || 0, Number(incoming.pause_seconds) || 0);
  const pausedAt = ended ? null : earlierIso(current.paused_at, incoming.paused_at);
  const endOwner = !ended
    ? (laterIso(current.client_updated_at, incoming.client_updated_at) === String(incoming.client_updated_at || "") ? incoming : current)
    : (current.ended_at && String(current.ended_at) === String(ended) ? current : incoming);
  const completeSides = [current, incoming].filter((row) => row.row_status === "complete");
  let status = endOwner.row_status || null;
  let rowEnd = ended ? (endOwner.row_end ?? null) : (endOwner.row_end ?? current.row_end ?? incoming.row_end ?? null);
  if (completeSides.length) {
    completeSides.sort((a, b) => String(a.ended_at || "9999").localeCompare(String(b.ended_at || "9999")));
    status = "complete";
    rowEnd = completeSides[0].row_end ?? rowEnd;
  }
  const entryKind = ended
    ? (endOwner.entry_kind === "open" ? (endOwner.pass_id ? "pass_total" : "task") : endOwner.entry_kind)
    : "open";
  return {
    ...endOwner,
    id: current.id,
    vineyard_id: current.vineyard_id,
    user_id: current.user_id,
    crew_job_id: current.crew_job_id || incoming.crew_job_id || null,
    started_at: started,
    ended_at: ended,
    pause_seconds: pause,
    paused_at: pausedAt,
    row_end: rowEnd,
    row_status: status,
    entry_kind: entryKind,
    hours: ended ? hoursBetween(started, ended, pause) : null,
    client_updated_at: laterIso(current.client_updated_at, incoming.client_updated_at),
  };
}

export function crewWorkKey(row) {
  if (!row) return "";
  return [
    row.vineyard_id || "",
    row.work_date || "",
    row.block_id || "",
    row.area_id || "",
    row.pass_id || "",
    row.pass_id ? "" : (row.task_id || ""),
    row.row_start == null || row.row_start === "" ? "" : String(row.row_start),
  ].join("|");
}

function uuidFromString(text) {
  let h1 = 2166136261;
  let h2 = 2166136261 ^ 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 16777619);
    h2 ^= code + i;
    h2 = Math.imul(h2, 16777619);
  }
  const bytes = [];
  let x = h1 >>> 0;
  let y = h2 >>> 0;
  for (let i = 0; i < 8; i++) {
    bytes.push((x >>> ((i % 4) * 8)) & 0xff);
    x = (Math.imul(x, 16777619) ^ y) >>> 0;
  }
  for (let i = 0; i < 8; i++) {
    bytes.push((y >>> ((i % 4) * 8)) & 0xff);
    y = (Math.imul(y, 2246822519) ^ x) >>> 0;
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return bytesToUuid(bytes);
}

// Same id on every phone that starts this block, task, and row on this day.
export function sharedCrewJobId(work) {
  return uuidFromString(crewWorkKey(work));
}

export function intervalsOverlap(a, b) {
  const start = (row) => {
    const n = Date.parse(row?.started_at || "");
    return Number.isNaN(n) ? 0 : n;
  };
  const end = (row) => {
    if (!row?.ended_at) return Infinity;
    const n = Date.parse(row.ended_at);
    return Number.isNaN(n) ? Infinity : n;
  };
  return start(a) < end(b) && start(b) < end(a);
}

function clockRow(row) {
  return row && !row.deleted_at && row.entry_kind !== "pass_slice" && row.source !== "manual";
}

function clusterByOverlap(rows) {
  const parent = rows.map((_, index) => index);
  const find = (index) => (parent[index] === index ? index : (parent[index] = find(parent[index])));
  const union = (left, right) => {
    parent[find(left)] = find(right);
  };
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      const sameJob = rows[i].crew_job_id && rows[i].crew_job_id === rows[j].crew_job_id;
      if (sameJob || intervalsOverlap(rows[i], rows[j])) union(i, j);
    }
  }
  const buckets = new Map();
  rows.forEach((row, index) => {
    const id = find(index);
    if (!buckets.has(id)) buckets.set(id, []);
    buckets.get(id).push(row);
  });
  return [...buckets.values()];
}

function canonicalCrewId(rows) {
  const sorted = rows.slice().sort((a, b) => (
    String(a.started_at).localeCompare(String(b.started_at))
    || String(a.crew_job_id || a.id).localeCompare(String(b.crew_job_id || b.id))
  ));
  return sorted[0].crew_job_id || sorted[0].id;
}

// Rows from two phones after they sync. Same block, task, and start row
// in overlapping time become one job. Each person keeps one interval.
export function mergeOfflineLabor(rows) {
  const passthrough = [];
  const clocks = [];
  for (const row of rows || []) {
    if (!clockRow(row)) passthrough.push(row);
    else clocks.push(row);
  }
  const byWork = new Map();
  for (const row of clocks) {
    const key = crewWorkKey(row);
    if (!byWork.has(key)) byWork.set(key, []);
    byWork.get(key).push(row);
  }
  const kept = [];
  const keptIds = new Set();
  for (const group of byWork.values()) {
    for (const cluster of clusterByOverlap(group)) {
      const crewJobId = canonicalCrewId(cluster);
      const byUser = new Map();
      for (const row of cluster) {
        if (!byUser.has(row.user_id)) byUser.set(row.user_id, []);
        byUser.get(row.user_id).push(row);
      }
      for (const list of byUser.values()) {
        list.sort((a, b) => String(a.started_at).localeCompare(String(b.started_at)) || String(a.id).localeCompare(String(b.id)));
        let merged = { ...list[0], crew_job_id: crewJobId };
        for (const extra of list.slice(1)) merged = mergeCrewEntry(merged, { ...extra, crew_job_id: crewJobId });
        merged.crew_job_id = crewJobId;
        merged.id = list[0].id;
        if (merged.ended_at) {
          merged.hours = hoursBetween(merged.started_at, merged.ended_at, merged.pause_seconds);
          if (merged.entry_kind === "open") merged.entry_kind = merged.pass_id ? "pass_total" : "task";
        }
        kept.push(merged);
        keptIds.add(merged.id);
      }
    }
  }
  const slices = passthrough.filter((row) => {
    if (!row || row.entry_kind !== "pass_slice") return true;
    if (keptIds.has(row.pass_group_id)) return true;
    return !clocks.some((clock) => clock.id === row.pass_group_id);
  });
  return kept.concat(slices);
}

export function foldCrewLabor(rows) {
  return mergeOfflineLabor(rows);
}

export function openCrewJobs(labor) {
  const groups = new Map();
  for (const row of labor || []) {
    if (row.deleted_at || row.ended_at || row.entry_kind !== "open") continue;
    const key = row.crew_job_id || row.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return [...groups.values()];
}

export function progressKey(r) {
  return [r.vineyard_id, r.season_year, r.block_id, r.task_id, r.row_number].join(":");
}

export function mergeProgress(existing, drafts, { allowDowngrade = false } = {}) {
  const by = new Map((existing || []).map((r) => [progressKey(r), r]));
  const out = [];
  for (const d of drafts || []) {
    const prev = by.get(progressKey(d));
    if (prev && prev.status === "complete" && d.status !== "complete" && !allowDowngrade) continue;
    const row = prev
      ? { ...prev, status: d.status, updated_by: d.updated_by, client_updated_at: d.client_updated_at }
      : d;
    by.set(progressKey(row), row);
    out.push(row);
  }
  return out;
}

export function canEditLabor(entry, { role, userId, cutoff }) {
  if (!entry || entry.deleted_at) return false;
  if (role === "manager") return true;
  const owns = entry.user_id === userId || entry.logged_by === userId;
  if (!owns) return false;
  if (!entry.work_date || !cutoff) return false;
  return entry.work_date >= cutoff;
}

export function openJobFor(labor, userId) {
  return (labor || []).find(
    (row) => row.user_id === userId && row.entry_kind === "open" && !row.deleted_at && !row.ended_at,
  ) || null;
}

// Same stop as checking one person off: their open row closes, everyone else stays open.
export function checkOffOne(labor, userId, at) {
  const mine = openJobFor(labor, userId);
  if (!mine) return (labor || []).slice();
  const closed = closeOpenJob({
    job: mine,
    at,
    completion: null,
    rowEnd: null,
    reason: "leave",
    markProgress: false,
  });
  return (labor || []).filter((row) => row.id !== mine.id).concat(closed.labor);
}

export function rowStatus(rows, season, blockId, taskId, rowNumber) {
  const hit = (rows || []).find(
    (r) =>
      r.season_year === season &&
      r.block_id === blockId &&
      r.task_id === taskId &&
      Number(r.row_number) === Number(rowNumber) &&
      r.status !== "none",
  );
  return hit ? hit.status : "none";
}

export function countStatus(rows, season, blockId, taskId, status) {
  return (rows || []).filter(
    (r) =>
      r.season_year === season &&
      r.block_id === blockId &&
      r.task_id === taskId &&
      r.status === status,
  ).length;
}

function alive(rows) {
  return (rows || []).filter((r) => !r.deleted_at && !r.archived);
}

export function sumTaskHours(labor, contractors, season, taskId, blockId = null, allDates = false) {
  let hours = 0;
  for (const row of labor || []) {
    if (row.deleted_at || (!allDates && row.season_year !== season)) continue;
    if (row.entry_kind !== "task" && row.entry_kind !== "pass_slice") continue;
    if (row.task_id !== taskId) continue;
    if (blockId && row.block_id !== blockId) continue;
    hours += Number(row.hours) || 0;
  }
  for (const row of contractors || []) {
    if (row.deleted_at || (!allDates && row.season_year !== season)) continue;
    if (row.task_id !== taskId) continue;
    if (blockId && row.block_id !== blockId) continue;
    hours += Number(row.hours) || 0;
  }
  return round3(hours);
}

export function sumPassHours(labor, season, passId, blockId = null) {
  let hours = 0;
  for (const row of labor || []) {
    if (row.deleted_at || row.season_year !== season) continue;
    if (row.entry_kind !== "pass_total" || row.pass_id !== passId) continue;
    if (blockId && row.block_id !== blockId) continue;
    hours += Number(row.hours) || 0;
  }
  return round3(hours);
}

function norm(s) {
  return String(s || "").trim().toLowerCase();
}

export function legacyToRecords(legacy, { vineyardId, userId, existing = {}, uuid = () => crypto.randomUUID() } = {}) {
  const data = legacy || {};
  const blockMap = new Map();
  const taskMap = new Map();
  const blocks = [];
  const tasks = [];
  const existingBlocks = alive(existing.blocks);
  const existingTasks = alive(existing.tasks);

  for (const b of data.blocks || []) {
    const match = existingBlocks.find((x) => norm(x.name) === norm(b.name));
    const id = match ? match.id : uuid();
    blockMap.set(b.id, id);
    if (!match) {
      blocks.push({
        id,
        vineyard_id: vineyardId,
        name: String(b.name || "Block").trim() || "Block",
        variety: String(b.variety || "").trim(),
        row_count: Math.max(1, Number(b.rows) || 40),
        plant_count: b.plants === "" || b.plants == null ? null : Number(b.plants),
        sort_order: blocks.length + existingBlocks.length + 1,
        archived: false,
      });
    }
  }

  for (const t of data.tasks || []) {
    const match = existingTasks.find((x) => norm(x.label) === norm(t.label) || x.slug === t.id);
    const id = match ? match.id : uuid();
    taskMap.set(t.id, id);
    if (!match) {
      const slugBase = slugify(t.id && String(t.id).length < 48 ? t.id : t.label);
      tasks.push({
        id,
        vineyard_id: vineyardId,
        slug: slugBase,
        label: String(t.label || "Task").trim() || "Task",
        sort_order: tasks.length + existingTasks.length + 1,
        archived: false,
      });
    }
  }

  const rowProgress = [];
  const sprays = [];
  const watering = [];
  const weeds = [];
  const samples = [];
  const seasons = new Set();

  function absorb(bucket, year) {
    if (!bucket) return;
    seasons.add(Number(year));
    for (const [key, stamp] of Object.entries(bucket.done || {})) {
      const bits = String(key).split(":");
      if (bits.length < 4) continue;
      const [y, blockId, taskId, row] = bits;
      const bid = blockMap.get(blockId);
      const tid = taskMap.get(taskId);
      if (!bid || !tid) continue;
      rowProgress.push({
        id: uuid(),
        vineyard_id: vineyardId,
        season_year: Number(y) || Number(year),
        block_id: bid,
        task_id: tid,
        row_number: Number(row),
        status: "complete",
        updated_by: userId,
      });
    }
    const sprayLists = [
      ["foliar", bucket.sprays || []],
      ["herbicide", bucket.herbicide || []],
    ];
    for (const [kind, list] of sprayLists) {
      for (const s of list) {
        if (s.year && Number(s.year) !== Number(year) && bucket !== data) continue;
        const bid = blockMap.get(s.blockId);
        if (!bid) continue;
        sprays.push({
          id: uuid(),
          vineyard_id: vineyardId,
          season_year: Number(s.year) || Number(year),
          block_id: bid,
          kind,
          spray_date: s.date || `${year}-01-01`,
          chemical_id: null,
          chemical_name: String(s.chemical || "").trim() || "Spray",
          rate: s.rate || "",
          volume: s.volume || "",
          tank: s.tank || "",
          notes: s.notes || "",
          rec_number: s.rec || s.rec_number || "",
          photo_path: null,
          rows_done: s.rows || {},
          created_by: userId,
        });
      }
    }
    for (const w of bucket.watering || []) {
      const bid = blockMap.get(w.blockId);
      if (!bid) continue;
      watering.push({
        id: uuid(),
        vineyard_id: vineyardId,
        season_year: Number(w.year) || Number(year),
        block_id: bid,
        log_date: w.date,
        hours: Number(w.hours) || 0,
        notes: w.notes || "",
        created_by: userId,
      });
    }
    for (const w of bucket.weedLogs || []) {
      const bid = blockMap.get(w.blockId);
      if (!bid) continue;
      weeds.push({
        id: uuid(),
        vineyard_id: vineyardId,
        season_year: Number(w.year) || Number(year),
        block_id: bid,
        log_date: w.date,
        hours: Number(w.hours) || 0,
        notes: w.notes || "",
        created_by: userId,
      });
    }
    for (const s of bucket.samples || []) {
      const bid = blockMap.get(s.blockId);
      if (!bid) continue;
      samples.push({
        id: uuid(),
        vineyard_id: vineyardId,
        season_year: Number(year),
        block_id: bid,
        sample_date: s.date,
        rows_sampled: s.rows || "",
        brix: s.brix || "",
        ph: s.ph || "",
        ta: s.ta || "",
        notes: s.notes || "",
        created_by: userId,
      });
    }
  }

  absorb(data, data.year || new Date().getFullYear());
  for (const h of data.history || []) {
    absorb(
      {
        done: h.done || {},
        sprays: h.sprays || [],
        herbicide: h.herbicide || [],
        watering: h.watering || [],
        weedLogs: h.weedLogs || [],
        samples: h.samples || [],
      },
      h.year,
    );
  }

  const equipment = [];
  const equipMap = new Map();
  for (const e of data.equipment || []) {
    const id = uuid();
    equipMap.set(e.id, id);
    equipment.push({
      id,
      vineyard_id: vineyardId,
      name: String(e.name || "Equipment").trim(),
      notes: e.notes || "",
      archived: false,
    });
  }
  const serviceTypes = (data.serviceTypes || []).map((name, i) => ({
    id: uuid(),
    vineyard_id: vineyardId,
    name: String(name),
    sort_order: i + 1,
    archived: false,
  }));
  const serviceLogs = [];
  for (const l of data.serviceLogs || []) {
    serviceLogs.push({
      id: uuid(),
      vineyard_id: vineyardId,
      equipment_id: equipMap.get(l.equipmentId) || null,
      service_type: l.serviceType || "",
      log_date: l.date,
      hours: l.hours || "",
      notes: l.notes || "",
      created_by: userId,
    });
  }

  return {
    blocks,
    tasks,
    rowProgress,
    sprays,
    watering,
    weeds,
    samples,
    equipment,
    serviceTypes,
    serviceLogs,
    seasons: [...seasons].filter((y) => Number.isFinite(y)),
  };
}

function csvEscape(value) {
  let t = String(value ?? "");
  if (/^[=+\-@]/.test(t)) t = `'${t}`;
  return /[",\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
}

export function toCsv(rows) {
  return `\uFEFF${rows.map((r) => r.map(csvEscape).join(",")).join("\n")}\n`;
}

function blockName(blocks, id) {
  return blocks.find((b) => b.id === id)?.name || "Unknown";
}

function latestSample(samples, blockId) {
  return (samples || [])
    .filter((s) => s.block_id === blockId && !s.deleted_at)
    .sort((a, b) => String(b.sample_date).localeCompare(String(a.sample_date)))[0];
}

function sprayCount(spray) {
  return Object.keys(spray.rows_done || {}).length;
}

function sprayedList(spray) {
  return Object.keys(spray.rows_done || {})
    .map(Number)
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b)
    .join(";");
}

export function buildReports(input) {
  const year = input.year;
  const blocks = (input.blocks || []).filter((b) => !b.archived && !b.deleted_at);
  const tasks = (input.tasks || []).filter((t) => !t.archived && !t.deleted_at);
  const passes = (input.passes || []).filter((p) => !p.archived && !p.deleted_at);
  const rows = input.rows || [];
  const sprays = (input.sprays || []).filter((s) => !s.deleted_at && s.season_year === year);
  const watering = (input.watering || []).filter((w) => !w.deleted_at && w.season_year === year);
  const weeds = (input.weeds || []).filter((w) => !w.deleted_at && w.season_year === year);
  const samples = (input.samples || []).filter((s) => !s.deleted_at);
  const labor = input.labor || [];
  const contractors = input.contractors || [];
  const photoLinks = input.photoLinks || {};
  const includeCost = Boolean(input.includeCost);
  const mode = input.laborMode || "task";
  const costRows = input.costRows || [];

  const waterLinks = input.waterBlocks || [];
  const sprayLinks = input.sprayBlocks || [];
  const productRows = input.sprayProducts || [];
  const waterHours = (id) =>
    round3(watering.filter((w) => logTouches(w, id, waterLinks, "watering_id")).reduce((sum, w) => sum + (Number(w.hours) || 0), 0));
  const weedHours = (id) =>
    round3(weeds.filter((w) => w.block_id === id).reduce((sum, w) => sum + (Number(w.hours) || 0), 0));

  const ovHeader = [
    "Year",
    "Block",
    "Variety",
    "Rows",
    ...tasks.map((t) => `${t.label} done`),
    "Water hours",
    "Weed whacking hours",
    "Latest sample",
    "Brix",
    "pH",
    "TA",
    "Labor hours",
  ];
  const ovRows = [ovHeader];
  const ovLines = [`DA Ranch Vineyard App · overview · ${year}`, ""];
  for (const b of blocks) {
    const sample = latestSample(samples.filter((s) => s.season_year === year || !s.season_year), b.id);
    const laborHours = round3(
      tasks.reduce((sum, t) => sum + sumTaskHours(labor, contractors, year, t.id, b.id), 0),
    );
    ovRows.push([
      year,
      b.name,
      b.variety || "",
      b.row_count,
      ...tasks.map((t) => tasksForBlock(tasks, b.id).some((row) => row.id === t.id) ? taskProgressText(t, b, rows, labor, year) : ""),
      waterHours(b.id) || 0,
      weedHours(b.id) || 0,
      sample?.sample_date || "",
      sample?.brix || "",
      sample?.ph || "",
      sample?.ta || "",
      laborHours || 0,
    ]);
    ovLines.push(b.name + (b.variety ? ` (${b.variety})` : ""));
    ovLines.push(
      `  Tasks: ${tasks
        .filter((t) => tasksForBlock(tasks, b.id).some((row) => row.id === t.id))
        .map((t) => `${t.label} ${taskProgressText(t, b, rows, labor, year)}`)
        .join("; ")}`,
    );
    ovLines.push(`  Water: ${waterHours(b.id) || 0} hrs · Weed whacking: ${weedHours(b.id) || 0} hrs · Labor: ${laborHours || 0} hrs`);
    ovLines.push(
      sample
        ? `  Latest harvest: ${sample.sample_date} · Brix ${sample.brix || "—"} · pH ${sample.ph || "—"} · TA ${sample.ta || "—"}`
        : "  Latest harvest: none",
    );
    ovLines.push("");
  }

  const spRows = [[
    "Applicator",
    "AZ Lic #",
    "Date",
    "Time",
    "Site/Ranch",
    "Blocks",
    "Total Acres",
    "Product Name",
    "Active Ingredient",
    "EPA Registration #",
    "Total Applied",
    "Crop",
    "REI hours",
    "Re-entry until",
    "PHI days",
    "Application type",
    "Rate",
    "Rate basis",
    "Tank gallons",
    "Tanks",
    "Notes",
    "Rec",
    "Photo",
  ]];
  const spLines = [`Arizona application log · ${year}`, ""];
  const allSprays = sprays
    .slice()
    .sort((a, b) => String(b.spray_date).localeCompare(String(a.spray_date)) || String(a.kind || "").localeCompare(String(b.kind || "")));
  for (const s of allSprays) {
    const photo = photoLinks[s.id] || (s.photo_path ? "photo on file" : "");
    const covered = blocks.filter((b) => logTouches(s, b.id, sprayLinks, "spray_id"));
    const blockNames = covered.map((b) => b.name).join("; ") || blockName(blocks, s.block_id);
    const lines = sprayProductLines(s, productRows);
    const limits = mixLimits(lines);
    const until = formatWhen(reentryUntil(s.spray_date, s.started_time, limits.reiHours), "America/Phoenix");
    const typeLabel = applicationLabel(s);
    for (const line of lines) {
      const total = totalApplied(line, s);
      spRows.push([
        s.applicator_name || "",
        licenseCell(s),
        s.spray_date,
        [s.started_time, s.ended_time].filter(Boolean).join("–"),
        s.site_name || siteLabel(covered),
        blockNames,
        s.total_acres ?? "",
        line.product_name || line.chemical_name || "",
        line.active_ingredient || "",
        line.epa_reg || "",
        total,
        s.crop || "Wine grapes",
        line.rei_hours ?? "",
        until,
        line.phi_days ?? "",
        typeLabel,
        line.amount ? `${line.amount} ${line.unit || ""}`.trim() : (s.rate || ""),
        rateBasisLabel(line.rate_basis),
        s.tank_gallons ?? s.tank ?? "",
        s.tank_count ?? "",
        [s.notes, line.rate_off_label ? `Off-label rate${line.rate_note ? `: ${line.rate_note}` : ""}` : ""].filter(Boolean).join(" · "),
        s.rec_number || "",
        photo,
      ]);
    }
    const names = lines.map((line) => line.product_name || line.chemical_name).filter(Boolean).join(", ");
    spLines.push(`${s.spray_date} · ${typeLabel} · ${blockNames}`);
    spLines.push(`  ${s.applicator_name || "Applicator not recorded"} · ${licenseCell(s)}`);
    spLines.push(`  ${names}${limits.reiHours == null ? "" : ` · Re-entry ${limits.reiHours} h${until ? ` until ${until}` : ""}`}${limits.phiDays == null ? "" : ` · PHI ${limits.phiDays} days`}`);
    for (const step of mixPlan(lines)) {
      if (step.kind === "water") spLines.push(`  ${step.n}. ${step.text}`);
      else {
        const math = rateMath(step.product, s);
        const off = step.product.rate_off_label ? ` · Off-label rate${step.product.rate_note ? `: ${step.product.rate_note}` : ""}` : "";
        spLines.push(`  ${step.n}. ${step.text}${step.unverified ? " (formulation not confirmed)" : ""} · per tank ${math.ok ? math.perTankText : math.message} · total ${math.ok ? math.totalText : math.message}${off}`);
      }
    }
    const extra = [s.rec_number ? `Rec ${s.rec_number}` : "", photo ? `Photo ${photo}` : ""].filter(Boolean).join(" · ");
    if (extra || s.notes) spLines.push(`  ${[s.notes, extra].filter(Boolean).join(" · ")}`);
    spLines.push("");
  }
  if (!allSprays.length) spLines.push("No foliar or herbicide passes this season.");

  const blkRows = [["Year", "Block", "Section", "Date", "Detail", "Value", "Notes", "Rec", "Photo"]];
  const blkLines = [`Block-by-block · ${year}`, ""];
  for (const b of blocks) {
    blkLines.push(`=== ${b.name} ===`);
    blkLines.push(`Rows: ${b.row_count}${b.variety ? ` · ${b.variety}` : ""}`);
    for (const t of tasksForBlock(tasks, b.id)) {
      const progress = taskProgressText(t, b, rows, labor, year);
      blkRows.push([year, b.name, "Task", "", t.label, progress, "", "", ""]);
      blkLines.push(`  ${t.label}: ${progress} · ${formatHours(sumTaskHours(labor, contractors, year, t.id, b.id)) || 0} hrs`);
    }
    blkLines.push(`  Watering: ${waterHours(b.id) || 0} hrs`);
    for (const w of watering.filter((x) => logTouches(x, b.id, waterLinks, "watering_id"))) {
      blkRows.push([year, b.name, "Watering", w.log_date, "Hours", w.hours, w.notes, "", ""]);
      blkLines.push(`    ${w.log_date} · ${w.hours} hrs${w.notes ? ` · ${w.notes}` : ""}`);
    }
    blkLines.push(`  Weed whacking: ${weedHours(b.id) || 0} hrs`);
    for (const w of weeds.filter((x) => x.block_id === b.id)) {
      blkRows.push([year, b.name, "Weed Whacking", w.log_date, "Hours", w.hours, w.notes, "", ""]);
      blkLines.push(`    ${w.log_date} · ${w.hours} hrs${w.notes ? ` · ${w.notes}` : ""}`);
    }
    for (const kind of ["foliar", "herbicide"]) {
      const list = sprays.filter((s) => logTouches(s, b.id, sprayLinks, "spray_id") && s.kind === kind);
      const label = kind === "herbicide" ? "Herbicide" : "Foliar";
      blkLines.push(`  ${label}: ${list.length} pass(es)`);
      for (const s of list) {
        const photo = photoLinks[s.id] || (s.photo_path ? "photo on file" : "");
        const names = sprayProductLines(s, productRows).map((line) => line.product_name || line.chemical_name).filter(Boolean).join(", ");
        blkRows.push([
          year,
          b.name,
          label,
          s.spray_date,
          names,
          `${sprayCount(s)}/${b.row_count}`,
          [s.rate, s.volume, s.notes].filter(Boolean).join(" · "),
          s.rec_number || "",
          photo,
        ]);
        blkLines.push(
          `    ${s.spray_date} · ${names} · ${sprayCount(s)}/${b.row_count}${s.rec_number ? ` · Rec ${s.rec_number}` : ""}${photo ? ` · ${photo}` : ""}`,
        );
      }
    }
    const mine = samples.filter((s) => s.block_id === b.id && s.season_year === year);
    blkLines.push(`  Harvest samples: ${mine.length}`);
    for (const s of mine) {
      blkRows.push([
        year,
        b.name,
        "Harvest",
        s.sample_date,
        s.rows_sampled,
        `Brix ${s.brix || "—"} / pH ${s.ph || "—"} / TA ${s.ta || "—"}`,
        s.notes,
        "",
        "",
      ]);
      blkLines.push(`    ${s.sample_date} · Brix ${s.brix || "—"} · pH ${s.ph || "—"} · TA ${s.ta || "—"}`);
    }
    blkLines.push("");
  }

  const laborPack = buildLaborReport({
    year,
    tasks,
    passes,
    labor,
    contractors,
    includeCost,
    mode,
    costRows,
  });

  return {
    overview: {
      title: "Vineyard overview",
      name: `vineyard-${year}-overview.csv`,
      csv: toCsv(ovRows),
      text: ovLines.join("\n"),
    },
    sprays: {
      title: "Sprays log",
      name: `vineyard-${year}-sprays.csv`,
      csv: toCsv(spRows),
      text: spLines.join("\n"),
    },
    blocks: {
      title: "Block-by-block",
      name: `vineyard-${year}-blocks.csv`,
      csv: toCsv(blkRows),
      text: blkLines.join("\n"),
    },
    labor: laborPack,
  };
}

function costFor(costRows, kind, id) {
  return (costRows || []).find((r) => r.group_kind === kind && r.group_id === id) || null;
}

export function wageOnDate(wages, userId, date) {
  const day = String(date || "").slice(0, 10);
  const hit = (wages || [])
    .filter((row) => row && row.user_id === userId && String(row.effective_from).slice(0, 10) <= day)
    .sort((a, b) => String(b.effective_from).localeCompare(String(a.effective_from)))[0];
  const rate = Number(hit?.hourly_rate);
  return Number.isFinite(rate) ? rate : 0;
}

export function laborCostFromWages({ year, labor, wages }) {
  const tasks = new Map();
  const passes = new Map();
  for (const row of labor || []) {
    if (!row || row.deleted_at || row.season_year !== year) continue;
    const hours = Number(row.hours) || 0;
    const cost = hours * wageOnDate(wages, row.user_id, row.work_date);
    if ((row.entry_kind === "task" || row.entry_kind === "pass_slice") && row.task_id) {
      const cur = tasks.get(row.task_id) || { hours: 0, cost: 0 };
      cur.hours += hours;
      cur.cost += cost;
      tasks.set(row.task_id, cur);
    }
    if (row.entry_kind === "pass_total" && row.pass_id) {
      const cur = passes.get(row.pass_id) || { hours: 0, cost: 0 };
      cur.hours += hours;
      cur.cost += cost;
      passes.set(row.pass_id, cur);
    }
  }
  const pack = (kind, map) => [...map].map(([id, val]) => ({
    group_kind: kind,
    group_id: id,
    hours: Math.round(val.hours * 1000) / 1000,
    cost: Math.round(val.cost * 100) / 100,
  }));
  return [...pack("task", tasks), ...pack("pass", passes)];
}

export function buildLaborReport({ year, tasks, passes, labor, contractors, includeCost, mode, costRows }) {
  const lines = [`Labor · ${year}`, ""];
  const header = includeCost ? ["Year", "Group", "Name", "Hours", "Labor cost"] : ["Year", "Group", "Name", "Hours"];
  const rows = [header];
  const wantTask = mode !== "pass";
  const wantPass = mode !== "task";

  if (wantTask && wantPass) {
    lines.push("Task hours already include pass time, split evenly across the tasks in the pass.");
    lines.push("Pass totals are the full time for each pass. Do not add the two sections together.");
    lines.push("");
  }

  if (wantTask) {
    lines.push("By task");
    for (const t of tasks) {
      const hours = sumTaskHours(labor, contractors, year, t.id);
      if (!hours) continue;
      const cost = costFor(costRows, "task", t.id);
      const record = [year, "Task", t.label, formatHours(hours)];
      if (includeCost) record.push(cost ? Number(cost.cost).toFixed(2) : "");
      rows.push(record);
      lines.push(`  ${t.label}: ${formatHours(hours)} hrs${includeCost && cost ? ` · $${Number(cost.cost).toFixed(2)}` : ""}`);
    }
    const loose = costFor(costRows, "contractor", null);
    if (includeCost && loose && Number(loose.cost)) {
      rows.push([year, "Contractor", "Contractors with no task", formatHours(loose.hours || 0), Number(loose.cost).toFixed(2)]);
      lines.push(`  Contractors with no task: $${Number(loose.cost).toFixed(2)}`);
    }
    lines.push("");
  }

  if (wantPass) {
    lines.push("By pass");
    let any = false;
    for (const p of passes) {
      const hours = sumPassHours(labor, year, p.id);
      if (!hours) continue;
      any = true;
      const cost = costFor(costRows, "pass", p.id);
      const record = [year, "Pass", p.name, formatHours(hours)];
      if (includeCost) record.push(cost ? Number(cost.cost).toFixed(2) : "");
      rows.push(record);
      lines.push(`  ${p.name}: ${formatHours(hours)} hrs${includeCost && cost ? ` · $${Number(cost.cost).toFixed(2)}` : ""}`);
    }
    if (!any) lines.push("  No combined passes logged this season.");
    lines.push("");
  }

  if (!includeCost) lines.push("Hours only. Wages and labor cost are not on this login.");

  return {
    title: "Labor",
    name: `vineyard-${year}-labor.csv`,
    csv: toCsv(rows),
    text: lines.join("\n"),
  };
}

export function buildManualEntry({
  id,
  vineyardId,
  userId,
  season,
  workDate,
  blockId = null,
  areaId = null,
  taskId,
  startedAt,
  endedAt,
  notes = "",
  rowStart = null,
  rowEnd = null,
  completion = null,
}) {
  const hours = hoursBetween(startedAt, endedAt, 0);
  return {
    id,
    vineyard_id: vineyardId,
    user_id: userId,
    logged_by: userId,
    season_year: season,
    work_date: workDate,
    block_id: blockId,
    area_id: areaId,
    task_id: taskId,
    pass_id: null,
    pass_group_id: null,
    entry_kind: "task",
    row_start: rowStart,
    row_end: rowEnd,
    row_status: completion,
    started_at: startedAt,
    ended_at: endedAt,
    pause_seconds: 0,
    paused_at: null,
    hours,
    close_reason: "manual",
    source: "manual",
    notes,
    deleted_at: null,
    client_updated_at: new Date().toISOString(),
  };
}

export function combineDateAndTime(dateStr, timeStr, timeZone) {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  const eod = parseEod(timeStr || "08:00");
  return zonedTimeToUtc(y, m, d, eod.h, eod.m, eod.s, timeZone).toISOString();
}

export function addHours(iso, hours) {
  return new Date(new Date(iso).getTime() + Number(hours) * 3600000).toISOString();
}

export function parseReiHours(text) {
  const raw = String(text || "").trim();
  if (!raw || /^n\/a\b/i.test(raw) || /not required/i.test(raw) || /not a pesticide/i.test(raw)) return null;
  const hour = raw.match(/(\d+(?:\.\d+)?)\s*h(?:ours?|rs?)?\b/i);
  const day = raw.match(/(\d+(?:\.\d+)?)\s*days?\b/i);
  const hours = hour ? Number(hour[1]) : null;
  const dayHours = day ? Number(day[1]) * 24 : null;
  if (hours == null) return dayHours;
  if (dayHours == null) return hours;
  return Math.max(hours, dayHours);
}

export function parsePhiDays(text, applicationType) {
  const raw = String(text || "").trim();
  if (!raw || /^n\/a\b/i.test(raw) || /not a pesticide/i.test(raw) || /not required/i.test(raw)) return null;
  if (raw === "0") return 0;
  const foliar = raw.match(/foliar:\s*(\d+(?:\.\d+)?)\s*days?/i);
  const soil = raw.match(/soil(?:\/drip)?:\s*(\d+(?:\.\d+)?)\s*days?/i);
  if (applicationType === "fertigation" && soil) return Number(soil[1]);
  if (applicationType && applicationType !== "fertigation" && foliar) return Number(foliar[1]);
  if (foliar || soil) return Math.max(...[foliar, soil].filter(Boolean).map((m) => Number(m[1])));
  const first = raw.match(/(\d+(?:\.\d+)?)\s*days?\b/i);
  if (first) return Number(first[1]);
  if (/^none\b/i.test(raw) || /day of harvest/i.test(raw) || /up to harvest/i.test(raw)) return 0;
  return null;
}

export function spraySite(blocks) {
  const order = ["DA Ranch", "House Mountain", "Other"];
  const groups = new Map();
  for (const block of blocks || []) {
    const ranch = ranchOf(block);
    if (!groups.has(ranch)) groups.set(ranch, []);
    groups.get(ranch).push(block.name);
  }
  return order.filter((ranch) => groups.has(ranch)).map((ranch) => `${ranch}: ${groups.get(ranch).join(", ")}`).join("; ");
}

export function sprayAcresFromTicks(blocks, ids) {
  const chosen = (ids || []).map((id) => (blocks || []).find((block) => block.id === id)).filter(Boolean);
  const sum = acreageSum(chosen);
  return {
    acres: chosen.length ? String(sum.acres) : "",
    missing: chosen.length ? sum.missing : [],
    estimated: chosen.some((block) => block.acres != null && block.acres !== "" && block.acres_estimated),
  };
}

export function acreageSum(blocks) {
  const missing = [];
  let sum = 0;
  for (const block of blocks || []) {
    const n = Number(block?.acres);
    if (block?.acres == null || block?.acres === "" || !Number.isFinite(n)) missing.push(block?.name || "A block");
    else sum += n;
  }
  return { acres: Math.round(sum * 1000) / 1000, missing };
}

export function pruningStyle(rows, blockId, rowNumber) {
  const hit = (rows || []).find((row) => row && !row.deleted_at && row.block_id === blockId && Number(row.row_number) === Number(rowNumber));
  return hit?.style === "long" ? "long" : "spur";
}

export function longPrunedCount(rows, blockId) {
  return (rows || []).filter((row) => row && !row.deleted_at && row.block_id === blockId && row.style === "long").length;
}

export function longPrunedLabel(rows, block) {
  const count = longPrunedCount(rows, block?.id);
  const total = Number(block?.row_count) || 0;
  if (!count) return "Long-pruned: none";
  if (total && count >= total) return "Long-pruned: all rows";
  return `Long-pruned: ${count} of ${total} rows`;
}

export function blockHasOwnTasks(tasks, blockId) {
  return (tasks || []).some((task) => task && task.block_id === blockId && !task.deleted_at);
}

export function tasksForBlock(tasks, blockId) {
  const rows = (tasks || []).filter((task) => task && !task.deleted_at && !task.archived);
  if (blockHasOwnTasks(tasks, blockId)) return rows.filter((task) => task.block_id === blockId);
  return rows.filter((task) => !task.block_id);
}

export function tracksRows(task) {
  return task?.tracks_rows !== false;
}

export function wholeBlockDone(labor, year, blockId, taskId) {
  return (labor || []).some((row) => !row.deleted_at && row.season_year === year && row.block_id === blockId && row.task_id === taskId && row.row_status === "complete");
}

function taskProgressText(task, block, rows, labor, year) {
  if (!tracksRows(task)) return wholeBlockDone(labor, year, block.id, task.id) ? "Done" : "Not done";
  const done = countStatus(rows, year, block.id, task.id, "complete");
  const partial = countStatus(rows, year, block.id, task.id, "partial");
  return `${done}/${block.row_count}${partial ? ` (${partial} partial)` : ""}`;
}

export function ranchOf(block) {
  const name = String(block?.name || "");
  if (name.startsWith("HM ")) return "House Mountain";
  if (name.startsWith("DA ")) return "DA Ranch";
  return "Other";
}

export function siteLabel(blocks) {
  return [...new Set((blocks || []).map(ranchOf))].join(" and ");
}

export function logTouches(log, blockId, links, idField) {
  const linked = (links || []).filter((row) => row && !row.deleted_at && row[idField] === log.id).map((row) => row.block_id);
  if (linked.length) return linked.includes(blockId);
  return log.block_id === blockId;
}

export function sprayBlockIds(spray, links) {
  const linked = (links || []).filter((row) => row && !row.deleted_at && row.spray_id === spray.id).map((row) => row.block_id);
  if (linked.length) return [...new Set(linked)];
  return spray.block_id ? [spray.block_id] : [];
}

export function sprayProductLines(spray, products) {
  const lines = (products || [])
    .filter((row) => row && !row.deleted_at && row.spray_id === spray.id)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  if (lines.length) return lines;
  if (!spray?.chemical_name && !spray?.product_name) return [];
  return [{
    spray_id: spray.id,
    product_name: spray.chemical_name || spray.product_name || "",
    chemical_name: spray.chemical_name || "",
    active_ingredient: spray.active_ingredient || "",
    epa_reg: spray.epa_reg || "",
    amount: "",
    unit: "",
    rate_basis: "",
    total_applied: spray.rate || "",
    rei_hours: spray.rei_hours ?? null,
    phi_days: spray.phi_days ?? null,
  }];
}

export function rateBasisLabel(basis) {
  if (basis === "per_100_gal") return "per 100 gal tank";
  if (basis === "per_acre") return "per acre";
  if (basis === "per_tank") return "per tank";
  return basis || "";
}

export function applicationLabel(spray) {
  const type = spray.application_type || (spray.kind === "herbicide" ? "herbicide" : "canopy");
  if (type === "fertigation") return "Fertigation";
  if (type === "herbicide") return "Herbicide";
  return "Canopy spray";
}

export function withLargerUnit(qty, unit) {
  const n = Math.round(Number(qty) * 1000) / 1000;
  const base = `${n} ${unit || ""}`.trim();
  if (unit === "fl oz" && qty >= 128) return `${base} (${Math.round(qty / 128 * 100) / 100} gal)`;
  if (unit === "pt" && qty >= 8) return `${base} (${Math.round(qty / 8 * 100) / 100} gal)`;
  if (unit === "qt" && qty >= 4) return `${base} (${Math.round(qty / 4 * 100) / 100} gal)`;
  if (unit === "oz" && qty >= 16) return `${base} (${Math.round(qty / 16 * 100) / 100} lb)`;
  return base;
}

export function rateMath(product, spray) {
  const rateText = String(product?.amount ?? "").trim();
  const rate = Number(rateText);
  const unit = product?.unit || "";
  const basis = product?.rate_basis || "per_acre";
  const acres = Number(spray?.total_acres);
  const tanks = Number(spray?.tank_count);
  const gallons = Number(spray?.tank_gallons);
  const missing = [];
  if (spray?.spray_gpa) {
    const plan = loadPlan({
      acres: spray.total_acres,
      gallonsPerAcre: spray.spray_gpa,
      tankGallons: spray.tank_gallons,
      tankCount: spray.tanksOverride ? spray.tank_count : "",
    });
    if (!plan.ok) return { ok: false, missing: ["spray volume"], message: plan.message };
    const sample = plan.loads.find((load) => !load.partial) || plan.loads[0];
    const amt = loadAmount(product, sample, plan);
    if (!amt.ok) return { ok: false, missing: ["a rate"], message: amt.message };
    return {
      ok: true,
      missing: [],
      message: "",
      totalQty: amt.total,
      perTankQty: amt.qty,
      totalText: amt.totalText,
      perTankText: amt.text,
      perAcreText: amt.perAcreText,
      line: `${amt.perAcreText} · ${amt.text} this load · ${amt.totalText} for the job`,
    };
  }
  if (!rateText || !Number.isFinite(rate)) missing.push("a rate");
  if (basis === "per_acre" && !(Number.isFinite(acres) && acres > 0)) missing.push("total acres");
  if (basis === "per_100_gal") {
    if (!(Number.isFinite(gallons) && gallons > 0)) missing.push("tank size");
    if (!(Number.isFinite(tanks) && tanks > 0)) missing.push("number of tanks");
  }
  if (basis === "per_tank" && !(Number.isFinite(tanks) && tanks > 0)) missing.push("number of tanks");
  if (missing.length) return { ok: false, missing, message: `Need ${missing.join(" and ")}.` };
  let totalQty = rate;
  let perTankQty = rate;
  let line = "";
  if (basis === "per_acre") {
    totalQty = rate * acres;
    perTankQty = Number.isFinite(tanks) && tanks > 0 ? totalQty / tanks : null;
    line = `${round3(rate)} ${unit}/acre × ${round3(acres)} acres = ${withLargerUnit(totalQty, unit)}`;
  } else if (basis === "per_100_gal") {
    totalQty = rate * gallons * tanks / 100;
    perTankQty = rate * gallons / 100;
    line = `${round3(rate)} ${unit}/100 gal × (${round3(gallons)} × ${round3(tanks)}) / 100 = ${withLargerUnit(totalQty, unit)}`;
  } else {
    totalQty = rate * tanks;
    perTankQty = rate;
    line = `${round3(rate)} ${unit}/tank × ${round3(tanks)} tanks = ${withLargerUnit(totalQty, unit)}`;
  }
  return {
    ok: true,
    missing: [],
    message: "",
    totalQty,
    perTankQty,
    totalText: withLargerUnit(totalQty, unit),
    perTankText: perTankQty == null ? "Need number of tanks." : withLargerUnit(perTankQty, unit),
    line,
  };
}

export function totalApplied(product, spray) {
  if (product?.total_override && String(product?.total_applied || "").trim()) return String(product.total_applied).trim();
  const math = rateMath(product, spray);
  return math.ok ? math.totalText : "";
}

const MIX_RANK = {
  "water conditioner": 2,
  "WSP": 3,
  "WP": 4,
  "WDG/DF": 4,
  "SC/F": 5,
  "EC": 6,
  "SL/S": 7,
  "SP": 7,
  "fertilizer/nutrient": 7,
  "sulfur/lime sulfur": 7,
  "adjuvant/surfactant": 8,
  "oil": 8,
};

export function mixRank(product) {
  if (!product?.formulation || product.formulation === "unverified") return 8.5;
  return MIX_RANK[product.formulation] ?? 8.5;
}

export function mixPlan(products) {
  const ranked = (products || []).map((product, index) => ({ product, index, rank: mixRank(product) }));
  ranked.sort((a, b) => a.rank - b.rank || a.index - b.index);
  const steps = [{ n: 1, kind: "water", text: "Fill the tank 1/2 to 2/3 with water and start agitation." }];
  let n = 2;
  for (const row of ranked) {
    steps.push({
      n,
      kind: "product",
      rank: row.rank,
      product: row.product,
      unverified: Boolean(row.product.formulation_unverified) || row.product.formulation === "unverified" || !row.product.formulation,
      text: row.product.product_name || row.product.chemical_name || "Product",
    });
    n += 1;
  }
  steps.push({ n, kind: "water", text: "Top off with water. Keep agitating." });
  return steps;
}

export function formulationWhy(formulation) {
  const text = String(formulation || "");
  if (/adjuvant|surfactant/i.test(text)) return "adjuvant";
  if (/fertilizer|nutrient/i.test(text)) return "nutrient";
  if (/^oil$/i.test(text)) return "oil";
  if (/water conditioner/i.test(text)) return "water conditioner";
  return "not a pesticide";
}

export function intervalCaption(product, kind) {
  const note = kind === "rei" ? product?.rei_note : product?.phi_note;
  const parsed = kind === "rei" ? parseReiHours(note) : parsePhiDays(note, product?.application_type);
  if (parsed != null) return kind === "rei" ? `${parsed} h` : `${parsed} days`;
  if (!String(note || "").trim()) return "Not on the label we read";
  return `None on label (${formulationWhy(product?.formulation)})`;
}

export function earliestHarvest(dateStr, phiDays) {
  if (!dateStr || phiDays == null || !Number.isFinite(Number(phiDays))) return "";
  const [year, month, day] = String(dateStr).split("-").map(Number);
  const next = addCalendarDays(year, month, day, Number(phiDays));
  return `${next.y}-${String(next.m).padStart(2, "0")}-${String(next.d).padStart(2, "0")}`;
}

export function mixLimits(products) {
  let reiHours = null;
  let phiDays = null;
  let reiName = "";
  let phiName = "";
  for (const product of products || []) {
    const rei = Number(product.rei_hours);
    const phi = Number(product.phi_days);
    const name = product.product_name || product.chemical_name || "";
    if (Number.isFinite(rei) && (reiHours == null || rei > reiHours)) {
      reiHours = rei;
      reiName = name;
    }
    if (Number.isFinite(phi) && (phiDays == null || phi > phiDays)) {
      phiDays = phi;
      phiName = name;
    }
  }
  return { reiHours, phiDays, reiName, phiName };
}

export function reentryUntil(dateStr, timeStr, reiHours, timeZone = "America/Phoenix") {
  if (!dateStr || !timeStr || reiHours == null || reiHours === "") return null;
  const hours = Number(reiHours);
  if (!Number.isFinite(hours)) return null;
  return addHours(combineDateAndTime(dateStr, timeStr, timeZone), hours);
}

export function formatWhen(iso, timeZone = "America/Phoenix") {
  if (!iso) return "";
  const p = zonedParts(new Date(iso), timeZone);
  const hour = p.hour % 12 || 12;
  const ampm = p.hour < 12 ? "am" : "pm";
  return `${p.month}/${p.day}/${p.year} ${hour}:${String(p.minute).padStart(2, "0")} ${ampm}`;
}

export function applyChemical(chemical, applicationType) {
  if (!chemical) return null;
  const reiParsed = parseReiHours(chemical.rei_note);
  const phiParsed = parsePhiDays(chemical.phi_note, applicationType);
  const rei = reiParsed != null ? reiParsed : (Number.isFinite(Number(chemical.rei_hours)) ? Number(chemical.rei_hours) : 0);
  const phi = phiParsed != null ? phiParsed : (Number.isFinite(Number(chemical.phi_days)) ? Number(chemical.phi_days) : 0);
  return {
    chemical_id: chemical.id,
    product_name: chemical.name,
    active_ingredient: chemical.active_ingredient || "",
    epa_reg: chemical.epa_reg || "",
    rei_hours: rei,
    rei_note: chemical.rei_note || "",
    phi_days: phi,
    phi_note: chemical.phi_note || "",
    signal_word: chemical.signal_word || "",
    ppe: chemical.ppe || "",
    formulation: chemical.formulation || "",
    formulation_unverified: Boolean(chemical.formulation_unverified),
    grape_rate: chemical.grape_rate || "",
    resistance_group: chemical.resistance_group || "",
    application_type: applicationType || "",
  };
}

export function sprayApplicatorSnapshot(applicator) {
  if (!applicator || applicator.active === false || applicator.deleted_at) {
    return { applicator_id: null, applicator_name: "", az_license: "" };
  }
  return {
    applicator_id: applicator.id,
    applicator_name: applicator.name,
    az_license: applicator.az_license || "",
  };
}

function rateNumber(token) {
  const text = String(token || "").trim();
  const frac = text.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

function rateUnit(raw) {
  const u = String(raw || "").toLowerCase().replace(/\s+/g, "");
  if (u === "floz") return "fl oz";
  if (u === "oz") return "oz";
  if (u === "lb" || u === "lbs") return "lb";
  if (u === "pt" || u === "pts") return "pt";
  if (u === "qt" || u === "qts") return "qt";
  if (u === "gal" || u === "gals") return "gal";
  if (u === "%") return "%";
  return "";
}

function rateBasisFrom(tail) {
  const text = String(tail || "").toLowerCase();
  if (/v\/v|100\s*gal/.test(text)) return "per_100_gal";
  if (/\/\s*a\b|per\s+acre|\/acre/.test(text)) return "per_acre";
  return "";
}

function grapeRateResult(min, max, unit, basis) {
  const lo = Math.round(Math.min(min, max) * 1000) / 1000;
  const hi = Math.round(Math.max(min, max) * 1000) / 1000;
  if (!unit || !basis || !Number.isFinite(lo) || !Number.isFinite(hi)) return { ok: false };
  return { ok: true, min: lo, max: hi, unit, basis };
}

export function parseGrapeRate(text, applicationType) {
  const raw = String(text || "").replace(/\s+/g, " ").trim();
  if (!raw || /^(n\/a|see label|not looked up)\b/i.test(raw)) return { ok: false };
  if (/^not confirmed\b/i.test(raw) || /not a label rate/i.test(raw) || /not on the product label/i.test(raw)) return { ok: false };
  let slice = raw;
  const soil = raw.match(/(?:^|[.;,:]\s*)soil(?:\/drip)?[:\s]+(\d[^;]*)/i);
  const foliar = raw.match(/(?:^|[.;,:]\s*)foliar[:\s]+(\d[^;]*)/i);
  const season = raw.match(/vines in season:\s*([^;]+)/i);
  const application = raw.match(/(\d+(?:\.\d+)?\s*(?:fl\s*oz|oz|lb|pt|qt|gal)\/A)\s*per application/i);
  if (applicationType === "fertigation" && soil) slice = soil[1];
  else if (application) slice = application[1];
  else if (season) slice = season[1];
  else if (foliar) slice = foliar[1];
  const sq = slice.match(/(\d+(?:\.\d+)?)\s*(?:-|to)\s*(\d+(?:\.\d+)?)\s*(lb|oz)\s*per\s*([\d,]+)\s*sq/i);
  if (sq) {
    const factor = 43560 / Number(sq[4].replace(/,/g, ""));
    return grapeRateResult(Number(sq[1]) * factor, Number(sq[2]) * factor, rateUnit(sq[3]), "per_acre");
  }
  const unit = "fl\\s*oz|oz|lbs?|pts?|qts?|gals?|%";
  const tail = "v\\/v|per\\s+100\\s*gal|\\/\\s*100\\s*gal|\\/\\s*A|per\\s+acre";
  const range = slice.match(new RegExp(`(\\d+\\s*\\/\\s*\\d+|\\d+(?:\\.\\d+)?)\\s*(?:-|to)\\s*(\\d+\\s*\\/\\s*\\d+|\\d+(?:\\.\\d+)?)\\s*(${unit})\\s*(${tail})`, "i"));
  if (range) {
    const basis = rateBasisFrom(range[4]) || (rateUnit(range[3]) === "%" ? "per_100_gal" : "per_acre");
    return grapeRateResult(rateNumber(range[1]), rateNumber(range[2]), rateUnit(range[3]), basis);
  }
  const percents = [...slice.matchAll(/(\d+(?:\.\d+)?)\s*%\s*v\/v/gi)].map((m) => Number(m[1])).filter(Number.isFinite);
  if (percents.length > 1) return grapeRateResult(Math.min(...percents), Math.max(...percents), "%", "per_100_gal");
  const single = slice.match(new RegExp(`(\\d+\\s*\\/\\s*\\d+|\\d+(?:\\.\\d+)?)\\s*(${unit})\\s*(${tail})`, "i"));
  if (single) {
    const basis = rateBasisFrom(single[3]) || (rateUnit(single[2]) === "%" ? "per_100_gal" : "");
    if (basis) return grapeRateResult(rateNumber(single[1]), rateNumber(single[1]), rateUnit(single[2]), basis);
  }
  const dilution = slice.match(/1\s*:\s*(\d+)\s*(?:to|-)\s*1\s*:\s*(\d+)/i);
  if (dilution) return grapeRateResult(100 / Number(dilution[1]), 100 / Number(dilution[2]), "%", "per_100_gal");
  return { ok: false };
}

export function rateSteps(min, max) {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  const round = (n) => Math.round(n * 1000) / 1000;
  if (Math.abs(hi - lo) < 1e-9) return [round(lo)];
  const span = hi - lo;
  if (Number.isInteger(lo) && Number.isInteger(hi) && span <= 8) {
    const steps = [];
    for (let n = lo; n <= hi; n += 1) steps.push(n);
    return steps;
  }
  const intervals = span <= 2 ? 2 : 4;
  const steps = [round(lo)];
  for (let i = 1; i < intervals; i += 1) {
    const raw = lo + (span * i) / intervals;
    const mid = span >= 2 ? Math.round(raw * 10) / 10 : Math.round(raw * 100) / 100;
    if (mid > lo && mid < hi) steps.push(round(mid));
  }
  steps.push(round(hi));
  return [...new Set(steps)];
}

export function rateChoiceLabel(value, parsed) {
  const mark = value === parsed.min && value === parsed.max ? "label rate" : value === parsed.min ? "label min" : value === parsed.max ? "label max" : "";
  const where = parsed.basis === "per_100_gal" ? "/100 gal" : "/A";
  return `${value} ${parsed.unit}${where}${mark ? ` (${mark})` : ""}`;
}

export function loadPlan({ acres, gallonsPerAcre, tankGallons, tankCount }) {
  const area = Number(acres);
  const gpa = Number(gallonsPerAcre);
  const tank = Number(tankGallons);
  if (!(area > 0) || !(gpa > 0) || !(tank > 0)) return { ok: false, message: "Need acres, spray volume, and tank size." };
  const totalWater = Math.round(area * gpa * 1000) / 1000;
  const full = Math.floor((totalWater + 1e-6) / tank);
  let remainder = Math.round((totalWater - full * tank) * 1000) / 1000;
  if (remainder < 0.05) remainder = 0;
  const loads = [];
  if (full === 0) loads.push({ n: 1, water: totalWater, partial: true });
  else {
    for (let n = 1; n <= full; n += 1) loads.push({ n, water: tank, partial: false });
    if (remainder > 0) loads.push({ n: full + 1, water: remainder, partial: true });
  }
  const calculatedCount = loads.length;
  const asked = Number(tankCount);
  const usingOverride = Number.isFinite(asked) && asked > 0 && Math.abs(asked - calculatedCount) > 0.01;
  if (usingOverride) {
    const count = Math.max(1, Math.round(asked));
    const each = Math.round((totalWater / count) * 1000) / 1000;
    return {
      ok: true,
      totalWater,
      acres: area,
      gallonsPerAcre: gpa,
      tankGallons: tank,
      loads: Array.from({ length: count }, (_, i) => ({ n: i + 1, water: each, partial: false })),
      loadCount: count,
      calculatedCount,
      usingOverride: true,
    };
  }
  return {
    ok: true,
    totalWater,
    acres: area,
    gallonsPerAcre: gpa,
    tankGallons: tank,
    loads,
    loadCount: calculatedCount,
    calculatedCount,
    usingOverride: false,
  };
}

export function loadAmount(product, load, plan) {
  const rate = Number(String(product?.amount ?? "").trim());
  if (!plan?.ok) return { ok: false, message: plan?.message || "Need acres, spray volume, and tank size." };
  if (!Number.isFinite(rate)) return { ok: false, message: "Need a rate." };
  const basis = product.rate_basis || "per_acre";
  const unit = product.unit || "";
  let qty = 0;
  let perAcre = null;
  let total = 0;
  if (basis === "per_100_gal") {
    qty = rate * load.water / 100;
    perAcre = rate * plan.gallonsPerAcre / 100;
    total = rate * plan.totalWater / 100;
  } else if (basis === "per_tank") {
    qty = rate;
    total = rate * plan.loadCount;
    perAcre = plan.acres > 0 ? total / plan.acres : null;
  } else {
    qty = rate * (load.water / plan.gallonsPerAcre);
    perAcre = rate;
    total = rate * plan.acres;
  }
  return {
    ok: true,
    qty,
    perAcre,
    total,
    text: withLargerUnit(qty, unit),
    perAcreText: perAcre == null ? "" : `${Math.round(perAcre * 1000) / 1000} ${unit}/acre`,
    totalText: withLargerUnit(total, unit),
  };
}

export function resistanceCodes(text) {
  const src = String(text || "");
  const found = new Set();
  const chunks = src.match(/\b(?:FRAC|IRAC)\s+(?:P\s*)?(?:M\s*)?\d+[A-Z]?(?:\s*\+\s*(?:P\s*)?(?:M\s*)?\d+[A-Z]?)*/gi) || [];
  for (const chunk of chunks) {
    const kind = chunk.match(/FRAC|IRAC/i)[0].toUpperCase();
    const nums = chunk.match(/(?:P\s*)?(?:M\s*)?\d+[A-Z]?/gi) || [];
    for (const num of nums) found.add(`${kind} ${num.toUpperCase().replace(/\s+/g, "")}`);
  }
  return [...found];
}

export function resistanceWarnings(products, blockIds, sprays, links, sprayProducts, chemicals) {
  const recent = (sprays || [])
    .filter((spray) => !spray.deleted_at && (blockIds || []).some((id) => logTouches(spray, id, links, "spray_id")))
    .sort((a, b) => String(b.spray_date).localeCompare(String(a.spray_date)) || String(b.id || "").localeCompare(String(a.id || "")))
    .slice(0, 2);
  const past = new Map();
  for (const spray of recent) {
    for (const line of sprayProductLines(spray, sprayProducts)) {
      const chem = (chemicals || []).find((row) => row.id && row.id === line.chemical_id);
      const group = line.resistance_group || chem?.resistance_group || "";
      for (const code of resistanceCodes(group)) past.set(code, line.product_name || chem?.name || "a recent spray");
    }
  }
  const warnings = [];
  for (const product of products || []) {
    const name = product.product_name || product.chemical_name || "This product";
    for (const code of resistanceCodes(product.resistance_group)) {
      if (past.has(code)) warnings.push(`${name} is ${code}, also in ${past.get(code)} on one of the last two sprays for these blocks.`);
    }
  }
  return warnings;
}

export function defaultRateUnit(formulation) {
  const text = String(formulation || "").toUpperCase();
  if (/\b(WG|WDG|DF|WP|SP|WSP)\b/.test(text)) return "oz";
  return "fl oz";
}

export function spraySavedNotice(demo, warning) {
  const base = demo ? "Saved (demo, not stored)." : "Spray mix logged on this phone.";
  return warning ? `${base} ${warning}` : base;
}

export function validateSpray(input) {
  const errors = [];
  const fields = [];
  const miss = (field, label) => {
    const line = `${label} is missing.`;
    if (!errors.includes(line)) errors.push(line);
    if (!fields.includes(field)) fields.push(field);
  };
  if (!String(input.applicator_name || "").trim()) miss("applicator_id", "Applicator");
  if (!input.spray_date) miss("date", "Date");
  if (!input.started_time) miss("start", "Start time");
  if (!(input.blockIds || []).length) miss("block", "Blocks");
  const acres = Number(input.total_acres);
  if (!Number.isFinite(acres) || acres < 0) miss("acres", "Total acres");
  if (!String(input.crop || "").trim()) miss("crop", "Crop");
  if (!(Number(input.spray_gpa) > 0)) miss("spray_gpa", "Spray volume");
  if (!Number.isFinite(Number(input.tank_gallons)) || Number(input.tank_gallons) <= 0) miss("tank_gallons", "Tank size");
  if (!(Number(input.total_acres) > 0)) {
    if (!Number.isFinite(Number(input.tank_count)) || Number(input.tank_count) <= 0) miss("tank_count", "Number of loads");
  } else if (!loadPlan({ acres: input.total_acres, gallonsPerAcre: input.spray_gpa, tankGallons: input.tank_gallons }).ok) {
    miss("spray_gpa", "Spray volume");
  }
  const products = input.products || [];
  if (!products.length) miss("product_name_0", "Product");
  products.forEach((product, index) => {
    const n = index + 1;
    if (!String(product.product_name || "").trim()) miss(`product_name_${index}`, `Product ${n} name`);
    if (!String(product.active_ingredient || "").trim()) miss(`active_${index}`, `Product ${n} active ingredient`);
    if (!String(product.epa_reg || "").trim()) miss(`epa_${index}`, `Product ${n} EPA number`);
    const math = rateMath(product, input);
    if (product.total_override) {
      if (!String(product.total_applied || "").trim()) miss(`total_${index}`, `Product ${n} total applied`);
    } else if (!math.ok) {
      if (math.missing.includes("a rate")) miss(`rate_${index}`, `Product ${n} rate`);
      if (math.missing.includes("total acres")) miss("acres", "Total acres");
      if (math.missing.includes("tank size")) miss("tank_gallons", "Tank size");
      if (math.missing.includes("number of tanks")) miss("tank_count", "Number of loads");
      if (math.missing.includes("spray volume")) miss("spray_gpa", "Spray volume");
    }
    if (product.rate_off_label && !String(product.rate_note || "").trim()) miss(`rate_note_${index}`, `Product ${n} off-label note`);
    const rei = Number(product.rei_hours);
    if (!Number.isFinite(rei) || rei < 0) miss(`rei_${index}`, `Product ${n} REI`);
  });
  const warnings = [];
  if (!String(input.az_license || "").trim()) warnings.push("AZ license # is missing.");
  products.forEach((product, index) => {
    if (product.rate_off_label) warnings.push(`Product ${index + 1} rate is outside the label range.`);
  });
  return { ok: errors.length === 0, errors, fields, warnings };
}

export function licenseCell(spray) {
  const license = String(spray?.az_license || "").trim();
  return license || "AZ license # is missing";
}

export function filterSprays(sprays, query = {}, ctx = {}) {
  const needle = String(query.product || "").trim().toLowerCase();
  return (sprays || []).filter((spray) => {
    if (spray.deleted_at) return false;
    if (query.date && spray.spray_date !== query.date) return false;
    if (query.blockId && !sprayBlockIds(spray, ctx.links).includes(query.blockId)) return false;
    if (query.type) {
      const type = spray.application_type || (spray.kind === "herbicide" ? "herbicide" : "canopy");
      if (type !== query.type) return false;
    }
    if (needle) {
      const names = sprayProductLines(spray, ctx.products).map((line) => `${line.product_name || ""} ${line.chemical_name || ""}`.toLowerCase());
      if (!names.some((name) => name.includes(needle))) return false;
    }
    return true;
  });
}

export function blockWaterHours(logs, links, blockId, year) {
  return round3((logs || [])
    .filter((row) => !row.deleted_at && row.season_year === year && logTouches(row, blockId, links, "watering_id"))
    .reduce((sum, row) => sum + (Number(row.hours) || 0), 0));
}
