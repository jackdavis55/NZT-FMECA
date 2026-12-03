import assert from "node:assert/strict";
import { test } from "node:test";
import { execFileSync } from "node:child_process";
import fixture from "../lib/fixture.json";
import { mergeWorkspace, selectPlant, validateDataset } from "../lib/model";
import { calendarDate, dueState, metrics, riskBand, rpn } from "../lib/reliability";
import { csv } from "../lib/csv";

const data = validateDataset(fixture);
const today = "2026-12-03";

test("generated SQL and fixture match the validated CSVs", () => {
  execFileSync(process.execPath, ["--import", "tsx", "scripts/seed.ts", "--check"]);
  assert.equal(data.systems.length, 9);
  assert.equal(selectPlant(data, data.plants[0].id).assets.length, data.assets.length);
  assert.equal(selectPlant(data, "none").failure_modes.length, 0);
});

test("RPN and matrix bands follow the stated ranges", () => {
  assert.equal(rpn({ severity: 5, likelihood: 5, detection: 5 }), 125);
  assert.equal(rpn({ severity: 1, likelihood: 1, detection: 1 }), 1);
  assert.deepEqual([riskBand(2, 2), riskBand(3, 3), riskBand(3, 5), riskBand(4, 4)], ["Low", "Moderate", "High", "Critical"]);
  const values = metrics(data, today);
  assert.equal(values.matrix.flat().reduce((a, b) => a + b), data.failure_modes.length);
  assert.equal(values.coverage.approved + values.coverage.reviewed + values.coverage.draft + values.coverage.unstarted, data.assets.length);
  assert.ok(values.coverage.approved < values.coverage.assessed);
  assert.ok(values.top.every((mode, i) => i === 0 || rpn(values.top[i - 1]) >= rpn(mode)));
});

test("local edits replace records and recompute coverage and risk", () => {
  const mode = data.failure_modes.find((row) => row.id === "FM-024")!;
  assert.equal(mode.status, "Draft");
  const other = metrics(data, today);
  const merged = mergeWorkspace(data, { failure_modes: [{ ...mode, status: "Approved", severity: 5, likelihood: 5, detection: 5 }] });
  const current = metrics(merged, today);
  assert.equal(merged.failure_modes.length, data.failure_modes.length);
  assert.equal(current.coverage.assessed, other.coverage.assessed + 1);
  assert.equal(current.matrix[4][4], other.matrix[4][4] + 1);
  assert.equal(mode.status, "Draft");
});

test("invalid references, cycles, scores and duplicate tags are rejected", () => {
  const asset = data.assets[0];
  const spv = data.spvs[0];
  assert.throws(() => mergeWorkspace(data, { assets: [{ ...asset, parent_id: data.assets[1].id }] }), /acyclic/);
  assert.throws(() => mergeWorkspace(data, { spvs: [{ ...spv, asset_id: asset.id }] }), /same asset/);
  assert.throws(() => mergeWorkspace(data, { failure_modes: [{ ...data.failure_modes[0], detection: 6 }] }));
  assert.throws(() => mergeWorkspace(data, { assets: [{ ...asset, id: "new", tag: asset.tag.toLowerCase() }] }), /unique/);
  assert.throws(() => mergeWorkspace(data, { actions: [{ ...data.actions[0], failure_mode_id: "missing" }] }), /valid failure mode/);
});

test("due dates use UK calendar boundaries and exclude completed work", () => {
  const planned = { status: "Planned", due_date: "2027-01-02" };
  assert.equal(dueState(planned, today), "Due in 30 days");
  assert.equal(dueState({ ...planned, due_date: "2027-01-03" }, today), "Upcoming");
  assert.equal(dueState({ ...planned, due_date: today }, today), "Due in 30 days");
  assert.equal(dueState({ ...planned, due_date: "2026-12-02" }, today), "Overdue");
  assert.equal(dueState({ ...planned, status: "Complete" }, today), "Complete");
  assert.equal(calendarDate(new Date("2026-06-02T23:30Z")), "2026-06-03");
});

test("CSV escapes quotes, delimiters and formula prefixes", () => {
  assert.equal(csv([["=\"1\"", "a,b", 3]], true), "\"'=\"\"1\"\"\",\"a,b\",\"3\"\r\n");
});
