import type { MoveId } from "@/features/battle/types";
import type { CookingRecipeId, EvolutionRecipeId } from "@/features/cooking/types";
import type { FoodId, ModifierId } from "@/features/food/types";

export type SaveId = string;

export type FoodInstanceId = string;

export type OwnedFood = {
  instanceId: FoodInstanceId;
  foodId: FoodId;
  nickname?: string;
  level: number;
  experience: number;
  currentHp: number;
  modifierIds: ModifierId[];
  moveIds: MoveId[];
  parentInstanceIds: FoodInstanceId[];
};

export type FoodInventoryItem = {
  foodId: FoodId;
  count: number;
};

export type PlayerSaveData = {
  id: SaveId;
  playerName: string;
  heroName: "タマゴゥ！";
  ownedFoods: OwnedFood[];
  inventory: FoodInventoryItem[];
  discoveredFoodIds: FoodId[];
  encyclopediaFoodIds: FoodId[];
  knownCookingRecipeIds: CookingRecipeId[];
  knownEvolutionRecipeIds: EvolutionRecipeId[];
  unlockedModifierIds: ModifierId[];
  defeatedGoldenFoodIds: FoodId[];
  createdAt: string;
  updatedAt: string;
};

export type SaveData = PlayerSaveData;
