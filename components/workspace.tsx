"use client";

import Link from "next/link";
import { AlertTriangle, ClipboardCheck, FileText, Grid2X2, House, Layers3, List, Menu, Settings, ShieldCheck, Wrench, X, BookOpen } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { Brand } from "./brand";
import { Dashboard, RiskMatrix } from "./dashboard";
import { Register } from "./register";
import { Methodology, Reports } from "./reports";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { metrics } from "@/lib/reliability";
import { mergeWorkspace, selectPlant, type Dataset, type EditableTable, type Overrides, type Row } from "@/lib/model";
import { routes, type View } from "@/lib/routes";

const navigation = {
  dashboard: ["Dashboard", House], fmeca: ["FMECA Register", List], assets: ["Assets & Systems", Layers3],
  "failure-modes": ["Failure Modes", AlertTriangle], spvs: ["SPVs (Critical Components)", ShieldCheck],
  maintenance: ["Maintenance (PM / CM)", Wrench], "risk-matrix": ["Risk Matrix", Grid2X2],
  reports: ["Reports", FileText], actions: ["Actions", ClipboardCheck], methodology: ["Methodology", BookOpen], settings: ["Settings", Settings],
} as const;

function WorkspaceNav({ view, onNavigate }: { view: View; onNavigate?: () => void }) {
  return <nav aria-label="Workspace">{Object.entries(navigation).map(([path, [label, Icon]]) =>
    <Link prefetch={false} key={path} href={`/${path}`} onClick={onNavigate} aria-current={path === view ? "page" : undefined}>
      <Icon size={19} aria-hidden="true" /><span>{label}</span>
    </Link>)}</nav>;
}

const updateEvent = "capture-reliability:workspace";
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(updateEvent, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(updateEvent, update);
  };
}

function noStorage() { return ""; }
function readStorage(key: string) {
  try { return localStorage.getItem(key) ?? ""; }
  catch { return ""; }
}

type Props = {
  view: View; initial: Record<string, string>; reference: Dataset; source: string; scope: string; today: string; notice?: string;
};

export function Workspace({ view, initial, reference, source, scope, today, notice }: Props) {
  const storageKey = `capture-reliability:v1:${scope}`;
  const raw = useSyncExternalStore(subscribe, () => readStorage(storageKey), noStorage);
  const storedPlant = useSyncExternalStore(subscribe, () => readStorage(storageKey + ":plant"), noStorage);
  const drawer = useRef<HTMLDialogElement>(null);
  const resetDialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  let data = reference;
  let workspaceInvalid = false;
  try {
    if (raw) data = mergeWorkspace(reference, JSON.parse(raw));
  } catch { workspaceInvalid = true; }
  const plantId = data.plants.some(({ id }) => id === storedPlant) ? storedPlant : data.plants[0].id;
  const plantData = selectPlant(data, plantId);
  const values = metrics(plantData, today);

  function save<T extends EditableTable>(table: T, row: Row<T>) {
    if (workspaceInvalid) throw new Error("Reset the incompatible local workspace in Settings before editing.");
    const overrides: Overrides = JSON.parse(readStorage(storageKey) || "{}");
    const previous = (overrides[table] ?? []).filter((item) => item.id !== row.id);
    Object.assign(overrides, { [table]: [...previous, row] });
    mergeWorkspace(reference, overrides);
    localStorage.setItem(storageKey, JSON.stringify(overrides));
    window.dispatchEvent(new Event(updateEvent));
  }

  function reset() {
    try {
      localStorage.removeItem(storageKey);
      window.dispatchEvent(new Event(updateEvent));
      setMessage("Local edits cleared.");
    } catch { setMessage("Browser storage is unavailable."); }
    resetDialog.current?.close();
  }

  const table = ({
    assets: "assets", fmeca: "failure_modes", "failure-modes": "failure_modes",
    spvs: "spvs", maintenance: "maintenance_tasks", actions: "actions",
  } as Partial<Record<View, EditableTable>>)[view];

  return <div className="workspace">
    <aside className="sidebar"><Brand /><WorkspaceNav view={view} /><div className="sidebar-foot">Fictional demonstration</div></aside>
    <header className="mobile-bar"><Brand /><button type="button" onClick={() => drawer.current?.showModal()} aria-label="Open workspace menu"><Menu /></button></header>
    <dialog ref={drawer} className="drawer" aria-label="Workspace menu">
      <div className="drawer-heading"><Brand /><button type="button" onClick={() => drawer.current?.close()} aria-label="Close workspace menu"><X /></button></div>
      <WorkspaceNav view={view} onNavigate={() => drawer.current?.close()} />
    </dialog>
    <main className="workspace-main" id="main">
      <header className="workspace-header"><div><h1>{routes[view]}</h1><p>Net Zero Carbon Capture Plant – Demonstration Data (Fictional)</p></div>
        <label className="plant-selector"><span>Plant</span><select value={plantId} onChange={(event) => {
          try {
            localStorage.setItem(storageKey + ":plant", event.target.value);
            window.dispatchEvent(new Event(updateEvent));
          } catch { setMessage("Browser storage is unavailable."); }
        }}>{data.plants.map((plant) => <option value={plant.id} key={plant.id}>{plant.name}</option>)}</select></label>
      </header>
      {notice && <p className="notice" role="status">{notice}</p>}
      {workspaceInvalid && <p className="notice" role="status">Local workspace records are incompatible with this reference. <Link href="/settings">Open Settings</Link> to reset them.</p>}
      {view === "dashboard" && <Dashboard data={plantData} values={values} />}
      {view === "risk-matrix" && <><RiskMatrix values={values} /><p className="muted section-caption">Select a cell to open matching failure modes. Counts include draft modes.</p></>}
      {table && <Register key={plantId} table={table} data={plantData} initial={initial} save={save} today={today} />}
      {view === "reports" && <Reports data={plantData} values={values} today={today} source={source} />}
      {view === "methodology" && <Methodology />}
      {view === "settings" && <Card className="settings-card"><h2>Demonstration workspace</h2>
        <dl><dt>Reference source</dt><dd>{source}</dd><dt>Local changes</dt><dd>{raw ? "Stored in this browser" : "None"}</dd></dl>
        <p>Edits and new records are saved in this browser. Supabase reference records use anonymous read access.</p>
        <Button variant="secondary" disabled={!raw} onClick={() => resetDialog.current?.showModal()}>Reset local workspace</Button>
        <dialog ref={resetDialog} className="record-dialog" aria-labelledby="reset-heading">
          <h2 id="reset-heading">Clear all local edits?</h2><p>This restores the reference workspace in this browser.</p>
          <div className="dialog-actions"><Button variant="secondary" onClick={() => resetDialog.current?.close()}>Cancel</Button><Button onClick={reset}>Clear local edits</Button></div>
        </dialog>
      </Card>}
      {message && <p role="status" className="notice">{message}</p>}
      <footer className="workspace-footer">CaptureReliability · {source} reference · Browser-local edits · Fictional engineering data</footer>
    </main>
  </div>;
}
