"use client";

import Link from "next/link";
import { SystemCoverage } from "./dashboard";
import { downloadCsv } from "./register";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { dueState, metrics, rankModes, riskBand, rpn } from "@/lib/reliability";
import type { Dataset } from "@/lib/model";

export function Reports({ data, values, today, source }: {
  data: Dataset; values: ReturnType<typeof metrics>; today: string; source: string;
}) {
  const risks = rankModes(data.failure_modes).filter((mode) => ["High", "Critical"].includes(riskBand(mode.severity, mode.likelihood)));
  const overdueActions = data.actions.filter((action) => dueState(action, today) === "Overdue");
  return <div className="report">
    <Card className="report-summary">
      <h2>{data.plants[0].name} · Engineering summary</h2>
      <p>Fictional workspace snapshot on {today} · {source} reference and browser-local edits</p>
      <div className="report-stats">
        <span><b>{values.coverage.assessed}/{data.assets.length}</b> assets assessed</span>
        <span><b>{values.coverage.approved}/{data.assets.length}</b> assets approved in demo</span>
        <span><b>{values.critical}</b> critical failure modes</span>
        <span><b>{values.overdue}</b> overdue tasks</span>
        <span><b>{values.overdueActions}</b> overdue actions</span>
      </div>
      <div className="report-buttons">
        <Button onClick={() => window.print()}>Print report</Button>
        <Button variant="secondary" onClick={() => downloadCsv("coverage-by-system.csv", [
          ["System", "Assets", "Assessed", "Approved", "Draft only", "Not started", "Assessed percent"],
          ...values.systems.map((system) => [system.name, system.total, system.assessed, system.approved, system.draft, system.unstarted, system.percent]),
        ])}>Export coverage CSV</Button>
        <Button variant="secondary" onClick={() => downloadCsv("high-and-critical-risks.csv", [
          ["Failure mode", "Asset", "Name", "Plant effect", "Severity", "Likelihood", "Detection", "RPN", "Risk band", "Status"],
          ...risks.map((mode) => [mode.id, mode.asset_id, mode.name, mode.plant_effect, mode.severity, mode.likelihood, mode.detection, rpn(mode), riskBand(mode.severity, mode.likelihood), mode.status]),
        ])}>Export risks CSV</Button>
      </div>
    </Card>
    <SystemCoverage values={values} />
    <Card><h2>High and critical risks</h2>
      {risks.length ? <div className="table-scroll"><table>
        <thead><tr><th>Failure mode</th><th>Asset</th><th>Plant effect</th><th>Risk band</th><th>RPN</th></tr></thead>
        <tbody>{risks.map((mode) => <tr key={mode.id}><th scope="row"><Link href={`/fmeca?record=${encodeURIComponent(mode.id)}`}>{mode.name}</Link></th>
          <td>{data.assets.find(({ id }) => id === mode.asset_id)?.tag}</td><td>{mode.plant_effect}</td>
          <td>{riskBand(mode.severity, mode.likelihood)}</td><td>{rpn(mode)}</td></tr>)}</tbody>
      </table></div> : <p>No high or critical risks recorded.</p>}
    </Card>
    <Card><h2>Overdue engineering actions</h2>
      {overdueActions.length ? <ul className="report-actions">{overdueActions.map((action) => <li key={action.id}>
        <Link href={`/actions?record=${encodeURIComponent(action.id)}`}>{action.title}</Link> · {action.owner} · {action.due_date}
      </li>)}</ul> : <p>No overdue actions.</p>}
    </Card>
  </div>;
}

export function Methodology() {
  return <div className="report">
    <Card><h2>Failure Modes, Effects and Criticality Analysis</h2>
      <ol className="method-list">
        <li>Define the plant boundary, system functions and asset hierarchy.</li>
        <li>Describe each failure mode, its cause, local and plant effects, and existing controls.</li>
        <li>Assign severity, likelihood and detection scores using the fictional demonstration scale.</li>
        <li>Review critical components for single-point vulnerability, redundancy and recovery options.</li>
        <li>Define preventive maintenance (PM), condition monitoring (CM), and actions with owners and dates.</li>
        <li>Review scores and coverage after changes to the demonstration workspace.</li>
      </ol>
    </Card>
    <Card><h2>Scoring and coverage</h2><dl className="method-terms">
      <dt>Severity</dt><dd>1 negligible, 2 minor, 3 significant, 4 major, 5 severe.</dd>
      <dt>Likelihood</dt><dd>1 rare, 2 unlikely, 3 possible, 4 likely, 5 frequent.</dd>
      <dt>Detection</dt><dd>1 readily detected, 2 likely detected, 3 detectable, 4 difficult to detect, 5 unlikely to detect.</dd>
      <dt>Risk priority number</dt><dd>Severity × likelihood × detection. The range is 1–125.</dd>
      <dt>Risk matrix</dt><dd>Severity × likelihood determines band colours. Low 1–4, moderate 5–9, high 10–15, critical 16–25. Cells count recorded modes.</dd>
      <dt>Assessed coverage</dt><dd>An asset has at least one Reviewed or Approved failure mode.</dd>
      <dt>Approved coverage</dt><dd>Every recorded mode for an asset is Approved in this fictional workspace. The status is for demonstration only.</dd>
      <dt>Maintenance alerts</dt><dd>Planned tasks due before today are overdue. The next 30 days includes tasks due today. Complete tasks stay outside alert counts.</dd>
    </dl></Card>
  </div>;
}
