import { foodSystemBonusBySystem } from "@/features/food/data/foodSystemBonuses";
import { miracleGenerationBonusDefinitions } from "@/features/food/data/miracleGenerationBonuses";
import type {
  FoodDefinition,
  FoodInstance,
  FoodStats,
  FoodSystem,
  FoodSystemBonusDefinition,
  MiracleGenerationBonusDefinition,
} from "@/features/food/types";
import { addFoodStats, zeroFoodStats } from "@/features/food/logic/levelRewards";

export const getFoodSystemStatBonus = (
  foodSystem: FoodSystem,
  bonusDefinitions: ReadonlyMap<FoodSystem, FoodSystemBonusDefinition> = foodSystemBonusBySystem,
): FoodStats => {
  const definition = bonusDefinitions.get(foodSystem);
  if (!definition) throw new RangeError(`FoodSystemBonusDefinition not found: ${foodSystem}.`);

  return { ...definition.statBonuses };
};

export const calculateParentFoodSystemStatBonuses = ({
  foodDefinitions,
  parentInstances,
  bonusDefinitions = foodSystemBonusBySystem,
}: {
  foodDefinitions: readonly Pick<FoodDefinition, "id" | "system">[];
  parentInstances: readonly Pick<FoodInstance, "foodId">[];
  bonusDefinitions?: ReadonlyMap<FoodSystem, FoodSystemBonusDefinition>;
}): FoodStats => {
  const foodDefinitionsById = new Map(foodDefinitions.map((foodDefinition) => [foodDefinition.id, foodDefinition]));

  return parentInstances.reduce<FoodStats>((total, parentInstance) => {
    const foodDefinition = foodDefinitionsById.get(parentInstance.foodId);
    if (!foodDefinition) throw new RangeError(`FoodDefinition not found: ${parentInstance.foodId}.`);

    return addFoodStats(total, getFoodSystemStatBonus(foodDefinition.system, bonusDefinitions));
  }, zeroFoodStats());
};

export const getMiracleGenerationStatBonus = (
  miracleCookingCount: number,
  bonusDefinitions: readonly MiracleGenerationBonusDefinition[] = miracleGenerationBonusDefinitions,
): FoodStats => {
  const safeMiracleCookingCount =
    Number.isFinite(miracleCookingCount) && miracleCookingCount > 0
      ? Math.floor(miracleCookingCount)
      : 0;
  const sortedDefinitions = [...bonusDefinitions].sort(
    (left, right) => left.minimumMiracleCookingCount - right.minimumMiracleCookingCount,
  );
  let resolved = sortedDefinitions[0];

  for (const definition of sortedDefinitions) {
    if (definition.minimumMiracleCookingCount > safeMiracleCookingCount) break;
    resolved = definition;
  }

  return resolved ? { ...resolved.statBonuses } : zeroFoodStats();
};
