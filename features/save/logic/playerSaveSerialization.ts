import type { FoodInstance, FoodStats } from "@/features/food/types";
import type { PlayerSaveData, RecipeMapProgress, SavedStageExplorationState, SavedWorldLocation, StoryProgress } from "@/features/save/types";
import { createInitialRecipeMapProgress } from "@/features/save/logic/recipeMapProgress";

export const SUPPORTED_PLAYER_SAVE_VERSION = 2;

type JsonRecord = Record<string, unknown>;

const isoUtcDateTimePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const statKeys = ["hp", "attack", "defense", "sp"] as const;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertRecord(value: unknown, path: string): asserts value is JsonRecord {
  if (!isRecord(value)) {
    throw new TypeError(`${path} must be an object.`);
  }
}

function assertString(value: unknown, path: string): asserts value is string {
  if (typeof value !== "string") {
    throw new TypeError(`${path} must be a string.`);
  }
}

function assertNumber(value: unknown, path: string): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${path} must be a finite number.`);
  }
}

function assertBoolean(value: unknown, path: string): asserts value is boolean {
  if (typeof value !== "boolean") {
    throw new TypeError(`${path} must be a boolean.`);
  }
}

function assertStringArray(value: unknown, path: string): asserts value is string[] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${path} must be an array.`);
  }

  for (const [index, item] of value.entries()) {
    assertString(item, `${path}[${index}]`);
  }
}

function assertIsoUtcTimestamp(value: unknown, path: string): asserts value is string {
  assertString(value, path);

  const parsedDate = new Date(value);
  if (
    !isoUtcDateTimePattern.test(value) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString() !== value
  ) {
    throw new RangeError(`${path} must be an ISO 8601 UTC timestamp string.`);
  }
}

function assertFoodStats(value: unknown, path: string): asserts value is FoodStats {
  assertRecord(value, path);

  for (const stat of statKeys) {
    assertNumber(value[stat], `${path}.${stat}`);
  }
}

function assertStoryProgress(value: unknown, path: string): asserts value is StoryProgress {
  assertRecord(value, path);
  assertString(value.currentChapter, `${path}.currentChapter`);
  assertStringArray(value.unlockedAreas, `${path}.unlockedAreas`);
  assertRecord(value.flags, `${path}.flags`);

  for (const [key, flag] of Object.entries(value.flags)) {
    assertBoolean(flag, `${path}.flags.${key}`);
  }
}

function assertRecipeMapProgress(value: unknown, path: string): asserts value is RecipeMapProgress {
  assertRecord(value, path);
  assertStringArray(value.clearedStageIds, `${path}.clearedStageIds`);
  assertStringArray(value.unlockedLocationIds, `${path}.unlockedLocationIds`);
}

function assertSavedWorldLocation(value: unknown, path: string): asserts value is SavedWorldLocation {
  assertRecord(value, path);
  assertString(value.destination, `${path}.destination`);

  if (!["recipe-map", "food-town", "sakura-road", "sakura-stage"].includes(value.destination)) {
    throw new RangeError(`${path}.destination must be a known world destination.`);
  }

  if (value.stageId !== undefined) assertString(value.stageId, `${path}.stageId`);
  if (value.mapId !== undefined) assertString(value.mapId, `${path}.mapId`);
  if (value.position !== undefined) {
    assertRecord(value.position, `${path}.position`);
    assertNumber(value.position.x, `${path}.position.x`);
    assertNumber(value.position.y, `${path}.position.y`);
    assertNumber(value.position.z, `${path}.position.z`);
  }
}

function assertSavedStageExplorationState(value: unknown, path: string): asserts value is SavedStageExplorationState {
  assertRecord(value, path);
  assertString(value.stageId, `${path}.stageId`);
  assertString(value.currentMapId, `${path}.currentMapId`);

  if (!Array.isArray(value.playerPosition) || value.playerPosition.length !== 3) {
    throw new TypeError(`${path}.playerPosition must be a 3 item array.`);
  }
  value.playerPosition.forEach((coordinate, index) => assertNumber(coordinate, `${path}.playerPosition[${index}]`));

  assertStringArray(value.defeatedEnemySymbolIds, `${path}.defeatedEnemySymbolIds`);
  assertStringArray(value.openedChestIds, `${path}.openedChestIds`);
  assertStringArray(value.sparringVictoryIds, `${path}.sparringVictoryIds`);
  assertStringArray(value.defeatedBossGateIds, `${path}.defeatedBossGateIds`);
}

function assertSavedStageExplorationStates(value: unknown, path: string): asserts value is SavedStageExplorationState[] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${path} must be an array.`);
  }
  for (const [index, state] of value.entries()) {
    assertSavedStageExplorationState(state, `${path}[${index}]`);
  }
}

const createInitialWorldLocation = (): SavedWorldLocation => ({
  destination: "food-town",
  position: { x: 0, y: 0, z: 4.8 },
});

const addBackwardCompatibleSaveDefaults = (value: unknown): unknown => {
  if (!isRecord(value)) return value;

  return {
    ...value,
    saveVersion:
      value.saveVersion === 1
        ? SUPPORTED_PLAYER_SAVE_VERSION
        : value.saveVersion,
    learnedRecipeIds:
      value.learnedRecipeIds === undefined
        ? []
        : value.learnedRecipeIds,
    recipeMapProgress:
      value.recipeMapProgress === undefined
        ? createInitialRecipeMapProgress()
        : value.recipeMapProgress,
    currentWorldLocation:
      value.currentWorldLocation === undefined
        ? createInitialWorldLocation()
        : value.currentWorldLocation,
    stageExplorationStates:
      value.stageExplorationStates === undefined
        ? []
        : value.stageExplorationStates,
  };
};

function assertFoodInstance(value: unknown, path: string): asserts value is FoodInstance {
  assertRecord(value, path);
  assertString(value.instanceId, `${path}.instanceId`);
  assertString(value.foodId, `${path}.foodId`);
  assertNumber(value.level, `${path}.level`);
  assertNumber(value.experience, `${path}.experience`);
  assertFoodStats(value.stats, `${path}.stats`);
  assertFoodStats(value.progressionStatBonuses, `${path}.progressionStatBonuses`);
  assertFoodStats(value.inheritedStatBonuses, `${path}.inheritedStatBonuses`);
  assertStringArray(value.knownMoveIds, `${path}.knownMoveIds`);
  assertStringArray(value.modifierIds, `${path}.modifierIds`);
  assertNumber(value.miracleCookingCount, `${path}.miracleCookingCount`);
  assertStringArray(value.parentInstanceIds, `${path}.parentInstanceIds`);
  assertIsoUtcTimestamp(value.createdAt, `${path}.createdAt`);

  if (value.isHero === true) {
    assertString(value.heroName, `${path}.heroName`);
    assertRecord(value.heroBonus, `${path}.heroBonus`);
  } else if (value.isHero !== undefined) {
    assertBoolean(value.isHero, `${path}.isHero`);
  }
}

function assertOwnedFoods(value: unknown, path: string): asserts value is FoodInstance[] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${path} must be an array.`);
  }

  for (const [index, foodInstance] of value.entries()) {
    assertFoodInstance(foodInstance, `${path}[${index}]`);
  }
}

function assertPlayerSaveData(value: unknown): asserts value is PlayerSaveData {
  assertRecord(value, "saveData");
  assertString(value.id, "saveData.id");
  assertNumber(value.saveVersion, "saveData.saveVersion");

  if (value.saveVersion !== SUPPORTED_PLAYER_SAVE_VERSION) {
    throw new RangeError(`Unsupported saveVersion: ${value.saveVersion}.`);
  }

  assertString(value.heroInstanceId, "saveData.heroInstanceId");
  assertNumber(value.fe, "saveData.fe");
  assertStringArray(value.partyInstanceIds, "saveData.partyInstanceIds");
  assertOwnedFoods(value.ownedFoods, "saveData.ownedFoods");
  assertStringArray(value.discoveredFoodIds, "saveData.discoveredFoodIds");
  assertStringArray(value.learnedRecipeIds, "saveData.learnedRecipeIds");
  assertStringArray(value.defeatedBossIds, "saveData.defeatedBossIds");
  assertStoryProgress(value.storyProgress, "saveData.storyProgress");
  assertRecipeMapProgress(value.recipeMapProgress, "saveData.recipeMapProgress");
  assertSavedWorldLocation(value.currentWorldLocation, "saveData.currentWorldLocation");
  assertSavedStageExplorationStates(value.stageExplorationStates, "saveData.stageExplorationStates");
  assertIsoUtcTimestamp(value.createdAt, "saveData.createdAt");
  assertIsoUtcTimestamp(value.updatedAt, "saveData.updatedAt");

  if (Date.parse(value.updatedAt) < Date.parse(value.createdAt)) {
    throw new RangeError("saveData.updatedAt must not be earlier than saveData.createdAt.");
  }
}

export const serializePlayerSaveData = (saveData: PlayerSaveData): string => JSON.stringify(saveData);

export const deserializePlayerSaveData = (serialized: string): PlayerSaveData => {
  if (serialized.trim() === "") {
    throw new TypeError("serialized save data must not be empty.");
  }

  const parsed: unknown = addBackwardCompatibleSaveDefaults(JSON.parse(serialized));
  assertPlayerSaveData(parsed);

  return parsed;
};
