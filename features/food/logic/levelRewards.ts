import type { FoodDefinition, FoodLevelReward, FoodStats } from "@/features/food/types";
import type { MoveId } from "@/features/game/types/ids";

export type EarnedLevelRewardSummary = {
  learnedMoveIds: MoveId[];
  progressionStatBonuses: FoodStats;
};

export const zeroFoodStats = (): FoodStats => ({
  hp: 0,
  attack: 0,
  defense: 0,
  sp: 0,
});

export const addFoodStats = (left: FoodStats, right: FoodStats): FoodStats => ({
  hp: left.hp + right.hp,
  attack: left.attack + right.attack,
  defense: left.defense + right.defense,
  sp: left.sp + right.sp,
});

export const addPartialFoodStats = (base: FoodStats, bonus: Partial<FoodStats>): FoodStats => ({
  hp: base.hp + (bonus.hp ?? 0),
  attack: base.attack + (bonus.attack ?? 0),
  defense: base.defense + (bonus.defense ?? 0),
  sp: base.sp + (bonus.sp ?? 0),
});

export const getEarnedLevelRewards = (
  foodDefinition: Pick<FoodDefinition, "levelRewards">,
  currentLevel: number,
): FoodLevelReward[] => foodDefinition.levelRewards.filter((reward) => reward.level <= currentLevel);

export const getNewlyEarnedLevelRewards = (
  foodDefinition: Pick<FoodDefinition, "levelRewards">,
  previousLevel: number,
  nextLevel: number,
): FoodLevelReward[] =>
  foodDefinition.levelRewards.filter((reward) => previousLevel < reward.level && reward.level <= nextLevel);

export const getEarnedLevelRewardSummary = (
  foodDefinition: Pick<FoodDefinition, "levelRewards">,
  currentLevel: number,
): EarnedLevelRewardSummary => {
  const learnedMoveIds = new Set<MoveId>();
  let progressionStatBonuses = zeroFoodStats();

  for (const reward of getEarnedLevelRewards(foodDefinition, currentLevel)) {
    if (reward.kind === "move") {
      learnedMoveIds.add(reward.moveId);
      continue;
    }

    progressionStatBonuses = addPartialFoodStats(progressionStatBonuses, reward.bonuses);
  }

  return {
    learnedMoveIds: [...learnedMoveIds],
    progressionStatBonuses,
  };
};
