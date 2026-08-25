import type { RecipeDefinition } from "@/features/cooking/types";
import type { FoodDefinition } from "@/features/food/types";
import type { FoodInstanceId, RecipeId } from "@/features/game/types/ids";
import { addOwnedFoodInstanceToPlayerSaveData } from "@/features/save/logic/addOwnedFoodInstanceToPlayerSaveData";
import { createLevelOneFoodInstance } from "@/features/save/logic/createLevelOneFoodInstance";
import type { PlayerSaveData } from "@/features/save/types";

export const MAX_OWNED_FOOD_COUNT = 80;

export type CookFoodFromRecipeInput = {
  saveData: PlayerSaveData;
  recipeDefinition: RecipeDefinition;
  recipeDefinitions: readonly Pick<RecipeDefinition, "id">[];
  foodDefinitions: readonly Pick<FoodDefinition, "baseStats" | "id" | "levelRewards">[];
  newFoodInstanceId: FoodInstanceId;
  createdAt: string;
};

const assertNonNegativeSafeInteger = (value: number, label: string) => {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer.`);
  }
};

const assertKnownRecipe = (
  recipeDefinition: RecipeDefinition,
  recipeDefinitions: readonly Pick<RecipeDefinition, "id">[],
) => {
  const knownRecipeIds = new Set<RecipeId>(recipeDefinitions.map((recipe) => recipe.id));
  if (!knownRecipeIds.has(recipeDefinition.id)) {
    throw new RangeError(`Unknown RecipeId: ${recipeDefinition.id}.`);
  }
};

export const cookFoodFromRecipe = ({
  createdAt,
  foodDefinitions,
  newFoodInstanceId,
  recipeDefinition,
  recipeDefinitions,
  saveData,
}: CookFoodFromRecipeInput): PlayerSaveData => {
  assertKnownRecipe(recipeDefinition, recipeDefinitions);
  assertNonNegativeSafeInteger(saveData.fe, "saveData.fe");
  assertNonNegativeSafeInteger(recipeDefinition.feCost, "recipeDefinition.feCost");

  if (!saveData.learnedRecipeIds.includes(recipeDefinition.id)) {
    throw new RangeError(`Recipe is not owned: ${recipeDefinition.id}.`);
  }

  if (saveData.fe < recipeDefinition.feCost) {
    throw new RangeError("Not enough FE to cook this recipe.");
  }

  if (saveData.ownedFoods.length >= MAX_OWNED_FOOD_COUNT) {
    throw new RangeError(`ownedFoods cannot exceed ${MAX_OWNED_FOOD_COUNT}.`);
  }

  if (saveData.ownedFoods.some((food) => food.instanceId === newFoodInstanceId)) {
    throw new RangeError(`FoodInstanceId already exists: ${newFoodInstanceId}.`);
  }

  const resultFoodDefinition = foodDefinitions.find(
    (foodDefinition) => foodDefinition.id === recipeDefinition.resultFoodId,
  );
  if (!resultFoodDefinition) {
    throw new RangeError(`FoodDefinition not found: ${recipeDefinition.resultFoodId}.`);
  }

  const cookedFoodInstance = createLevelOneFoodInstance({
    createdAt,
    foodDefinition: resultFoodDefinition,
    instanceId: newFoodInstanceId,
  });

  return addOwnedFoodInstanceToPlayerSaveData({
    saveData: {
      ...saveData,
      fe: saveData.fe - recipeDefinition.feCost,
    },
    foodInstance: cookedFoodInstance,
  });
};

export const cookRecipe = cookFoodFromRecipe;
