import type { FoodDefinition, FoodInstance, FoodStats } from "@/features/food/types";
import type { FoodInstanceId, MoveId, SkillId } from "@/features/game/types/ids";

export type CreateLevelOneFoodInstanceInput = {
  foodDefinition: Pick<FoodDefinition, "baseStats" | "id" | "levelRewards">;
  instanceId: FoodInstanceId;
  createdAt: string;
  parentInstanceIds?: readonly FoodInstanceId[];
  inheritedStatBonuses?: FoodStats;
  foodSystemStatBonuses?: FoodStats;
  knownMoveIds?: readonly MoveId[];
  knownBenefitIds?: readonly SkillId[];
  equippedSkillIds?: readonly SkillId[];
  miracleCookingCount?: number;
};

const isoUtcDateTimePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const zeroFoodStats = (): FoodStats => ({
  hp: 0,
  attack: 0,
  defense: 0,
  sp: 0,
});

const assertIsoUtcTimestamp = (value: string, label: string) => {
  if (!isoUtcDateTimePattern.test(value) || Number.isNaN(Date.parse(value))) {
    throw new RangeError(`${label} must be an ISO 8601 UTC timestamp string.`);
  }
};

const getInitialKnownMoveIds = (
  foodDefinition: Pick<FoodDefinition, "levelRewards">,
) =>
  foodDefinition.levelRewards.flatMap((reward) =>
    reward.level === 1 && reward.kind === "move" ? [reward.moveId] : [],
  );

export const createLevelOneFoodInstance = ({
  createdAt,
  foodDefinition,
  foodSystemStatBonuses = zeroFoodStats(),
  inheritedStatBonuses = zeroFoodStats(),
  instanceId,
  knownBenefitIds = [],
  equippedSkillIds = [],
  knownMoveIds = getInitialKnownMoveIds(foodDefinition),
  miracleCookingCount = 0,
  parentInstanceIds = [],
}: CreateLevelOneFoodInstanceInput): FoodInstance => {
  assertIsoUtcTimestamp(createdAt, "createdAt");

  return {
    instanceId,
    foodId: foodDefinition.id,
    level: 1,
    experience: 0,
    stats: foodDefinition.baseStats,
    progressionStatBonuses: zeroFoodStats(),
    inheritedStatBonuses: { ...inheritedStatBonuses },
    foodSystemStatBonuses: { ...foodSystemStatBonuses },
    knownMoveIds: [...knownMoveIds],
    knownBenefitIds: [...knownBenefitIds],
    equippedSkillIds: [...equippedSkillIds],
    modifierIds: [],
    miracleCookingCount,
    parentInstanceIds: [...parentInstanceIds],
    createdAt,
  };
};
