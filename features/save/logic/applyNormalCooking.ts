import type { RecipeDefinition } from "@/features/cooking/types";
import type { FoodDefinition, FoodInstance } from "@/features/food/types";
import type { FoodInstanceId, RecipeId } from "@/features/game/types/ids";
import { cookRecipe } from "@/features/save/logic/cookRecipe";
import type { PlayerSaveData } from "@/features/save/types";
import { unlockAdventureDiaryEntry } from "@/features/adventure-diary/logic/adventureDiary";

export type ApplyNormalCookingInput = {
  createdAt: string;
  foodDefinitions: readonly Pick<FoodDefinition, "baseStats" | "id" | "levelRewards" | "name">[];
  newFoodInstanceId: FoodInstanceId;
  playerSaveData: PlayerSaveData;
  recipeDefinitions: readonly RecipeDefinition[];
  recipeId: RecipeId;
};

export type NormalCookingFailureReason =
  | "recipe-not-found"
  | "recipe-not-owned"
  | "not-enough-fe"
  | "owned-food-limit"
  | "food-definition-not-found"
  | "duplicate-instance-id"
  | "invalid-input";

export type ApplyNormalCookingResult =
  | {
      ok: true;
      createdFoodInstance: FoodInstance;
      nextPlayerSaveData: PlayerSaveData;
      resultMessage: string;
      spentFe: number;
    }
  | {
      ok: false;
      playerSaveData: PlayerSaveData;
      reason: NormalCookingFailureReason;
      resultMessage: string;
    };

const getFailureReason = (error: unknown): NormalCookingFailureReason => {
  if (!(error instanceof RangeError)) return "invalid-input";
  const message = error.message;
  if (message.startsWith("Unknown RecipeId") || message.startsWith("RecipeDefinition not found")) return "recipe-not-found";
  if (message.startsWith("Recipe is not owned")) return "recipe-not-owned";
  if (message === "Not enough FE to cook this recipe.") return "not-enough-fe";
  if (message.startsWith("ownedFoods cannot exceed")) return "owned-food-limit";
  if (message.startsWith("FoodDefinition not found")) return "food-definition-not-found";
  if (message.startsWith("FoodInstanceId already exists")) return "duplicate-instance-id";
  return "invalid-input";
};

const failureMessageByReason = {
  "recipe-not-found": "レシピが見つかりません。",
  "recipe-not-owned": "まだこのレシピを持っていません。",
  "not-enough-fe": "FEが足りません。",
  "owned-food-limit": "これ以上仲間を増やせません。",
  "food-definition-not-found": "料理の定義が見つかりません。",
  "duplicate-instance-id": "新しい料理のIDを作れませんでした。",
  "invalid-input": "通常調理に失敗しました。",
} as const satisfies Record<NormalCookingFailureReason, string>;

export const applyNormalCooking = ({
  createdAt,
  foodDefinitions,
  newFoodInstanceId,
  playerSaveData,
  recipeDefinitions,
  recipeId,
}: ApplyNormalCookingInput): ApplyNormalCookingResult => {
  const recipeDefinition = recipeDefinitions.find((recipe) => recipe.id === recipeId);
  if (!recipeDefinition) {
    return {
      ok: false,
      playerSaveData,
      reason: "recipe-not-found",
      resultMessage: failureMessageByReason["recipe-not-found"],
    };
  }

  try {
    const nextPlayerSaveData = unlockAdventureDiaryEntry({
      entryId: "first_normal_cooking",
      saveData: cookRecipe({
      createdAt,
      foodDefinitions,
      newFoodInstanceId,
      recipeDefinition,
      recipeDefinitions,
      saveData: playerSaveData,
      }),
    });
    const createdFoodInstance = nextPlayerSaveData.ownedFoods.find(
      (food) => food.instanceId === newFoodInstanceId,
    );
    if (!createdFoodInstance) {
      throw new RangeError(`FoodInstanceId was not created: ${newFoodInstanceId}.`);
    }
    const foodDefinition = foodDefinitions.find((food) => food.id === createdFoodInstance.foodId);

    return {
      ok: true,
      createdFoodInstance,
      nextPlayerSaveData,
      resultMessage: `${foodDefinition?.name ?? "料理"}を調理した！\n${recipeDefinition.feCost}FEを消費した。`,
      spentFe: recipeDefinition.feCost,
    };
  } catch (error) {
    const reason = getFailureReason(error);
    return {
      ok: false,
      playerSaveData,
      reason,
      resultMessage: failureMessageByReason[reason],
    };
  }
};
