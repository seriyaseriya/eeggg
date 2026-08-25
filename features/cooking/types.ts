import type { FoodId, FoodLayer, FoodRank, FoodSystem } from "@/features/food/types";
import type {
  EvolutionRuleId,
  GoldenCookingRuleId,
  NormalCookingRuleId,
  RecipeId,
  SpecialCookingRuleId,
} from "@/features/game/types/ids";

export type {
  EvolutionRuleId,
  GoldenCookingRuleId,
  NormalCookingRuleId,
  RecipeId,
  SpecialCookingRuleId,
} from "@/features/game/types/ids";

export type CookingRuleId =
  | EvolutionRuleId
  | NormalCookingRuleId
  | SpecialCookingRuleId
  | GoldenCookingRuleId;

export type MiracleCookingKind =
  | "normal"
  | "special"
  | "golden-lower"
  | "golden-egg"
  | "king-of-food"
  | "human";

export type MiracleCookingRecipeId =
  | NormalCookingRuleId
  | SpecialCookingRuleId
  | GoldenCookingRuleId;

export type EvolutionRule = {
  id: EvolutionRuleId;
  fromFoodId: FoodId;
  toFoodId: FoodId;
  requiredLevel: number;
  canCancel: boolean;
};

export type FoodIngredientFilter = {
  foodId?: FoodId;
  system?: FoodSystem;
  rank?: FoodRank;
  layer?: FoodLayer;
  requiresHero?: boolean;
};

export type CookingIngredientRequirement =
  | {
      kind: "filter";
      filter: FoodIngredientFilter;
    }
  | {
      kind: "anyOf";
      options: FoodIngredientFilter[];
    };

export type NormalCookingRule =
  | {
      id: NormalCookingRuleId;
      parentA: {
        system?: FoodSystem;
        anySystem?: true;
      };
      parentB: {
        system?: FoodSystem;
        anySystem?: true;
      };
      currentRank: FoodRank;
      currentLayer: FoodLayer;
      nextRank?: FoodRank;
      nextLayer: FoodLayer;
      candidateSource: "eachParentSystem";
      maxCandidateCount: 6;
      rankIncreases: false;
      excludedAcquisitionMethods: readonly [
        "levelEvolution",
        "specialCooking",
        "goldenCooking",
        "heroOnly",
      ];
    }
  | {
      id: NormalCookingRuleId;
      resultFoodId: FoodId;
      ingredients: [CookingIngredientRequirement, CookingIngredientRequirement];
      candidateSource: "fixedResult";
      rankIncreases: false;
      excludedAcquisitionMethods: readonly [
        "levelEvolution",
        "specialCooking",
        "goldenCooking",
        "heroOnly",
      ];
    };

export type SpecialCookingRule = {
  id: SpecialCookingRuleId;
  resultFoodId: FoodId;
  ingredients: [CookingIngredientRequirement, CookingIngredientRequirement];
  orderMatters: false;
  requiresRecipe: false;
  allowDuplicateFoods?: boolean;
  feCost: number;
};

export type GoldenCookingRule =
  | {
      id: GoldenCookingRuleId;
      resultFoodId: FoodId;
      category: "goldenLower";
      ingredients: [
        CookingIngredientRequirement,
        CookingIngredientRequirement,
        CookingIngredientRequirement,
      ];
      orderMatters: false;
      allowDuplicateFoods: boolean;
      feCost: number;
    }
  | {
      id: GoldenCookingRuleId;
      resultFoodId: FoodId;
      category: "goldenEgg";
      ingredients: [
        CookingIngredientRequirement,
        CookingIngredientRequirement,
        CookingIngredientRequirement,
      ];
      orderMatters: false;
      requiresHeroInstance: true;
      allowDuplicateFoods: boolean;
      feCost: number;
    }
  | {
      id: GoldenCookingRuleId;
      resultFoodId: FoodId;
      category: "kingOfFood";
      ingredients: [
        CookingIngredientRequirement,
        CookingIngredientRequirement,
        CookingIngredientRequirement,
      ];
      orderMatters: false;
      allowDuplicateFoods: boolean;
      feCost: number;
    }
  | {
      id: GoldenCookingRuleId;
      resultFoodId: FoodId;
      category: "human";
      ingredients: [CookingIngredientRequirement, CookingIngredientRequirement];
      orderMatters: false;
      allowDuplicateFoods: boolean;
      feCost: number;
    };

export type RecipeCookingCostTable = {
  basic: number;
  popular: number;
  premium: number;
  golden: number;
};

export type RecipeDefinition = {
  id: RecipeId;
  name: string;
  resultFoodId: FoodId;
  feCost: number;
  feCostOverride?: number;
};

export type SpecialCookingRecipeId = SpecialCookingRuleId;
export type GoldenCookingRecipeId = GoldenCookingRuleId;
export type CookingRecipeId = RecipeId;
export type EvolutionRecipeId = EvolutionRuleId;
export type CookingRecipe = RecipeDefinition;
export type EvolutionRecipe = EvolutionRule;
export type SpecialCookingRecipe = SpecialCookingRule;
export type GoldenCookingRecipe = GoldenCookingRule;
