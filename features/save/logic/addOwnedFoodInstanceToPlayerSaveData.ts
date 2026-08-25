import type { FoodId, FoodInstance } from "@/features/food/types";
import type { PlayerSaveData } from "@/features/save/types";

export type AddOwnedFoodInstanceResult = {
  nextOwnedFoods: readonly FoodInstance[];
  nextDiscoveredFoodIds: readonly FoodId[];
  isNewFoodDiscovery: boolean;
};

export const appendDiscoveredFoodIdFromOwnedFood = (
  discoveredFoodIds: readonly FoodId[],
  foodInstance: Pick<FoodInstance, "foodId">,
): FoodId[] =>
  discoveredFoodIds.includes(foodInstance.foodId)
    ? [...discoveredFoodIds]
    : [...discoveredFoodIds, foodInstance.foodId];

export const addOwnedFoodInstance = ({
  discoveredFoodIds,
  foodInstance,
  ownedFoods,
}: {
  ownedFoods: readonly FoodInstance[];
  discoveredFoodIds: readonly FoodId[];
  foodInstance: FoodInstance;
}): AddOwnedFoodInstanceResult => {
  if (ownedFoods.some((ownedFood) => ownedFood.instanceId === foodInstance.instanceId)) {
    throw new RangeError(`FoodInstanceId already exists: ${foodInstance.instanceId}.`);
  }

  const isNewFoodDiscovery = !discoveredFoodIds.includes(foodInstance.foodId);

  return {
    nextOwnedFoods: [...ownedFoods, foodInstance],
    nextDiscoveredFoodIds: appendDiscoveredFoodIdFromOwnedFood(discoveredFoodIds, foodInstance),
    isNewFoodDiscovery,
  };
};

export const addOwnedFoodInstanceToPlayerSaveData = ({
  foodInstance,
  saveData,
}: {
  saveData: PlayerSaveData;
  foodInstance: FoodInstance;
}): PlayerSaveData => {
  const addition = addOwnedFoodInstance({
    ownedFoods: saveData.ownedFoods,
    discoveredFoodIds: saveData.discoveredFoodIds,
    foodInstance,
  });

  return {
    ...saveData,
    ownedFoods: [...addition.nextOwnedFoods],
    discoveredFoodIds: [...addition.nextDiscoveredFoodIds],
  };
};
