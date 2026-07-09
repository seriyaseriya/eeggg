import type { FoodId, FoodRank, FoodSystem, ModifierId } from "@/features/food/types";
import type { MoveId } from "@/features/battle/types";

export type CookingRecipeId = string;
export type EvolutionRecipeId = string;

export type CookingMethod = "レベル進化" | "ミラクル調理" | "特殊配合";

export type RecipeIngredient = {
  foodId: FoodId;
  count: number;
  acceptsSameSystem?: boolean;
};

export type CookingRecipe = {
  id: CookingRecipeId;
  name: string;
  method: CookingMethod;
  ingredients: RecipeIngredient[];
  resultFoodId: FoodId;
  requiredRank?: FoodRank;
  isLooseMatchAllowed: boolean;
  specialConditionText?: string;
  inheritableMoveIds: MoveId[];
};

export type EvolutionRequirement = {
  minLevel?: number;
  requiredSystem?: FoodSystem;
  requiredModifierIds?: ModifierId[];
  consumedFoodIds?: FoodId[];
};

export type EvolutionRecipe = {
  id: EvolutionRecipeId;
  name: string;
  baseFoodId: FoodId;
  resultFoodId: FoodId;
  requirements: EvolutionRequirement;
  keepsMoves: true;
};
