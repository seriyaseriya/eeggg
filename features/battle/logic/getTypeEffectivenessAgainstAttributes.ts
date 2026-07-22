import type { MoveAttribute } from "@/features/battle/types";
import type { FoodAttribute } from "@/features/food/types";
import { getTypeEffectiveness, type TypeEffectiveness } from "@/features/battle/logic/getTypeEffectiveness";

const VALID_FOOD_ATTRIBUTES = new Set<FoodAttribute>(["heat", "cold", "grass"]);

const assertFoodAttribute = (attribute: FoodAttribute, label: string) => {
  if (!VALID_FOOD_ATTRIBUTES.has(attribute)) {
    throw new RangeError(`${label} must be heat, cold, or grass.`);
  }
};

export const getTypeEffectivenessAgainstAttributes = (
  attackAttribute: MoveAttribute,
  defenderAttributes: readonly FoodAttribute[],
): TypeEffectiveness => {
  if (!Array.isArray(defenderAttributes)) {
    throw new RangeError("defenderAttributes must be an array.");
  }

  for (const [index, attribute] of defenderAttributes.entries()) {
    assertFoodAttribute(attribute, `defenderAttributes[${index}]`);
  }

  if (defenderAttributes.length === 0) return 1;

  if (defenderAttributes.length > 1) {
    throw new RangeError("Multiple defender attributes require a formal effectiveness rule before damage calculation.");
  }

  return getTypeEffectiveness(attackAttribute, defenderAttributes[0]);
};
