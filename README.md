# CaptureReliability

CaptureReliability is an anonymous FMECA and asset reliability demonstration for a fictional Net Zero Teesside-inspired carbon capture plant. It includes the landing page, reliability dashboard, nine-system asset hierarchy, FMECA register, single-point vulnerability (SPV) register, maintenance programme, action tracker, risk matrix and printable engineering reports.

The application uses Next.js, TypeScript, Tailwind CSS, shadcn-style source-owned primitives, Lucide, Recharts and Supabase PostgreSQL. It treats the engineering data and assessment statuses as fictional.

## Run locally

Use Node.js 22 or later.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The bundled fixture runs without an account. An existing `.env.local` can configure Supabase. To choose the fixture for one run:

```sh
REFERENCE_SOURCE=fixture npm run dev
```

Use Settings to see which reference source is active. The workspace displays a notice if Supabase is unavailable or its data fails validation. It then loads the fixture. Each reference source has its own browser-local edits. Use Settings to reset the active workspace. CSV exports include local edits.

## Connect Supabase

1. Use a dedicated fictional demo project. With a project-level Supabase login, initialize the local Supabase CLI config with `supabase init` if needed. Run `supabase login`, then `supabase link --project-ref YOUR_PROJECT_REF`.
2. Run `supabase db push --dry-run` to review the migration, then `supabase db push --include-seed` to apply the schema and load the demo data. The repository includes a versioned migration in `supabase/migrations` and generated data in `supabase/seed.sql`. [Supabase migration guide](https://supabase.com/docs/guides/deployment/database-migrations)
3. Copy `.env.example` to `.env.local` if needed and set:

   ```dotenv
   REFERENCE_SOURCE=supabase
   SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
   ```

4. Restart Next.js and confirm that Settings shows **Supabase**. The publishable key is sufficient for the app's anonymous read path. Use privileged project access for migration and seed operations.

The migration enables row-level security on all seven tables, revokes write privileges from anonymous and authenticated roles, and grants access through SELECT-only policies. The app reads through the Supabase API with session storage and authentication disabled. The editor validates merged records and writes to browser storage.

## Seed import and verification

Edit CSVs in `data/` and regenerate both the fixture and seed SQL with `npm run seed`. The importer checks field types, relationships, hierarchy cycles and duplicate asset tags. It upserts by stable ID. Removing a row from a CSV removes it from the fixture. A reseed retains existing database rows unless explicitly removed through an administrator-managed migration.

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

The test suite runs the migration and seed in embedded PostgreSQL, verifies anonymous read-only privileges, and exercises data validation, coverage, risk and due-date logic. With the app running in fixture mode, use Chromium for responsive and workflow checks:

```sh
npx playwright install chromium
npm run test:browser
```

Set `TEST_BASE_URL` if using a different origin. Screenshots are saved under `artifacts/`.

## Deploy to Vercel

1. Push this directory to a Git repository and import it as a Vercel project. Use the Next.js preset and Node.js 22 or a supported newer major. Use the project root and the default build command, `npm run build`. [Vercel project settings](https://vercel.com/docs/project-configuration/project-settings)
2. Set `REFERENCE_SOURCE=fixture` for a self-contained deployment, or seed a Supabase demo project and set the three variables from `.env.example` in the intended Vercel environments. [Vercel environment variables](https://vercel.com/docs/environment-variables)
3. Deploy, then confirm the reference source under Settings and open the dashboard, registers and reporting route.

## Assumptions and limits

- The checkout contained the prompt, visual design specification and reference board. The other named specifications, original README and original CSVs were absent. The bundled seed and engineering rules are demonstration replacements. See [IMPLEMENTATION.md](IMPLEMENTATION.md) for the field mapping and scoring decisions.
- The original board is preserved. The banner is cropped from it. The landing hero uses a generated high-resolution reconstruction of its photo crop. Responsive stacking, accessible text and actual data change the proportions and counts shown in the concept.
- Maintenance dates are fictional. Alerts use the Europe/London calendar date when the page loads. Completion updates a task's status. Rescheduling remains an explicit edit.
- The editor supports adding and editing assets, failure modes, SPV assessments, tasks and actions. Plants and systems are reference data. Reset clears all edits for the active reference source. Local edits are scoped to the browser and origin.
