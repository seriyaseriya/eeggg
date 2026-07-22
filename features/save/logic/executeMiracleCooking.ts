import type { MiracleCookingCandidate } from "@/features/cooking/logic/createMiracleCookingCandidates";
import { createMiracleCookingCandidates } from "@/features/cooking/logic/createMiracleCookingCandidates";
import { createMiracleCookingInheritanceResult } from "@/features/cooking/logic/createMiracleCookingInheritanceResult";
import type {
  GoldenCookingRule,
  NormalCookingRule,
  SpecialCookingRule,
} from "@/features/cooking/types";
import type { FoodId, FoodInstance, FoodInstanceId, FoodMasterSkeleton, FoodStats, ModifierDefinition } from "@/features/food/types";
import type { MoveId } from "@/features/game/types/ids";
import {
  addMiracleCookingChild,
  applyMiracleCookingDiscovery,
  removeParentFoodInstances,
  updatePartyAfterMiracleCooking,
} from "@/features/save/logic/applyMiracleCookingResult";
import { createMiracleCookedFoodInstance } from "@/features/save/logic/createMiracleCookedFoodInstance";
import { createMiracleCookingInheritance } from "@/features/save/logic/createMiracleCookingInheritance";
import {
  createMiracleCookingModifierGrant,
  type MiracleCookingModifierGrant,
  type MiracleCookingModifierGrantRolls,
} from "@/features/save/logic/createMiracleCookingModifierGrant";
import type { PlayerSaveData } from "@/features/save/types";

export type ExecuteMiracleCookingInput = {
  saveData: PlayerSaveData;
  parentFoodInstanceIds: readonly FoodInstanceId[];
  candidate: MiracleCookingCandidate;
  foodDefinitions: readonly FoodMasterSkeleton[];
  normalCookingRules: readonly NormalCookingRule[];
  specialCookingRules: readonly SpecialCookingRule[];
  goldenCookingRules: readonly GoldenCookingRule[];
  moveDefinitions: readonly { id: MoveId }[];
  modifierDefinitions: readonly ModifierDefinition[];
  modifierGrantRolls: MiracleCookingModifierGrantRolls;
  newInstanceId: FoodInstanceId;
  createdAt: string;
};

export type MiracleCookingExecutionResult = {
  nextPlayerSaveData: PlayerSaveData;
  miracleCookingResult: MiracleCookingResult;
  consumedParentFoodInstanceIds: readonly FoodInstanceId[];
  resultFoodId: FoodId;
  kind: MiracleCookingCandidate["kind"];
  isNewFoodDiscovery: boolean;
  childFoodInstance: FoodInstance;
  modifierGrant: MiracleCookingModifierGrant;
};

export type MiracleCookingResult = {
  kind: MiracleCookingCandidate["kind"];
  consumedParentFoodInstanceIds: readonly FoodInstanceId[];
  createdChildFoodInstanceId: FoodInstanceId;
  createdFoodId: FoodId;
  heroInheritance: {
    inherited: boolean;
    fromFoodInstanceId: FoodInstanceId | null;
    toFoodInstanceId: FoodInstanceId | null;
  };
  discovery: {
    isNewFoodDiscovery: boolean;
    foodId: FoodId;
  };
  inheritance: {
    inheritedStatBonuses: FoodStats;
    inheritedMoveIds: readonly MoveId[];
  };
  modifierGrant: MiracleCookingModifierGrant;
};

export type MiracleCookingExecutionInvalidReason =
  | "candidate-no-longer-available"
  | "food-definition-not-found"
  | "invalid-parent-selection"
  | "invalid-hero-inheritance";

const MIN_MIRACLE_COOKING_PARENT_LEVEL = 5;

export const getSelectedMiracleCookingParents = (
  saveData: PlayerSaveData,
  parentFoodInstanceIds: readonly FoodInstanceId[],
): FoodInstance[] => {
  if (new Set(parentFoodInstanceIds).size !== parentFoodInstanceIds.length) {
    throw new RangeError("Miracle cooking parent FoodInstanceIds must be unique.");
  }

  const parents = parentFoodInstanceIds.map((instanceId) => {
    const parent = saveData.ownedFoods.find((food) => food.instanceId === instanceId);
    if (!parent) {
      throw new RangeError(`Miracle cooking parent not found: ${instanceId}.`);
    }
    return parent;
  });

  if (parents.some((parent) => parent.level < MIN_MIRACLE_COOKING_PARENT_LEVEL)) {
    throw new RangeError(`Miracle cooking parents must be level ${MIN_MIRACLE_COOKING_PARENT_LEVEL} or higher.`);
  }

  return parents;
};

const isSameCandidate = (
  left: MiracleCookingCandidate,
  right: MiracleCookingCandidate,
) =>
  left.kind === right.kind &&
  left.resultFoodId === right.resultFoodId &&
  left.recipeId === right.recipeId;

export const assertMiracleCookingCandidateIsAvailable = ({
  candidate,
  foodDefinitions,
  goldenCookingRules,
  normalCookingRules,
  parentInstances,
  specialCookingRules,
}: {
  candidate: MiracleCookingCandidate;
  parentInstances: readonly FoodInstance[];
  foodDefinitions: readonly FoodMasterSkeleton[];
  normalCookingRules: readonly NormalCookingRule[];
  specialCookingRules: readonly SpecialCookingRule[];
  goldenCookingRules: readonly GoldenCookingRule[];
}) => {
  const availableCandidates = createMiracleCookingCandidates({
    parentInstances,
    foodDefinitions,
    normalCookingRules,
    specialCookingRules,
    goldenCookingRules,
  });

  if (!availableCandidates.some((availableCandidate) => isSameCandidate(availableCandidate, candidate))) {
    throw new RangeError("Selected miracle cooking candidate is no longer available.");
  }
};

export const getMiracleCookingResultDefinition = ({
  candidate,
  foodDefinitions,
}: {
  candidate: MiracleCookingCandidate;
  foodDefinitions: readonly FoodMasterSkeleton[];
}): FoodMasterSkeleton => {
  const resultDefinition = foodDefinitions.find(
    (foodDefinition) => foodDefinition.id === candidate.resultFoodId,
  );
  if (!resultDefinition) {
    throw new RangeError(`FoodDefinition not found: ${candidate.resultFoodId}.`);
  }

  return resultDefinition;
};

export const assertNewMiracleCookingFoodInstanceId = ({
  newInstanceId,
  saveData,
}: {
  saveData: PlayerSaveData;
  newInstanceId: FoodInstanceId;
}) => {
  if (saveData.ownedFoods.some((food) => food.instanceId === newInstanceId)) {
    throw new RangeError(`FoodInstanceId already exists: ${newInstanceId}.`);
  }
};

export type MiracleCookingChildCreationResult = {
  childFoodInstance: FoodInstance;
  miracleCookingInheritance: ReturnType<typeof createMiracleCookingInheritance>;
};

export const createMiracleCookingChild = ({
  createdAt,
  moveDefinitions,
  modifierGrant,
  newInstanceId,
  parentInstances,
  resultDefinition,
}: {
  resultDefinition: FoodMasterSkeleton;
  parentInstances: readonly FoodInstance[];
  moveDefinitions: readonly { id: MoveId }[];
  modifierGrant: MiracleCookingModifierGrant;
  newInstanceId: FoodInstanceId;
  createdAt: string;
}): MiracleCookingChildCreationResult => {
  const inheritanceResult = createMiracleCookingInheritanceResult({
    childDefinition: resultDefinition,
    moveDefinitions,
    parentInstances,
  });
  const miracleCookingInheritance = createMiracleCookingInheritance({
    parentInstances,
  });

  return {
    childFoodInstance: createMiracleCookedFoodInstance({
      createdAt,
      inheritanceResult,
      miracleCookingInheritance,
      modifierGrant,
      newInstanceId,
      parentInstances,
      resultDefinition,
    }),
    miracleCookingInheritance,
  };
};

export const createMiracleCookingResult = ({
  childFoodInstance,
  consumedParentFoodInstanceIds,
  consumedParentFoodInstances,
  isNewFoodDiscovery,
  miracleCookingInheritance,
  kind,
  modifierGrant,
}: {
  consumedParentFoodInstanceIds: readonly FoodInstanceId[];
  consumedParentFoodInstances: readonly FoodInstance[];
  childFoodInstance: FoodInstance;
  miracleCookingInheritance: ReturnType<typeof createMiracleCookingInheritance>;
  kind: MiracleCookingCandidate["kind"];
  isNewFoodDiscovery: boolean;
  modifierGrant: MiracleCookingModifierGrant;
}): MiracleCookingResult => {
  const consumedHero = consumedParentFoodInstances.find((parent) => parent.isHero === true);

  return {
    kind,
    consumedParentFoodInstanceIds: [...consumedParentFoodInstanceIds],
    createdChildFoodInstanceId: childFoodInstance.instanceId,
    createdFoodId: childFoodInstance.foodId,
    heroInheritance: {
      inherited: childFoodInstance.isHero === true,
      fromFoodInstanceId: consumedHero?.instanceId ?? null,
      toFoodInstanceId: childFoodInstance.isHero === true ? childFoodInstance.instanceId : null,
    },
    discovery: {
      isNewFoodDiscovery,
      foodId: childFoodInstance.foodId,
    },
    inheritance: {
      inheritedStatBonuses: { ...miracleCookingInheritance.stats.inheritedBonuses },
      inheritedMoveIds: [...miracleCookingInheritance.skills.inheritedSkillIds],
    },
    modifierGrant,
  };
};

export const validateMiracleCookingExecution = ({
  candidate,
  foodDefinitions,
  goldenCookingRules,
  normalCookingRules,
  parentFoodInstanceIds,
  saveData,
  specialCookingRules,
}: Omit<
  ExecuteMiracleCookingInput,
  "createdAt" | "modifierDefinitions" | "modifierGrantRolls" | "moveDefinitions" | "newInstanceId"
>): void => {
  const parentInstances = getSelectedMiracleCookingParents(saveData, parentFoodInstanceIds);
  assertMiracleCookingCandidateIsAvailable({
    candidate,
    parentInstances,
    foodDefinitions,
    normalCookingRules,
    specialCookingRules,
    goldenCookingRules,
  });
  const resultDefinition = getMiracleCookingResultDefinition({
    candidate,
    foodDefinitions,
  });
  void resultDefinition;

  createMiracleCookingInheritance({ parentInstances });
};

export const executeMiracleCooking = (input: ExecuteMiracleCookingInput): MiracleCookingExecutionResult => {
  validateMiracleCookingExecution(input);
  assertNewMiracleCookingFoodInstanceId(input);

  const parentInstances = getSelectedMiracleCookingParents(input.saveData, input.parentFoodInstanceIds);
  const resultDefinition = getMiracleCookingResultDefinition({
    candidate: input.candidate,
    foodDefinitions: input.foodDefinitions,
  });
  const modifierGrant = createMiracleCookingModifierGrant({
    modifierDefinitions: input.modifierDefinitions,
    ...input.modifierGrantRolls,
  });
  const { childFoodInstance, miracleCookingInheritance } = createMiracleCookingChild({
    createdAt: input.createdAt,
    moveDefinitions: input.moveDefinitions,
    modifierGrant,
    newInstanceId: input.newInstanceId,
    parentInstances,
    resultDefinition,
  });
  const ownedFoodsWithoutParents = removeParentFoodInstances({
    ownedFoods: input.saveData.ownedFoods,
    parentFoodInstanceIds: input.parentFoodInstanceIds,
  });
  const nextOwnedFoods = addMiracleCookingChild({
    ownedFoods: ownedFoodsWithoutParents,
    childFoodInstance,
  });
  const nextPartyInstanceIds = updatePartyAfterMiracleCooking({
    childFoodInstance,
    consumedParents: parentInstances,
    parentFoodInstanceIds: input.parentFoodInstanceIds,
    partyInstanceIds: input.saveData.partyInstanceIds,
  });
  const { isNewFoodDiscovery, nextDiscoveredFoodIds } = applyMiracleCookingDiscovery({
    discoveredFoodIds: input.saveData.discoveredFoodIds,
    resultFoodId: childFoodInstance.foodId,
  });
  const miracleCookingResult = createMiracleCookingResult({
    childFoodInstance,
    consumedParentFoodInstanceIds: input.parentFoodInstanceIds,
    consumedParentFoodInstances: parentInstances,
    isNewFoodDiscovery,
    miracleCookingInheritance,
    kind: input.candidate.kind,
    modifierGrant,
  });

  return {
    nextPlayerSaveData: {
      ...input.saveData,
      heroInstanceId: childFoodInstance.isHero === true ? childFoodInstance.instanceId : input.saveData.heroInstanceId,
      ownedFoods: [...nextOwnedFoods],
      partyInstanceIds: [...nextPartyInstanceIds],
      discoveredFoodIds: [...nextDiscoveredFoodIds],
    },
    miracleCookingResult,
    childFoodInstance,
    consumedParentFoodInstanceIds: input.parentFoodInstanceIds,
    isNewFoodDiscovery,
    kind: input.candidate.kind,
    modifierGrant,
    resultFoodId: childFoodInstance.foodId,
  };
};
