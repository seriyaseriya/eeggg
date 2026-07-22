import type { MiracleCookingKind } from "@/features/cooking/types";
import type { FoodId, FoodInstance, FoodInstanceId } from "@/features/food/types";
import type { PlayerSaveData } from "@/features/save/types";

export type ApplyMiracleCookingResultInput = {
  saveData: PlayerSaveData;
  parentFoodInstanceIds: readonly FoodInstanceId[];
  childFoodInstance: FoodInstance;
  kind: MiracleCookingKind;
};

export type AppliedMiracleCookingResult = {
  nextPlayerSaveData: PlayerSaveData;
  consumedParentFoodInstanceIds: readonly FoodInstanceId[];
  resultFoodId: FoodId;
  kind: MiracleCookingKind;
  isNewFoodDiscovery: boolean;
};

export type MiracleCookingPartyPreviewSlot =
  | {
      type: "food";
      instanceId: FoodInstanceId;
    }
  | {
      type: "child";
      foodId: FoodId;
    }
  | {
      type: "empty";
    };

export type MiracleCookingPartyUpdatePreview = {
  currentPartyFoodInstanceIds: readonly FoodInstanceId[];
  consumedPartyPositions: readonly number[];
  childWillJoinParty: boolean;
  childPartyPosition: number | null;
  nextPartySlots: readonly MiracleCookingPartyPreviewSlot[];
};

const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];

const assertUniqueInstanceIds = (instanceIds: readonly FoodInstanceId[]) => {
  if (new Set(instanceIds).size !== instanceIds.length) {
    throw new RangeError("Miracle cooking parent FoodInstanceIds must be unique.");
  }
};

const getConsumedParents = (
  saveData: PlayerSaveData,
  parentFoodInstanceIds: readonly FoodInstanceId[],
) => {
  const parentIdSet = new Set<FoodInstanceId>(parentFoodInstanceIds);
  const consumedParents = saveData.ownedFoods.filter((food) => parentIdSet.has(food.instanceId));
  if (consumedParents.length !== parentFoodInstanceIds.length) {
    throw new RangeError("Miracle cooking parents must exist in ownedFoods.");
  }

  return consumedParents;
};

export const getConsumedMiracleCookingHero = (
  consumedParents: readonly FoodInstance[],
) =>
  consumedParents.find((parent) => parent.isHero === true);

export const assertExactlyOneHeroFoodInstance = (ownedFoods: readonly FoodInstance[]) => {
  const heroCount = ownedFoods.filter((food) => food.isHero === true).length;
  if (heroCount !== 1) {
    throw new RangeError("PlayerSaveData must contain exactly one hero FoodInstance.");
  }
};

export const createMiracleCookingPartyUpdatePreview = ({
  childFoodId,
  childIsHero,
  parentFoodInstanceIds,
  saveData,
}: {
  saveData: PlayerSaveData;
  parentFoodInstanceIds: readonly FoodInstanceId[];
  childFoodId: FoodId;
  childIsHero: boolean;
}): MiracleCookingPartyUpdatePreview => {
  assertUniqueInstanceIds(parentFoodInstanceIds);

  const parentIdSet = new Set<FoodInstanceId>(parentFoodInstanceIds);
  const consumedParents = getConsumedParents(saveData, parentFoodInstanceIds);
  const consumedHero = getConsumedMiracleCookingHero(consumedParents);
  if (consumedHero && !childIsHero) {
    throw new RangeError("Miracle cooking must not lose the hero FoodInstance.");
  }
  if (!consumedHero && childIsHero) {
    throw new RangeError("Only hero miracle cooking may create a hero FoodInstance.");
  }

  const consumedPartyPositions = saveData.partyInstanceIds.flatMap((instanceId, index) =>
    parentIdSet.has(instanceId) ? [index] : [],
  );
  const childPartyPosition = consumedHero
    ? saveData.partyInstanceIds.findIndex((instanceId) => instanceId === consumedHero.instanceId)
    : -1;
  const nextPartySlots = saveData.partyInstanceIds.map((instanceId) => {
    if (consumedHero && instanceId === consumedHero.instanceId) {
      return { type: "child", foodId: childFoodId } as const;
    }
    if (parentIdSet.has(instanceId)) {
      return { type: "empty" } as const;
    }
    return { type: "food", instanceId } as const;
  });

  return {
    currentPartyFoodInstanceIds: [...saveData.partyInstanceIds],
    consumedPartyPositions,
    childWillJoinParty: childPartyPosition >= 0,
    childPartyPosition: childPartyPosition >= 0 ? childPartyPosition : null,
    nextPartySlots,
  };
};

export const updatePartyAfterMiracleCooking = ({
  childFoodInstance,
  consumedParents,
  parentFoodInstanceIds,
  partyInstanceIds,
}: {
  partyInstanceIds: readonly FoodInstanceId[];
  parentFoodInstanceIds: readonly FoodInstanceId[];
  childFoodInstance: FoodInstance;
  consumedParents: readonly FoodInstance[];
}) => {
  const parentIdSet = new Set<FoodInstanceId>(parentFoodInstanceIds);
  const consumedHero = getConsumedMiracleCookingHero(consumedParents);
  return unique(
    partyInstanceIds
      .map((instanceId) =>
        consumedHero && instanceId === consumedHero.instanceId
          ? childFoodInstance.instanceId
          : instanceId,
      )
      .filter((instanceId) => !parentIdSet.has(instanceId) || instanceId === childFoodInstance.instanceId),
  ).slice(0, 3);
};

export const removeParentFoodInstances = ({
  ownedFoods,
  parentFoodInstanceIds,
}: {
  ownedFoods: readonly FoodInstance[];
  parentFoodInstanceIds: readonly FoodInstanceId[];
}): FoodInstance[] => {
  assertUniqueInstanceIds(parentFoodInstanceIds);
  const parentIdSet = new Set<FoodInstanceId>(parentFoodInstanceIds);
  const nextOwnedFoods = ownedFoods.filter((food) => !parentIdSet.has(food.instanceId));
  if (nextOwnedFoods.length !== ownedFoods.length - parentFoodInstanceIds.length) {
    throw new RangeError("Miracle cooking parents must exist in ownedFoods.");
  }

  return nextOwnedFoods;
};

export const addMiracleCookingChild = ({
  childFoodInstance,
  ownedFoods,
}: {
  ownedFoods: readonly FoodInstance[];
  childFoodInstance: FoodInstance;
}): FoodInstance[] => {
  if (ownedFoods.some((food) => food.instanceId === childFoodInstance.instanceId)) {
    throw new RangeError(`FoodInstanceId already exists: ${childFoodInstance.instanceId}.`);
  }

  const nextOwnedFoods = [...ownedFoods, childFoodInstance];
  assertExactlyOneHeroFoodInstance(nextOwnedFoods);
  return nextOwnedFoods;
};

export const applyMiracleCookingDiscovery = ({
  discoveredFoodIds,
  resultFoodId,
}: {
  discoveredFoodIds: readonly FoodId[];
  resultFoodId: FoodId;
}) => {
  const isNewFoodDiscovery = !discoveredFoodIds.includes(resultFoodId);
  return {
    isNewFoodDiscovery,
    nextDiscoveredFoodIds: isNewFoodDiscovery
      ? [...discoveredFoodIds, resultFoodId]
      : discoveredFoodIds,
  };
};

export const applyMiracleCookingResult = ({
  childFoodInstance,
  kind,
  parentFoodInstanceIds,
  saveData,
}: ApplyMiracleCookingResultInput): AppliedMiracleCookingResult => {
  assertUniqueInstanceIds(parentFoodInstanceIds);

  const consumedParents = getConsumedParents(saveData, parentFoodInstanceIds);

  if (saveData.ownedFoods.some((food) => food.instanceId === childFoodInstance.instanceId)) {
    throw new RangeError(`FoodInstanceId already exists: ${childFoodInstance.instanceId}.`);
  }

  const consumedHero = getConsumedMiracleCookingHero(consumedParents);
  const childIsHero = childFoodInstance.isHero === true;
  if (consumedHero && !childIsHero) {
    throw new RangeError("Miracle cooking must not lose the hero FoodInstance.");
  }
  if (!consumedHero && childIsHero) {
    throw new RangeError("Only hero miracle cooking may create a hero FoodInstance.");
  }

  const nextPartyInstanceIds = updatePartyAfterMiracleCooking({
    childFoodInstance,
    consumedParents,
    parentFoodInstanceIds,
    partyInstanceIds: saveData.partyInstanceIds,
  });
  const ownedFoodsWithoutParents = removeParentFoodInstances({
    ownedFoods: saveData.ownedFoods,
    parentFoodInstanceIds,
  });
  const nextOwnedFoods = addMiracleCookingChild({
    ownedFoods: ownedFoodsWithoutParents,
    childFoodInstance,
  });
  const { isNewFoodDiscovery, nextDiscoveredFoodIds } = applyMiracleCookingDiscovery({
    discoveredFoodIds: saveData.discoveredFoodIds,
    resultFoodId: childFoodInstance.foodId,
  });

  return {
    nextPlayerSaveData: {
      ...saveData,
      heroInstanceId: childIsHero ? childFoodInstance.instanceId : saveData.heroInstanceId,
      ownedFoods: nextOwnedFoods,
      partyInstanceIds: nextPartyInstanceIds,
      discoveredFoodIds: [...nextDiscoveredFoodIds],
    },
    consumedParentFoodInstanceIds: [...parentFoodInstanceIds],
    resultFoodId: childFoodInstance.foodId,
    kind,
    isNewFoodDiscovery,
  };
};
