import type { RecipeId } from "@/features/cooking/types";
import type { FoodId, FoodInstance, FoodInstanceId } from "@/features/food/types";
import type { BossId, SaveId } from "@/features/game/types/ids";

export type { BossId, SaveId } from "@/features/game/types/ids";

export type StoryProgress = {
  currentChapter: string;
  unlockedAreas: string[];
  flags: Record<string, boolean>;
};

export type PlayerSaveData = {
  id: SaveId;
  saveVersion: number;
  heroInstanceId: FoodInstanceId;
  fe: number;
  /** Maximum 3 active party members. */
  partyInstanceIds: FoodInstanceId[];
  /** Maximum 80 owned food instances, including party members. */
  ownedFoods: FoodInstance[];
  discoveredFoodIds: FoodId[];
  learnedRecipeIds: RecipeId[];
  defeatedBossIds: BossId[];
  storyProgress: StoryProgress;
  createdAt: string;
  updatedAt: string;
};

export type SaveData = PlayerSaveData;
export type OwnedFood = FoodInstance;
