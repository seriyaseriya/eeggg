export {
  DIALOGUE_CHARACTER_FOOD_IDS,
  FOOD_PORTRAIT_DEFINITIONS,
  FOOD_PORTRAIT_FALLBACK_SRC,
  FOOD_PORTRAIT_IMAGE_BASE_PATH,
  HERO_FOOD_PORTRAIT_SRC,
  createFoodPortraitSrcFromFoodId,
  type DialoguePortraitDefinition,
  type FoodPortraitDefinition,
} from "@/features/portraits/data/foodPortraitDefinitions";
export {
  DIALOGUE_PORTRAIT_DEFINITIONS,
  getFoodPortraitImagePath,
  resolveDialoguePortrait,
  resolveFoodPortrait,
} from "@/features/portraits/logic/resolveFoodPortrait";
