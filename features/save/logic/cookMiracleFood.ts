import type { FoodDefinition } from "@/features/food/types";
import type { MiracleCookingInheritanceResult } from "@/features/cooking/logic/createMiracleCookingInheritanceResult";
import type { FoodId, FoodInstanceId } from "@/features/game/types/ids";
import { experienceTables } from "@/features/food/data/experienceTables";
import { foodCatalog } from "@/features/food/data/foods";
import { growthCurves } from "@/features/food/data/growthCurves";
import { applyMiracleCookingResult } from "@/features/save/logic/applyMiracleCookingResult";
import { createMiracleCookedFoodInstance } from "@/features/save/logic/createMiracleCookedFoodInstance";
import { createMiracleCookingInheritance } from "@/features/save/logic/createMiracleCookingInheritance";
import type { PlayerSaveData } from "@/features/save/types";

export type CookMiracleFoodInput = {
  saveData: PlayerSaveData;
  parentInstanceIds: readonly [FoodInstanceId, FoodInstanceId];
  resultFoodId: FoodId;
  foodDefinitions: readonly Pick<FoodDefinition, "baseStats" | "id" | "levelRewards">[];
  newInstanceId: FoodInstanceId;
  createdAt: string;
  inheritanceResult: MiracleCookingInheritanceResult;
};

const MIN_MIRACLE_COOKING_PARENT_LEVEL = 5;

export const cookMiracleFood = ({
  createdAt,
  foodDefinitions,
  inheritanceResult,
  newInstanceId,
  parentInstanceIds,
  resultFoodId,
  saveData,
}: CookMiracleFoodInput): PlayerSaveData => {
  const [parentAId, parentBId] = parentInstanceIds;
  if (parentAId === parentBId) {
    throw new RangeError("Miracle cooking parents must be different FoodInstances.");
  }

  if (saveData.ownedFoods.some((food) => food.instanceId === newInstanceId)) {
    throw new RangeError(`FoodInstanceId already exists: ${newInstanceId}.`);
  }

  const parentA = saveData.ownedFoods.find((food) => food.instanceId === parentAId);
  const parentB = saveData.ownedFoods.find((food) => food.instanceId === parentBId);
  if (!parentA || !parentB) {
    throw new RangeError("Miracle cooking parents must exist in ownedFoods.");
  }
  if (
    parentA.level < MIN_MIRACLE_COOKING_PARENT_LEVEL ||
    parentB.level < MIN_MIRACLE_COOKING_PARENT_LEVEL
  ) {
    throw new RangeError(`Miracle cooking parents must be level ${MIN_MIRACLE_COOKING_PARENT_LEVEL} or higher.`);
  }

  const resultFoodDefinition = foodDefinitions.find((food) => food.id === resultFoodId);
  if (!resultFoodDefinition) {
    throw new RangeError(`FoodDefinition not found: ${resultFoodId}.`);
  }

  const childFoodInstance = createMiracleCookedFoodInstance({
    createdAt,
    resultDefinition: resultFoodDefinition,
    newInstanceId,
    parentInstances: [parentA, parentB],
    inheritanceResult,
    miracleCookingInheritance: createMiracleCookingInheritance({
      experienceTables,
      foodDefinitions: foodCatalog,
      growthCurves,
      parentInstances: [parentA, parentB],
    }),
    modifierGrant: { grantedModifierId: null },
  });

  return applyMiracleCookingResult({
    childFoodInstance,
    kind: "normal",
    parentFoodInstanceIds: parentInstanceIds,
    saveData,
  }).nextPlayerSaveData;
};
