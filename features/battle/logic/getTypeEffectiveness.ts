import type { MoveAttribute } from "@/features/battle/types";

export type TypeEffectiveness = 0.5 | 1 | 2;

const VALID_ATTRIBUTES = new Set<MoveAttribute>(["heat", "cold", "grass", "none"]);

const assertMoveAttribute = (attribute: MoveAttribute, label: string) => {
  if (!VALID_ATTRIBUTES.has(attribute)) {
    throw new RangeError(`${label} must be heat, cold, grass, or none.`);
  }
};

export const getTypeEffectiveness = (
  attackType: MoveAttribute,
  defenderType: MoveAttribute,
): TypeEffectiveness => {
  assertMoveAttribute(attackType, "attackType");
  assertMoveAttribute(defenderType, "defenderType");

  if (attackType === "none" || defenderType === "none") return 1;
  if (attackType === defenderType) return 1;

  if (
    (attackType === "heat" && defenderType === "grass") ||
    (attackType === "grass" && defenderType === "cold") ||
    (attackType === "cold" && defenderType === "heat")
  ) {
    return 2;
  }

  return 0.5;
};
