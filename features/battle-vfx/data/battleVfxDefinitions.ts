import generatedBattleVfxRegistry from "@/features/battle-vfx/data/generated/battleVfxRegistry.json";
import battleVfxOverridesSource from "@/features/battle-vfx/data/battleVfxOverrides.json";
import type {
  BattleVfxAnchor,
  BattleVfxCategory,
  BattleVfxDefinition,
  BattleVfxDefinitionOverride,
  BattleVfxDefinitionOverrideMap,
  BattleVfxRegistry,
} from "@/features/battle-vfx/types";

export const baseBattleVfxRegistry = generatedBattleVfxRegistry as unknown as BattleVfxRegistry;
export const baseBattleVfxDefinitions = baseBattleVfxRegistry.definitions;

export const battleVfxAnchors = ["target", "user", "screen"] as const satisfies BattleVfxAnchor[];
export const battleVfxCategories = [
  "hit",
  "slash",
  "explosion",
  "fire",
  "water",
  "wind",
  "earth",
  "heal",
  "buff",
  "debuff",
  "barrier",
  "magic",
  "other",
] as const satisfies BattleVfxCategory[];

const battleVfxAnchorSet = new Set<string>(battleVfxAnchors);
const battleVfxCategorySet = new Set<string>(battleVfxCategories);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const assertOnlyKnownKeys = (value: Record<string, unknown>, allowedKeys: ReadonlySet<string>, path: string) => {
  for (const key of Object.keys(value)) {
    if (!allowedKeys.has(key)) throw new RangeError(`${path}.${key} is not a valid Battle VFX override field.`);
  }
};

const optionalFiniteNumber = (value: unknown, path: string) => {
  if (value === undefined) return undefined;
  if (typeof value !== "number" || !Number.isFinite(value)) throw new RangeError(`${path} must be a finite number.`);
  return value;
};

const optionalPositiveNumber = (value: unknown, path: string) => {
  const parsed = optionalFiniteNumber(value, path);
  if (parsed !== undefined && parsed <= 0) throw new RangeError(`${path} must be greater than 0.`);
  return parsed;
};

export const parseBattleVfxDefinitionOverride = (
  value: unknown,
  baseDefinition: BattleVfxDefinition,
  path = "override",
): BattleVfxDefinitionOverride => {
  if (!isRecord(value)) throw new RangeError(`${path} must be an object.`);
  assertOnlyKnownKeys(
    value,
    new Set(["fps", "scale", "offsetX", "offsetY", "defaultAnchor", "category"]),
    path,
  );

  const override: BattleVfxDefinitionOverride = {};
  const fps = optionalPositiveNumber(value.fps, `${path}.fps`);
  const scale = optionalPositiveNumber(value.scale, `${path}.scale`);
  const offsetX = optionalFiniteNumber(value.offsetX, `${path}.offsetX`);
  const offsetY = optionalFiniteNumber(value.offsetY, `${path}.offsetY`);

  if (fps !== undefined) override.fps = fps;
  if (scale !== undefined) override.scale = scale;
  if (offsetX !== undefined) override.offsetX = offsetX;
  if (offsetY !== undefined) override.offsetY = offsetY;

  if (value.defaultAnchor !== undefined) {
    if (typeof value.defaultAnchor !== "string" || !battleVfxAnchorSet.has(value.defaultAnchor)) {
      throw new RangeError(`${path}.defaultAnchor is invalid: ${String(value.defaultAnchor)}.`);
    }
    override.defaultAnchor = value.defaultAnchor as BattleVfxAnchor;
  }
  if (value.category !== undefined) {
    if (typeof value.category !== "string" || !battleVfxCategorySet.has(value.category)) {
      throw new RangeError(`${path}.category is invalid: ${String(value.category)}.`);
    }
    override.category = value.category as BattleVfxCategory;
  }

  const effective = { ...baseDefinition, ...override };
  if (!Number.isFinite(effective.fps) || effective.fps <= 0) throw new RangeError(`${path}.fps is invalid.`);
  if (!Number.isFinite(effective.scale) || effective.scale <= 0) throw new RangeError(`${path}.scale is invalid.`);
  return override;
};

export const parseBattleVfxDefinitionOverrides = (
  value: unknown,
  baseDefinitions: readonly BattleVfxDefinition[] = baseBattleVfxDefinitions,
): BattleVfxDefinitionOverrideMap => {
  if (!isRecord(value)) throw new RangeError("Battle VFX overrides must be an object.");
  const baseById = new Map(baseDefinitions.map((definition) => [definition.id, definition]));
  const parsed: BattleVfxDefinitionOverrideMap = {};
  for (const [id, override] of Object.entries(value)) {
    const baseDefinition = baseById.get(id);
    if (!baseDefinition) throw new RangeError(`Battle VFX override references unknown VFX id: ${id}.`);
    parsed[id] = parseBattleVfxDefinitionOverride(override, baseDefinition, id);
  }
  return parsed;
};

export const createBattleVfxDefinitionOverrideDiff = (
  baseDefinition: BattleVfxDefinition,
  override: BattleVfxDefinitionOverride,
) => {
  const diff: BattleVfxDefinitionOverride = {};
  if (override.fps !== undefined && override.fps !== baseDefinition.fps) diff.fps = override.fps;
  if (override.scale !== undefined && override.scale !== baseDefinition.scale) diff.scale = override.scale;
  if (override.offsetX !== undefined && override.offsetX !== (baseDefinition.offsetX ?? 0)) diff.offsetX = override.offsetX;
  if (override.offsetY !== undefined && override.offsetY !== (baseDefinition.offsetY ?? 0)) diff.offsetY = override.offsetY;
  if (override.defaultAnchor !== undefined && override.defaultAnchor !== baseDefinition.defaultAnchor) {
    diff.defaultAnchor = override.defaultAnchor;
  }
  if (override.category !== undefined && override.category !== baseDefinition.category) diff.category = override.category;
  return diff;
};

export const applyBattleVfxDefinitionOverrides = (
  baseDefinitions: readonly BattleVfxDefinition[],
  overrides: BattleVfxDefinitionOverrideMap,
) =>
  baseDefinitions.map((definition) => ({
    ...definition,
    ...(overrides[definition.id] ?? {}),
  }));

export const battleVfxOverrides = parseBattleVfxDefinitionOverrides(
  battleVfxOverridesSource as unknown,
  baseBattleVfxDefinitions,
);

export const battleVfxRegistry = {
  ...baseBattleVfxRegistry,
  definitions: applyBattleVfxDefinitionOverrides(baseBattleVfxDefinitions, battleVfxOverrides),
} satisfies BattleVfxRegistry;

export const battleVfxDefinitions = battleVfxRegistry.definitions;

export const battleVfxDefinitionsById = new Map<string, BattleVfxDefinition>(
  battleVfxDefinitions.map((definition) => [definition.id, definition]),
);

export const battleVfxDefinitionIds = battleVfxDefinitions.map((definition) => definition.id);

export const getBattleVfxDefinition = (id: string | undefined | null) =>
  id ? battleVfxDefinitionsById.get(id) : undefined;

export const isBattleVfxDefinitionId = (id: string) => battleVfxDefinitionsById.has(id);
