import type { FoodInstance, ModifierDefinition } from "@/features/food/types";
import type { ModifierId } from "@/features/game/types/ids";

export type MiracleCookingModifierGrant = {
  grantedModifierId: ModifierId | null;
};

export type MiracleCookingModifierGrantRolls = {
  grantRoll: number;
  rarityRoll: number;
  normalModifierRoll: number;
};

const FORMAL_MODIFIER_GRANT_THRESHOLD = 0.8;

const assertRoll = (roll: number, label: string) => {
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) {
    throw new RangeError(`${label} must be a number from 0 inclusive to 1 exclusive.`);
  }
};

export const getNormalMiracleCookingModifierDefinitions = (
  modifierDefinitions: readonly ModifierDefinition[],
): readonly ModifierDefinition[] =>
  modifierDefinitions.filter((modifierDefinition) => modifierDefinition.rarity !== "legendary");

const selectWeightedModifier = ({
  modifierDefinitions,
  normalModifierRoll,
}: {
  modifierDefinitions: readonly ModifierDefinition[];
  normalModifierRoll: number;
}): ModifierDefinition => {
  if (modifierDefinitions.length === 0) {
    throw new RangeError("Miracle cooking modifier master must contain modifier candidates.");
  }

  const totalWeight = modifierDefinitions.reduce((total, modifierDefinition) => {
    if (!Number.isFinite(modifierDefinition.selectionWeight) || modifierDefinition.selectionWeight <= 0) {
      throw new RangeError(`Modifier selectionWeight must be positive: ${modifierDefinition.id}.`);
    }
    return total + modifierDefinition.selectionWeight;
  }, 0);

  const threshold = normalModifierRoll * totalWeight;
  let accumulatedWeight = 0;
  for (const modifierDefinition of modifierDefinitions) {
    accumulatedWeight += modifierDefinition.selectionWeight;
    if (threshold < accumulatedWeight) return modifierDefinition;
  }

  return modifierDefinitions[modifierDefinitions.length - 1];
};

export const createMiracleCookingModifierGrant = ({
  grantRoll,
  modifierDefinitions,
  normalModifierRoll,
  rarityRoll,
}: MiracleCookingModifierGrantRolls & {
  modifierDefinitions: readonly ModifierDefinition[];
}): MiracleCookingModifierGrant => {
  assertRoll(grantRoll, "grantRoll");
  assertRoll(rarityRoll, "rarityRoll");
  assertRoll(normalModifierRoll, "normalModifierRoll");

  if (grantRoll < FORMAL_MODIFIER_GRANT_THRESHOLD) {
    return { grantedModifierId: null };
  }

  return {
    grantedModifierId: selectWeightedModifier({
      modifierDefinitions,
      normalModifierRoll,
    }).id,
  };
};

export const applyMiracleCookingModifierGrant = ({
  childFoodInstance,
  modifierGrant,
}: {
  childFoodInstance: FoodInstance;
  modifierGrant: MiracleCookingModifierGrant;
}): FoodInstance => ({
  ...childFoodInstance,
  modifierIds: modifierGrant.grantedModifierId ? [modifierGrant.grantedModifierId] : [],
});
