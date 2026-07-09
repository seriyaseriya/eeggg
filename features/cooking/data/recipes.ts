import type { CookingRecipe, EvolutionRecipe } from "@/features/cooking/types";

export const sampleCookingRecipes: CookingRecipe[] = [
  {
    id: "recipe_egg_sandwich",
    name: "たまごサンド",
    method: "ミラクル調理",
    ingredients: [
      {
        foodId: "food_bread",
        count: 1,
        acceptsSameSystem: true,
      },
      {
        foodId: "food_fried_egg",
        count: 1,
        acceptsSameSystem: true,
      },
    ],
    resultFoodId: "food_egg_sandwich",
    requiredRank: "基本",
    isLooseMatchAllowed: true,
    specialConditionText: "食パンとタマゴ系なら多少ガバガバでも成立する。",
    inheritableMoveIds: ["move_bread_punch", "move_egg_magic", "move_sunny_flash"],
  },
  {
    id: "recipe_beef_bowl",
    name: "牛丼",
    method: "ミラクル調理",
    ingredients: [
      {
        foodId: "food_white_rice",
        count: 1,
        acceptsSameSystem: true,
      },
      {
        foodId: "food_beef",
        count: 1,
        acceptsSameSystem: true,
      },
    ],
    resultFoodId: "food_beef_bowl",
    requiredRank: "基本",
    isLooseMatchAllowed: true,
    specialConditionText: "ご飯系と肉系の組み合わせなら牛丼方面に寄せられる。",
    inheritableMoveIds: ["move_rice_tackle", "move_meat_smash"],
  },
];

export const sampleEvolutionRecipes: EvolutionRecipe[] = [
  {
    id: "evolution_fried_egg",
    name: "タマゴから目玉焼き",
    baseFoodId: "food_raw_egg",
    resultFoodId: "food_fried_egg",
    requirements: {
      minLevel: 3,
      requiredSystem: "タマゴ",
    },
    keepsMoves: true,
  },
  {
    id: "evolution_omelet",
    name: "目玉焼きからオムレツ",
    baseFoodId: "food_fried_egg",
    resultFoodId: "food_omelet",
    requirements: {
      minLevel: 8,
      requiredSystem: "タマゴ",
    },
    keepsMoves: true,
  },
  {
    id: "evolution_golden_omelet",
    name: "オムレツから黄金オムレツ",
    baseFoodId: "food_omelet",
    resultFoodId: "food_golden_omelet",
    requirements: {
      minLevel: 30,
      requiredSystem: "タマゴ",
      requiredModifierIds: ["modifier_with_seasonal_sauce"],
    },
    keepsMoves: true,
  },
  {
    id: "evolution_onigiri",
    name: "白ご飯からおにぎり",
    baseFoodId: "food_white_rice",
    resultFoodId: "food_onigiri",
    requirements: {
      minLevel: 5,
      requiredSystem: "ご飯",
    },
    keepsMoves: true,
  },
  {
    id: "evolution_toast",
    name: "食パンからトースト",
    baseFoodId: "food_bread",
    resultFoodId: "food_toast",
    requirements: {
      minLevel: 5,
      requiredSystem: "パン",
    },
    keepsMoves: true,
  },
];
