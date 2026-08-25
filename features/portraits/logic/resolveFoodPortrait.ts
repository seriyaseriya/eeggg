import type { DialogueCharacterId } from "@/features/dialogue/logic/dialogueTypes";
import type { FoodId } from "@/features/food/types";
import {
  DIALOGUE_CHARACTER_FOOD_IDS,
  FOOD_PORTRAIT_DEFINITIONS,
  createFoodPortraitSrcFromFoodId,
  type DialoguePortraitDefinition,
  type FoodPortraitDefinition,
} from "@/features/portraits/data/foodPortraitDefinitions";

export const resolveFoodPortrait = (
  targetFoodId: FoodId,
  fallbackDisplayName = "料理",
): FoodPortraitDefinition =>
  FOOD_PORTRAIT_DEFINITIONS.find((definition) => definition.foodId === targetFoodId) ?? {
    foodId: targetFoodId,
    displayName: fallbackDisplayName,
    portraitSrc: createFoodPortraitSrcFromFoodId(targetFoodId),
  };

export const getFoodPortraitImagePath = (targetFoodId: FoodId, fallbackDisplayName?: string) =>
  resolveFoodPortrait(targetFoodId, fallbackDisplayName).portraitSrc;

export const DIALOGUE_PORTRAIT_DEFINITIONS = Object.entries(DIALOGUE_CHARACTER_FOOD_IDS).map(
  ([characterId, mappedFoodId]) => ({
    ...resolveFoodPortrait(mappedFoodId),
    characterId: characterId as DialogueCharacterId,
  }),
) as readonly DialoguePortraitDefinition[];

export const resolveDialoguePortrait = (characterId: DialogueCharacterId): DialoguePortraitDefinition => {
  const mappedFoodId = DIALOGUE_CHARACTER_FOOD_IDS[characterId];
  return {
    ...resolveFoodPortrait(mappedFoodId),
    characterId,
  };
};
