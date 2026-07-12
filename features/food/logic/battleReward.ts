import type { EvolutionRule } from "@/features/cooking/types";
import type {
  ExperienceTableDefinition,
  FoodDefinition,
  FoodInstance,
  FoodStats,
} from "@/features/food/types";
import type { FoodId, FoodInstanceId, MoveId } from "@/features/game/types/ids";
import {
  calculateExperienceGain,
  type ExperienceGainResult,
} from "@/features/food/logic/experienceGain";
import {
  getNewlyUnlockedEvolutionCandidates,
  type EvolutionCandidate,
} from "@/features/food/logic/evolution";

export const BATTLE_PARTICIPANT_EXPERIENCE_RATE = 1;
export const HOME_EXPERIENCE_RATE = 0.75;

export type BattleRewardFoodInput = {
  foodDefinition: Pick<FoodDefinition, "id" | "levelRewards">;
  foodInstance: Pick<FoodInstance, "instanceId" | "foodId" | "experience">;
  experienceTable: ExperienceTableDefinition;
};

export type BattleRewardInput = {
  baseExperience: number;
  participantFoods: readonly BattleRewardFoodInput[];
  homeFoods: readonly BattleRewardFoodInput[];
  evolutionRules: readonly EvolutionRule[];
};

export type BattleRewardFoodResult = {
  instanceId: FoodInstanceId;
  foodId: FoodId;
  experienceRate: number;
  requestedExperience: number;
  appliedExperience: number;
  previousExperience: number;
  nextExperience: number;
  previousLevel: number;
  nextLevel: number;
  levelsGained: number;
  newlyLearnedMoveIds: MoveId[];
  newlyEarnedStatBonuses: FoodStats;
  newlyUnlockedEvolutionCandidates: EvolutionCandidate[];
  reachedMaxLevel: boolean;
  wasAlreadyMaxLevel: boolean;
  experienceGain: ExperienceGainResult;
};

export type BattleRewardResult = {
  participantResults: BattleRewardFoodResult[];
  homeResults: BattleRewardFoodResult[];
};

const assertNonNegativeFiniteExperience = (value: number, label: string) => {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative finite number.`);
  }
};

export const calculateDistributedExperience = (baseExperience: number, rate: number) => {
  assertNonNegativeFiniteExperience(baseExperience, "baseExperience");
  assertNonNegativeFiniteExperience(rate, "rate");

  return Math.floor(Math.floor(baseExperience) * rate);
};

const calculateFoodBattleReward = (
  target: BattleRewardFoodInput,
  baseExperience: number,
  experienceRate: number,
  evolutionRules: readonly EvolutionRule[],
): BattleRewardFoodResult => {
  const requestedExperience = calculateDistributedExperience(baseExperience, experienceRate);
  const experienceGain = calculateExperienceGain({
    currentExperience: target.foodInstance.experience,
    gainedExperience: requestedExperience,
    experienceTable: target.experienceTable,
    levelRewards: target.foodDefinition.levelRewards,
  });
  const newlyUnlockedEvolutionCandidates = getNewlyUnlockedEvolutionCandidates({
    foodId: target.foodInstance.foodId,
    previousLevel: experienceGain.previousLevel,
    nextLevel: experienceGain.nextLevel,
    evolutionRules,
  });

  return {
    instanceId: target.foodInstance.instanceId,
    foodId: target.foodInstance.foodId,
    experienceRate,
    requestedExperience,
    appliedExperience: experienceGain.appliedExperience,
    previousExperience: experienceGain.previousExperience,
    nextExperience: experienceGain.nextExperience,
    previousLevel: experienceGain.previousLevel,
    nextLevel: experienceGain.nextLevel,
    levelsGained: experienceGain.levelsGained,
    newlyLearnedMoveIds: experienceGain.newlyLearnedMoveIds,
    newlyEarnedStatBonuses: experienceGain.newlyEarnedStatBonuses,
    newlyUnlockedEvolutionCandidates,
    reachedMaxLevel: experienceGain.reachedMaxLevel,
    wasAlreadyMaxLevel: experienceGain.wasAlreadyMaxLevel,
    experienceGain,
  };
};

export const calculateBattleRewardResult = ({
  baseExperience,
  participantFoods,
  homeFoods,
  evolutionRules,
}: BattleRewardInput): BattleRewardResult => {
  assertNonNegativeFiniteExperience(baseExperience, "baseExperience");

  return {
    participantResults: participantFoods.map((target) =>
      calculateFoodBattleReward(target, baseExperience, BATTLE_PARTICIPANT_EXPERIENCE_RATE, evolutionRules),
    ),
    homeResults: homeFoods.map((target) =>
      calculateFoodBattleReward(target, baseExperience, HOME_EXPERIENCE_RATE, evolutionRules),
    ),
  };
};
