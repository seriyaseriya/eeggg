import type { DialogueCharacterId } from "@/features/dialogue/logic/dialogueTypes";
import type { FoodId } from "@/features/food/types";
import { foodId } from "@/features/game/types/ids";

export type FoodPortraitDefinition = {
  foodId: FoodId;
  displayName: string;
  portraitSrc: string;
  sidePreference?: "left" | "right";
};

export type DialoguePortraitDefinition = FoodPortraitDefinition & {
  characterId: DialogueCharacterId;
};

export const FOOD_PORTRAIT_IMAGE_BASE_PATH = "/images/characters/foods";
export const HERO_FOOD_PORTRAIT_SRC = `${FOOD_PORTRAIT_IMAGE_BASE_PATH}/tamagou.png`;
export const FOOD_PORTRAIT_FALLBACK_SRC = HERO_FOOD_PORTRAIT_SRC;

export const createFoodPortraitSrcFromFoodId = (targetFoodId: FoodId) => {
  const fileNameByFoodId: Partial<Record<FoodId, string>> = {
    [foodId("food_croque_madame")]: "clock-madam",
    [foodId("food_simmered_flounder")]: "simmered-flounder",
    [foodId("food_conveyor_belt_sushi")]: "conveyor_sushi",
    [foodId("food_egg_sushi")]: "egg_sushi",
    [foodId("food_premium_sushi")]: "premium_sushi",
    [foodId("food_salmon_roe_sushi")]: "salmon_roe_sushi",
    [foodId("food_tkg")]: "tkg",
    [foodId("food_matsutake_soup")]: "matsutake_clear_soup",
    [foodId("food_curry")]: "curry",
    [foodId("food_bread")]: "bread",
    [foodId("food_egg_sandwich")]: "egg_sandwich",
    [foodId("food_toast")]: "toast",
    [foodId("food_fried_chicken")]: "fried-chicken",
    [foodId("food_white_rice")]: "white-rice",
    [foodId("food_fried_egg")]: "fried-egg",
  };
  const fileName = fileNameByFoodId[targetFoodId] ?? String(targetFoodId).replace(/^food_/, "");
  return `${FOOD_PORTRAIT_IMAGE_BASE_PATH}/${fileName}.png`;
};

export const FOOD_PORTRAIT_DEFINITIONS = [
  { foodId: foodId("food_egg"), displayName: "タマゴゥ", portraitSrc: HERO_FOOD_PORTRAIT_SRC, sidePreference: "left" },
  { foodId: foodId("food_croque_madame"), displayName: "クロックマダム", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_croque_madame")), sidePreference: "right" },
  { foodId: foodId("food_simmered_flounder"), displayName: "カレイの煮付け", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_simmered_flounder")), sidePreference: "right" },
  { foodId: foodId("food_curry"), displayName: "カレー", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_curry")), sidePreference: "right" },
  { foodId: foodId("food_bread"), displayName: "パン", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_bread")), sidePreference: "right" },
  { foodId: foodId("food_egg_sandwich"), displayName: "タマゴサンド", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_egg_sandwich")), sidePreference: "right" },
  { foodId: foodId("food_toast"), displayName: "トースト", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_toast")), sidePreference: "right" },
  { foodId: foodId("food_fried_chicken"), displayName: "唐揚げ", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_fried_chicken")), sidePreference: "right" },
  { foodId: foodId("food_white_rice"), displayName: "白ご飯", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_white_rice")), sidePreference: "right" },
  { foodId: foodId("food_pudding"), displayName: "プリン", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_pudding")), sidePreference: "right" },
  { foodId: foodId("food_milk"), displayName: "牛乳", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_milk")), sidePreference: "right" },
  { foodId: foodId("food_cheese"), displayName: "チーズ", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_cheese")), sidePreference: "right" },
  { foodId: foodId("food_tomato"), displayName: "トマト", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_tomato")), sidePreference: "right" },
  { foodId: foodId("food_ramen"), displayName: "ラーメン", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_ramen")), sidePreference: "right" },
  { foodId: foodId("food_fried_egg"), displayName: "目玉焼き", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_fried_egg")), sidePreference: "right" },
  { foodId: foodId("food_jelly"), displayName: "ゼリー", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_jelly")), sidePreference: "right" },
  { foodId: foodId("food_fish"), displayName: "おさかな", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_fish")), sidePreference: "right" },
  { foodId: foodId("food_udon"), displayName: "うどん", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_udon")), sidePreference: "right" },
  { foodId: foodId("food_vegetables"), displayName: "やさい", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_vegetables")), sidePreference: "right" },
  { foodId: foodId("food_chikuzenni"), displayName: "筑前煮", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_chikuzenni")), sidePreference: "right" },
  { foodId: foodId("food_vinegared_rice"), displayName: "酢飯", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_vinegared_rice")), sidePreference: "right" },
  { foodId: foodId("food_conveyor_belt_sushi"), displayName: "回転寿司", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_conveyor_belt_sushi")), sidePreference: "right" },
  { foodId: foodId("food_matsutake_soup"), displayName: "松茸のお吸い物", portraitSrc: createFoodPortraitSrcFromFoodId(foodId("food_matsutake_soup")), sidePreference: "right" },
] as const satisfies readonly FoodPortraitDefinition[];

export const DIALOGUE_CHARACTER_FOOD_IDS = {
  "hero-tamagou": foodId("food_egg"),
  "clock-madam": foodId("food_croque_madame"),
    "simmered-flounder": foodId("food_simmered_flounder"),
    toast: foodId("food_toast"),
    curry: foodId("food_curry"),
    bread: foodId("food_bread"),
    "egg-sandwich": foodId("food_egg_sandwich"),
    "matsutake-soup": foodId("food_matsutake_soup"),
  "fried-chicken": foodId("food_fried_chicken"),
  "white-rice": foodId("food_white_rice"),
  pudding: foodId("food_pudding"),
  milk: foodId("food_milk"),
  cheese: foodId("food_cheese"),
  tomato: foodId("food_tomato"),
  ramen: foodId("food_ramen"),
  "fried-egg": foodId("food_fried_egg"),
  jelly: foodId("food_jelly"),
  "conveyor-sushi": foodId("food_conveyor_belt_sushi"),
} as const satisfies Record<DialogueCharacterId, FoodId>;
