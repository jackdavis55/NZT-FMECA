import type { Dataset, Row } from "./model";

type Mode = Row<"failure_modes">;
export const matrixLevels = [1, 2, 3, 4, 5] as const;
export const rpn = (mode: Pick<Mode, "severity" | "likelihood" | "detection">) =>
  mode.severity * mode.likelihood * mode.detection;

export function riskBand(severity: number, likelihood: number) {
  const score = severity * likelihood;
  if (score >= 16) return "Critical";
  if (score >= 10) return "High";
  if (score >= 5) return "Moderate";
  return "Low";
}

export const rankModes = (modes: Mode[]) => [...modes].sort(
  (a, b) => rpn(b) - rpn(a) || b.severity - a.severity || b.likelihood - a.likelihood || a.id.localeCompare(b.id),
);
export const percent = (count: number, total: number) => total ? Math.round(count * 100 / total) : 0;

export function calendarDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  return ["year", "month", "day"].map((type) => parts.find((part) => part.type === type)?.value).join("-");
}

export function dueState(row: { due_date: string; status: string }, today: string) {
  if (["Closed", "Complete"].includes(row.status)) return "Complete";
  const days = (Date.parse(row.due_date) - Date.parse(today)) / 86_400_000;
  if (days < 0) return "Overdue";
  if (days <= 30) return "Due in 30 days";
  return "Upcoming";
}

export function metrics(data: Dataset, today: string) {
  const modesByAsset = new Map<string, Mode[]>();
  const matrix = matrixLevels.map(() => matrixLevels.map(() => 0));
  for (const mode of data.failure_modes) {
    const modes = modesByAsset.get(mode.asset_id) ?? [];
    modes.push(mode);
    modesByAsset.set(mode.asset_id, modes);
    matrix[mode.severity - 1][mode.likelihood - 1]++;
  }
  function coverage(assets: Dataset["assets"]) {
    const result = { approved: 0, reviewed: 0, draft: 0, unstarted: 0 };
    for (const { id } of assets) {
      const modes = modesByAsset.get(id) ?? [];
      if (!modes.length) result.unstarted++;
      else if (modes.every(({ status }) => status === "Approved")) result.approved++;
      else if (modes.some(({ status }) => status !== "Draft")) result.reviewed++;
      else result.draft++;
    }
    const assessed = result.approved + result.reviewed;
    return { ...result, assessed, total: assets.length, percent: percent(assessed, assets.length) };
  }

  const maintenance = data.maintenance_tasks.map((task) => dueState(task, today));
  return {
    coverage: coverage(data.assets), matrix,
    systems: data.systems.map((system) => ({ ...system, ...coverage(data.assets.filter((asset) => asset.system_id === system.id)) })),
    top: rankModes(data.failure_modes).slice(0, 3),
    overdue: maintenance.filter((state) => state === "Overdue").length,
    dueSoon: maintenance.filter((state) => state === "Due in 30 days").length,
    upToDate: maintenance.filter((state) => state === "Upcoming").length,
    overdueActions: data.actions.filter((action) => dueState(action, today) === "Overdue").length,
    critical: data.failure_modes.filter((mode) => riskBand(mode.severity, mode.likelihood) === "Critical").length,
  };
}
