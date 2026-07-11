import type {
  EvolutionRule,
  GoldenCookingRule,
  NormalCookingRule,
  RecipeCookingCostTable,
  RecipeDefinition,
  SpecialCookingRule,
} from "@/features/cooking/types";
import {
  evolutionRuleId,
  foodId,
  goldenCookingRuleId,
  normalCookingRuleId,
  recipeId,
  specialCookingRuleId,
} from "@/features/game/types/ids";

export const sampleRecipeCookingCostTable = {
  basic: 10,
  popular: 35,
  premium: 120,
  golden: 300,
} satisfies RecipeCookingCostTable;

export const sampleEvolutionRules = [
  {
    id: evolutionRuleId("evolution_bread_to_shokupan"),
    fromFoodId: foodId("food_bread"),
    toFoodId: foodId("food_shokupan"),
    requiredLevel: 5,
    canCancel: true,
  },
  {
    id: evolutionRuleId("evolution_shokupan_to_toast"),
    fromFoodId: foodId("food_shokupan"),
    toFoodId: foodId("food_toast"),
    requiredLevel: 10,
    canCancel: true,
  },
  {
    id: evolutionRuleId("evolution_egg_to_fried_egg"),
    fromFoodId: foodId("food_egg"),
    toFoodId: foodId("food_fried_egg"),
    requiredLevel: 5,
    canCancel: true,
  },
  {
    id: evolutionRuleId("evolution_fried_egg_to_boiled_egg"),
    fromFoodId: foodId("food_fried_egg"),
    toFoodId: foodId("food_boiled_egg"),
    requiredLevel: 10,
    canCancel: true,
  },
] satisfies EvolutionRule[];

export const sampleNormalCookingRules = [
  {
    id: normalCookingRuleId("normal_basic_lower_to_middle_bread_egg"),
    parentA: { system: "bread" },
    parentB: { system: "egg" },
    currentRank: "basic",
    currentLayer: "basicLower",
    nextLayer: "basicMiddle",
    candidateSource: "eachParentSystem",
    maxCandidateCount: 6,
    rankIncreases: false,
    excludedAcquisitionMethods: ["levelEvolution", "specialCooking", "goldenCooking", "heroOnly"],
  },
] satisfies NormalCookingRule[];

export const sampleSpecialCookingRules = [
  {
    id: specialCookingRuleId("special_egg_sandwich"),
    resultFoodId: foodId("food_egg_sandwich"),
    ingredients: [
      { kind: "filter", filter: { foodId: foodId("food_bread") } },
      { kind: "filter", filter: { foodId: foodId("food_egg") } },
    ],
    orderMatters: false,
    requiresRecipe: false,
    feCost: 30,
  },
  {
    id: specialCookingRuleId("special_seafood_with_shokupan_example"),
    resultFoodId: foodId("food_egg_sandwich"),
    ingredients: [
      { kind: "filter", filter: { system: "seafood" } },
      { kind: "filter", filter: { foodId: foodId("food_shokupan") } },
    ],
    orderMatters: false,
    requiresRecipe: false,
    feCost: 30,
  },
] satisfies SpecialCookingRule[];

export const sampleGoldenCookingRules = [
  {
    id: goldenCookingRuleId("golden_golden_egg"),
    resultFoodId: foodId("food_golden_egg"),
    category: "goldenEgg",
    ingredients: [
      { kind: "filter", filter: { requiresHero: true } },
      { kind: "filter", filter: { foodId: foodId("food_egg_royale") } },
      { kind: "filter", filter: { rank: "golden", layer: "goldenLower" } },
    ],
    orderMatters: false,
    requiresHeroInstance: true,
    allowDuplicateFoods: false,
    feCost: 500,
  },
  {
    id: goldenCookingRuleId("golden_king_of_food"),
    resultFoodId: foodId("food_king_of_food"),
    category: "kingOfFood",
    ingredients: [
      { kind: "filter", filter: { rank: "golden", layer: "goldenLower" } },
      { kind: "filter", filter: { rank: "golden", layer: "goldenLower" } },
      { kind: "filter", filter: { rank: "golden", layer: "goldenLower" } },
    ],
    orderMatters: false,
    allowDuplicateFoods: true,
    feCost: 1000,
  },
  {
    id: goldenCookingRuleId("golden_human"),
    resultFoodId: foodId("food_human"),
    category: "human",
    ingredients: [
      { kind: "filter", filter: { foodId: foodId("food_king_of_food") } },
      { kind: "filter", filter: { foodId: foodId("food_king_of_food") } },
    ],
    orderMatters: false,
    allowDuplicateFoods: true,
    feCost: 2000,
  },
  {
    id: goldenCookingRuleId("golden_fixed_two_plus_choice_example"),
    resultFoodId: foodId("food_egg_royale"),
    category: "goldenLower",
    ingredients: [
      { kind: "filter", filter: { foodId: foodId("food_egg_sandwich") } },
      { kind: "filter", filter: { foodId: foodId("food_boiled_egg") } },
      {
        kind: "anyOf",
        options: [
          { foodId: foodId("food_toast") },
          { foodId: foodId("food_fried_egg") },
        ],
      },
    ],
    orderMatters: false,
    allowDuplicateFoods: false,
    feCost: 300,
  },
] satisfies GoldenCookingRule[];

export const sampleRecipeDefinitions = [
  {
    id: recipeId("recipe_food_bread"),
    resultFoodId: foodId("food_bread"),
  },
  {
    id: recipeId("recipe_food_egg"),
    resultFoodId: foodId("food_egg"),
  },
  {
    id: recipeId("recipe_food_egg_sandwich"),
    resultFoodId: foodId("food_egg_sandwich"),
  },
  {
    id: recipeId("recipe_food_egg_royale"),
    resultFoodId: foodId("food_egg_royale"),
    feCostOverride: 500,
  },
] satisfies RecipeDefinition[];

export const sampleEvolutionRecipes = sampleEvolutionRules;
export const sampleSpecialCookingRecipes = sampleSpecialCookingRules;
export const sampleGoldenCookingRecipes = sampleGoldenCookingRules;
export const sampleCookingRecipes = sampleRecipeDefinitions;
