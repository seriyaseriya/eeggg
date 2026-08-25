import type { RecipeDefinition } from "@/features/cooking/types";
import type { FoodId, RecipeId } from "@/features/game/types/ids";
import type { ExplorationBattleRecipeDropDefinition } from "@/features/exploration/logic/explorationBattleGateway";
import { applyRecipeRewardsToPlayerSaveData } from "@/features/save/logic/applyRecipeRewardsToSave";
import type { PlayerSaveData } from "@/features/save/types";

export type ExplorationRecipeDropResult = {
  foodId: FoodId;
  recipeId: RecipeId;
  dropRate: number;
  dropped: boolean;
  alreadyLearned: boolean;
  learned: boolean;
};

export type ApplyExplorationBattleVictoryRewardsInput = {
  saveData: PlayerSaveData;
  recipeDropDefinitions: readonly ExplorationBattleRecipeDropDefinition[];
  recipeDefinitions: readonly Pick<RecipeDefinition, "id">[];
  randomSource?: () => number;
};

export type ApplyExplorationBattleVictoryRewardsResult = {
  saveData: PlayerSaveData;
  recipeDrops: readonly ExplorationRecipeDropResult[];
  learnedRecipeIds: readonly RecipeId[];
};

const assertRandomRoll = (roll: number) => {
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) {
    throw new RangeError(`Recipe drop random value must be >= 0 and < 1: ${roll}.`);
  }
};

const assertDropRate = (dropRate: number) => {
  if (!Number.isFinite(dropRate) || dropRate < 0 || dropRate > 1) {
    throw new RangeError(`Recipe drop rate must be >= 0 and <= 1: ${dropRate}.`);
  }
};

export const resolveExplorationRecipeDrops = ({
  learnedRecipeIds,
  randomSource = () => Math.random(),
  recipeDropDefinitions,
}: {
  learnedRecipeIds: readonly RecipeId[];
  recipeDropDefinitions: readonly ExplorationBattleRecipeDropDefinition[];
  randomSource?: () => number;
}): ExplorationRecipeDropResult[] => {
  const learnedRecipes = new Set(learnedRecipeIds);
  const newlyLearnedRecipes = new Set<RecipeId>();

  return recipeDropDefinitions.map((dropDefinition) => {
    assertDropRate(dropDefinition.dropRate);
    const roll = randomSource();
    assertRandomRoll(roll);

    const dropped = roll < dropDefinition.dropRate;
    const alreadyLearned = learnedRecipes.has(dropDefinition.recipeId) || newlyLearnedRecipes.has(dropDefinition.recipeId);
    const learned = dropped && !alreadyLearned;

    if (learned) {
      newlyLearnedRecipes.add(dropDefinition.recipeId);
    }

    return {
      foodId: dropDefinition.foodId,
      recipeId: dropDefinition.recipeId,
      dropRate: dropDefinition.dropRate,
      dropped,
      alreadyLearned,
      learned,
    };
  });
};

export const applyExplorationBattleVictoryRewards = ({
  randomSource,
  recipeDefinitions,
  recipeDropDefinitions,
  saveData,
}: ApplyExplorationBattleVictoryRewardsInput): ApplyExplorationBattleVictoryRewardsResult => {
  const recipeDrops = resolveExplorationRecipeDrops({
    learnedRecipeIds: saveData.learnedRecipeIds,
    randomSource,
    recipeDropDefinitions,
  });
  const learnedRecipeIds = recipeDrops
    .filter((drop) => drop.learned)
    .map((drop) => drop.recipeId);
  const nextSaveData = applyRecipeRewardsToPlayerSaveData({
    saveData,
    recipeIds: learnedRecipeIds,
    recipeDefinitions,
  });

  return {
    saveData: nextSaveData,
    recipeDrops,
    learnedRecipeIds,
  };
};
