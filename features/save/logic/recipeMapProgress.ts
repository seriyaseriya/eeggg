import type { PlayerSaveData, RecipeMapProgress } from "@/features/save/types";

export type RecipeMapDungeonProgressDefinition = {
  stages: readonly {
    id: string;
  }[];
  clearUnlockLocationIds: readonly string[];
};

export type ApplyDungeonStageClearToRecipeMapProgressInput = {
  progress: RecipeMapProgress;
  dungeon: RecipeMapDungeonProgressDefinition;
  clearedStageId: string;
};

export type ApplyRecipeMapProgressToPlayerSaveDataInput = {
  saveData: PlayerSaveData;
  recipeMapProgress: RecipeMapProgress;
};

export const INITIAL_RECIPE_MAP_PROGRESS = {
  clearedStageIds: [],
  unlockedLocationIds: ["food_town", "sakura_road"],
} satisfies RecipeMapProgress;

const assertStringArray = (value: readonly string[], label: string) => {
  for (const [index, item] of value.entries()) {
    if (typeof item !== "string" || item.trim() === "") {
      throw new RangeError(`${label}[${index}] must be a non-blank string.`);
    }
  }
};

const assertUniqueStrings = (values: readonly string[], label: string) => {
  const seen = new Set<string>();
  const duplicates = new Set<string>();

  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }

  if (duplicates.size > 0) {
    throw new RangeError(`${label} contains duplicate ids: ${[...duplicates].join(", ")}.`);
  }
};

export const copyRecipeMapProgress = (progress: RecipeMapProgress): RecipeMapProgress => {
  assertStringArray(progress.clearedStageIds, "progress.clearedStageIds");
  assertStringArray(progress.unlockedLocationIds, "progress.unlockedLocationIds");
  assertUniqueStrings(progress.clearedStageIds, "progress.clearedStageIds");
  assertUniqueStrings(progress.unlockedLocationIds, "progress.unlockedLocationIds");

  return {
    clearedStageIds: [...progress.clearedStageIds],
    unlockedLocationIds: [...progress.unlockedLocationIds],
  };
};

export const createInitialRecipeMapProgress = (): RecipeMapProgress =>
  copyRecipeMapProgress(INITIAL_RECIPE_MAP_PROGRESS);

export const applyDungeonStageClearToRecipeMapProgress = ({
  clearedStageId,
  dungeon,
  progress,
}: ApplyDungeonStageClearToRecipeMapProgressInput): RecipeMapProgress => {
  const copiedProgress = copyRecipeMapProgress(progress);
  const stageIndex = dungeon.stages.findIndex((stage) => stage.id === clearedStageId);

  if (stageIndex < 0) {
    throw new RangeError(`Unknown dungeon stage id: ${clearedStageId}.`);
  }

  if (stageIndex > 0) {
    const previousStageId = dungeon.stages[stageIndex - 1].id;
    if (!copiedProgress.clearedStageIds.includes(previousStageId)) {
      throw new RangeError(`Cannot clear ${clearedStageId} before ${previousStageId}.`);
    }
  }

  const clearedStageIds = copiedProgress.clearedStageIds.includes(clearedStageId)
    ? copiedProgress.clearedStageIds
    : [...copiedProgress.clearedStageIds, clearedStageId];

  const isFinalStage = stageIndex === dungeon.stages.length - 1;
  const unlockedLocationIds = isFinalStage
    ? [
        ...copiedProgress.unlockedLocationIds,
        ...dungeon.clearUnlockLocationIds.filter(
          (locationId) => !copiedProgress.unlockedLocationIds.includes(locationId),
        ),
      ]
    : copiedProgress.unlockedLocationIds;

  return {
    clearedStageIds,
    unlockedLocationIds,
  };
};

export const applyRecipeMapProgressToPlayerSaveData = ({
  recipeMapProgress,
  saveData,
}: ApplyRecipeMapProgressToPlayerSaveDataInput): PlayerSaveData => ({
  ...saveData,
  recipeMapProgress: copyRecipeMapProgress(recipeMapProgress),
});
