import type { BattleRewardResult } from "@/features/food/logic/battleReward";
import { applyBattleRewardsToFoodInstances } from "@/features/food/logic/applyBattleReward";
import type { FoodInstanceId } from "@/features/food/types";
import type { PlayerSaveData } from "@/features/save/types";

export type ApplyBattleRewardToPlayerSaveDataInput = {
  saveData: PlayerSaveData;
  rewardResult: BattleRewardResult;
};

const getDuplicateOwnedFoodInstanceIds = (saveData: PlayerSaveData) => {
  const seen = new Set<FoodInstanceId>();
  const duplicates = new Set<FoodInstanceId>();

  for (const foodInstance of saveData.ownedFoods) {
    if (seen.has(foodInstance.instanceId)) {
      duplicates.add(foodInstance.instanceId);
      continue;
    }

    seen.add(foodInstance.instanceId);
  }

  return [...duplicates];
};

export const applyBattleRewardToPlayerSaveData = ({
  saveData,
  rewardResult,
}: ApplyBattleRewardToPlayerSaveDataInput): PlayerSaveData => {
  const duplicateOwnedFoodInstanceIds = getDuplicateOwnedFoodInstanceIds(saveData);

  if (duplicateOwnedFoodInstanceIds.length > 0) {
    throw new RangeError(`Duplicate owned food instances: ${duplicateOwnedFoodInstanceIds.join(", ")}.`);
  }

  const ownedFoods = applyBattleRewardsToFoodInstances({
    foodInstances: saveData.ownedFoods,
    battleRewardResult: rewardResult,
  });

  return {
    ...saveData,
    ownedFoods,
  };
};
