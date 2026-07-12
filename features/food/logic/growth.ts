import type {
  ExperienceTableDefinition,
  FoodDefinition,
  FoodInstance,
  FoodStats,
  GrowthCurveDefinition,
} from "@/features/food/types";
import { getLevelFromExperience } from "@/features/food/logic/experience";
import { addFoodStats, getEarnedLevelRewardSummary } from "@/features/food/logic/levelRewards";

export type CurrentFoodStats = FoodStats;

const statKeys = ["hp", "attack", "defense", "sp"] as const;

export const getGrowthRateForLevel = (growthCurve: GrowthCurveDefinition, level: number) => {
  const index = Math.min(growthCurve.cumulativeRateByLevel.length - 1, Math.max(0, Math.floor(level) - 1));
  const rate = growthCurve.cumulativeRateByLevel[index] ?? 0;

  return Math.min(1, Math.max(0, rate));
};

export const calculateNormalLevelStats = (
  foodDefinition: Pick<FoodDefinition, "baseStats" | "maxStats">,
  growthCurve: GrowthCurveDefinition,
  level: number,
): FoodStats => {
  const rate = getGrowthRateForLevel(growthCurve, level);
  const result = {} as FoodStats;

  for (const stat of statKeys) {
    const baseValue = foodDefinition.baseStats[stat];
    const maxValue = foodDefinition.maxStats[stat];

    result[stat] = Math.floor(baseValue + (maxValue - baseValue) * rate);
  }

  return result;
};

export const addPermanentStatBonuses = (
  normalLevelStats: FoodStats,
  progressionStatBonuses: FoodStats,
  inheritedStatBonuses: FoodStats,
): FoodStats => addFoodStats(addFoodStats(normalLevelStats, progressionStatBonuses), inheritedStatBonuses);

export const getCurrentFoodStats = (
  foodDefinition: Pick<FoodDefinition, "baseStats" | "maxStats" | "levelRewards">,
  foodInstance: Pick<FoodInstance, "experience" | "inheritedStatBonuses">,
  experienceTable: ExperienceTableDefinition,
  growthCurve: GrowthCurveDefinition,
): CurrentFoodStats => {
  const currentLevel = getLevelFromExperience(foodInstance, experienceTable);
  const normalLevelStats = calculateNormalLevelStats(foodDefinition, growthCurve, currentLevel);
  const { progressionStatBonuses } = getEarnedLevelRewardSummary(foodDefinition, currentLevel);

  return addPermanentStatBonuses(normalLevelStats, progressionStatBonuses, foodInstance.inheritedStatBonuses);
};
