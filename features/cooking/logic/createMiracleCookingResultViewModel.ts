import type { MoveDefinition } from "@/features/battle/types";
import type { FoodDefinition, FoodInstance, FoodStats, ModifierDefinition } from "@/features/food/types";
import type { FoodId, FoodInstanceId, ModifierId, MoveId } from "@/features/game/types/ids";
import type { MiracleCookingResult } from "@/features/save/logic/executeMiracleCooking";

export type MiracleCookingResultViewModel = {
  childFoodInstanceId: FoodInstanceId;
  childFoodId: FoodId;
  childName: string;
  spritePath: string;
  isHeroInherited: boolean;
  inheritedStatBonuses: FoodStats;
  inheritedMoveNames: readonly string[];
  grantedModifierName: string | null;
  isNewDiscovery: boolean;
};

export type CreateMiracleCookingResultViewModelInput = {
  miracleCookingResult: MiracleCookingResult;
  childFoodInstance: FoodInstance;
  foodDefinitions: readonly Pick<FoodDefinition, "id" | "name" | "spritePath">[];
  moveDefinitions: readonly Pick<MoveDefinition, "id" | "name">[];
  modifierDefinitions: readonly Pick<ModifierDefinition, "id" | "name">[];
};

const getFoodDefinition = (
  foodDefinitions: readonly Pick<FoodDefinition, "id" | "name" | "spritePath">[],
  foodId: FoodId,
) => {
  const foodDefinition = foodDefinitions.find((definition) => definition.id === foodId);
  if (!foodDefinition) throw new RangeError(`FoodDefinition not found: ${foodId}.`);
  return foodDefinition;
};

const getMoveName = (
  moveDefinitions: readonly Pick<MoveDefinition, "id" | "name">[],
  moveId: MoveId,
) => {
  const moveDefinition = moveDefinitions.find((definition) => definition.id === moveId);
  if (!moveDefinition) throw new RangeError(`MoveDefinition not found: ${moveId}.`);
  return moveDefinition.name;
};

const getModifierName = (
  modifierDefinitions: readonly Pick<ModifierDefinition, "id" | "name">[],
  modifierId: ModifierId,
) => {
  const modifierDefinition = modifierDefinitions.find((definition) => definition.id === modifierId);
  if (!modifierDefinition) throw new RangeError(`ModifierDefinition not found: ${modifierId}.`);
  return modifierDefinition.name;
};

export const createMiracleCookingResultViewModel = ({
  childFoodInstance,
  foodDefinitions,
  miracleCookingResult,
  modifierDefinitions,
  moveDefinitions,
}: CreateMiracleCookingResultViewModelInput): MiracleCookingResultViewModel => {
  if (childFoodInstance.instanceId !== miracleCookingResult.createdChildFoodInstanceId) {
    throw new RangeError("Miracle cooking result child FoodInstanceId does not match childFoodInstance.");
  }
  if (childFoodInstance.foodId !== miracleCookingResult.createdFoodId) {
    throw new RangeError("Miracle cooking result FoodId does not match childFoodInstance.");
  }

  const childFoodDefinition = getFoodDefinition(foodDefinitions, miracleCookingResult.createdFoodId);
  const grantedModifierId = miracleCookingResult.modifierGrant.grantedModifierId;

  return {
    childFoodInstanceId: miracleCookingResult.createdChildFoodInstanceId,
    childFoodId: miracleCookingResult.createdFoodId,
    childName: childFoodDefinition.name,
    spritePath: childFoodDefinition.spritePath,
    isHeroInherited: miracleCookingResult.heroInheritance.inherited,
    inheritedStatBonuses: { ...miracleCookingResult.inheritance.inheritedStatBonuses },
    inheritedMoveNames: miracleCookingResult.inheritance.inheritedMoveIds.map((moveId) =>
      getMoveName(moveDefinitions, moveId),
    ),
    grantedModifierName: grantedModifierId ? getModifierName(modifierDefinitions, grantedModifierId) : null,
    isNewDiscovery: miracleCookingResult.discovery.isNewFoodDiscovery,
  };
};
