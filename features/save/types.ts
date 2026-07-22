import type { RecipeId } from "@/features/cooking/types";
import type { FoodId, FoodInstance, FoodInstanceId } from "@/features/food/types";
import type { BossId, SaveId } from "@/features/game/types/ids";
import type { WorldDestinationId } from "@/features/world/logic/worldNavigation";

export type { BossId, SaveId } from "@/features/game/types/ids";

export type StoryProgress = {
  currentChapter: string;
  unlockedAreas: string[];
  flags: Record<string, boolean>;
};

export type RecipeMapProgress = {
  clearedStageIds: readonly string[];
  unlockedLocationIds: readonly string[];
};

export type SavedWorldLocation = {
  destination: WorldDestinationId;
  stageId?: string;
  mapId?: string;
  position?: {
    x: number;
    y: number;
    z: number;
  };
};

export type SavedStageExplorationState = {
  stageId: string;
  currentMapId: string;
  playerPosition: readonly [number, number, number];
  defeatedEnemySymbolIds: readonly string[];
  openedChestIds: readonly string[];
  sparringVictoryIds: readonly string[];
  defeatedBossGateIds: readonly string[];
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
  recipeMapProgress: RecipeMapProgress;
  currentWorldLocation: SavedWorldLocation;
  stageExplorationStates: readonly SavedStageExplorationState[];
  createdAt: string;
  updatedAt: string;
};

export type SaveData = PlayerSaveData;
export type OwnedFood = FoodInstance;
