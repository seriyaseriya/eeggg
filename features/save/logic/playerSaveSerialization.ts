import type { FoodInstance, FoodStats } from "@/features/food/types";
import { createInitialAdventureDiaryProgress } from "@/features/adventure-diary/logic/adventureDiary";
import { normalizeModifierIds } from "@/features/food/logic/modifier";
import type { PlayerSaveData, PresentationProgress, RecipeMapProgress, SavedFoodTownStoryProgress, SavedStageExplorationState, SavedWorldLocation, StoryProgress, TutorialProgress } from "@/features/save/types";
import { createInitialRecipeMapProgress } from "@/features/save/logic/recipeMapProgress";

export const SUPPORTED_PLAYER_SAVE_VERSION = 2;

type JsonRecord = Record<string, unknown>;

const isoUtcDateTimePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const statKeys = ["hp", "attack", "defense", "sp"] as const;
const tutorialIds = [
  "basic-movement",
  "mayor-travel-preparation",
  "menu",
  "formation",
  "save",
  "first-battle",
  "first-recipe-guidance",
  "normal-cooking",
  "miracle-cooking",
  "first-level-up",
] as const;
const areaIntroPresentationIds = [
  "presentation.areaIntro.foodTown",
  "presentation.areaIntro.sakuraRoad",
  "presentation.areaIntro.sakuraTown",
] as const;
const openingPresentationIds = [
  "presentation.opening.chapter1",
] as const;

const zeroFoodStats = (): FoodStats => ({
  hp: 0,
  attack: 0,
  defense: 0,
  sp: 0,
});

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

const foodTownStoryProgressValues = ["talk-to-mother", "talk-to-mayor", "ready-to-depart"] as const;

function assertSavedFoodTownStoryProgress(value: unknown, path: string): asserts value is SavedFoodTownStoryProgress {
  assertString(value, path);
  if (!(foodTownStoryProgressValues as readonly string[]).includes(value)) {
    throw new RangeError(`${path} must be a known Food Town story progress.`);
  }
}

function assertTutorialProgress(value: unknown, path: string): asserts value is TutorialProgress {
  assertRecord(value, path);
  assertStringArray(value.completedIds, `${path}.completedIds`);

  for (const tutorialId of value.completedIds) {
    if (!(tutorialIds as readonly string[]).includes(tutorialId)) {
      throw new RangeError(`${path}.completedIds contains unknown tutorial id: ${tutorialId}.`);
    }
  }
}

const createCompletedTutorialProgress = (): TutorialProgress => ({
  completedIds: [...tutorialIds],
});

function assertPresentationProgress(value: unknown, path: string): asserts value is PresentationProgress {
  assertRecord(value, path);
  assertStringArray(value.completedAreaIntroIds, `${path}.completedAreaIntroIds`);
  assertStringArray(value.completedOpeningIds, `${path}.completedOpeningIds`);

  for (const areaIntroId of value.completedAreaIntroIds) {
    if (!(areaIntroPresentationIds as readonly string[]).includes(areaIntroId)) {
      throw new RangeError(`${path}.completedAreaIntroIds contains unknown area intro id: ${areaIntroId}.`);
    }
  }
  for (const openingId of value.completedOpeningIds) {
    if (!(openingPresentationIds as readonly string[]).includes(openingId)) {
      throw new RangeError(`${path}.completedOpeningIds contains unknown opening id: ${openingId}.`);
    }
  }
}

const createCompletedPresentationProgress = (): PresentationProgress => ({
  completedAreaIntroIds: [...areaIntroPresentationIds],
  completedOpeningIds: [...openingPresentationIds],
});

const addBackwardCompatiblePresentationProgressDefaults = (value: unknown): unknown => {
  if (!isRecord(value)) return value;
  return {
    ...value,
    completedOpeningIds:
      value.completedOpeningIds === undefined
        ? [...openingPresentationIds]
        : value.completedOpeningIds,
  };
};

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

const addBackwardCompatibleFoodInstanceDefaults = (foodInstance: unknown): unknown => {
  if (!isRecord(foodInstance)) return foodInstance;

  return {
    ...foodInstance,
    progressionStatBonuses:
      foodInstance.progressionStatBonuses === undefined
        ? zeroFoodStats()
        : foodInstance.progressionStatBonuses,
    inheritedStatBonuses:
      foodInstance.inheritedStatBonuses === undefined
        ? zeroFoodStats()
        : foodInstance.inheritedStatBonuses,
    foodSystemStatBonuses:
      foodInstance.foodSystemStatBonuses === undefined
        ? zeroFoodStats()
        : foodInstance.foodSystemStatBonuses,
    modifierIds: normalizeModifierIds(
      Array.isArray(foodInstance.modifierIds)
        ? foodInstance.modifierIds
        : [],
    ),
    miracleCookingCount:
      foodInstance.miracleCookingCount === undefined
        ? 0
        : foodInstance.miracleCookingCount,
    parentInstanceIds:
      foodInstance.parentInstanceIds === undefined
        ? []
        : foodInstance.parentInstanceIds,
    knownBenefitIds:
      foodInstance.knownBenefitIds === undefined
        ? []
        : foodInstance.knownBenefitIds,
    equippedSkillIds:
      foodInstance.equippedSkillIds === undefined
        ? []
        : foodInstance.equippedSkillIds,
    nickname:
      typeof foodInstance.nickname === "string"
        ? foodInstance.nickname
        : undefined,
  };
};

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
    foodTownStoryProgress:
      value.foodTownStoryProgress === undefined
        ? "ready-to-depart"
        : value.foodTownStoryProgress,
    tutorialProgress:
      value.tutorialProgress === undefined
        ? createCompletedTutorialProgress()
        : value.tutorialProgress,
    presentationProgress:
      value.presentationProgress === undefined
        ? createCompletedPresentationProgress()
        : addBackwardCompatiblePresentationProgressDefaults(value.presentationProgress),
    adventureDiaryProgress:
      value.adventureDiaryProgress === undefined
        ? createInitialAdventureDiaryProgress()
        : value.adventureDiaryProgress,
    ownedFoods:
      Array.isArray(value.ownedFoods)
        ? value.ownedFoods.map(addBackwardCompatibleFoodInstanceDefaults)
        : value.ownedFoods,
  };
};

function assertFoodInstance(value: unknown, path: string): asserts value is FoodInstance {
  assertRecord(value, path);
  assertString(value.instanceId, `${path}.instanceId`);
  assertString(value.foodId, `${path}.foodId`);
  if (value.nickname !== undefined) assertString(value.nickname, `${path}.nickname`);
  assertNumber(value.level, `${path}.level`);
  assertNumber(value.experience, `${path}.experience`);
  assertFoodStats(value.stats, `${path}.stats`);
  assertFoodStats(value.progressionStatBonuses, `${path}.progressionStatBonuses`);
  assertFoodStats(value.inheritedStatBonuses, `${path}.inheritedStatBonuses`);
  assertFoodStats(value.foodSystemStatBonuses, `${path}.foodSystemStatBonuses`);
  assertStringArray(value.knownMoveIds, `${path}.knownMoveIds`);
  assertStringArray(value.knownBenefitIds, `${path}.knownBenefitIds`);
  assertStringArray(value.equippedSkillIds, `${path}.equippedSkillIds`);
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
  assertSavedFoodTownStoryProgress(value.foodTownStoryProgress, "saveData.foodTownStoryProgress");
  assertTutorialProgress(value.tutorialProgress, "saveData.tutorialProgress");
  assertPresentationProgress(value.presentationProgress, "saveData.presentationProgress");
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
