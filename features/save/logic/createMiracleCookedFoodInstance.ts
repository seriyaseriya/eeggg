import type { MiracleCookingInheritanceResult } from "@/features/cooking/logic/createMiracleCookingInheritanceResult";
import type { FoodDefinition, FoodInstance } from "@/features/food/types";
import type { FoodInstanceId } from "@/features/game/types/ids";
import {
  applyMiracleCookingInheritance,
  type MiracleCookingInheritance,
} from "@/features/save/logic/createMiracleCookingInheritance";
import {
  applyMiracleCookingModifierGrant,
  type MiracleCookingModifierGrant,
} from "@/features/save/logic/createMiracleCookingModifierGrant";
import { createLevelOneFoodInstance } from "@/features/save/logic/createLevelOneFoodInstance";

export type CreateMiracleCookedFoodInstanceInput = {
  resultDefinition: Pick<FoodDefinition, "baseStats" | "id" | "levelRewards">;
  parentInstances: readonly FoodInstance[];
  newInstanceId: FoodInstanceId;
  createdAt: string;
  inheritanceResult: MiracleCookingInheritanceResult;
  miracleCookingInheritance: MiracleCookingInheritance;
  modifierGrant: MiracleCookingModifierGrant;
};

export const createMiracleCookedFoodInstance = ({
  createdAt,
  inheritanceResult,
  miracleCookingInheritance,
  modifierGrant,
  newInstanceId,
  parentInstances,
  resultDefinition,
}: CreateMiracleCookedFoodInstanceInput): FoodInstance => {
  const childFoodInstance = createLevelOneFoodInstance({
    createdAt,
    foodDefinition: resultDefinition,
    instanceId: newInstanceId,
    miracleCookingCount: inheritanceResult.miracleCookingCount,
    parentInstanceIds: parentInstances.map((parent) => parent.instanceId),
  });

  const inheritedChildFoodInstance = applyMiracleCookingInheritance({
    childFoodInstance,
    inheritance: miracleCookingInheritance,
  });

  return applyMiracleCookingModifierGrant({
    childFoodInstance: inheritedChildFoodInstance,
    modifierGrant,
  });
};
