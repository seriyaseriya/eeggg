import { RANDOM_EXPLORATION_EVENT_DEFINITIONS } from "@/features/exploration/data/explorationEventDefinitions";
import type { BattleEnemyInput, BattleRewardDefinition, BattleType } from "@/features/battle/types";
import { getEnemyFormalSkillLoadout } from "@/features/battle/data/enemyFormalSkillLoadouts";
import type { EnemyBattleRole } from "@/features/battle/data/enemyFormalSkillLoadouts";
import type { ExperienceTableDefinition, FoodMasterSkeleton } from "@/features/food/types";
import { foodId, foodInstanceId, type FoodId, type RecipeId } from "@/features/game/types/ids";
import type { ExplorationBattleEventDefinition, ExplorationEnemyDefinition, ExplorationEventId } from "@/features/exploration/logic/explorationTypes";

export type ExplorationBattleType = "normal" | "rare" | "strong";

export type ExplorationBattleRequest = {
  eventId: ExplorationEventId;
  battleType: ExplorationBattleType;
  battle: ExplorationBattleEventDefinition;
};

export type ExplorationBattleStartDefinition = {
  eventId: ExplorationEventId;
  battleType: ExplorationBattleType;
  battleStateType: BattleType;
  enemyParty: readonly BattleEnemyInput[];
  recipeDropDefinitions: readonly ExplorationBattleRecipeDropDefinition[];
  rewardDefinition: BattleRewardDefinition;
};

export type ExplorationBattleRecipeDropDefinition = {
  foodId: FoodId;
  recipeId: RecipeId;
  dropRate: number;
};

export type CreateExplorationBattleStartDefinitionOptions = {
  experienceTables: readonly ExperienceTableDefinition[];
  foodDefinitions: readonly Pick<FoodMasterSkeleton, "experienceTableId" | "id" | "levelRewards" | "recipeId">[];
  idPrefix: string;
  randomSource?: () => number;
};

const zeroStats = () => ({ hp: 0, attack: 0, defense: 0, sp: 0 });

const getBattleType = (eventId: ExplorationEventId): ExplorationBattleType => {
  if (eventId === "area1-rare-battle") return "rare";
  if (eventId === "area1-strong-battle") return "strong";
  return "normal";
};

const getFoodDefinition = (
  targetFoodId: string,
  foodDefinitions: readonly Pick<FoodMasterSkeleton, "experienceTableId" | "id" | "levelRewards" | "recipeId">[],
) => {
  const foodDefinition = foodDefinitions.find((food) => food.id === foodId(targetFoodId));
  if (!foodDefinition) throw new RangeError(`Exploration battle FoodDefinition not found: ${targetFoodId}.`);
  return foodDefinition;
};

const getExperienceForLevel = (
  foodDefinition: Pick<FoodMasterSkeleton, "experienceTableId" | "id">,
  level: number,
  experienceTables: readonly ExperienceTableDefinition[],
) => {
  const experienceTable = experienceTables.find((table) => table.id === foodDefinition.experienceTableId);
  if (!experienceTable) throw new RangeError(`ExperienceTable not found for exploration battle enemy: ${String(foodDefinition.id)}.`);
  const levelIndex = Math.max(0, Math.floor(level) - 1);
  const experience = experienceTable.cumulativeExperienceByLevel[levelIndex];
  if (experience === undefined) throw new RangeError(`Exploration battle enemy level is out of range: ${String(foodDefinition.id)} Lv${level}.`);
  return experience;
};

const getKnownMoveIdsForLevel = (
  foodDefinition: Pick<FoodMasterSkeleton, "id" | "levelRewards">,
  level: number,
) => {
  const moveIds = foodDefinition.levelRewards
    .flatMap((reward) => (reward.kind === "move" && reward.level <= level ? [reward.moveId] : []));
  if (moveIds.length <= 0) throw new RangeError(`FoodDefinition has no known move for exploration battle enemy: ${String(foodDefinition.id)}.`);
  return moveIds;
};

const pickIndex = (length: number, randomSource: () => number) => {
  const randomValue = randomSource();
  if (!Number.isFinite(randomValue) || randomValue < 0 || randomValue >= 1) {
    throw new RangeError(`Exploration battle random value must be >= 0 and < 1: ${randomValue}.`);
  }
  return Math.min(length - 1, Math.floor(randomValue * length));
};

const chooseEnemyDefinitions = (
  battle: ExplorationBattleEventDefinition,
  randomSource: () => number,
): readonly ExplorationEnemyDefinition[] => {
  if (battle.enemyPartyCandidates && battle.enemyPartyCandidates.length > 0) {
    return battle.enemyPartyCandidates[pickIndex(battle.enemyPartyCandidates.length, randomSource)];
  }
  if (!battle.enemyCandidates || battle.enemyCandidates.length <= 0) {
    throw new RangeError("Exploration battle has no enemy candidates.");
  }
  const enemyCount = Math.min(Math.max(1, battle.maxEnemyCount), battle.enemyCandidates.length);
  const firstEnemyIndex = pickIndex(battle.enemyCandidates.length, randomSource);
  return Array.from({ length: enemyCount }, (_, index) => battle.enemyCandidates![(firstEnemyIndex + index) % battle.enemyCandidates!.length]);
};

const createEnemyParty = ({
  battleId,
  enemyDefinitions,
  experienceTables,
  foodDefinitions,
  idPrefix,
  battleRole,
}: {
  battleId: ExplorationEventId;
  battleRole: EnemyBattleRole;
  enemyDefinitions: readonly ExplorationEnemyDefinition[];
  experienceTables: readonly ExperienceTableDefinition[];
  foodDefinitions: readonly Pick<FoodMasterSkeleton, "experienceTableId" | "id" | "levelRewards" | "recipeId">[];
  idPrefix: string;
}): BattleEnemyInput[] =>
  enemyDefinitions.map((enemy, index) => {
    const foodDefinition = getFoodDefinition(enemy.foodId, foodDefinitions);
    return {
      instanceId: foodInstanceId(`${idPrefix}_enemy_${index + 1}`),
      foodId: foodDefinition.id,
      experience: getExperienceForLevel(foodDefinition, enemy.level, experienceTables),
      inheritedStatBonuses: enemy.inheritedStatBonuses ?? zeroStats(),
      battleScaling: enemy.battleScaling,
      knownMoveIds: getKnownMoveIdsForLevel(foodDefinition, enemy.level),
      equippedSkillIds: getEnemyFormalSkillLoadout({
        battleId,
        battleRole,
        foodId: foodDefinition.id,
      }),
    };
  });

const createRewardDefinition = (
  battle: ExplorationBattleEventDefinition,
  enemyCount: number,
): BattleRewardDefinition => ({
  partyExperience: battle.reward.experiencePerBattle ?? (battle.reward.experiencePerEnemy ?? 0) * enemyCount,
  earnedFe: battle.reward.fePerBattle ?? (battle.reward.fePerEnemy ?? 0) * enemyCount,
});

const assertDropRate = (dropRate: number, label: string) => {
  if (!Number.isFinite(dropRate) || dropRate < 0 || dropRate > 1) {
    throw new RangeError(`${label} must be >= 0 and <= 1: ${dropRate}.`);
  }
};

const createRecipeDropDefinitions = ({
  battle,
  enemyDefinitions,
  foodDefinitions,
}: {
  battle: ExplorationBattleEventDefinition;
  enemyDefinitions: readonly ExplorationEnemyDefinition[];
  foodDefinitions: readonly Pick<FoodMasterSkeleton, "experienceTableId" | "id" | "levelRewards" | "recipeId">[];
}): ExplorationBattleRecipeDropDefinition[] => {
  const uniqueEnemyFoodIds = [...new Set(enemyDefinitions.map((enemy) => foodId(enemy.foodId)))];

  return uniqueEnemyFoodIds.flatMap((enemyFoodId) => {
    const foodDefinition = getFoodDefinition(enemyFoodId, foodDefinitions);
    if (!foodDefinition.recipeId) return [];

    const dropRate = battle.reward.recipeDropRatesByFoodId?.[enemyFoodId] ?? battle.reward.recipeDropRate;
    assertDropRate(dropRate, `recipe drop rate for ${String(enemyFoodId)}`);

    return [{
      foodId: foodDefinition.id,
      recipeId: foodDefinition.recipeId,
      dropRate,
    }];
  });
};

export const createExplorationBattleRequest = (eventId: ExplorationEventId): ExplorationBattleRequest | null => {
  const eventDefinition = RANDOM_EXPLORATION_EVENT_DEFINITIONS.find((event) => event.id === eventId);
  if (!eventDefinition || !("battle" in eventDefinition) || !eventDefinition.battle?.startsBattle) return null;
  return {
    eventId,
    battleType: getBattleType(eventId),
    battle: eventDefinition.battle,
  };
};

export const createExplorationBattleStartDefinition = (
  request: ExplorationBattleRequest,
  {
    experienceTables,
    foodDefinitions,
    idPrefix,
    randomSource = () => Math.random(),
  }: CreateExplorationBattleStartDefinitionOptions,
): ExplorationBattleStartDefinition => {
  const enemyDefinitions = chooseEnemyDefinitions(request.battle, randomSource);
  const enemyParty = createEnemyParty({
    battleId: request.eventId,
    battleRole: request.battleType === "strong" ? "strong" : "normal",
    enemyDefinitions,
    experienceTables,
    foodDefinitions,
    idPrefix,
  });
  return {
    eventId: request.eventId,
    battleType: request.battleType,
    battleStateType: "normal",
    enemyParty,
    recipeDropDefinitions: createRecipeDropDefinitions({
      battle: request.battle,
      enemyDefinitions,
      foodDefinitions,
    }),
    rewardDefinition: createRewardDefinition(request.battle, enemyParty.length),
  };
};
