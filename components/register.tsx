"use client";

import Link from "next/link";
import { ChevronRight, Plus, Search, X } from "lucide-react";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { csv } from "@/lib/csv";
import { schemas, type Dataset, type EditableTable, type Row } from "@/lib/model";
import { dueState, rankModes, riskBand, rpn } from "@/lib/reliability";

type RecordRow = Row<EditableTable>;
type Field = {
  key: string; label: string; kind?: "date" | "number" | "textarea";
  options?: string[]; relation?: "systems" | "assets" | "failure_modes"; optional?: boolean;
};

const assetField: Field = { key: "asset_id", label: "Asset", relation: "assets" };
const modeField: Field = { key: "failure_mode_id", label: "Failure mode", relation: "failure_modes" };
const owner: Field = { key: "owner", label: "Owner" };
const due: Field = { key: "due_date", label: "Due date", kind: "date" };
const configuration: Record<EditableTable, { noun: string; prefix: string; fields: Field[] }> = {
  assets: { noun: "asset", prefix: "ASSET", fields: [
    { key: "system_id", label: "System", relation: "systems" },
    { key: "parent_id", label: "Parent asset", relation: "assets", optional: true },
    { key: "tag", label: "Equipment tag" }, { key: "name", label: "Asset name" },
    { key: "function", label: "Function", kind: "textarea" },
  ] },
  failure_modes: { noun: "failure mode", prefix: "FM", fields: [
    assetField, { key: "name", label: "Failure mode" }, { key: "cause", label: "Cause", kind: "textarea" },
    { key: "local_effect", label: "Local effect", kind: "textarea" },
    { key: "plant_effect", label: "Plant effect", kind: "textarea" },
    { key: "controls", label: "Existing controls", kind: "textarea" },
    ...["Severity", "Likelihood", "Detection"].map((label) => ({ key: label.toLowerCase(), label, options: ["1", "2", "3", "4", "5"] })),
    { key: "status", label: "Assessment status", options: ["Draft", "Reviewed", "Approved"] },
  ] },
  spvs: { noun: "SPV assessment", prefix: "SPV", fields: [
    assetField, modeField, { key: "redundancy", label: "Redundancy", options: ["None", "Partial", "Full"] },
    { key: "rationale", label: "Criticality rationale", kind: "textarea" },
    { key: "mitigation", label: "Mitigation", kind: "textarea" },
    { key: "status", label: "Status", options: ["Open", "Mitigated", "Verified"] },
  ] },
  maintenance_tasks: { noun: "maintenance task", prefix: "TASK", fields: [
    modeField, { key: "name", label: "Task" }, { key: "type", label: "Task type", options: ["PM", "CM"] },
    { key: "interval_days", label: "Interval (days)", kind: "number" }, due, owner,
    { key: "status", label: "Status", options: ["Planned", "Complete"] },
  ] },
  actions: { noun: "action", prefix: "ACT", fields: [
    modeField, { key: "title", label: "Action" }, owner, due,
    { key: "priority", label: "Priority", options: ["Low", "Medium", "High"] },
    { key: "status", label: "Status", options: ["Open", "In progress", "Closed"] },
  ] },
};

const numeric = new Set(["severity", "likelihood", "detection", "interval_days"]);
type Filter = { id: string; label: string; options: { value: string; label: string }[] };
const optionList = (options: string[]) => options.map((value) => ({ value, label: value }));
const dueOptions = optionList(["Overdue", "Due in 30 days", "Upcoming", "Complete"]);
const statusTag = (value: string) => <span className="status-tag">{value}</span>;

export function downloadCsv(filename: string, rows: (string | number | null)[][]) {
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv(rows, true)], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type Props = {
  table: EditableTable; data: Dataset; initial: Record<string, string>; today: string;
  save: <T extends EditableTable>(table: T, row: Row<T>) => void;
};

export function Register({ table, data, initial, today, save }: Props) {
  const [filters, setFilters] = useState(initial);
  const [editing, setEditing] = useState<RecordRow | "new" | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const { fields, noun, prefix } = configuration[table];

  function setFilter(id: string, value: string) {
    setFilters((previous) => ({ ...previous, [id]: value }));
  }
  const assetMap = new Map(data.assets.map((asset) => [asset.id, asset]));
  const modeMap = new Map(data.failure_modes.map((mode) => [mode.id, mode]));

  function assetFor(row: RecordRow) {
    if ("system_id" in row) return row;
    if ("asset_id" in row) return assetMap.get(row.asset_id);
    return assetMap.get(modeMap.get(row.failure_mode_id)?.asset_id ?? "");
  }

  const filterOptions: Filter[] = [
    { id: "system", label: "System", options: data.systems.map(({ id, name }) => ({ value: id, label: name })) },
  ];
  const statuses = fields.find(({ key }) => key === "status")?.options;
  if (statuses) filterOptions.push({ id: "status", label: "Status", options: optionList(statuses) });
  if (table === "failure_modes") filterOptions.push(
    { id: "band", label: "Risk band", options: optionList(["Critical", "High", "Moderate", "Low"]) },
    { id: "severity", label: "Severity", options: optionList(["1", "2", "3", "4", "5"]) },
    { id: "likelihood", label: "Likelihood", options: optionList(["1", "2", "3", "4", "5"]) },
    { id: "sort", label: "Sort", options: [{ value: "rpn", label: "Highest RPN" }] },
  );
  if (table === "actions" || table === "maintenance_tasks") filterOptions.push({ id: "due", label: "Schedule", options: dueOptions });
  if (table === "actions") filterOptions.push({ id: "priority", label: "Priority", options: optionList(["High", "Medium", "Low"]) });
  if (table === "spvs") filterOptions.push({ id: "redundancy", label: "Redundancy", options: optionList(["None", "Partial", "Full"]) });
  if (table === "maintenance_tasks") filterOptions.push({ id: "type", label: "Task type", options: optionList(["PM", "CM"]) });

  function matches(row: RecordRow) {
    const asset = assetFor(row);
    const query = filters.q?.trim().toLowerCase();
    if (query && ![...Object.values(row), asset?.tag, asset?.name].join(" ").toLowerCase().includes(query)) return false;
    if (filters.record && filters.record !== row.id) return false;
    if (filters.system && filters.system !== asset?.system_id) return false;
    if (filters.asset && filters.asset !== asset?.id) return false;
    if (filters.mode && ("failure_mode_id" in row ? row.failure_mode_id : row.id) !== filters.mode) return false;
    if ("severity" in row) {
      if (filters.severity && Number(filters.severity) !== row.severity) return false;
      if (filters.likelihood && Number(filters.likelihood) !== row.likelihood) return false;
      if (filters.band && filters.band !== riskBand(row.severity, row.likelihood)) return false;
    }
    if ("due_date" in row && filters.due && filters.due !== dueState(row, today)) return false;
    return ["status", "type", "priority", "redundancy"].every((key) => !filters[key] || filters[key] === row[key as keyof RecordRow]);
  }

  const candidates = table === "failure_modes" && filters.sort === "rpn" ? rankModes(data.failure_modes) : data[table];
  const rows = candidates.filter(matches);
  const byParent = new Map<string | null, Dataset["assets"]>();
  for (const asset of data.assets) {
    const children = byParent.get(asset.parent_id) ?? [];
    children.push(asset);
    byParent.set(asset.parent_id, children);
  }
  const matchingIds = new Set(rows.map(({ id }) => id));

  function open(row: RecordRow | "new") {
    setEditing(row);
    setError("");
    setFeedback("");
    setFieldValues(Object.fromEntries(fields.map((field) => {
      if (row !== "new") return [field.key, String(row[field.key as keyof RecordRow] ?? "")];
      const value = field.key === "system_id" ? filters.system :
        field.key === "asset_id" ? filters.asset :
        field.key === "failure_mode_id" ? filters.mode : undefined;
      return [field.key, value || (field.kind === "date" ? today : field.options?.[0] ?? "")];
    })));
    dialog.current?.showModal();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    try {
      const id = editing === "new" ? `${prefix}-${crypto.randomUUID()}` : editing.id;
      const candidate = Object.fromEntries(fields.map(({ key, optional }) => {
        const value = fieldValues[key].trim();
        return [key, numeric.has(key) ? Number(value) : optional && !value ? null : value];
      }));
      const parsed = schemas[table].safeParse({ ...candidate, id });
      if (!parsed.success) {
        const key = parsed.error.issues[0].path[0];
        throw new Error(`Check the value for ${fields.find((field) => field.key === key)?.label ?? String(key)}.`);
      }
      save(table, parsed.data);
      dialog.current?.close();
      setFeedback(`Saved ${noun} in this browser.`);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Unable to save this record.");
    }
  }

  function changeField(key: string, value: string) {
    setFieldValues((previous) => ({
      ...previous, [key]: value,
      ...(key === "system_id" ? { parent_id: "" } : {}),
      ...(table === "spvs" && key === "asset_id" ? { failure_mode_id: "" } : {}),
    }));
  }

  function fieldOptions(field: Field) {
    if (!field.relation) return field.options ? optionList(field.options) : undefined;
    if (field.relation === "systems") return data.systems.map(({ id, name }) => ({ value: id, label: name }));
    if (field.relation === "assets") return data.assets.filter((asset) =>
      field.key !== "parent_id" || (asset.system_id === fieldValues.system_id && (editing === "new" || editing?.id !== asset.id))
    ).map(({ id, tag, name }) => ({ value: id, label: `${tag} · ${name}` }));
    return data.failure_modes.filter(({ asset_id }) => table !== "spvs" || asset_id === fieldValues.asset_id)
      .map(({ id, name, asset_id }) => ({ value: id, label: `${id} · ${assetMap.get(asset_id)?.tag ?? asset_id} · ${name}` }));
  }

  function assetNode(asset: Row<"assets">): ReactNode {
    const children = (byParent.get(asset.id) ?? []).map(assetNode).filter(Boolean);
    if (!matchingIds.has(asset.id) && !children.length) return null;
    return <li key={asset.id}><div className="asset-node">
      <ChevronRight size={15} aria-hidden="true" /><div><b>{asset.tag} · {asset.name}</b><small>{asset.function}</small></div>
      <Link href={`/fmeca?asset=${encodeURIComponent(asset.id)}`}>FMECA</Link>
      <button className="text-button" aria-label={`Edit ${asset.tag}`} onClick={() => open(asset)}>Edit</button>
    </div>{children.length > 0 && <ul>{children}</ul>}</li>;
  }

  function rowCells(row: RecordRow) {
    if ("severity" in row) return [
      <span key="name"><b>{row.name}</b><small>{row.cause}</small></span>,
      <span key="effect">{row.plant_effect}</span>,
      <span key="score" className="nowrap">{row.severity} / {row.likelihood} / {row.detection}</span>,
      <strong key="rpn">{rpn(row)}</strong>,
      <span key="band" className={`status-tag band-${riskBand(row.severity, row.likelihood).toLowerCase()}`}>{riskBand(row.severity, row.likelihood)}</span>,
      statusTag(row.status),
    ];
    if ("redundancy" in row) return [row.redundancy, row.rationale, row.mitigation, statusTag(row.status)];
    if ("interval_days" in row) return [row.name, row.type, row.interval_days, row.owner, row.due_date, statusTag(dueState(row, today))];
    if ("priority" in row) return [row.title, row.owner, row.priority, row.due_date, statusTag(row.status), dueState(row, today)];
    return [];
  }
  const headings = table === "failure_modes" ? ["Failure mode / cause", "Plant effect", "S / L / D", "RPN", "Risk band", "Status"]
    : table === "spvs" ? ["Redundancy", "Rationale", "Mitigation", "Status"]
    : table === "maintenance_tasks" ? ["Task", "Type", "Interval (days)", "Owner", "Due date", "Schedule"]
    : ["Action", "Owner", "Priority", "Due date", "Status", "Schedule"];

  return <>
    <Card className="register-tools">
      <div className="register-top">
        <label className="search"><Search size={17} aria-hidden="true" /><input placeholder={`Search ${noun} records`} aria-label={`Search ${noun} records`} value={filters.q ?? ""} onChange={(event) => setFilter("q", event.target.value)} /></label>
        <Button variant="secondary" onClick={() => downloadCsv(`${table}.csv`, [
          ["id", ...fields.map(({ key }) => key), ...(table === "failure_modes" ? ["rpn", "risk_band"] : [])],
          ...rows.map((row) => [row.id, ...fields.map(({ key }) => row[key as keyof RecordRow] ?? null),
            ...("severity" in row ? [rpn(row), riskBand(row.severity, row.likelihood)] : [])]),
        ])}>Export CSV</Button>
        <Button onClick={() => open("new")}><Plus size={17} aria-hidden="true" />Add {noun}</Button>
      </div>
      <div className="filters">{filterOptions.map(({ id, label, options }) => <label key={id}>{label}
        <select aria-label={label} value={filters[id] ?? ""} onChange={(event) => setFilter(id, event.target.value)}>
          <option value="">{id === "sort" ? "Reference order" : "All"}</option>
          {options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select></label>)}
        {Object.values(filters).some(Boolean) && <Button variant="secondary" onClick={() => setFilters({})}>Clear filters</Button>}
      </div>
      {(filters.asset || filters.record || filters.mode) && <p className="linked-filter">Linked record filter · {filters.asset || filters.record || filters.mode}</p>}
      {feedback && <p role="status" className="saved">{feedback}</p>}
    </Card>
    <p className="result-count" aria-live="polite">{rows.length} of {candidates.length} records</p>
    {!rows.length ? <Card><h2>No matching records</h2><p>Adjust the filters or add a record to this demonstration workspace.</p></Card>
      : table === "assets" ? <div className="system-groups">{data.systems.map((system) => {
        const nodes = (byParent.get(null) ?? []).filter((asset) => asset.system_id === system.id).map(assetNode).filter(Boolean);
        return nodes.length ? <Card key={system.id}><details open>
          <summary>{system.name} <small>{data.assets.filter((asset) => asset.system_id === system.id && matchingIds.has(asset.id)).length} assets</small></summary>
          <p className="muted">{system.description}</p><ul className="asset-tree">{nodes}</ul>
        </details></Card> : null;
      })}</div>
      : <Card className="register-table"><div className="table-scroll" tabIndex={0} role="region" aria-label={`${noun} records table`}>
        <table><thead><tr><th>Record</th><th>Asset</th>{headings.map((heading) => <th key={heading}>{heading}</th>)}<th>Edit</th></tr></thead>
          <tbody>{rows.map((row) => <tr key={row.id}>
            <th scope="row">{row.id}{("failure_mode_id" in row) && <small><Link href={`/fmeca?record=${encodeURIComponent(row.failure_mode_id)}`}>{row.failure_mode_id}</Link></small>}</th>
            <td>{assetFor(row)?.tag}</td>
            {rowCells(row).map((item, index) => <td key={headings[index]}>{item}</td>)}
            <td><button className="text-button" aria-label={`Edit ${row.id}`} onClick={() => open(row)}>Edit</button></td>
          </tr>)}</tbody>
        </table>
      </div></Card>}
    <dialog ref={dialog} className="record-dialog" aria-labelledby="record-heading" onClose={() => setEditing(null)}>
      {editing && <form onSubmit={submit}>
        <div className="dialog-top"><h2 id="record-heading">{editing === "new" ? "Add" : "Edit"} {noun}</h2>
          <button type="button" className="icon-button" aria-label="Close editor" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        {editing !== "new" && <p className="muted">{editing.id}</p>}
        {editing !== "new" && table === "failure_modes" && <div className="record-links">
          <Link href={`/spvs?mode=${encodeURIComponent(editing.id)}`} onClick={() => dialog.current?.close()}>SPVs</Link>
          <Link href={`/maintenance?mode=${encodeURIComponent(editing.id)}`} onClick={() => dialog.current?.close()}>Maintenance</Link>
          <Link href={`/actions?mode=${encodeURIComponent(editing.id)}`} onClick={() => dialog.current?.close()}>Actions</Link>
        </div>}
        <div className="form-fields">{fields.map((field) => {
          const options = fieldOptions(field);
          const props = { name: field.key, "aria-label": field.label, required: !field.optional, value: fieldValues[field.key] ?? "",
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => changeField(field.key, event.target.value) };
          return <label key={field.key} className={field.kind === "textarea" ? "wide" : undefined}>{field.label}
            {options ? <select {...props}>{(field.relation || field.optional) && <option value="">{field.optional ? "None" : "Select…"}</option>}
              {options.map(({ value, label }) => <option value={value} key={value}>{label}</option>)}
            </select> : field.kind === "textarea" ? <textarea {...props} rows={2} /> : <input {...props} type={field.kind || "text"} min={field.kind === "number" ? 1 : undefined} />}
          </label>;
        })}</div>
        {table === "failure_modes" && <p className="score-preview">RPN {Number(fieldValues.severity) * Number(fieldValues.likelihood) * Number(fieldValues.detection)} · {riskBand(Number(fieldValues.severity), Number(fieldValues.likelihood))}</p>}
        {error && <p role="alert" className="notice">{error}</p>}
        <div className="dialog-actions"><Button variant="secondary" onClick={() => dialog.current?.close()}>Cancel</Button><Button type="submit">Save locally</Button></div>
      </form>}
    </dialog>
  </>;
}
