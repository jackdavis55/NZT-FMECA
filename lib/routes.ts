export const routes = {
  dashboard: "FMECA Dashboard", fmeca: "FMECA Register", assets: "Assets & Systems",
  "failure-modes": "Failure Modes", spvs: "SPVs (Critical Components)",
  maintenance: "Maintenance (PM / CM)", "risk-matrix": "Risk Matrix",
  reports: "Engineering Reports", actions: "Action Tracker", methodology: "Methodology", settings: "Settings",
} as const;
export type View = keyof typeof routes;
