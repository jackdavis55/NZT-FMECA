import { z } from "zod";

const id = z.string().min(1);
const date = z.iso.date();
const score = z.number().int().min(1).max(5);

export const schemas = {
  plants: z.object({ id, name: id, description: id }),
  systems: z.object({ id, plant_id: id, name: id, description: id }),
  assets: z.object({ id, system_id: id, parent_id: id.nullable(), tag: id, name: id, function: id }),
  failure_modes: z.object({
    id, asset_id: id, name: id, cause: id, local_effect: id, plant_effect: id, controls: id,
    severity: score, likelihood: score, detection: score, status: z.enum(["Draft", "Reviewed", "Approved"]),
  }),
  spvs: z.object({
    id, asset_id: id, failure_mode_id: id, redundancy: z.enum(["None", "Partial", "Full"]),
    rationale: id, mitigation: id, status: z.enum(["Open", "Mitigated", "Verified"]),
  }),
  maintenance_tasks: z.object({
    id, failure_mode_id: id, name: id, type: z.enum(["PM", "CM"]), interval_days: z.number().int().positive(),
    due_date: date, owner: id, status: z.enum(["Planned", "Complete"]),
  }),
  actions: z.object({
    id, failure_mode_id: id, title: id, owner: id, due_date: date,
    priority: z.enum(["Low", "Medium", "High"]), status: z.enum(["Open", "In progress", "Closed"]),
  }),
};

export const datasetSchema = z.object({
  plants: schemas.plants.array().min(1), systems: schemas.systems.array(),
  assets: schemas.assets.array(), failure_modes: schemas.failure_modes.array(), spvs: schemas.spvs.array(),
  maintenance_tasks: schemas.maintenance_tasks.array(), actions: schemas.actions.array(),
});

export type Dataset = z.infer<typeof datasetSchema>;
export type Table = keyof Dataset;
export type EditableTable = Exclude<Table, "plants" | "systems">;
export type Row<T extends Table> = Dataset[T][number];
export const tables = Object.keys(schemas) as Table[];
export const editable = ["assets", "failure_modes", "spvs", "maintenance_tasks", "actions"] as const;
export type Overrides = Partial<Pick<Dataset, EditableTable>>;

export function validateDataset(input: unknown): Dataset {
  const data = datasetSchema.parse(input);
  for (const table of tables) {
    if (new Set(data[table].map(({ id }) => id)).size !== data[table].length) {
      throw new Error(`Duplicate IDs in ${table}`);
    }
  }

  const plants = new Set(data.plants.map(({ id }) => id));
  const systems = new Set(data.systems.map(({ id }) => id));
  const assets = new Map(data.assets.map((asset) => [asset.id, asset]));
  const modes = new Map(data.failure_modes.map((mode) => [mode.id, mode]));
  if (data.systems.some((system) => !plants.has(system.plant_id))) throw new Error("System requires a valid plant.");
  const tags = new Set<string>();
  for (const asset of data.assets) {
    if (!systems.has(asset.system_id)) throw new Error("Asset requires a valid system.");
    const plant = data.systems.find(({ id }) => id === asset.system_id)?.plant_id;
    const tag = `${plant}:${asset.tag.toUpperCase()}`;
    if (tags.has(tag)) throw new Error("Asset tags must be unique within a plant.");
    tags.add(tag);
    const visited = new Set([asset.id]);
    let parentId = asset.parent_id;
    while (parentId) {
      const parent = assets.get(parentId);
      if (!parent || parent.system_id !== asset.system_id || visited.has(parentId)) {
        throw new Error("Asset parents must form an acyclic hierarchy within the same system.");
      }
      visited.add(parentId);
      parentId = parent.parent_id;
    }
  }
  if (data.failure_modes.some((mode) => !assets.has(mode.asset_id))) throw new Error("Failure mode requires a valid asset.");
  if (data.spvs.some((spv) => modes.get(spv.failure_mode_id)?.asset_id !== spv.asset_id)) {
    throw new Error("SPV assessment must link to a failure mode on the same asset.");
  }
  if ([...data.maintenance_tasks, ...data.actions].some((row) => !modes.has(row.failure_mode_id))) {
    throw new Error("Maintenance tasks and actions require a valid failure mode.");
  }
  return data;
}

export function mergeWorkspace(reference: Dataset, overrides: Overrides): Dataset {
  const data = { ...reference };
  for (const key of editable) {
    const merged = new Map<string, Row<typeof key>>(reference[key].map((row) => [row.id, row]));
    for (const row of overrides[key] ?? []) merged.set(row.id, row);
    Object.assign(data, { [key]: [...merged.values()] });
  }
  return validateDataset(data);
}

export function selectPlant(data: Dataset, plantId: string): Dataset {
  const systems = data.systems.filter(({ plant_id }) => plant_id === plantId);
  const systemIds = new Set(systems.map(({ id }) => id));
  const assets = data.assets.filter(({ system_id }) => systemIds.has(system_id));
  const assetIds = new Set(assets.map(({ id }) => id));
  const failure_modes = data.failure_modes.filter(({ asset_id }) => assetIds.has(asset_id));
  const modeIds = new Set(failure_modes.map(({ id }) => id));
  return {
    plants: data.plants.filter(({ id }) => id === plantId), systems, assets, failure_modes,
    spvs: data.spvs.filter(({ failure_mode_id }) => modeIds.has(failure_mode_id)),
    maintenance_tasks: data.maintenance_tasks.filter(({ failure_mode_id }) => modeIds.has(failure_mode_id)),
    actions: data.actions.filter(({ failure_mode_id }) => modeIds.has(failure_mode_id)),
  };
}
