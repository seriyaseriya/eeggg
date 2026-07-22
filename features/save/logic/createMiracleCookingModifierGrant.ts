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

const MODIFIER_GRANT_THRESHOLD = 0.7;
const LEGENDARY_MODIFIER_THRESHOLD = 0.99;
const LEGENDARY_MODIFIER_RARITY = "legendary";

const assertRoll = (roll: number, label: string) => {
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) {
    throw new RangeError(`${label} must be a number from 0 inclusive to 1 exclusive.`);
  }
};

export const getNormalMiracleCookingModifierDefinitions = (
  modifierDefinitions: readonly ModifierDefinition[],
): readonly ModifierDefinition[] =>
  modifierDefinitions.filter((modifierDefinition) => modifierDefinition.rarity !== LEGENDARY_MODIFIER_RARITY);

const getLegendaryMiracleCookingModifierDefinition = (
  modifierDefinitions: readonly ModifierDefinition[],
): ModifierDefinition => {
  const legendaryDefinitions = modifierDefinitions.filter(
    (modifierDefinition) => modifierDefinition.rarity === LEGENDARY_MODIFIER_RARITY,
  );
  if (legendaryDefinitions.length !== 1) {
    throw new RangeError("Miracle cooking modifier master must contain exactly one legendary modifier.");
  }
  return legendaryDefinitions[0];
};

const selectWeightedNormalModifier = ({
  modifierDefinitions,
  normalModifierRoll,
}: {
  modifierDefinitions: readonly ModifierDefinition[];
  normalModifierRoll: number;
}): ModifierDefinition => {
  const normalModifierDefinitions = getNormalMiracleCookingModifierDefinitions(modifierDefinitions);
  if (normalModifierDefinitions.length === 0) {
    throw new RangeError("Miracle cooking modifier master must contain normal modifier candidates.");
  }

  const totalWeight = normalModifierDefinitions.reduce((total, modifierDefinition) => {
    if (!Number.isFinite(modifierDefinition.selectionWeight) || modifierDefinition.selectionWeight <= 0) {
      throw new RangeError(`Modifier selectionWeight must be positive: ${modifierDefinition.id}.`);
    }
    return total + modifierDefinition.selectionWeight;
  }, 0);

  const threshold = normalModifierRoll * totalWeight;
  let accumulatedWeight = 0;
  for (const modifierDefinition of normalModifierDefinitions) {
    accumulatedWeight += modifierDefinition.selectionWeight;
    if (threshold < accumulatedWeight) return modifierDefinition;
  }

  return normalModifierDefinitions[normalModifierDefinitions.length - 1];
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

  if (grantRoll < MODIFIER_GRANT_THRESHOLD) {
    return { grantedModifierId: null };
  }

  if (rarityRoll >= LEGENDARY_MODIFIER_THRESHOLD) {
    return {
      grantedModifierId: getLegendaryMiracleCookingModifierDefinition(modifierDefinitions).id,
    };
  }

  return {
    grantedModifierId: selectWeightedNormalModifier({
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
