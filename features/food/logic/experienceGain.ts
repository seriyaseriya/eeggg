import type { ExperienceTableDefinition, FoodLevelReward, FoodStats } from "@/features/food/types";
import type { MoveId } from "@/features/game/types/ids";
import { getLevelFromExperience } from "@/features/food/logic/experience";
import {
  addPartialFoodStats,
  getNewlyEarnedLevelRewards,
  zeroFoodStats,
} from "@/features/food/logic/levelRewards";

export type ExperienceGainInput = {
  currentExperience: number;
  gainedExperience: number;
  experienceTable: ExperienceTableDefinition;
  levelRewards: FoodLevelReward[];
};

export type ExperienceGainResult = {
  previousExperience: number;
  requestedExperience: number;
  appliedExperience: number;
  nextExperience: number;
  previousLevel: number;
  nextLevel: number;
  levelsGained: number;
  newlyEarnedRewards: FoodLevelReward[];
  newlyLearnedMoveIds: MoveId[];
  newlyEarnedStatBonuses: FoodStats;
  reachedMaxLevel: boolean;
  wasAlreadyMaxLevel: boolean;
};

const assertNonNegativeFiniteExperience = (value: number, label: string) => {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative finite number.`);
  }
};

export const getMaxExperience = (experienceTable: ExperienceTableDefinition) => {
  const maxExperience = experienceTable.cumulativeExperienceByLevel.at(-1);

  if (typeof maxExperience !== "number" || !Number.isFinite(maxExperience)) {
    throw new RangeError("experienceTable must include a Lv30 cumulative experience value.");
  }

  return maxExperience;
};

export const summarizeLevelRewards = (levelRewards: FoodLevelReward[]) => {
  const learnedMoveIds = new Set<MoveId>();
  let statBonuses = zeroFoodStats();

  for (const reward of levelRewards) {
    if (reward.kind === "move") {
      learnedMoveIds.add(reward.moveId);
      continue;
    }

    statBonuses = addPartialFoodStats(statBonuses, reward.bonuses);
  }

  return {
    learnedMoveIds: [...learnedMoveIds],
    statBonuses,
  };
};

export const calculateExperienceGain = ({
  currentExperience,
  gainedExperience,
  experienceTable,
  levelRewards,
}: ExperienceGainInput): ExperienceGainResult => {
  assertNonNegativeFiniteExperience(currentExperience, "currentExperience");
  assertNonNegativeFiniteExperience(gainedExperience, "gainedExperience");

  const maxExperience = getMaxExperience(experienceTable);
  const previousExperience = Math.min(Math.floor(currentExperience), maxExperience);
  const requestedExperience = Math.floor(gainedExperience);
  const previousLevel = getLevelFromExperience({ experience: previousExperience }, experienceTable);
  const wasAlreadyMaxLevel = previousExperience >= maxExperience || previousLevel >= 30;
  const nextExperience = wasAlreadyMaxLevel
    ? maxExperience
    : Math.min(previousExperience + requestedExperience, maxExperience);
  const appliedExperience = nextExperience - previousExperience;
  const nextLevel = getLevelFromExperience({ experience: nextExperience }, experienceTable);
  const newlyEarnedRewards = getNewlyEarnedLevelRewards({ levelRewards }, previousLevel, nextLevel);
  const { learnedMoveIds, statBonuses } = summarizeLevelRewards(newlyEarnedRewards);

  return {
    previousExperience,
    requestedExperience,
    appliedExperience,
    nextExperience,
    previousLevel,
    nextLevel,
    levelsGained: nextLevel - previousLevel,
    newlyEarnedRewards,
    newlyLearnedMoveIds: learnedMoveIds,
    newlyEarnedStatBonuses: statBonuses,
    reachedMaxLevel: nextLevel >= 30,
    wasAlreadyMaxLevel,
  };
};
