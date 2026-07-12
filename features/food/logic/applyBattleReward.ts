import type { BattleRewardFoodResult, BattleRewardResult } from "@/features/food/logic/battleReward";
import type { FoodInstance } from "@/features/food/types";
import type { FoodInstanceId, MoveId } from "@/features/game/types/ids";
import { addFoodStats } from "@/features/food/logic/levelRewards";

export type ApplyBattleRewardToFoodInstanceInput = {
  foodInstance: FoodInstance;
  rewardResult: BattleRewardFoodResult;
};

export type ApplyBattleRewardsToFoodInstancesInput = {
  foodInstances: readonly FoodInstance[];
  battleRewardResult: BattleRewardResult;
};

const assertMatchingFoodInstance = (foodInstance: FoodInstance, rewardResult: BattleRewardFoodResult) => {
  if (foodInstance.instanceId !== rewardResult.instanceId) {
    throw new RangeError(
      `Battle reward instance mismatch: expected ${foodInstance.instanceId}, got ${rewardResult.instanceId}.`,
    );
  }

  if (foodInstance.experience !== rewardResult.previousExperience) {
    throw new RangeError(
      `Battle reward experience mismatch: expected ${rewardResult.previousExperience}, got ${foodInstance.experience}.`,
    );
  }

  if (foodInstance.level !== rewardResult.previousLevel) {
    throw new RangeError(
      `Battle reward level mismatch: expected ${rewardResult.previousLevel}, got ${foodInstance.level}.`,
    );
  }
};

const appendUniqueMoveIds = (currentMoveIds: readonly MoveId[], newMoveIds: readonly MoveId[]) => {
  const seen = new Set<MoveId>(currentMoveIds);
  const appendedMoveIds: MoveId[] = [];

  for (const moveId of newMoveIds) {
    if (seen.has(moveId)) continue;
    seen.add(moveId);
    appendedMoveIds.push(moveId);
  }

  return [...currentMoveIds, ...appendedMoveIds];
};

/**
 * Applies one calculated battle reward result to one food instance.
 * The instance must still match the reward's previous experience and level.
 */
export const applyBattleRewardToFoodInstance = ({
  foodInstance,
  rewardResult,
}: ApplyBattleRewardToFoodInstanceInput): FoodInstance => {
  assertMatchingFoodInstance(foodInstance, rewardResult);

  return {
    ...foodInstance,
    level: rewardResult.nextLevel,
    experience: rewardResult.nextExperience,
    progressionStatBonuses: addFoodStats(
      foodInstance.progressionStatBonuses,
      rewardResult.newlyEarnedStatBonuses,
    ),
    knownMoveIds: appendUniqueMoveIds(foodInstance.knownMoveIds, rewardResult.newlyLearnedMoveIds),
  };
};

const getAllBattleRewardFoodResults = (battleRewardResult: BattleRewardResult) => [
  ...battleRewardResult.participantResults,
  ...battleRewardResult.homeResults,
];

export const applyBattleRewardsToFoodInstances = ({
  foodInstances,
  battleRewardResult,
}: ApplyBattleRewardsToFoodInstancesInput): FoodInstance[] => {
  const rewardResults = getAllBattleRewardFoodResults(battleRewardResult);
  const duplicateRewardInstanceIds = new Set<FoodInstanceId>();
  const rewardResultsByInstanceId = new Map<FoodInstanceId, BattleRewardFoodResult>();

  for (const rewardResult of rewardResults) {
    if (rewardResultsByInstanceId.has(rewardResult.instanceId)) {
      duplicateRewardInstanceIds.add(rewardResult.instanceId);
      continue;
    }

    rewardResultsByInstanceId.set(rewardResult.instanceId, rewardResult);
  }

  if (duplicateRewardInstanceIds.size > 0) {
    throw new RangeError(`Duplicate battle reward results: ${[...duplicateRewardInstanceIds].join(", ")}.`);
  }

  const foodInstancesById = new Map(foodInstances.map((foodInstance) => [foodInstance.instanceId, foodInstance]));
  const missingInstanceIds = [...rewardResultsByInstanceId.keys()].filter(
    (instanceId) => !foodInstancesById.has(instanceId),
  );

  if (missingInstanceIds.length > 0) {
    throw new RangeError(`Battle reward targets not found: ${missingInstanceIds.join(", ")}.`);
  }

  return foodInstances.map((foodInstance) => {
    const rewardResult = rewardResultsByInstanceId.get(foodInstance.instanceId);
    if (!rewardResult) return foodInstance;

    return applyBattleRewardToFoodInstance({
      foodInstance,
      rewardResult,
    });
  });
};
