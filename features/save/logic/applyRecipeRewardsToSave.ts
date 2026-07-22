import type { RecipeDefinition } from "@/features/cooking/types";
import type { RecipeId } from "@/features/game/types/ids";
import type { PlayerSaveData } from "@/features/save/types";

export type ApplyRecipeRewardsToPlayerSaveDataInput = {
  saveData: PlayerSaveData;
  recipeIds: readonly RecipeId[];
  recipeDefinitions: readonly Pick<RecipeDefinition, "id">[];
};

const assertKnownRecipeIds = (
  recipeIds: readonly RecipeId[],
  recipeDefinitions: readonly Pick<RecipeDefinition, "id">[],
) => {
  const knownRecipeIds = new Set(recipeDefinitions.map((recipe) => recipe.id));
  const unknownRecipeIds = recipeIds.filter((recipeId) => !knownRecipeIds.has(recipeId));

  if (unknownRecipeIds.length > 0) {
    throw new RangeError(`Unknown RecipeId: ${unknownRecipeIds.join(", ")}.`);
  }
};

export const applyRecipeRewardsToPlayerSaveData = ({
  recipeDefinitions,
  recipeIds,
  saveData,
}: ApplyRecipeRewardsToPlayerSaveDataInput): PlayerSaveData => {
  assertKnownRecipeIds(recipeIds, recipeDefinitions);

  const nextLearnedRecipeIds = [...saveData.learnedRecipeIds];
  let changed = false;

  for (const recipeId of recipeIds) {
    if (nextLearnedRecipeIds.includes(recipeId)) continue;

    nextLearnedRecipeIds.push(recipeId);
    changed = true;
  }

  if (!changed) {
    return saveData;
  }

  return {
    ...saveData,
    learnedRecipeIds: nextLearnedRecipeIds,
  };
};
