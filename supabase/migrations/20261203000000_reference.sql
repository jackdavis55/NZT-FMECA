BEGIN;

CREATE TABLE public.plants (
  id text PRIMARY KEY, name text NOT NULL, description text NOT NULL
);
CREATE TABLE public.systems (
  id text PRIMARY KEY, plant_id text NOT NULL REFERENCES public.plants,
  name text NOT NULL, description text NOT NULL
);
CREATE TABLE public.assets (
  id text PRIMARY KEY, system_id text NOT NULL REFERENCES public.systems,
  parent_id text, tag text NOT NULL, name text NOT NULL, "function" text NOT NULL,
  UNIQUE (id, system_id),
  FOREIGN KEY (parent_id, system_id) REFERENCES public.assets (id, system_id),
  CHECK (parent_id IS DISTINCT FROM id)
);
CREATE TABLE public.failure_modes (
  id text PRIMARY KEY, asset_id text NOT NULL REFERENCES public.assets,
  name text NOT NULL, cause text NOT NULL, local_effect text NOT NULL,
  plant_effect text NOT NULL, controls text NOT NULL,
  severity smallint NOT NULL CHECK (severity BETWEEN 1 AND 5),
  likelihood smallint NOT NULL CHECK (likelihood BETWEEN 1 AND 5),
  detection smallint NOT NULL CHECK (detection BETWEEN 1 AND 5),
  status text NOT NULL CHECK (status IN ('Draft', 'Reviewed', 'Approved')),
  UNIQUE (id, asset_id)
);
CREATE TABLE public.spvs (
  id text PRIMARY KEY, asset_id text NOT NULL REFERENCES public.assets,
  failure_mode_id text NOT NULL, redundancy text NOT NULL CHECK (redundancy IN ('None', 'Partial', 'Full')),
  rationale text NOT NULL, mitigation text NOT NULL,
  status text NOT NULL CHECK (status IN ('Open', 'Mitigated', 'Verified')),
  FOREIGN KEY (failure_mode_id, asset_id) REFERENCES public.failure_modes (id, asset_id)
);
CREATE TABLE public.maintenance_tasks (
  id text PRIMARY KEY, failure_mode_id text NOT NULL REFERENCES public.failure_modes,
  name text NOT NULL, type text NOT NULL CHECK (type IN ('PM', 'CM')),
  interval_days integer NOT NULL CHECK (interval_days > 0), due_date date NOT NULL, owner text NOT NULL,
  status text NOT NULL CHECK (status IN ('Planned', 'Complete'))
);
CREATE TABLE public.actions (
  id text PRIMARY KEY, failure_mode_id text NOT NULL REFERENCES public.failure_modes,
  title text NOT NULL, owner text NOT NULL, due_date date NOT NULL,
  priority text NOT NULL CHECK (priority IN ('Low', 'Medium', 'High')),
  status text NOT NULL CHECK (status IN ('Open', 'In progress', 'Closed'))
);
CREATE INDEX ON public.systems (plant_id);
CREATE INDEX ON public.assets (system_id, parent_id);
CREATE INDEX ON public.failure_modes (asset_id);
CREATE INDEX ON public.spvs (failure_mode_id, asset_id);
CREATE INDEX ON public.maintenance_tasks (failure_mode_id);
CREATE INDEX ON public.actions (failure_mode_id);

DO $$
DECLARE reference_table text;
BEGIN
  FOREACH reference_table IN ARRAY ARRAY[
    'plants', 'systems', 'assets', 'failure_modes', 'spvs', 'maintenance_tasks', 'actions'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', reference_table);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', reference_table);
    EXECUTE format('GRANT SELECT ON TABLE public.%I TO anon, authenticated', reference_table);
    EXECUTE format('CREATE POLICY reference_read ON public.%I FOR SELECT TO anon, authenticated USING (true)', reference_table);
  END LOOP;
END $$;

COMMIT;
