import { sampleModifierDefinitions } from "@/features/food/data/modifiers";
import type { FoodStats, ModifierDefinition } from "@/features/food/types";
import type { ModifierId } from "@/features/game/types/ids";
import { modifierId } from "@/features/game/types/ids";
import { addFoodStats, zeroFoodStats } from "@/features/food/logic/levelRewards";

const legacyModifierIdMap = new Map<ModifierId, ModifierId>([
  [modifierId("modifier_love_filled"), modifierId("modifier_rich")],
]);

export const normalizeModifierIds = (
  modifierIds: readonly ModifierId[] | undefined,
  modifierDefinitions: readonly Pick<ModifierDefinition, "id">[] = sampleModifierDefinitions,
): ModifierId[] => {
  if (!modifierIds || modifierIds.length === 0) return [];

  const validModifierIds = new Set(modifierDefinitions.map((modifierDefinition) => modifierDefinition.id));
  const normalizedModifierIds: ModifierId[] = [];
  const seen = new Set<ModifierId>();

  for (const sourceModifierId of modifierIds) {
    const mappedModifierId = legacyModifierIdMap.get(sourceModifierId) ?? sourceModifierId;
    if (!validModifierIds.has(mappedModifierId) || seen.has(mappedModifierId)) continue;

    seen.add(mappedModifierId);
    normalizedModifierIds.push(mappedModifierId);
    break;
  }

  return normalizedModifierIds;
};

export const getModifierStatBonuses = (
  modifierIds: readonly ModifierId[] | undefined,
  modifierDefinitions: readonly ModifierDefinition[] = sampleModifierDefinitions,
): FoodStats => {
  const modifierDefinitionsById = new Map(modifierDefinitions.map((modifierDefinition) => [modifierDefinition.id, modifierDefinition]));

  return normalizeModifierIds(modifierIds, modifierDefinitions).reduce<FoodStats>((total, modifierIdValue) => {
    const modifierDefinition = modifierDefinitionsById.get(modifierIdValue);
    if (!modifierDefinition) return total;

    return addFoodStats(total, modifierDefinition.statBonuses);
  }, zeroFoodStats());
};

export const formatFoodInstanceName = ({
  baseName,
  modifierDefinitions = sampleModifierDefinitions,
  modifierIds,
}: {
  baseName: string;
  modifierIds: readonly ModifierId[] | undefined;
  modifierDefinitions?: readonly Pick<ModifierDefinition, "displayName" | "id" | "name" | "placement">[];
}): string => {
  const modifierDefinitionsById = new Map(modifierDefinitions.map((modifierDefinition) => [modifierDefinition.id, modifierDefinition]));
  const normalizedModifierIds = normalizeModifierIds(modifierIds, modifierDefinitions);

  return normalizedModifierIds.reduce((displayName, modifierIdValue) => {
    const modifierDefinition = modifierDefinitionsById.get(modifierIdValue);
    if (!modifierDefinition) return displayName;

    const modifierName = modifierDefinition.displayName || modifierDefinition.name;
    if (modifierDefinition.placement === "suffix") return `${displayName} ${modifierName}`;
    return `${modifierName} ${displayName}`;
  }, baseName);
};

export const createFoodInstanceDisplayName = formatFoodInstanceName;
