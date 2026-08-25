import type { FoodDefinition, FoodInstance, FoodMasterSkeleton, ModifierDefinition } from "@/features/food/types";
import { formatFoodInstanceName } from "@/features/food/logic/modifier";

export const MAX_FOOD_NICKNAME_LENGTH = 16;

export const normalizeFoodNickname = (nickname: string): string | undefined => {
  const normalized = nickname.trim().replace(/\s+/g, " ");
  if (normalized.length === 0) return undefined;
  return normalized.slice(0, MAX_FOOD_NICKNAME_LENGTH);
};

export const resolveOwnedFoodDisplayName = ({
  foodDefinition,
  foodInstance,
  modifierDefinitions = [],
}: {
  foodDefinition: Pick<FoodDefinition | FoodMasterSkeleton, "name">;
  foodInstance: Pick<FoodInstance, "heroName" | "isHero" | "modifierIds"> & { nickname?: string };
  modifierDefinitions?: readonly Pick<ModifierDefinition, "displayName" | "id" | "name" | "placement">[];
}): string => {
  const baseName =
    normalizeFoodNickname(foodInstance.nickname ?? "") ??
    (foodInstance.isHero === true && typeof foodInstance.heroName === "string"
      ? foodInstance.heroName
      : foodDefinition.name);
  return formatFoodInstanceName({
    baseName,
    modifierDefinitions,
    modifierIds: foodInstance.modifierIds,
  });
};
