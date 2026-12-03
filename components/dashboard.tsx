"use client";

import Link from "next/link";
import { AlertTriangle, Factory, ShieldCheck, Wrench } from "lucide-react";
import { Cell, Pie, PieChart } from "recharts";
import { Card } from "./ui/card";
import type { Dataset } from "@/lib/model";
import { matrixLevels, metrics, percent, riskBand, rpn } from "@/lib/reliability";

type Metrics = ReturnType<typeof metrics>;
const riskLevels = [
  { label: "Critical", range: "16–25" }, { label: "High", range: "10–15" },
  { label: "Moderate", range: "5–9" }, { label: "Low", range: "1–4" },
];

export function RiskMatrix({ values }: { values: Metrics }) {
  return <Card className="matrix-card">
    <h2>Risk Matrix (FMECA)</h2>
    <div className="matrix-layout">
      <div className="matrix-area">
        <span className="matrix-vertical">Severity</span>
        <table className="matrix-table" aria-label="Failure mode count by severity and likelihood">
          <tbody>{[...matrixLevels].reverse().map((severity) => <tr key={severity}><th scope="row">{severity}</th>
            {matrixLevels.map((likelihood) => {
              const count = values.matrix[severity - 1][likelihood - 1];
              const band = riskBand(severity, likelihood);
              return <td key={likelihood}><Link className={`band-${band.toLowerCase()}`}
                href={`/fmeca?severity=${severity}&likelihood=${likelihood}`}
                aria-label={`Severity ${severity}, likelihood ${likelihood}, ${band}, ${count} failure modes`}>{count}</Link></td>;
            })}
          </tr>)}</tbody>
          <tfoot><tr><td />{matrixLevels.map((level) => <th key={level} scope="col">{level}</th>)}</tr></tfoot>
        </table>
        <span className="matrix-horizontal">Likelihood</span>
      </div>
      <div className="risk-legend"><strong>Risk band (S × L)</strong>{riskLevels.map(({ label, range }) =>
        <span key={label}><i className={`band-${label.toLowerCase()}`} />{label} ({range})</span>)}</div>
    </div>
  </Card>;
}

export function SystemCoverage({ values }: { values: Metrics }) {
  return <Card className="system-card"><h2>FMECA Coverage by System</h2>
    <div className="table-scroll"><table className="system-table">
      <thead><tr><th>System</th><th>Assets</th><th>Assessed</th><th>Approved</th></tr></thead>
      <tbody>{values.systems.map((system) => <tr key={system.id}>
        <th scope="row"><Link href={`/assets?system=${encodeURIComponent(system.id)}`}>{system.name}</Link></th>
        <td>{system.total}</td><td><div className="progress-cell">
          <progress value={system.assessed} max={system.total || 1} aria-label={`${system.name} assessed coverage`} />{system.percent}%
        </div></td><td>{system.approved}</td>
      </tr>)}</tbody>
      <tfoot><tr><th scope="row">Total</th><td>{values.coverage.total}</td><td>{values.coverage.percent}%</td><td>{values.coverage.approved}</td></tr></tfoot>
    </table></div>
  </Card>;
}

export function Dashboard({ data, values }: { data: Dataset; values: Metrics }) {
  const coverage = [
    { name: "Approved", value: values.coverage.approved, fill: "#008d88" },
    { name: "Assessed, pending approval", value: values.coverage.reviewed, fill: "#66bdb4" },
    { name: "Draft only", value: values.coverage.draft, fill: "#a6b4be" },
    { name: "Not started", value: values.coverage.unstarted, fill: "#dfe7ed" },
  ];
  const cards = [
    { label: "Assets", count: data.assets.length, detail: `Across ${data.systems.length} systems`, icon: Factory, color: "sky", href: "/assets" },
    { label: "Failure Modes", count: data.failure_modes.length, detail: "Identified & recorded", icon: AlertTriangle, color: "amber", href: "/failure-modes" },
    { label: "Maintenance Tasks", count: data.maintenance_tasks.length, detail: "Preventive & condition monitoring", icon: Wrench, color: "aqua", href: "/maintenance" },
    { label: "SPV Assessments", count: data.spvs.length, detail: "Critical components", icon: ShieldCheck, color: "violet", href: "/spvs" },
  ];
  return <>
    <div className="kpis">{cards.map(({ label, count, detail, icon: Icon, color, href }) =>
      <Link href={href} className="card kpi" key={label}><span className={`kpi-icon ${color}`}><Icon aria-hidden="true" /></span>
        <span><strong className="kpi-count">{count}</strong><b>{label}</b><small>{detail}</small></span>
      </Link>)}</div>
    <div className="dashboard-pair">
      <Card><h2>FMECA Coverage & Completion</h2>
        <div className="coverage-layout">
          <div className="donut">
            <div inert aria-hidden="true">
            <PieChart accessibilityLayer={false} width={150} height={150}>
              <Pie data={values.coverage.total ? coverage : [{ name: "No assets", value: 1, fill: "#dfe7ed" }]}
                dataKey="value" startAngle={90} endAngle={-270} innerRadius={55} outerRadius={72} isAnimationActive={false} stroke="none">
                {(values.coverage.total ? coverage : [{ name: "No assets", fill: "#dfe7ed" }]).map((item) => <Cell key={item.name} fill={item.fill} />)}
              </Pie>
            </PieChart>
            </div>
            <div><strong>{values.coverage.percent}%</strong><span>Assessed</span></div>
          </div>
          <div className="coverage-legend"><strong>Coverage by asset count</strong>
            {coverage.map(({ name, value, fill }) => <div key={name}><i style={{ background: fill }} /><span>{name}</span><b>{value} ({percent(value, data.assets.length)}%)</b></div>)}
            <div className="coverage-total"><strong>Total</strong><b>{values.coverage.total} assets</b></div>
          </div>
        </div>
      </Card>
      <RiskMatrix values={values} />
    </div>
    <div className="dashboard-pair dashboard-lower">
      <SystemCoverage values={values} />
      <div className="dashboard-stack">
        <Card><div className="card-heading"><h2><AlertTriangle className="text-red" />Emerging Risks (Top 3)</h2><Link href="/fmeca?sort=rpn">View All</Link></div>
          <ul className="risk-list">{values.top.map((mode) => <li key={mode.id}>
            <Link href={`/fmeca?record=${encodeURIComponent(mode.id)}`}>
              <AlertTriangle className={riskBand(mode.severity, mode.likelihood) === "Critical" ? "text-red" : "text-amber"} size={15} aria-hidden="true" />
              <strong>{mode.id}</strong><span>{data.assets.find(({ id }) => id === mode.asset_id)?.name} · {mode.name}<small>RPN {rpn(mode)}</small></span>
            </Link>
          </li>)}</ul>{!values.top.length && <p className="muted">No recorded failure modes.</p>}
        </Card>
        <Card><div className="card-heading"><h2><Wrench className="text-red" />Maintenance Alerts</h2><Link href="/maintenance">View Schedule</Link></div>
          <ul className="alert-list">
            <li><Link href="/maintenance?due=Overdue"><AlertTriangle className="text-red" size={15} /><strong>{values.overdue}</strong>Overdue tasks</Link></li>
            <li><Link href="/maintenance?due=Due%20in%2030%20days"><AlertTriangle className="text-amber" size={15} /><strong>{values.dueSoon}</strong>Due in the next 30 days</Link></li>
            <li><Link href="/maintenance?due=Upcoming"><Wrench size={15} /><strong>{values.upToDate}</strong>Up to date</Link></li>
          </ul>
        </Card>
      </div>
    </div>
    <Card className="dashboard-more"><h2>Reliability follow-up</h2><p>
      <Link href="/fmeca?band=Critical">{values.critical} critical failure modes</Link>
      <Link href="/actions?due=Overdue">{values.overdueActions} overdue actions</Link>
      <Link href="/reports">Engineering reports</Link>
    </p></Card>
  </>;
}
