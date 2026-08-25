import type {
  CookingIngredientRequirement,
  FoodIngredientFilter,
  GoldenCookingRule,
  MiracleCookingKind,
  MiracleCookingRecipeId,
  NormalCookingRule,
  SpecialCookingRule,
} from "@/features/cooking/types";
import type { FoodDefinition, FoodId, FoodInstance, FoodRankLayer } from "@/features/food/types";

type MiracleCookingFoodDefinition = Pick<
  FoodDefinition,
  "acquisitionMethods" | "id" | "layer" | "rank" | "system"
>;

export type CreateMiracleCookingCandidatesInput = {
  parentA?: FoodInstance;
  parentB?: FoodInstance;
  parentInstances?: readonly FoodInstance[];
  foodDefinitions: readonly MiracleCookingFoodDefinition[];
  normalCookingRules: readonly NormalCookingRule[];
  specialCookingRules?: readonly SpecialCookingRule[];
  goldenCookingRules?: readonly GoldenCookingRule[];
};

export type MiracleCookingCandidate = {
  kind: MiracleCookingKind;
  source: "reincarnation" | "normal" | "special" | "golden";
  resultFoodId: FoodId;
  /** Backward-compatible alias used by the current cooking UI. */
  foodId: FoodId;
  recipeId?: MiracleCookingRecipeId;
};

const MIN_MIRACLE_COOKING_PARENT_LEVEL = 5;

const getParentInstances = ({
  parentA,
  parentB,
  parentInstances,
}: Pick<CreateMiracleCookingCandidatesInput, "parentA" | "parentB" | "parentInstances">): readonly FoodInstance[] => {
  if (parentInstances) return parentInstances;
  if (parentA && parentB) return [parentA, parentB];
  throw new RangeError("Miracle cooking requires parent instances.");
};

const getFoodDefinition = (
  foodDefinitions: readonly MiracleCookingFoodDefinition[],
  foodId: FoodId,
) => {
  const foodDefinition = foodDefinitions.find((food) => food.id === foodId);
  if (!foodDefinition) {
    throw new RangeError(`FoodDefinition not found: ${foodId}.`);
  }

  return foodDefinition;
};

const assertUsableParentInstances = (parentInstances: readonly FoodInstance[]) => {
  const instanceIds = new Set(parentInstances.map((parent) => parent.instanceId));
  if (instanceIds.size !== parentInstances.length) {
    throw new RangeError("Miracle cooking parents must be different FoodInstances.");
  }

  if (parentInstances.some((parent) => parent.level < MIN_MIRACLE_COOKING_PARENT_LEVEL)) {
    throw new RangeError(`Miracle cooking parents must be level ${MIN_MIRACLE_COOKING_PARENT_LEVEL} or higher.`);
  }
};

const matchesFilter = (
  parent: FoodInstance,
  parentDefinition: MiracleCookingFoodDefinition,
  filter: FoodIngredientFilter,
) => {
  if (filter.foodId !== undefined && parent.foodId !== filter.foodId) return false;
  if (filter.system !== undefined && parentDefinition.system !== filter.system) return false;
  if (filter.rank !== undefined && parentDefinition.rank !== filter.rank) return false;
  if (filter.layer !== undefined && parentDefinition.layer !== filter.layer) return false;
  if (filter.requiresHero === true && parent.isHero !== true) return false;

  return true;
};

const matchesRequirement = (
  parent: FoodInstance,
  parentDefinition: MiracleCookingFoodDefinition,
  requirement: CookingIngredientRequirement,
) => {
  if (requirement.kind === "filter") {
    return matchesFilter(parent, parentDefinition, requirement.filter);
  }

  return requirement.options.some((filter) => matchesFilter(parent, parentDefinition, filter));
};

const canAssignIngredients = ({
  ingredients,
  parentDefinitions,
  parentInstances,
}: {
  ingredients: readonly CookingIngredientRequirement[];
  parentDefinitions: readonly MiracleCookingFoodDefinition[];
  parentInstances: readonly FoodInstance[];
}) => {
  if (ingredients.length !== parentInstances.length) return false;

  const usedParentIndexes = new Set<number>();

  const assign = (ingredientIndex: number): boolean => {
    if (ingredientIndex >= ingredients.length) return true;

    const ingredient = ingredients[ingredientIndex];
    for (let parentIndex = 0; parentIndex < parentInstances.length; parentIndex += 1) {
      if (usedParentIndexes.has(parentIndex)) continue;
      if (!matchesRequirement(parentInstances[parentIndex], parentDefinitions[parentIndex], ingredient)) continue;

      usedParentIndexes.add(parentIndex);
      if (assign(ingredientIndex + 1)) return true;
      usedParentIndexes.delete(parentIndex);
    }

    return false;
  };

  return assign(0);
};

const isEachParentSystemNormalCookingRule = (
  rule: NormalCookingRule,
): rule is Extract<NormalCookingRule, { candidateSource: "eachParentSystem" }> =>
  rule.candidateSource === "eachParentSystem";

const getNextNormalRankLayers = ({
  foodDefinition,
  normalCookingRules,
}: {
  foodDefinition: MiracleCookingFoodDefinition;
  normalCookingRules: readonly NormalCookingRule[];
}): FoodRankLayer[] =>
  normalCookingRules
    .filter(isEachParentSystemNormalCookingRule)
    .filter(
      (rule) =>
        rule.currentRank === foodDefinition.rank &&
        rule.currentLayer === foodDefinition.layer,
    )
    .map(
      (rule) =>
        ({
          rank: rule.nextRank ?? rule.currentRank,
          layer: rule.nextLayer,
        }) as FoodRankLayer,
    );

export const findFoodBySystemRankTier = ({
  foodDefinitions,
  layer,
  rank,
  system,
}: {
  foodDefinitions: readonly MiracleCookingFoodDefinition[];
  system: MiracleCookingFoodDefinition["system"];
  rank: MiracleCookingFoodDefinition["rank"];
  layer: MiracleCookingFoodDefinition["layer"];
}): MiracleCookingFoodDefinition | null =>
  foodDefinitions.find(
    (foodDefinition) =>
      foodDefinition.system === system &&
      foodDefinition.rank === rank &&
      foodDefinition.layer === layer &&
      foodDefinition.layer !== "popularLowest",
  ) ?? null;

const addCandidate = (
  candidates: MiracleCookingCandidate[],
  candidate: Omit<MiracleCookingCandidate, "foodId">,
) => {
  if (
    candidates.some(
      (existingCandidate) =>
        existingCandidate.resultFoodId === candidate.resultFoodId,
    )
  ) {
    return;
  }

  candidates.push({
    ...candidate,
    foodId: candidate.resultFoodId,
  });
};

const miracleCookingKindPriority = {
  normal: 0,
  special: 1,
  "golden-egg": 0,
  human: 1,
  "king-of-food": 2,
  "golden-lower": 3,
} as const satisfies Record<MiracleCookingKind, number>;

const miracleCookingSourcePriority = {
  reincarnation: 0,
  normal: 1,
  special: 2,
  golden: 3,
} as const satisfies Record<MiracleCookingCandidate["source"], number>;

const sortCandidatesByPriority = (
  candidates: readonly MiracleCookingCandidate[],
): MiracleCookingCandidate[] =>
  [...candidates].sort(
    (left, right) =>
      miracleCookingSourcePriority[left.source] -
        miracleCookingSourcePriority[right.source] ||
      miracleCookingKindPriority[left.kind] - miracleCookingKindPriority[right.kind] ||
      left.resultFoodId.localeCompare(right.resultFoodId),
  );

const getGoldenKind = (category: GoldenCookingRule["category"]): MiracleCookingKind => {
  switch (category) {
    case "goldenLower":
      return "golden-lower";
    case "goldenEgg":
      return "golden-egg";
    case "kingOfFood":
      return "king-of-food";
    case "human":
      return "human";
  }
};

const collectSpecialCandidates = ({
  candidates,
  parentDefinitions,
  parentInstances,
  specialCookingRules,
}: {
  candidates: MiracleCookingCandidate[];
  parentDefinitions: readonly MiracleCookingFoodDefinition[];
  parentInstances: readonly FoodInstance[];
  specialCookingRules: readonly SpecialCookingRule[];
}) => {
  for (const rule of specialCookingRules) {
    if (
      canAssignIngredients({
        ingredients: rule.ingredients,
        parentDefinitions,
        parentInstances,
      })
    ) {
      addCandidate(candidates, {
        kind: "special",
        source: "special",
        resultFoodId: rule.resultFoodId,
        recipeId: rule.id,
      });
    }
  }
};

const collectGoldenCandidates = ({
  candidates,
  goldenCookingRules,
  parentDefinitions,
  parentInstances,
}: {
  candidates: MiracleCookingCandidate[];
  goldenCookingRules: readonly GoldenCookingRule[];
  parentDefinitions: readonly MiracleCookingFoodDefinition[];
  parentInstances: readonly FoodInstance[];
}) => {
  for (const rule of goldenCookingRules) {
    if (
      canAssignIngredients({
        ingredients: rule.ingredients,
        parentDefinitions,
        parentInstances,
      })
    ) {
      addCandidate(candidates, {
        kind: getGoldenKind(rule.category),
        source: "golden",
        resultFoodId: rule.resultFoodId,
        recipeId: rule.id,
      });
    }
  }
};

export const createReincarnationCandidates = ({
  parentDefinitions,
}: {
  parentDefinitions: readonly MiracleCookingFoodDefinition[];
}): MiracleCookingCandidate[] => {
  const candidates: MiracleCookingCandidate[] = [];

  for (const parentDefinition of parentDefinitions) {
    addCandidate(candidates, {
      kind: "normal",
      source: "reincarnation",
      resultFoodId: parentDefinition.id,
    });
  }

  return candidates;
};

export const createNormalCandidates = ({
  foodDefinitions,
  normalCookingRules,
  parentDefinitions,
}: {
  foodDefinitions: readonly MiracleCookingFoodDefinition[];
  normalCookingRules: readonly NormalCookingRule[];
  parentDefinitions: readonly MiracleCookingFoodDefinition[];
}): MiracleCookingCandidate[] => {
  if (parentDefinitions.length !== 2) return [];

  const [parentADefinition, parentBDefinition] = parentDefinitions;
  const candidates: MiracleCookingCandidate[] = [];
  const systems = [parentADefinition.system, parentBDefinition.system];
  const rankLayers = [
    ...getNextNormalRankLayers({
      foodDefinition: parentADefinition,
      normalCookingRules,
    }),
    ...getNextNormalRankLayers({
      foodDefinition: parentBDefinition,
      normalCookingRules,
    }),
  ];

  for (const system of systems) {
    for (const rankLayer of rankLayers) {
      const foodDefinition = findFoodBySystemRankTier({
        foodDefinitions,
        system,
        rank: rankLayer.rank,
        layer: rankLayer.layer,
      });
      if (!foodDefinition) continue;

      addCandidate(candidates, {
        kind: "normal",
        source: "normal",
        resultFoodId: foodDefinition.id,
      });
    }
  }

  return candidates;
};

export const createSpecialCandidates = ({
  parentDefinitions,
  parentInstances,
  specialCookingRules,
}: {
  parentDefinitions: readonly MiracleCookingFoodDefinition[];
  parentInstances: readonly FoodInstance[];
  specialCookingRules: readonly SpecialCookingRule[];
}): MiracleCookingCandidate[] => {
  const candidates: MiracleCookingCandidate[] = [];
  collectSpecialCandidates({
    candidates,
    parentDefinitions,
    parentInstances,
    specialCookingRules,
  });
  return candidates;
};

export const deduplicateMiracleCookingCandidates = (
  candidates: readonly MiracleCookingCandidate[],
): MiracleCookingCandidate[] => {
  const deduplicatedCandidates: MiracleCookingCandidate[] = [];
  for (const candidate of candidates) {
    addCandidate(deduplicatedCandidates, candidate);
  }
  return deduplicatedCandidates;
};

export const createMiracleCookingCandidates = (input: CreateMiracleCookingCandidatesInput): MiracleCookingCandidate[] => {
  const parentInstances = getParentInstances(input);
  assertUsableParentInstances(parentInstances);

  const parentDefinitions = parentInstances.map((parent) =>
    getFoodDefinition(input.foodDefinitions, parent.foodId),
  );
  const goldenCandidates: MiracleCookingCandidate[] = [];
  collectGoldenCandidates({
    candidates: goldenCandidates,
    goldenCookingRules: input.goldenCookingRules ?? [],
    parentDefinitions,
    parentInstances,
  });

  return sortCandidatesByPriority(
    deduplicateMiracleCookingCandidates([
      ...createReincarnationCandidates({ parentDefinitions }),
      ...createNormalCandidates({
        foodDefinitions: input.foodDefinitions,
        normalCookingRules: input.normalCookingRules,
        parentDefinitions,
      }),
      ...createSpecialCandidates({
        parentDefinitions,
        parentInstances,
        specialCookingRules: input.specialCookingRules ?? [],
      }),
      ...goldenCandidates,
    ]),
  );
};
