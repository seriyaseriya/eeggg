import type { FoodDefinition, FoodInstance, FoodStats } from "@/features/food/types";
import type { MoveId } from "@/features/game/types/ids";

export type MiracleCookingInheritanceResult = {
  inheritedMoveIds: readonly MoveId[];
  inheritedStatBonuses: FoodStats;
  miracleCookingCount: number;
};

export type CreateMiracleCookingInheritanceResultInput = {
  parentA?: FoodInstance;
  parentB?: FoodInstance;
  parentInstances?: readonly FoodInstance[];
  childDefinition: Pick<FoodDefinition, "baseStats" | "levelRewards" | "maxStats">;
  moveDefinitions: readonly { id: MoveId }[];
};

const statKeys = ["hp", "attack", "defense", "sp"] as const;

const getLevelOneMoveIds = (
  childDefinition: Pick<FoodDefinition, "levelRewards">,
) =>
  childDefinition.levelRewards.flatMap((reward) =>
    reward.level === 1 && reward.kind === "move" ? [reward.moveId] : [],
  );

const appendUniqueMoveIds = (
  currentMoveIds: readonly MoveId[],
  nextMoveIds: readonly MoveId[],
) => {
  const seen = new Set<MoveId>(currentMoveIds);
  const result = [...currentMoveIds];

  for (const moveId of nextMoveIds) {
    if (seen.has(moveId)) continue;
    seen.add(moveId);
    result.push(moveId);
  }

  return result;
};

const assertKnownMoveIdsExist = (
  moveIds: readonly MoveId[],
  moveDefinitions: readonly { id: MoveId }[],
) => {
  const definedMoveIds = new Set(moveDefinitions.map((moveDefinition) => moveDefinition.id));
  const missingMoveIds = moveIds.filter((moveId) => !definedMoveIds.has(moveId));

  if (missingMoveIds.length > 0) {
    throw new RangeError(`MoveDefinition not found: ${missingMoveIds.join(", ")}.`);
  }
};

const calculateInheritedStatBonuses = ({
  childDefinition,
  parentInstances,
}: {
  childDefinition: Pick<FoodDefinition, "baseStats" | "maxStats">;
  parentInstances: readonly FoodInstance[];
}): FoodStats => {
  const result = {} as FoodStats;

  for (const stat of statKeys) {
    const parentAverage =
      parentInstances.reduce((sum, parent) => sum + parent.stats[stat], 0) /
      parentInstances.length;
    const parentInheritance = Math.floor(parentAverage / 3);
    const maximumBonus = Math.max(0, childDefinition.maxStats[stat] - childDefinition.baseStats[stat]);
    result[stat] = Math.min(parentInheritance, maximumBonus);
  }

  return result;
};

export const createMiracleCookingInheritanceResult = ({
  childDefinition,
  moveDefinitions,
  parentA,
  parentB,
  parentInstances,
}: CreateMiracleCookingInheritanceResultInput): MiracleCookingInheritanceResult => {
  const resolvedParentInstances = parentInstances ?? (parentA && parentB ? [parentA, parentB] : undefined);
  if (!resolvedParentInstances || resolvedParentInstances.length < 2) {
    throw new RangeError("Miracle cooking inheritance requires at least two parents.");
  }

  const inheritedMoveIds = resolvedParentInstances.reduce(
    (moveIds, parent) => appendUniqueMoveIds(moveIds, parent.knownMoveIds),
    getLevelOneMoveIds(childDefinition),
  );

  assertKnownMoveIdsExist(inheritedMoveIds, moveDefinitions);

  return {
    inheritedMoveIds,
    inheritedStatBonuses: calculateInheritedStatBonuses({
      childDefinition,
      parentInstances: resolvedParentInstances,
    }),
    miracleCookingCount:
      resolvedParentInstances.reduce(
        (sum, parent) => sum + parent.miracleCookingCount,
        0,
      ) + 1,
  };
};
