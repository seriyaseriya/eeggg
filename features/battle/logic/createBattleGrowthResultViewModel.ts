import type { BattleRewardResult } from "@/features/food/logic/battleReward";
import type { ExperienceTableDefinition, FoodDefinition, FoodInstance, FoodStats } from "@/features/food/types";
import type { MoveDefinition } from "@/features/battle/types";
import type { BattleGrowthResultViewModel } from "@/features/battle/types";
import type { FoodInstanceId } from "@/features/game/types/ids";
import { resolveFoodPortrait } from "@/features/portraits/logic/resolveFoodPortrait";

export type CreateBattleGrowthResultViewModelsInput = {
  foodInstances: readonly FoodInstance[];
  rewardResult: BattleRewardResult;
  foodDefinitions: readonly Pick<FoodDefinition, "experienceTableId" | "id" | "name" | "spritePath">[];
  experienceTables: readonly ExperienceTableDefinition[];
  moveDefinitions: readonly Pick<MoveDefinition, "id" | "name">[];
  partyInstanceIds: readonly FoodInstanceId[];
};

const toPositiveDisplayValue = (value: number) => `+${value}`;

const createUniqueMap = <Key, Value>(
  values: readonly Value[],
  getKey: (value: Value) => Key,
  label: string,
) => {
  const map = new Map<Key, Value>();
  const duplicates: Key[] = [];

  for (const value of values) {
    const key = getKey(value);
    if (map.has(key)) {
      duplicates.push(key);
      continue;
    }

    map.set(key, value);
  }

  if (duplicates.length > 0) {
    throw new RangeError(`Duplicate ${label}: ${duplicates.map(String).join(", ")}.`);
  }

  return map;
};

const assertUniquePartyInstanceIds = (partyInstanceIds: readonly FoodInstanceId[]) => {
  createUniqueMap(partyInstanceIds, (instanceId) => instanceId, "partyInstanceIds");
};

const assertStatIncreases = (statIncreases: FoodStats) => {
  for (const [stat, value] of Object.entries(statIncreases)) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`newlyEarnedStatBonuses.${stat} must be a non-negative safe integer.`);
    }
  }
};

export const createBattleGrowthResultViewModels = ({
  experienceTables,
  foodDefinitions,
  foodInstances,
  moveDefinitions,
  partyInstanceIds,
  rewardResult,
}: CreateBattleGrowthResultViewModelsInput): BattleGrowthResultViewModel[] => {
  assertUniquePartyInstanceIds(partyInstanceIds);

  const foodInstancesById = createUniqueMap(foodInstances, (food) => food.instanceId, "foodInstances");
  const foodDefinitionsById = createUniqueMap(foodDefinitions, (food) => food.id, "foodDefinitions");
  const experienceTablesById = createUniqueMap(experienceTables, (table) => table.id, "experienceTables");
  const moveDefinitionsById = createUniqueMap(moveDefinitions, (move) => move.id, "moveDefinitions");
  const participantResultsById = createUniqueMap(
    rewardResult.participantResults,
    (result) => result.instanceId,
    "participantResults",
  );

  return partyInstanceIds.flatMap((instanceId) => {
    const rewardFoodResult = participantResultsById.get(instanceId);
    if (!rewardFoodResult) return [];

    const foodInstance = foodInstancesById.get(instanceId);
    if (!foodInstance) {
      throw new RangeError(`Rewarded food instance not found: ${instanceId}.`);
    }

    if (foodInstance.foodId !== rewardFoodResult.foodId) {
      throw new RangeError(`Rewarded food id mismatch: ${instanceId}.`);
    }

    const foodDefinition = foodDefinitionsById.get(rewardFoodResult.foodId);
    if (!foodDefinition) {
      throw new RangeError(`Rewarded food definition not found: ${rewardFoodResult.foodId}.`);
    }
    const experienceTable = experienceTablesById.get(foodDefinition.experienceTableId);
    if (!experienceTable) {
      throw new RangeError(`Rewarded food experience table not found: ${rewardFoodResult.foodId}.`);
    }

    if (foodInstance.experience !== rewardFoodResult.previousExperience) {
      throw new RangeError(`Rewarded food previous experience mismatch: ${instanceId}.`);
    }

    if (foodInstance.level !== rewardFoodResult.previousLevel) {
      throw new RangeError(`Rewarded food previous level mismatch: ${instanceId}.`);
    }

    assertStatIncreases(rewardFoodResult.newlyEarnedStatBonuses);

    const learnedMoveNames = rewardFoodResult.newlyLearnedMoveIds.map((moveId) => {
      const moveDefinition = moveDefinitionsById.get(moveId);
      if (!moveDefinition) {
        throw new RangeError(`Learned move definition not found: ${moveId}.`);
      }

      return moveDefinition.name;
    });
    const portrait = resolveFoodPortrait(foodDefinition.id, foodDefinition.name);

    return [
      {
        instanceId,
        foodId: foodDefinition.id,
        foodName: foodDefinition.name,
        portraitSrc: portrait.portraitSrc,
        spritePath: foodDefinition.spritePath,
        experienceGained: {
          label: "経験値",
          value: rewardFoodResult.appliedExperience,
          displayValue: toPositiveDisplayValue(rewardFoodResult.appliedExperience),
        },
        experience: {
          previous: rewardFoodResult.previousExperience,
          next: rewardFoodResult.nextExperience,
          levelStart: experienceTable.cumulativeExperienceByLevel[Math.max(0, rewardFoodResult.previousLevel - 1)] ?? 0,
          levelEnd:
            experienceTable.cumulativeExperienceByLevel[Math.min(experienceTable.cumulativeExperienceByLevel.length - 1, rewardFoodResult.nextLevel)] ??
            experienceTable.cumulativeExperienceByLevel.at(-1) ??
            rewardFoodResult.nextExperience,
        },
        level: {
          previous: rewardFoodResult.previousLevel,
          next: rewardFoodResult.nextLevel,
          leveledUp: rewardFoodResult.previousLevel !== rewardFoodResult.nextLevel,
          displayValue:
            rewardFoodResult.previousLevel !== rewardFoodResult.nextLevel
              ? `Lv.${rewardFoodResult.previousLevel} → Lv.${rewardFoodResult.nextLevel}`
              : null,
        },
        statIncreases: {
          hp: rewardFoodResult.newlyEarnedStatBonuses.hp,
          attack: rewardFoodResult.newlyEarnedStatBonuses.attack,
          defense: rewardFoodResult.newlyEarnedStatBonuses.defense,
          sp: rewardFoodResult.newlyEarnedStatBonuses.sp,
        },
        learnedMoveNames,
      },
    ];
  });
};
