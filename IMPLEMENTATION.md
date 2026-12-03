# Implementation plan

1. Define and validate the relational fixture, scoring rules and database constraints. Generate deterministic seed SQL from the same CSVs the fixture uses.
2. Implement anonymous Supabase reads with browser-local overrides. Resolve and validate relationships before calculating metrics.
3. Build the landing page and dashboard from the two panels in the supplied reference. Connect the asset hierarchy, FMECA, SPV, maintenance, action and reporting routes.
4. Verify calculations, fixture integrity, read-only access boundaries, record editing, filtering, exports and responsive layouts. Document setup and Vercel deployment.

## CSV to PostgreSQL mapping

Files in `data/` use the PostgreSQL column names as CSV headers. IDs are stable text keys. The importer validates the complete dataset and upserts in dependency order.

| CSV and table | Fields and relationships |
| --- | --- |
| plants | id, name, description |
| systems | id, plant_id → plants, name, description |
| assets | id, system_id → systems, parent_id → assets (optional), tag, name, function |
| failure_modes | id, asset_id → assets, name, cause, local_effect, plant_effect, controls, severity, likelihood, detection, status |
| spvs | id, asset_id → assets, failure_mode_id → failure_modes, redundancy, rationale, mitigation, status |
| maintenance_tasks | id, failure_mode_id → failure_modes, name, type, interval_days, due_date, owner, status |
| actions | id, failure_mode_id → failure_modes, title, owner, due_date, priority, status |

## Source availability and decisions

The original README, remaining numbered specifications and CSVs were absent from this checkout. The root reference PNG and two Markdown source files were read and preserved. The replacement seed is fictional and project-authored. The reference shows seven grouped systems and asks for nine; the fixture separates capture, stripping, dehydration, compression, process utilities, instrument utilities, electrical, instrumentation and product transfer.

Each score is an integer from 1 to 5. Matrix bands use S × L (1–4 low, 5–9 moderate, 10–15 high, 16–25 critical). RPN is S × L × D. Assessed coverage includes assets with a Reviewed or Approved mode. Approved coverage requires every recorded mode on an asset to be Approved. These rules are demonstration assumptions because the scoring and application specifications were missing.

## Verification

The production build, lint, type check, seven automated tests and Playwright desktop and mobile suites passed. Playwright captured both routes at 1440×900 and 390×844 and exercised matrix filtering, local FMECA edits and persistence, navigation, workspace reset, CSV download and automated accessibility checks. The landing and dashboard captures were compared with the reference board. The standalone desktop layout uses a wider hero and a dedicated banner. Mobile stacks dashboard cards and scrolls the system coverage table horizontally.

Anonymous reads from the configured Supabase project returned the seeded dataset across all seven tables. Anonymous write restrictions were verified in the embedded PostgreSQL integration test.
