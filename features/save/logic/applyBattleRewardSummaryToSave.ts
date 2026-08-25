import type { EvolutionRule } from "@/features/cooking/types";
import type { BattleRewardResult } from "@/features/food/logic/battleReward";
import { calculateBattleRewardResult } from "@/features/food/logic/battleReward";
import type { ExperienceTableDefinition, FoodDefinition, FoodInstanceId } from "@/features/food/types";
import type { BattleRewardSummary } from "@/features/battle/types";
import type { PlayerSaveData } from "@/features/save/types";
import { applyBattleRewardToPlayerSaveData } from "@/features/save/logic/applyBattleRewardToSave";

export type ApplyBattleRewardSummaryToPlayerSaveDataInput = {
  saveData: PlayerSaveData;
  partyInstanceIds: readonly FoodInstanceId[];
  rewardSummary: BattleRewardSummary;
  foodDefinitions: readonly Pick<FoodDefinition, "id" | "levelRewards" | "experienceTableId">[];
  experienceTables: readonly ExperienceTableDefinition[];
  evolutionRules: readonly EvolutionRule[];
};

export type ApplyBattleRewardResultToPlayerSaveDataInput = {
  saveData: PlayerSaveData;
  rewardSummary: BattleRewardSummary;
  rewardResult: BattleRewardResult;
};

const assertNonNegativeSafeInteger = (value: number, label: string) => {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer.`);
  }
};

const assertUniqueIds = (ids: readonly FoodInstanceId[], label: string) => {
  const seen = new Set<FoodInstanceId>();
  const duplicates = new Set<FoodInstanceId>();

  for (const id of ids) {
    if (seen.has(id)) {
      duplicates.add(id);
      continue;
    }

    seen.add(id);
  }

  if (duplicates.size > 0) {
    throw new RangeError(`Duplicate ${label}: ${[...duplicates].join(", ")}.`);
  }
};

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

export const createBattleRewardResultFromSummary = ({
  saveData,
  partyInstanceIds,
  rewardSummary,
  foodDefinitions,
  experienceTables,
  evolutionRules,
}: ApplyBattleRewardSummaryToPlayerSaveDataInput): BattleRewardResult => {
  assertNonNegativeSafeInteger(rewardSummary.partyExperience, "rewardSummary.partyExperience");
  assertNonNegativeSafeInteger(rewardSummary.earnedFe, "rewardSummary.earnedFe");

  if (partyInstanceIds.length === 0) {
    throw new RangeError("partyInstanceIds must include at least one participant.");
  }

  assertUniqueIds(partyInstanceIds, "partyInstanceIds");
  assertUniqueIds(saveData.partyInstanceIds, "saveData.partyInstanceIds");

  const savePartyInstanceIds = new Set(saveData.partyInstanceIds);
  const outOfPartyIds = partyInstanceIds.filter((instanceId) => !savePartyInstanceIds.has(instanceId));

  if (outOfPartyIds.length > 0) {
    throw new RangeError(`Reward participants are not in the active party: ${outOfPartyIds.join(", ")}.`);
  }

  const ownedFoodsById = createUniqueMap(saveData.ownedFoods, (food) => food.instanceId, "ownedFoods");
  const foodDefinitionsById = createUniqueMap(foodDefinitions, (food) => food.id, "foodDefinitions");
  const experienceTablesById = createUniqueMap(experienceTables, (table) => table.id, "experienceTables");

  const participantFoods = partyInstanceIds.map((instanceId) => {
    const foodInstance = ownedFoodsById.get(instanceId);

    if (!foodInstance) {
      throw new RangeError(`Reward participant food not found: ${instanceId}.`);
    }

    const foodDefinition = foodDefinitionsById.get(foodInstance.foodId);

    if (!foodDefinition) {
      throw new RangeError(`Reward participant food definition not found: ${foodInstance.foodId}.`);
    }

    const experienceTable = experienceTablesById.get(foodDefinition.experienceTableId);

    if (!experienceTable) {
      throw new RangeError(`Reward participant experience table not found: ${foodDefinition.experienceTableId}.`);
    }

    return {
      foodDefinition,
      foodInstance,
      experienceTable,
    };
  });
  const participantInstanceIdSet = new Set(partyInstanceIds);
  const homeFoods = saveData.ownedFoods
    .filter((foodInstance) => !participantInstanceIdSet.has(foodInstance.instanceId))
    .map((foodInstance) => {
      const foodDefinition = foodDefinitionsById.get(foodInstance.foodId);

      if (!foodDefinition) {
        throw new RangeError(`Reward home food definition not found: ${foodInstance.foodId}.`);
      }

      const experienceTable = experienceTablesById.get(foodDefinition.experienceTableId);

      if (!experienceTable) {
        throw new RangeError(`Reward home experience table not found: ${foodDefinition.experienceTableId}.`);
      }

      return {
        foodDefinition,
        foodInstance,
        experienceTable,
      };
    });

  return calculateBattleRewardResult({
    baseExperience: rewardSummary.partyExperience,
    participantFoods,
    homeFoods,
    evolutionRules,
  });
};

export const applyBattleRewardSummaryToPlayerSaveData = (
  input: ApplyBattleRewardSummaryToPlayerSaveDataInput,
): PlayerSaveData => {
  const rewardResult = createBattleRewardResultFromSummary(input);

  return applyBattleRewardResultToPlayerSaveData({
    saveData: input.saveData,
    rewardResult,
    rewardSummary: input.rewardSummary,
  });
};

export const applyBattleRewardResultToPlayerSaveData = ({
  rewardResult,
  rewardSummary,
  saveData,
}: ApplyBattleRewardResultToPlayerSaveDataInput): PlayerSaveData => {
  assertNonNegativeSafeInteger(saveData.fe, "saveData.fe");
  assertNonNegativeSafeInteger(rewardSummary.partyExperience, "rewardSummary.partyExperience");
  assertNonNegativeSafeInteger(rewardSummary.earnedFe, "rewardSummary.earnedFe");

  const rewardedSaveData = applyBattleRewardToPlayerSaveData({
    saveData,
    rewardResult,
  });
  const nextFe = saveData.fe + rewardSummary.earnedFe;

  assertNonNegativeSafeInteger(nextFe, "nextFe");

  return {
    ...rewardedSaveData,
    fe: nextFe,
  };
};
