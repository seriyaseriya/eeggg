import type {
  ExperienceTableDefinition,
  FoodDefinition,
  FoodInstance,
  FoodStats,
  GrowthCurveDefinition,
  ModifierDefinition,
} from "@/features/food/types";
import { getLevelFromExperience } from "@/features/food/logic/experience";
import { addFoodStats } from "@/features/food/logic/levelRewards";
import { getModifierStatBonuses } from "@/features/food/logic/modifier";
import { getMiracleGenerationStatBonus } from "@/features/food/logic/statBonusMasters";

export type CurrentFoodStats = FoodStats;

const statKeys = ["hp", "attack", "defense", "sp"] as const;

const zeroFoodStats = (): FoodStats => ({
  hp: 0,
  attack: 0,
  defense: 0,
  sp: 0,
});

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
  foodSystemStatBonuses: FoodStats,
  miracleGenerationStatBonuses: FoodStats,
  modifierStatBonuses: FoodStats,
): FoodStats =>
  addFoodStats(
    addFoodStats(
      addFoodStats(
        addFoodStats(addFoodStats(normalLevelStats, progressionStatBonuses), inheritedStatBonuses),
        foodSystemStatBonuses,
      ),
      miracleGenerationStatBonuses,
    ),
    modifierStatBonuses,
  );

export const clampFoodStatsToMax = (
  stats: FoodStats,
  maxStats: FoodStats,
): FoodStats => ({
  hp: Math.min(stats.hp, maxStats.hp),
  attack: Math.min(stats.attack, maxStats.attack),
  defense: Math.min(stats.defense, maxStats.defense),
  sp: Math.min(stats.sp, maxStats.sp),
});

export type FoodStatBonusSource = Pick<
  FoodInstance,
  "experience"
> & {
  progressionStatBonuses?: FoodStats;
  inheritedStatBonuses?: FoodStats;
  foodSystemStatBonuses?: FoodStats;
  miracleCookingCount?: number;
  modifierIds?: FoodInstance["modifierIds"];
  modifierDefinitions?: readonly ModifierDefinition[];
};

export const getCurrentFoodStats = (
  foodDefinition: Pick<FoodDefinition, "baseStats" | "maxStats">,
  foodInstance: FoodStatBonusSource,
  experienceTable: ExperienceTableDefinition,
  growthCurve: GrowthCurveDefinition,
): CurrentFoodStats => {
  const currentLevel = getLevelFromExperience(foodInstance, experienceTable);
  const normalLevelStats = calculateNormalLevelStats(foodDefinition, growthCurve, currentLevel);
  const progressionStatBonuses = foodInstance.progressionStatBonuses ?? zeroFoodStats();
  const inheritedStatBonuses = foodInstance.inheritedStatBonuses ?? zeroFoodStats();
  const foodSystemStatBonuses = foodInstance.foodSystemStatBonuses ?? zeroFoodStats();
  const miracleGenerationStatBonuses = getMiracleGenerationStatBonus(foodInstance.miracleCookingCount ?? 0);
  const modifierStatBonuses = getModifierStatBonuses(foodInstance.modifierIds, foodInstance.modifierDefinitions);

  return clampFoodStatsToMax(
    addPermanentStatBonuses(
      normalLevelStats,
      progressionStatBonuses,
      inheritedStatBonuses,
      foodSystemStatBonuses,
      miracleGenerationStatBonuses,
      modifierStatBonuses,
    ),
    foodDefinition.maxStats,
  );
};
