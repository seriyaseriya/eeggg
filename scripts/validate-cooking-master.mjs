import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import ts from "typescript";

const root = process.cwd();

const loadTypeScriptModule = (relativePath, prelude = "", contextValues = {}) => {
  const source = readFileSync(resolve(root, relativePath), "utf8").replace(
    /import[\s\S]*?from\s+"[^"]+";\r?\n/g,
    "",
  );
  const output = ts.transpileModule(`${prelude}\n${source}`, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const commonJsModule = { exports: {} };
  const context = {
    Array,
    console,
    exports: commonJsModule.exports,
    Math,
    module: commonJsModule,
    Number,
    RangeError,
    Set,
    ...contextValues,
  };
  vm.runInNewContext(output, context, { filename: relativePath });
  return commonJsModule.exports;
};

const idPrelude = `
const foodId = (value) => value;
const recipeId = (value) => value;
const moveId = (value) => value;
const evolutionRuleId = (value) => value;
const normalCookingRuleId = (value) => value;
const specialCookingRuleId = (value) => value;
const goldenCookingRuleId = (value) => value;
const experienceTableId = (value) => value;
const growthCurveId = (value) => value;
const modifierId = (value) => value;
`;

const foodsModule = loadTypeScriptModule("features/food/data/foods.ts", idPrelude);
const modifiersModule = loadTypeScriptModule("features/food/data/modifiers.ts", idPrelude);
const recipesModule = loadTypeScriptModule("features/cooking/data/recipes.ts", idPrelude, {
  foodCatalog: foodsModule.foodCatalog,
});
const movesModule = loadTypeScriptModule("features/battle/data/moves.ts", idPrelude, {
  foodCatalog: foodsModule.foodCatalog,
});
const miracleCandidatesLogicModule = loadTypeScriptModule("features/cooking/logic/createMiracleCookingCandidates.ts");
const miracleInheritanceLogicModule = loadTypeScriptModule("features/cooking/logic/createMiracleCookingInheritanceResult.ts");
const evolutionLogicModule = loadTypeScriptModule("features/food/logic/evolution.ts");
const applyMiracleCookingResultModule = loadTypeScriptModule("features/save/logic/applyMiracleCookingResult.ts");
const createLevelOneFoodInstanceModule = loadTypeScriptModule("features/save/logic/createLevelOneFoodInstance.ts");
const miracleHeroInheritanceModule = loadTypeScriptModule("features/save/logic/createMiracleCookingHeroInheritanceResult.ts");
const miracleInheritanceSystemModule = loadTypeScriptModule("features/save/logic/createMiracleCookingInheritance.ts", "", {
  createMiracleCookingHeroInheritanceResult: miracleHeroInheritanceModule.createMiracleCookingHeroInheritanceResult,
});
const miracleModifierGrantModule = loadTypeScriptModule("features/save/logic/createMiracleCookingModifierGrant.ts");
const createMiracleCookedFoodInstanceModule = loadTypeScriptModule("features/save/logic/createMiracleCookedFoodInstance.ts", "", {
  applyMiracleCookingInheritance: miracleInheritanceSystemModule.applyMiracleCookingInheritance,
  applyMiracleCookingModifierGrant: miracleModifierGrantModule.applyMiracleCookingModifierGrant,
  createLevelOneFoodInstance: createLevelOneFoodInstanceModule.createLevelOneFoodInstance,
});
const executeMiracleCookingModule = loadTypeScriptModule("features/save/logic/executeMiracleCooking.ts", "", {
  addMiracleCookingChild: applyMiracleCookingResultModule.addMiracleCookingChild,
  applyMiracleCookingDiscovery: applyMiracleCookingResultModule.applyMiracleCookingDiscovery,
  createMiracleCookingCandidates: miracleCandidatesLogicModule.createMiracleCookingCandidates,
  createMiracleCookingInheritance: miracleInheritanceSystemModule.createMiracleCookingInheritance,
  createMiracleCookingInheritanceResult: miracleInheritanceLogicModule.createMiracleCookingInheritanceResult,
  createMiracleCookingModifierGrant: miracleModifierGrantModule.createMiracleCookingModifierGrant,
  createMiracleCookedFoodInstance: createMiracleCookedFoodInstanceModule.createMiracleCookedFoodInstance,
  removeParentFoodInstances: applyMiracleCookingResultModule.removeParentFoodInstances,
  updatePartyAfterMiracleCooking: applyMiracleCookingResultModule.updatePartyAfterMiracleCooking,
});
const miracleCookingPreviewModule = loadTypeScriptModule("features/save/logic/createMiracleCookingPreview.ts", "", {
  createMiracleCookingInheritance: miracleInheritanceSystemModule.createMiracleCookingInheritance,
  createMiracleCookingInheritanceResult: miracleInheritanceLogicModule.createMiracleCookingInheritanceResult,
  createMiracleCookingPartyUpdatePreview: applyMiracleCookingResultModule.createMiracleCookingPartyUpdatePreview,
  validateMiracleCookingExecution: executeMiracleCookingModule.validateMiracleCookingExecution,
});
const miracleCookingResultViewModelModule = loadTypeScriptModule("features/cooking/logic/createMiracleCookingResultViewModel.ts");

const foodCatalog = foodsModule.foodCatalog;
const evolutionRules = recipesModule.sampleEvolutionRules;
const normalCookingRules = recipesModule.sampleNormalCookingRules;
const specialCookingRules = recipesModule.sampleSpecialCookingRules;
const goldenCookingRules = recipesModule.sampleGoldenCookingRules;
const recipeDefinitions = recipesModule.sampleRecipeDefinitions;
const moveDefinitions = movesModule.sampleMoveDefinitions;
const modifierDefinitions = modifiersModule.sampleModifierDefinitions;
const noModifierGrantRolls = {
  grantRoll: 0,
  rarityRoll: 0,
  normalModifierRoll: 0,
};
const {
  createMiracleCookingCandidates,
  createNormalCandidates,
  createReincarnationCandidates,
  createSpecialCandidates,
  deduplicateMiracleCookingCandidates,
  findFoodBySystemRankTier,
} = miracleCandidatesLogicModule;
const { createMiracleCookingInheritanceResult } = miracleInheritanceLogicModule;
const { getAvailableEvolutionCandidates, getNewlyUnlockedEvolutionCandidates } = evolutionLogicModule;
const { executeMiracleCooking } = executeMiracleCookingModule;
const {
  createMiracleCookingPreview,
  doesMiracleCookingPreviewMatchExecution,
} = miracleCookingPreviewModule;
const { createMiracleCookingResultViewModel } = miracleCookingResultViewModelModule;
const {
  createMiracleCookingHeroInheritanceResult,
} = miracleHeroInheritanceModule;
const {
  applyMiracleCookingInheritance,
  createMiracleCookingInheritance,
  createMiracleCookingSkillInheritance,
  applyMiracleCookingSkillInheritance,
  createMiracleCookingStatInheritance,
  applyMiracleCookingStatInheritance,
} = miracleInheritanceSystemModule;
const {
  applyMiracleCookingModifierGrant,
  createMiracleCookingModifierGrant,
  getNormalMiracleCookingModifierDefinitions,
} = miracleModifierGrantModule;

const errors = [];
const warnings = [];
const evolutionCandidateLogicIssues = [];

const entryFoodIds = new Set([
  "food_bread",
  "food_white_rice",
  "food_udon",
  "food_chicken",
  "food_fish",
  "food_vegetables",
  "food_milk",
  "food_egg",
  "food_jelly",
]);

const expectedGoldenLowerFoodIds = new Set([
  "food_beef_wellington",
  "food_premium_sushi",
  "food_shark_fin_starchy_noodles",
  "food_beef_stroganoff",
  "food_aqua_pazza",
  "food_vegetable_terrine",
  "food_creme_brulee",
  "food_egg_royale",
  "food_birds_nest_sugar_soup",
]);

const duplicateAllowedRuleIds = new Set([
  "special_taro_style_ramen",
  "special_cheese_fondue",
  "golden_king_of_food",
  "golden_human",
]);

const foodsById = new Map(foodCatalog.map((food) => [food.id, food]));
const foodIds = new Set(foodsById.keys());

const duplicates = (items) => {
  const seen = new Set();
  const duplicated = new Set();
  for (const item of items) {
    if (seen.has(item)) duplicated.add(item);
    seen.add(item);
  }
  return [...duplicated];
};

const stableFilterKey = (filter) =>
  Object.entries(filter)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}:${value}`)
    .join("&");

const ingredientKey = (ingredient) => {
  if (ingredient.kind === "filter") return `filter(${stableFilterKey(ingredient.filter)})`;
  return `anyOf(${ingredient.options.map(stableFilterKey).sort().join("|")})`;
};

const unorderedIngredientsKey = (ingredients) => ingredients.map(ingredientKey).sort().join("+");

const collectIngredientFoodIds = (ingredient) => {
  if (ingredient.kind === "filter") {
    return ingredient.filter.foodId ? [ingredient.filter.foodId] : [];
  }
  return ingredient.options.flatMap((option) => (option.foodId ? [option.foodId] : []));
};

const collectRuleFoodIds = (rule) => {
  const resultIds = [];
  if ("resultFoodId" in rule) resultIds.push(rule.resultFoodId);
  if ("toFoodId" in rule) resultIds.push(rule.toFoodId);
  const ingredientIds = "ingredients" in rule ? rule.ingredients.flatMap(collectIngredientFoodIds) : [];
  const evolutionIds = "fromFoodId" in rule ? [rule.fromFoodId] : [];
  return {
    ingredientIds: [...ingredientIds, ...evolutionIds],
    resultIds,
  };
};

const addUnknownFoodErrors = (rules, label) => {
  for (const rule of rules) {
    const { ingredientIds, resultIds } = collectRuleFoodIds(rule);
    for (const foodId of resultIds) {
      if (!foodIds.has(foodId)) errors.push(`${label} resultFoodId not found: ${rule.id} -> ${foodId}`);
    }
    for (const foodId of ingredientIds) {
      if (!foodIds.has(foodId)) errors.push(`${label} ingredient FoodId not found: ${rule.id} -> ${foodId}`);
    }
  }
};

const addDuplicateIdErrors = (rules, label) => {
  const duplicateIds = duplicates(rules.map((rule) => rule.id));
  for (const id of duplicateIds) errors.push(`Duplicate ${label}: ${id}`);
  return duplicateIds.length;
};

const ruleSignature = (rule) => {
  if ("fromFoodId" in rule) return `${rule.fromFoodId}->${rule.toFoodId}`;
  if ("ingredients" in rule) return `${unorderedIngredientsKey(rule.ingredients)}=>${rule.resultFoodId}`;
  return String(rule.id);
};

const duplicateSpecialSignatures = duplicates(specialCookingRules.map(ruleSignature));
for (const signature of duplicateSpecialSignatures) {
  const rules = specialCookingRules.filter((rule) => ruleSignature(rule) === signature);
  errors.push(`Duplicate special cooking rule: ${rules.map((rule) => rule.id).join(", ")} (${signature})`);
}

const evolutionSignature = (rule) => `${rule.fromFoodId}->${rule.toFoodId}@${rule.requiredLevel}`;
const duplicateEvolutionSignatures = duplicates(evolutionRules.map(evolutionSignature));
for (const signature of duplicateEvolutionSignatures) {
  const rules = evolutionRules.filter((rule) => evolutionSignature(rule) === signature);
  errors.push(`Duplicate evolution rule signature: ${rules.map((rule) => rule.id).join(", ")} (${signature})`);
}

const specialResultConflicts = new Map();
for (const rule of specialCookingRules) {
  const signatures = specialResultConflicts.get(rule.resultFoodId) ?? new Set();
  signatures.add(unorderedIngredientsKey(rule.ingredients));
  specialResultConflicts.set(rule.resultFoodId, signatures);
}
for (const [resultFoodId, signatures] of specialResultConflicts) {
  if (signatures.size > 1) {
    const ruleIds = specialCookingRules
      .filter((rule) => rule.resultFoodId === resultFoodId)
      .map((rule) => rule.id)
      .join(", ");
    errors.push(`Conflicting special cooking rules for ${resultFoodId}: ${ruleIds}`);
  }
}

const duplicateCounts = {
  evolutionRuleIds: addDuplicateIdErrors(evolutionRules, "EvolutionRuleId"),
  normalCookingRuleIds: addDuplicateIdErrors(normalCookingRules, "NormalCookingRuleId"),
  specialCookingRuleIds: addDuplicateIdErrors(specialCookingRules, "SpecialCookingRuleId"),
  goldenCookingRuleIds: addDuplicateIdErrors(goldenCookingRules, "GoldenCookingRuleId"),
  evolutionSignatures: duplicateEvolutionSignatures.length,
  specialCookingSignatures: duplicateSpecialSignatures.length,
};

addUnknownFoodErrors(evolutionRules, "EvolutionRule");
addUnknownFoodErrors(normalCookingRules, "NormalCookingRule");
addUnknownFoodErrors(specialCookingRules, "SpecialCookingRule");
addUnknownFoodErrors(goldenCookingRules, "GoldenCookingRule");

const goldenLowerRules = goldenCookingRules.filter((rule) => rule.category === "goldenLower");
const goldenUpperRules = goldenCookingRules.filter((rule) => rule.category !== "goldenLower");

if (goldenLowerRules.length !== 9) {
  errors.push(`Expected 9 golden lower cooking rules, got ${goldenLowerRules.length}`);
}
for (const rule of goldenLowerRules) {
  if (!expectedGoldenLowerFoodIds.has(rule.resultFoodId)) {
    errors.push(`Unexpected golden lower result: ${rule.id} -> ${rule.resultFoodId}`);
  }
  if (rule.ingredients.length !== 3) {
    errors.push(`Golden lower rule must have 3 ingredients: ${rule.id}`);
  }
  if (rule.allowDuplicateFoods) {
    errors.push(`Golden lower rule must not allow duplicate foods: ${rule.id}`);
  }
}
for (const foodId of expectedGoldenLowerFoodIds) {
  if (!goldenLowerRules.some((rule) => rule.resultFoodId === foodId)) {
    errors.push(`Missing golden lower cooking rule for ${foodId}`);
  }
}

const assertIngredient = (rule, index, expectedKey) => {
  const actual = ingredientKey(rule.ingredients[index]);
  if (actual !== expectedKey) {
    errors.push(`${rule.id} ingredient ${index + 1} mismatch: expected ${expectedKey}, got ${actual}`);
  }
};

const goldenEgg = goldenCookingRules.find((rule) => rule.category === "goldenEgg");
if (!goldenEgg) {
  errors.push("Missing golden egg cooking rule");
} else {
  if (goldenEgg.resultFoodId !== "food_golden_egg") errors.push("Golden egg resultFoodId mismatch");
  if (goldenEgg.ingredients.length !== 3) errors.push("Golden egg must have 3 ingredients");
  if (goldenEgg.requiresHeroInstance !== true) errors.push("Golden egg must require hero instance");
  if (goldenEgg.allowDuplicateFoods !== false) errors.push("Golden egg must not allow duplicate foods");
  assertIngredient(goldenEgg, 0, "filter(requiresHero:true)");
  assertIngredient(goldenEgg, 1, "filter(foodId:food_egg_royale)");
  assertIngredient(goldenEgg, 2, "filter(layer:goldenLower&rank:golden)");
}

const kingOfFood = goldenCookingRules.find((rule) => rule.category === "kingOfFood");
if (!kingOfFood) {
  errors.push("Missing king of food cooking rule");
} else {
  if (kingOfFood.resultFoodId !== "food_king_of_food") errors.push("King of food resultFoodId mismatch");
  if (kingOfFood.ingredients.length !== 3) errors.push("King of food must have 3 ingredients");
  if (kingOfFood.allowDuplicateFoods !== true) errors.push("King of food must allow duplicate foods");
  for (let index = 0; index < 3; index += 1) {
    assertIngredient(kingOfFood, index, "filter(layer:goldenLower&rank:golden)");
  }
}

const human = goldenCookingRules.find((rule) => rule.category === "human");
if (!human) {
  errors.push("Missing human cooking rule");
} else {
  if (human.resultFoodId !== "food_human") errors.push("Human resultFoodId mismatch");
  if (human.ingredients.length !== 2) errors.push("Human must have 2 ingredients");
  if (human.allowDuplicateFoods !== true) errors.push("Human must allow duplicate foods");
  assertIngredient(human, 0, "filter(foodId:food_king_of_food)");
  assertIngredient(human, 1, "filter(foodId:food_king_of_food)");
}

const allDuplicateFlaggedRules = [...specialCookingRules, ...goldenCookingRules].filter(
  (rule) => rule.allowDuplicateFoods === true,
);
for (const rule of allDuplicateFlaggedRules) {
  if (!duplicateAllowedRuleIds.has(rule.id)) {
    errors.push(`allowDuplicateFoods is unexpectedly true: ${rule.id}`);
  }
}
for (const id of duplicateAllowedRuleIds) {
  if (!allDuplicateFlaggedRules.some((rule) => rule.id === id)) {
    errors.push(`allowDuplicateFoods should be true but is not found: ${id}`);
  }
}

const evolutionGraph = new Map();
for (const rule of evolutionRules) {
  const next = evolutionGraph.get(rule.fromFoodId) ?? [];
  next.push(rule.toFoodId);
  evolutionGraph.set(rule.fromFoodId, next);
}
const visited = new Set();
const stack = new Set();
const cycles = [];
const visit = (foodId, path) => {
  if (stack.has(foodId)) {
    cycles.push([...path, foodId].join(" -> "));
    return;
  }
  if (visited.has(foodId)) return;
  visited.add(foodId);
  stack.add(foodId);
  for (const nextFoodId of evolutionGraph.get(foodId) ?? []) {
    visit(nextFoodId, [...path, foodId]);
  }
  stack.delete(foodId);
};
for (const foodId of evolutionGraph.keys()) visit(foodId, []);
for (const cycle of cycles) errors.push(`Evolution cycle: ${cycle}`);

const assertEvolutionCandidateScenario = (label, condition) => {
  if (!condition) evolutionCandidateLogicIssues.push(label);
};

const noEvolutionCandidates = getAvailableEvolutionCandidates({
  foodId: "food_king_of_food",
  currentLevel: 30,
  evolutionRules,
});
assertEvolutionCandidateScenario("food without evolution rules should return no candidates", noEvolutionCandidates.length === 0);

const levelShortageCandidates = getAvailableEvolutionCandidates({
  foodId: "food_bread",
  currentLevel: 4,
  evolutionRules,
});
assertEvolutionCandidateScenario("level below requiredLevel should return no candidates", levelShortageCandidates.length === 0);

const singleEvolutionCandidates = getAvailableEvolutionCandidates({
  foodId: "food_bread",
  currentLevel: 5,
  evolutionRules,
});
assertEvolutionCandidateScenario(
  "single evolution at requiredLevel should return one candidate",
  singleEvolutionCandidates.length === 1 &&
    singleEvolutionCandidates[0].fromFoodId === "food_bread" &&
    singleEvolutionCandidates[0].toFoodId === "food_shokupan" &&
    singleEvolutionCandidates[0].requiredLevel === 5 &&
    singleEvolutionCandidates[0].canCancel === true,
);

const branchEvolutionCandidates = getAvailableEvolutionCandidates({
  foodId: "food_tomato",
  currentLevel: 15,
  evolutionRules,
});
assertEvolutionCandidateScenario(
  "branch evolution should return all matching candidates",
  branchEvolutionCandidates.length === 3 &&
    branchEvolutionCandidates.map((candidate) => candidate.toFoodId).join(",") ===
      ["food_garlic", "food_mushroom", "food_olive"].join(","),
);

const newlyUnlockedCandidates = getNewlyUnlockedEvolutionCandidates({
  foodId: "food_tomato",
  previousLevel: 14,
  nextLevel: 15,
  evolutionRules,
});
assertEvolutionCandidateScenario(
  "newly unlocked candidates should include only thresholds crossed this time",
  newlyUnlockedCandidates.length === 3 &&
    newlyUnlockedCandidates.every((candidate) => candidate.requiredLevel === 15),
);

const alreadyUnlockedCandidates = getNewlyUnlockedEvolutionCandidates({
  foodId: "food_tomato",
  previousLevel: 15,
  nextLevel: 16,
  evolutionRules,
});
assertEvolutionCandidateScenario(
  "already unlocked candidates should not be returned again",
  alreadyUnlockedCandidates.length === 0,
);

const lv30Candidates = getAvailableEvolutionCandidates({
  foodId: "food_egg_sushi",
  currentLevel: 30,
  evolutionRules,
});
assertEvolutionCandidateScenario(
  "Lv30 should still evaluate evolution candidates normally",
  lv30Candidates.some((candidate) => candidate.toFoodId === "food_salmon_roe_sushi"),
);

const duplicateCandidateRules = [
  {
    id: "evolution_duplicate_a",
    fromFoodId: "food_bread",
    toFoodId: "food_shokupan",
    requiredLevel: 5,
    canCancel: true,
  },
  {
    id: "evolution_duplicate_b",
    fromFoodId: "food_bread",
    toFoodId: "food_shokupan",
    requiredLevel: 5,
    canCancel: true,
  },
];
const dedupedCandidates = getAvailableEvolutionCandidates({
  foodId: "food_bread",
  currentLevel: 5,
  evolutionRules: duplicateCandidateRules,
});
assertEvolutionCandidateScenario("duplicate evolution candidates should be deduplicated", dedupedCandidates.length === 1);

let invalidLowLevelThrows = false;
try {
  getAvailableEvolutionCandidates({
    foodId: "food_bread",
    currentLevel: 0,
    evolutionRules,
  });
} catch (error) {
  invalidLowLevelThrows = error instanceof RangeError;
}
assertEvolutionCandidateScenario("currentLevel 0 should throw RangeError", invalidLowLevelThrows);

let invalidHighLevelThrows = false;
try {
  getAvailableEvolutionCandidates({
    foodId: "food_bread",
    currentLevel: 31,
    evolutionRules,
  });
} catch (error) {
  invalidHighLevelThrows = error instanceof RangeError;
}
assertEvolutionCandidateScenario("currentLevel 31 should throw RangeError", invalidHighLevelThrows);

const miracleParent = (instanceId, foodId, level = 5, knownMoveIds = []) => ({
  instanceId,
  foodId,
  level,
  experience: 500,
  stats: { hp: 1, attack: 1, defense: 1, sp: 1 },
  progressionStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 },
  inheritedStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 },
  knownMoveIds,
  modifierIds: [],
  miracleCookingCount: 0,
  parentInstanceIds: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  isHero: false,
});

const miracleBasicCandidates = createMiracleCookingCandidates({
  parentA: miracleParent("miracle_bread", "food_bread"),
  parentB: miracleParent("miracle_rice", "food_white_rice"),
  foodDefinitions: foodCatalog,
  normalCookingRules,
});
const miracleBasicCandidateIds = miracleBasicCandidates.map((candidate) => candidate.foodId);
if (
  miracleBasicCandidates.length < 4 ||
  !miracleBasicCandidateIds.includes("food_bread") ||
  !miracleBasicCandidateIds.includes("food_white_rice") ||
  !miracleBasicCandidateIds.includes("food_shokupan") ||
  !miracleBasicCandidateIds.includes("food_vinegared_rice")
) {
  errors.push("Miracle cooking candidates should include both reincarnation parents and same-rank next-layer foods.");
}
if (
  !miracleBasicCandidates.some((candidate) => candidate.source === "reincarnation" && candidate.resultFoodId === "food_bread") ||
  !miracleBasicCandidates.some((candidate) => candidate.source === "reincarnation" && candidate.resultFoodId === "food_white_rice") ||
  !miracleBasicCandidates.some((candidate) => candidate.source === "normal" && candidate.resultFoodId === "food_shokupan") ||
  !miracleBasicCandidates.every((candidate) => candidate.resultFoodId === candidate.foodId)
) {
  errors.push("Miracle cooking candidates should expose source and resultFoodId/foodId consistently.");
}

const findMiracleCandidate = (candidates, kind, resultFoodId) =>
  candidates.find(
    (candidate) =>
      candidate.kind === kind &&
      candidate.resultFoodId === resultFoodId &&
      candidate.foodId === resultFoodId,
  );

const miracleSpecialPizzaCandidates = createMiracleCookingCandidates({
  parentInstances: [
    miracleParent("miracle_special_bread", "food_bread"),
    miracleParent("miracle_special_tomato", "food_tomato"),
  ],
  foodDefinitions: foodCatalog,
  normalCookingRules,
  specialCookingRules,
  goldenCookingRules,
});
if (!findMiracleCandidate(miracleSpecialPizzaCandidates, "special", "food_pizza")) {
  errors.push("Special miracle cooking should produce pizza from bread and tomato.");
}
const miracleSpecialPizzaCandidateIds = miracleSpecialPizzaCandidates.map((candidate) => candidate.resultFoodId);
for (const expectedFoodId of ["food_bread", "food_tomato", "food_shokupan", "food_toast", "food_garlic", "food_pizza"]) {
  if (!miracleSpecialPizzaCandidateIds.includes(expectedFoodId)) {
    errors.push(`Bread + tomato should keep reincarnation normal-cross and special candidates: missing ${expectedFoodId}.`);
  }
}
if (
  miracleSpecialPizzaCandidates.findIndex((candidate) => candidate.source === "special") <
  miracleSpecialPizzaCandidates.findIndex((candidate) => candidate.source === "normal")
) {
  errors.push("Special miracle cooking should be an added candidate after normal candidates, not a replacement.");
}

const duplicateShokupanCandidates = createMiracleCookingCandidates({
  parentInstances: [
    miracleParent("miracle_dup_bread", "food_bread"),
    miracleParent("miracle_dup_shokupan", "food_shokupan"),
  ],
  foodDefinitions: foodCatalog,
  normalCookingRules,
  specialCookingRules,
});
if (duplicateShokupanCandidates.filter((candidate) => candidate.resultFoodId === "food_shokupan").length !== 1) {
  errors.push("Miracle cooking candidates should deduplicate by FoodId across reincarnation and normal routes.");
}

const miracleSpecialDuplicateCandidates = createMiracleCookingCandidates({
  parentInstances: [
    miracleParent("miracle_special_cheese_a", "food_cheese"),
    miracleParent("miracle_special_cheese_b", "food_cheese"),
  ],
  foodDefinitions: foodCatalog,
  normalCookingRules,
  specialCookingRules,
  goldenCookingRules,
});
if (!findMiracleCandidate(miracleSpecialDuplicateCandidates, "special", "food_cheese_fondue")) {
  errors.push("Special miracle cooking should preserve duplicate ingredient counts across different instances.");
}

const miracleGoldenLowerCandidates = createMiracleCookingCandidates({
  parentInstances: [
    miracleParent("miracle_golden_pizza", "food_pizza_margherita"),
    miracleParent("miracle_golden_beef", "food_chateaubriand"),
    miracleParent("miracle_golden_salmon", "food_salmon_en_croute"),
  ],
  foodDefinitions: foodCatalog,
  normalCookingRules,
  specialCookingRules,
  goldenCookingRules,
});
if (!findMiracleCandidate(miracleGoldenLowerCandidates, "golden-lower", "food_beef_wellington")) {
  errors.push("Golden lower miracle cooking should produce beef wellington from its three fixed ingredients.");
}

const miracleCremeBruleeAlternativeCandidates = createMiracleCookingCandidates({
  parentInstances: [
    miracleParent("miracle_creme_fettuccine", "food_fettuccine_alfredo"),
    miracleParent("miracle_creme_pudding", "food_pudding_a_la_mode"),
    miracleParent("miracle_creme_croquembouche", "food_croquembouche"),
  ],
  foodDefinitions: foodCatalog,
  normalCookingRules,
  specialCookingRules,
  goldenCookingRules,
});
if (!findMiracleCandidate(miracleCremeBruleeAlternativeCandidates, "golden-lower", "food_creme_brulee")) {
  errors.push("Golden lower miracle cooking should support one-of alternative ingredients.");
}

const miracleHeroParent = {
  ...miracleParent("miracle_hero", "food_egg", 5),
  isHero: true,
  heroName: "Tamago",
  heroBonus: { multiplier: { hp: 1.1 }, flatBonus: { attack: 1 } },
};
const miracleGoldenEggCandidates = createMiracleCookingCandidates({
  parentInstances: [
    miracleHeroParent,
    miracleParent("miracle_egg_royale", "food_egg_royale"),
    miracleParent("miracle_golden_lower", "food_beef_wellington"),
  ],
  foodDefinitions: foodCatalog,
  normalCookingRules,
  specialCookingRules,
  goldenCookingRules,
});
if (!findMiracleCandidate(miracleGoldenEggCandidates, "golden-egg", "food_golden_egg")) {
  errors.push("Golden egg miracle cooking should require hero egg golden lower ingredients.");
}

const miracleKingCandidates = createMiracleCookingCandidates({
  parentInstances: [
    miracleParent("miracle_king_a", "food_beef_wellington"),
    miracleParent("miracle_king_b", "food_premium_sushi"),
    miracleParent("miracle_king_c", "food_aqua_pazza"),
  ],
  foodDefinitions: foodCatalog,
  normalCookingRules,
  specialCookingRules,
  goldenCookingRules,
});
if (!findMiracleCandidate(miracleKingCandidates, "king-of-food", "food_king_of_food")) {
  errors.push("King of food miracle cooking should accept any three golden lower foods.");
}

const miracleHumanCandidates = createMiracleCookingCandidates({
  parentInstances: [
    miracleParent("miracle_human_a", "food_king_of_food"),
    miracleParent("miracle_human_b", "food_king_of_food"),
  ],
  foodDefinitions: foodCatalog,
  normalCookingRules,
  specialCookingRules,
  goldenCookingRules,
});
if (!findMiracleCandidate(miracleHumanCandidates, "human", "food_human")) {
  errors.push("Human miracle cooking should accept two king of food instances.");
}

const miracleNoCandidateResult = createMiracleCookingCandidates({
  parentA: miracleParent("miracle_toast", "food_toast"),
  parentB: miracleParent("miracle_fried_rice", "food_fried_rice"),
  foodDefinitions: foodCatalog,
  normalCookingRules,
});
if (
  miracleNoCandidateResult.length !== 2 ||
  !miracleNoCandidateResult.some((candidate) => candidate.source === "reincarnation" && candidate.resultFoodId === "food_toast") ||
  !miracleNoCandidateResult.some((candidate) => candidate.source === "reincarnation" && candidate.resultFoodId === "food_fried_rice")
) {
  errors.push("Miracle cooking should never return zero candidates for two valid parents because reincarnation candidates remain.");
}

const breadDefinitionForSearch = foodsById.get("food_bread");
const riceDefinitionForSearch = foodsById.get("food_white_rice");
const directReincarnationCandidates = createReincarnationCandidates({
  parentDefinitions: [breadDefinitionForSearch, riceDefinitionForSearch],
});
if (
  directReincarnationCandidates.length !== 2 ||
  !directReincarnationCandidates.every((candidate) => candidate.source === "reincarnation")
) {
  errors.push("createReincarnationCandidates should return each parent FoodId once.");
}
const directNormalCandidates = createNormalCandidates({
  foodDefinitions: foodCatalog,
  parentDefinitions: [breadDefinitionForSearch, foodsById.get("food_tomato")],
});
for (const expectedFoodId of ["food_shokupan", "food_toast", "food_garlic"]) {
  if (!directNormalCandidates.some((candidate) => candidate.source === "normal" && candidate.resultFoodId === expectedFoodId)) {
    errors.push(`createNormalCandidates should perform four-way cross search: missing ${expectedFoodId}.`);
  }
}
const directSpecialCandidates = createSpecialCandidates({
  parentDefinitions: [breadDefinitionForSearch, foodsById.get("food_tomato")],
  parentInstances: [
    miracleParent("direct_special_bread", "food_bread"),
    miracleParent("direct_special_tomato", "food_tomato"),
  ],
  specialCookingRules,
});
if (!directSpecialCandidates.some((candidate) => candidate.source === "special" && candidate.resultFoodId === "food_pizza")) {
  errors.push("createSpecialCandidates should add special candidates independently.");
}
const searchedFood = findFoodBySystemRankTier({
  foodDefinitions: foodCatalog,
  system: "bread",
  rank: "basic",
  layer: "basicMiddle",
});
if (searchedFood?.id !== "food_shokupan") {
  errors.push("findFoodBySystemRankTier should find a food only by system/rank/layer.");
}
const upperNormalCandidates = createNormalCandidates({
  foodDefinitions: foodCatalog,
  parentDefinitions: [foodsById.get("food_toast"), foodsById.get("food_fried_rice")],
});
if (upperNormalCandidates.length !== 0) {
  errors.push("createNormalCandidates should not generate candidates above an upper layer.");
}
const deduplicatedCandidates = deduplicateMiracleCookingCandidates([
  { kind: "normal", source: "reincarnation", resultFoodId: "food_bread", foodId: "food_bread" },
  { kind: "special", source: "special", resultFoodId: "food_bread", foodId: "food_bread" },
  { kind: "normal", source: "normal", resultFoodId: "food_shokupan", foodId: "food_shokupan" },
]);
if (deduplicatedCandidates.map((candidate) => candidate.resultFoodId).join(",") !== "food_bread,food_shokupan") {
  errors.push("deduplicateMiracleCookingCandidates should keep first route and remove duplicate FoodIds.");
}

let miracleSameParentThrows = false;
try {
  createMiracleCookingCandidates({
    parentA: miracleParent("miracle_same", "food_bread"),
    parentB: miracleParent("miracle_same", "food_white_rice"),
    foodDefinitions: foodCatalog,
    normalCookingRules,
  });
} catch (error) {
  miracleSameParentThrows = error instanceof RangeError;
}
if (!miracleSameParentThrows) errors.push("Miracle cooking candidate generation should reject the same FoodInstance.");

let miracleLowLevelThrows = false;
try {
  createMiracleCookingCandidates({
    parentA: miracleParent("miracle_low", "food_bread", 4),
    parentB: miracleParent("miracle_rice_ok", "food_white_rice", 5),
    foodDefinitions: foodCatalog,
    normalCookingRules,
  });
} catch (error) {
  miracleLowLevelThrows = error instanceof RangeError;
}
if (!miracleLowLevelThrows) errors.push("Miracle cooking candidate generation should reject parents below Lv5.");

const shokupanDefinition = foodsById.get("food_shokupan");
const inheritanceParentA = {
  ...miracleParent("inheritance_a", "food_bread", 5, [
    "move_common_bread_01",
    "move_common_bread_02",
  ]),
  stats: { hp: 90, attack: 30, defense: 24, sp: 21 },
  miracleCookingCount: 2,
};
const inheritanceParentB = {
  ...miracleParent("inheritance_b", "food_white_rice", 5, [
    "move_common_bread_02",
    "move_common_rice_01",
  ]),
  stats: { hp: 84, attack: 24, defense: 18, sp: 15 },
  miracleCookingCount: 3,
};
const inheritanceResult = createMiracleCookingInheritanceResult({
  parentA: inheritanceParentA,
  parentB: inheritanceParentB,
  childDefinition: shokupanDefinition,
  moveDefinitions,
});
const expectedInheritanceStats = {
  hp: Math.floor((inheritanceParentA.stats.hp + inheritanceParentB.stats.hp) / 2 / 3),
  attack: Math.floor((inheritanceParentA.stats.attack + inheritanceParentB.stats.attack) / 2 / 3),
  defense: Math.floor((inheritanceParentA.stats.defense + inheritanceParentB.stats.defense) / 2 / 3),
  sp: Math.floor((inheritanceParentA.stats.sp + inheritanceParentB.stats.sp) / 2 / 3),
};
if (inheritanceResult.inheritedMoveIds.join(",") !== "move_common_bread_01,move_common_bread_02,move_common_rice_01") {
  errors.push("Miracle cooking inheritance should keep move order child Lv1 -> parentA -> parentB and remove duplicates.");
}
if (JSON.stringify(inheritanceResult.inheritedStatBonuses) !== JSON.stringify(expectedInheritanceStats)) {
  errors.push("Miracle cooking inheritance should use floor(parent average / 3) for all stats.");
}
if (inheritanceResult.miracleCookingCount !== 6) {
  errors.push("Miracle cooking inheritance should sum parent miracle counts plus one.");
}

const cappedInheritanceResult = createMiracleCookingInheritanceResult({
  parentA: { ...inheritanceParentA, stats: { hp: 999, attack: 999, defense: 999, sp: 999 } },
  parentB: { ...inheritanceParentB, stats: { hp: 999, attack: 999, defense: 999, sp: 999 } },
  childDefinition: shokupanDefinition,
  moveDefinitions,
});
if (
  cappedInheritanceResult.inheritedStatBonuses.hp > shokupanDefinition.maxStats.hp - shokupanDefinition.baseStats.hp ||
  cappedInheritanceResult.inheritedStatBonuses.attack > shokupanDefinition.maxStats.attack - shokupanDefinition.baseStats.attack ||
  cappedInheritanceResult.inheritedStatBonuses.defense > shokupanDefinition.maxStats.defense - shokupanDefinition.baseStats.defense ||
  cappedInheritanceResult.inheritedStatBonuses.sp > shokupanDefinition.maxStats.sp - shokupanDefinition.baseStats.sp
) {
  errors.push("Miracle cooking inheritance should cap inherited bonuses at child max stats.");
}

const goldenDefinition = foodsById.get("food_beef_wellington");
const threeParentInheritanceA = {
  ...miracleParent("inheritance_three_a", "food_pizza_margherita", 5, ["move_common_bread_01"]),
  stats: { hp: 90, attack: 60, defense: 30, sp: 15 },
};
const threeParentInheritanceB = {
  ...miracleParent("inheritance_three_b", "food_chateaubriand", 5, ["move_common_meat_01"]),
  stats: { hp: 60, attack: 30, defense: 15, sp: 90 },
};
const threeParentInheritanceC = {
  ...miracleParent("inheritance_three_c", "food_salmon_en_croute", 5, ["move_common_seafood_01"]),
  stats: { hp: 30, attack: 15, defense: 90, sp: 60 },
};
const threeParentInheritanceResult = createMiracleCookingInheritanceResult({
  parentInstances: [threeParentInheritanceA, threeParentInheritanceB, threeParentInheritanceC],
  childDefinition: goldenDefinition,
  moveDefinitions,
});
const expectedThreeParentStats = {
  hp: Math.floor((90 + 60 + 30) / 3 / 3),
  attack: Math.floor((60 + 30 + 15) / 3 / 3),
  defense: Math.floor((30 + 15 + 90) / 3 / 3),
  sp: Math.floor((15 + 90 + 60) / 3 / 3),
};
if (JSON.stringify(threeParentInheritanceResult.inheritedStatBonuses) !== JSON.stringify(expectedThreeParentStats)) {
  errors.push("Miracle cooking inheritance should support three-parent average divided by three.");
}

const makePreviewSaveData = ({
  discoveredFoodIds = [],
  fe = 6000,
  heroInstanceId = "preview_hero",
  ownedFoods,
  partyInstanceIds,
}) => {
  const normalizedOwnedFoods = ownedFoods.some((food) => food.isHero === true)
    ? ownedFoods
    : [
        {
          ...miracleParent(heroInstanceId, "food_egg", 5, ["move_common_egg_01"]),
          isHero: true,
          heroName: "Tamago",
          heroBonus: {},
        },
        ...ownedFoods,
      ];

  return {
    saveId: "preview_save",
    heroName: "Tamago",
    heroInstanceId,
    ownedFoods: normalizedOwnedFoods,
    partyInstanceIds,
    fe,
    learnedRecipeIds: [],
    discoveredFoodIds: [...new Set(["food_egg", ...discoveredFoodIds])],
    recipeMapProgress: {
      clearedStageIds: [],
      unlockedLocationIds: ["food_town", "sakura_road"],
    },
    currentWorldLocation: { destination: "food-town" },
    stageExplorationStates: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
};

const findPreviewMiracleCandidate = (parents, resultFoodId, kind) => {
  const candidates = createMiracleCookingCandidates({
    parentInstances: parents,
    foodDefinitions: foodCatalog,
    normalCookingRules,
    specialCookingRules,
    goldenCookingRules,
  });
  return candidates.find((candidate) => candidate.resultFoodId === resultFoodId && candidate.kind === kind);
};

const assertPreviewMatchesExecution = ({
  candidate,
  label,
  parentFoodInstanceIds,
  saveData,
}) => {
  if (!candidate) {
    errors.push(`${label}: expected miracle cooking candidate was not generated.`);
    return;
  }

  const before = JSON.stringify(saveData);
  const previewResult = createMiracleCookingPreview({
    saveData,
    parentFoodInstanceIds,
    candidate,
    foodDefinitions: foodCatalog,
    normalCookingRules,
    specialCookingRules,
    goldenCookingRules,
    moveDefinitions,
  });
  if (!previewResult.success) {
    errors.push(`${label}: preview generation failed with ${previewResult.reason}.`);
    return;
  }
  if (JSON.stringify(saveData) !== before) {
    errors.push(`${label}: preview generation should not mutate source save data.`);
  }

  const executionResult = executeMiracleCooking({
    saveData,
    parentFoodInstanceIds,
    candidate,
    foodDefinitions: foodCatalog,
    normalCookingRules,
    specialCookingRules,
    goldenCookingRules,
    moveDefinitions,
    modifierDefinitions,
    modifierGrantRolls: noModifierGrantRolls,
    newInstanceId: `${label}_child`,
    createdAt: "2026-01-02T00:00:00.000Z",
  });
  if (!doesMiracleCookingPreviewMatchExecution({ preview: previewResult.preview, executionResult })) {
    errors.push(`${label}: preview should match executeMiracleCooking result.`);
  }
  if (executionResult.miracleCookingResult.createdChildFoodInstanceId !== executionResult.childFoodInstance.instanceId) {
    errors.push(`${label}: MiracleCookingResult should expose child FoodInstanceId.`);
  }
  if (executionResult.miracleCookingResult.createdFoodId !== executionResult.childFoodInstance.foodId) {
    errors.push(`${label}: MiracleCookingResult should expose created FoodId.`);
  }
  if (executionResult.nextPlayerSaveData.fe !== saveData.fe) {
    errors.push(`${label}: miracle cooking should not change FE.`);
  }
};

const previewBreadParent = { ...miracleParent("preview_bread", "food_bread", 5), stats: { hp: 30, attack: 9, defense: 8, sp: 7 } };
const previewTomatoParent = { ...miracleParent("preview_tomato", "food_tomato", 5), stats: { hp: 24, attack: 8, defense: 7, sp: 10 } };
const previewBreadNormalA = miracleParent("preview_bread_normal_a", "food_bread", 5);
const previewBreadNormalB = miracleParent("preview_bread_normal_b", "food_bread", 5);
assertPreviewMatchesExecution({
  label: "preview_normal_basic",
  saveData: makePreviewSaveData({
    ownedFoods: [previewBreadNormalA, previewBreadNormalB],
    partyInstanceIds: ["preview_bread_normal_a", "preview_bread_normal_b"],
    fe: 100,
  }),
  parentFoodInstanceIds: ["preview_bread_normal_a", "preview_bread_normal_b"],
  candidate: findPreviewMiracleCandidate([previewBreadNormalA, previewBreadNormalB], "food_shokupan", "normal"),
});
assertPreviewMatchesExecution({
  label: "preview_pizza",
  saveData: makePreviewSaveData({
    ownedFoods: [previewBreadParent, previewTomatoParent],
    partyInstanceIds: ["preview_bread", "preview_tomato"],
  }),
  parentFoodInstanceIds: ["preview_bread", "preview_tomato"],
  candidate: findPreviewMiracleCandidate([previewBreadParent, previewTomatoParent], "food_pizza", "special"),
});

const zeroFePizzaCandidate = findPreviewMiracleCandidate([previewBreadParent, previewTomatoParent], "food_pizza", "special");
const zeroFePizzaSaveData = makePreviewSaveData({
  fe: 0,
  ownedFoods: [previewBreadParent, previewTomatoParent],
  partyInstanceIds: ["preview_bread", "preview_tomato"],
});
if (!zeroFePizzaCandidate) {
  errors.push("preview_pizza_zero_fe: expected special pizza candidate.");
} else {
  const zeroFeBefore = JSON.stringify(zeroFePizzaSaveData);
  const zeroFePreviewResult = createMiracleCookingPreview({
    saveData: zeroFePizzaSaveData,
    parentFoodInstanceIds: ["preview_bread", "preview_tomato"],
    candidate: zeroFePizzaCandidate,
    foodDefinitions: foodCatalog,
    normalCookingRules,
    specialCookingRules,
    goldenCookingRules,
    moveDefinitions,
  });
  if (!zeroFePreviewResult.success) {
    errors.push(`preview_pizza_zero_fe: preview should be generated, got ${zeroFePreviewResult.reason}.`);
  }
  const zeroFeExecutionResult = executeMiracleCooking({
    saveData: zeroFePizzaSaveData,
    parentFoodInstanceIds: ["preview_bread", "preview_tomato"],
    candidate: zeroFePizzaCandidate,
    foodDefinitions: foodCatalog,
    normalCookingRules,
    specialCookingRules,
    goldenCookingRules,
    moveDefinitions,
    modifierDefinitions,
    modifierGrantRolls: noModifierGrantRolls,
    newInstanceId: "preview_pizza_zero_fe_child",
    createdAt: "2026-01-02T00:00:00.000Z",
  });
  if (zeroFeExecutionResult.nextPlayerSaveData.fe !== 0) {
    errors.push("preview_pizza_zero_fe: execution should not require or consume FE.");
  }
  if (JSON.stringify(zeroFePizzaSaveData) !== zeroFeBefore) {
    errors.push("preview_pizza_zero_fe: execution should not mutate source save data.");
  }
}

if (zeroFePizzaCandidate) {
  const modifiedParentSaveData = makePreviewSaveData({
    ownedFoods: [
      { ...previewBreadParent, knownMoveIds: ["move_common_bread_01"], modifierIds: ["modifier_legendary"] },
      { ...previewTomatoParent, knownMoveIds: ["move_common_rice_01"], modifierIds: ["modifier_sparkling"] },
    ],
    partyInstanceIds: ["preview_bread", "preview_tomato"],
  });
  const noParentModifierCopyResult = executeMiracleCooking({
    saveData: modifiedParentSaveData,
    parentFoodInstanceIds: ["preview_bread", "preview_tomato"],
    candidate: zeroFePizzaCandidate,
    foodDefinitions: foodCatalog,
    normalCookingRules,
    specialCookingRules,
    goldenCookingRules,
    moveDefinitions,
    modifierDefinitions,
    modifierGrantRolls: noModifierGrantRolls,
    newInstanceId: "preview_pizza_no_parent_modifier_copy_child",
    createdAt: "2026-01-02T00:00:00.000Z",
  });
  if (noParentModifierCopyResult.childFoodInstance.modifierIds.length !== 0) {
    errors.push("executeMiracleCooking must not copy parent modifierIds to the child.");
  }
  const legendaryModifierExecutionResult = executeMiracleCooking({
    saveData: modifiedParentSaveData,
    parentFoodInstanceIds: ["preview_bread", "preview_tomato"],
    candidate: zeroFePizzaCandidate,
    foodDefinitions: foodCatalog,
    normalCookingRules,
    specialCookingRules,
    goldenCookingRules,
    moveDefinitions,
    modifierDefinitions,
    modifierGrantRolls: {
      grantRoll: 0.7,
      rarityRoll: 0.99,
      normalModifierRoll: 0,
    },
    newInstanceId: "preview_pizza_legendary_modifier_child",
    createdAt: "2026-01-02T00:00:00.000Z",
  });
  if (legendaryModifierExecutionResult.childFoodInstance.modifierIds.join(",") !== "modifier_legendary") {
    errors.push("executeMiracleCooking should apply the newly granted modifier to the child.");
  }
  if (legendaryModifierExecutionResult.miracleCookingResult.modifierGrant.grantedModifierId !== "modifier_legendary") {
    errors.push("MiracleCookingResult should expose the newly granted modifier without UI diffing.");
  }
  if (
    JSON.stringify(legendaryModifierExecutionResult.miracleCookingResult.inheritance.inheritedStatBonuses) !==
    JSON.stringify(legendaryModifierExecutionResult.childFoodInstance.progressionStatBonuses)
  ) {
    errors.push("MiracleCookingResult should expose calculated stat inheritance for result display.");
  }
  if (
    legendaryModifierExecutionResult.miracleCookingResult.inheritance.inheritedMoveIds.join(",") !==
    "move_common_bread_01,move_common_rice_01"
  ) {
    errors.push("MiracleCookingResult should expose calculated inherited MoveIds for result display.");
  }
  const legendaryResultViewModel = createMiracleCookingResultViewModel({
    miracleCookingResult: legendaryModifierExecutionResult.miracleCookingResult,
    childFoodInstance: legendaryModifierExecutionResult.childFoodInstance,
    foodDefinitions: foodCatalog,
    moveDefinitions,
    modifierDefinitions,
  });
  if (
    legendaryResultViewModel.childName !== "ピザ" ||
    legendaryResultViewModel.spritePath !== foodsById.get("food_pizza").spritePath ||
    legendaryResultViewModel.grantedModifierName !== "伝説の" ||
    legendaryResultViewModel.isNewDiscovery !== true
  ) {
    errors.push("Miracle cooking result ViewModel should resolve food image name modifier name and discovery state from Result.");
  }
  if (
    JSON.stringify(legendaryResultViewModel.inheritedStatBonuses) !==
      JSON.stringify(legendaryModifierExecutionResult.miracleCookingResult.inheritance.inheritedStatBonuses) ||
    legendaryResultViewModel.inheritedMoveNames.join(",") !== "パン共通技1,ご飯共通技1"
  ) {
    errors.push("Miracle cooking result ViewModel should use Result inheritance data without recalculating.");
  }
  const noModifierResultViewModel = createMiracleCookingResultViewModel({
    miracleCookingResult: noParentModifierCopyResult.miracleCookingResult,
    childFoodInstance: noParentModifierCopyResult.childFoodInstance,
    foodDefinitions: foodCatalog,
    moveDefinitions,
    modifierDefinitions,
  });
  if (noModifierResultViewModel.grantedModifierName !== null) {
    errors.push("Miracle cooking result ViewModel should hide modifier display data when modifierGrant is null.");
  }
}

const previewCheeseA = { ...miracleParent("preview_cheese_a", "food_cheese", 5), stats: { hp: 40, attack: 12, defense: 14, sp: 16 } };
const previewCheeseB = { ...miracleParent("preview_cheese_b", "food_cheese", 5), stats: { hp: 50, attack: 15, defense: 10, sp: 20 } };
assertPreviewMatchesExecution({
  label: "preview_cheese_fondue",
  saveData: makePreviewSaveData({
    ownedFoods: [previewCheeseA, previewCheeseB],
    partyInstanceIds: ["preview_cheese_a"],
  }),
  parentFoodInstanceIds: ["preview_cheese_a", "preview_cheese_b"],
  candidate: findPreviewMiracleCandidate([previewCheeseA, previewCheeseB], "food_cheese_fondue", "special"),
});

const previewGoldenA = miracleParent("preview_golden_a", "food_beef_wellington", 5);
const previewGoldenB = miracleParent("preview_golden_b", "food_premium_sushi", 5);
const previewGoldenC = miracleParent("preview_golden_c", "food_shark_fin_starchy_noodles", 5);
const previewGoldenLowerA = miracleParent("preview_golden_lower_a", "food_pizza_margherita", 5);
const previewGoldenLowerB = miracleParent("preview_golden_lower_b", "food_chateaubriand", 5);
const previewGoldenLowerC = miracleParent("preview_golden_lower_c", "food_salmon_en_croute", 5);
assertPreviewMatchesExecution({
  label: "preview_golden_lower",
  saveData: makePreviewSaveData({
    ownedFoods: [previewGoldenLowerA, previewGoldenLowerB, previewGoldenLowerC],
    partyInstanceIds: ["preview_golden_lower_a", "preview_golden_lower_b", "preview_golden_lower_c"],
  }),
  parentFoodInstanceIds: ["preview_golden_lower_a", "preview_golden_lower_b", "preview_golden_lower_c"],
  candidate: findPreviewMiracleCandidate([previewGoldenLowerA, previewGoldenLowerB, previewGoldenLowerC], "food_beef_wellington", "golden-lower"),
});
assertPreviewMatchesExecution({
  label: "preview_king_of_food",
  saveData: makePreviewSaveData({
    ownedFoods: [previewGoldenA, previewGoldenB, previewGoldenC],
    partyInstanceIds: ["preview_golden_a", "preview_golden_b", "preview_golden_c"],
  }),
  parentFoodInstanceIds: ["preview_golden_a", "preview_golden_b", "preview_golden_c"],
  candidate: findPreviewMiracleCandidate([previewGoldenA, previewGoldenB, previewGoldenC], "food_king_of_food", "king-of-food"),
});

const previewHero = {
  ...miracleParent("preview_hero", "food_egg", 5, ["move_common_egg_01"]),
  isHero: true,
  heroName: "Tamago",
  heroBonus: {},
};
const previewEggRoyale = miracleParent("preview_egg_royale", "food_egg_royale", 5);
const previewGoldenLower = miracleParent("preview_golden_lower", "food_beef_wellington", 5);
assertPreviewMatchesExecution({
  label: "preview_golden_egg",
  saveData: makePreviewSaveData({
    discoveredFoodIds: ["food_egg", "food_egg_royale", "food_beef_wellington"],
    heroInstanceId: "preview_hero",
    ownedFoods: [previewHero, previewEggRoyale, previewGoldenLower],
    partyInstanceIds: ["preview_hero", "preview_egg_royale"],
  }),
  parentFoodInstanceIds: ["preview_hero", "preview_egg_royale", "preview_golden_lower"],
  candidate: findPreviewMiracleCandidate([previewHero, previewEggRoyale, previewGoldenLower], "food_golden_egg", "golden-egg"),
});

const assertHeroTransfersToMiracleChild = ({
  candidate,
  expectedResultFoodId,
  label,
  parentFoodInstanceIds,
  saveData,
}) => {
  if (!candidate) {
    errors.push(`${label}: expected hero miracle cooking candidate was not generated.`);
    return;
  }

  const parentInstances = parentFoodInstanceIds.map((instanceId) =>
    saveData.ownedFoods.find((food) => food.instanceId === instanceId),
  );
  const heroInheritanceResult = createMiracleCookingHeroInheritanceResult({
    parentInstances,
  });
  if (
    !heroInheritanceResult.willInheritHeroIdentity ||
    heroInheritanceResult.heroParentInstanceId !== saveData.heroInstanceId
  ) {
    errors.push(`${label}: hero inheritance should be based on the hero FoodInstance parent.`);
  }

  const previewResult = createMiracleCookingPreview({
    saveData,
    parentFoodInstanceIds,
    candidate,
    foodDefinitions: foodCatalog,
    normalCookingRules,
    specialCookingRules,
    goldenCookingRules,
    moveDefinitions,
  });
  if (!previewResult.success) {
    errors.push(`${label}: hero preview generation failed with ${previewResult.reason}.`);
    return;
  }
  if (!previewResult.preview.willInheritHeroIdentity || !previewResult.preview.child.willBeHero) {
    errors.push(`${label}: preview should show hero inheritance for every candidate kind.`);
  }

  const executionResult = executeMiracleCooking({
    saveData,
    parentFoodInstanceIds,
    candidate,
    foodDefinitions: foodCatalog,
    normalCookingRules,
    specialCookingRules,
    goldenCookingRules,
    moveDefinitions,
    modifierDefinitions,
    modifierGrantRolls: noModifierGrantRolls,
    newInstanceId: `${label}_child`,
    createdAt: "2026-01-02T00:00:00.000Z",
  });
  const nextSave = executionResult.nextPlayerSaveData;
  const heroFoods = nextSave.ownedFoods.filter((food) => food.isHero === true);
  const child = nextSave.ownedFoods.find((food) => food.instanceId === `${label}_child`);

  if (executionResult.resultFoodId !== expectedResultFoodId || child?.foodId !== expectedResultFoodId) {
    errors.push(`${label}: hero child result FoodId mismatch.`);
  }
  if (heroFoods.length !== 1 || heroFoods[0]?.instanceId !== `${label}_child`) {
    errors.push(`${label}: hero identity should move to exactly one child FoodInstance.`);
  }
  if (
    !executionResult.miracleCookingResult.heroInheritance.inherited ||
    executionResult.miracleCookingResult.heroInheritance.fromFoodInstanceId !== saveData.heroInstanceId ||
    executionResult.miracleCookingResult.heroInheritance.toFoodInstanceId !== `${label}_child`
  ) {
    errors.push(`${label}: MiracleCookingResult should expose hero inheritance state change.`);
  }
  if (nextSave.heroInstanceId !== `${label}_child`) {
    errors.push(`${label}: heroInstanceId should point to the child FoodInstance.`);
  }
  if (nextSave.ownedFoods.some((food) => parentFoodInstanceIds.includes(food.instanceId))) {
    errors.push(`${label}: consumed hero parent should not remain in ownedFoods.`);
  }
  if (!doesMiracleCookingPreviewMatchExecution({ preview: previewResult.preview, executionResult })) {
    errors.push(`${label}: hero preview should match executeMiracleCooking result.`);
  }
};

const makeHeroTransferSaveData = ({
  ownedFoods,
  partyInstanceIds = ["hero_transfer_hero", "hero_transfer_partner"],
}) =>
  makePreviewSaveData({
    discoveredFoodIds: ownedFoods.map((food) => food.foodId),
    heroInstanceId: "hero_transfer_hero",
    ownedFoods,
    partyInstanceIds,
  });

const heroTransferHeroEgg = {
  ...miracleParent("hero_transfer_hero", "food_egg", 5, ["move_common_egg_01"]),
  isHero: true,
  heroName: "Tamago",
  heroBonus: {},
};
const statInheritanceParentA = {
  ...heroTransferHeroEgg,
  stats: { hp: 999, attack: 999, defense: 999, sp: 999 },
  progressionStatBonuses: { hp: 9, attack: 6, defense: 3, sp: 0 },
};
const statInheritanceParentB = {
  ...miracleParent("hero_inheritance_partner", "food_milk", 5),
  stats: { hp: 888, attack: 888, defense: 888, sp: 888 },
  progressionStatBonuses: { hp: 3, attack: 12, defense: 9, sp: 6 },
  knownMoveIds: ["move_common_bread_02", "move_common_rice_01"],
};
const skillInheritanceParentA = {
  ...statInheritanceParentA,
  knownMoveIds: ["move_common_bread_01", "move_common_bread_02"],
};
const expectedMiracleStatInheritance = {
  hp: 2,
  attack: 3,
  defense: 2,
  sp: 1,
};
const heroOnlyInheritance = createMiracleCookingInheritance({
  parentInstances: [skillInheritanceParentA, statInheritanceParentB],
});
if (
  !heroOnlyInheritance.hero.willInheritHeroIdentity ||
  heroOnlyInheritance.hero.heroParentInstanceId !== "hero_transfer_hero"
) {
  errors.push("createMiracleCookingInheritance should store hero inheritance data from parent FoodInstances.");
}
if (JSON.stringify(heroOnlyInheritance.stats.inheritedBonuses) !== JSON.stringify(expectedMiracleStatInheritance)) {
  errors.push("MiracleCookingInheritance should store stat bonuses inherited from parent progressionStatBonuses.");
}
if (JSON.stringify(createMiracleCookingStatInheritance({
  parentInstances: [skillInheritanceParentA, statInheritanceParentB],
})) !== JSON.stringify(expectedMiracleStatInheritance)) {
  errors.push("createMiracleCookingStatInheritance should use floor(parent progression average / 3) for all stats.");
}
if (heroOnlyInheritance.skills.inheritedSkillIds.join(",") !== "move_common_bread_01,move_common_bread_02,move_common_rice_01") {
  errors.push("MiracleCookingInheritance should store parent skill union in parent order.");
}
if (
  createMiracleCookingSkillInheritance({
    parentInstances: [skillInheritanceParentA, statInheritanceParentB],
  }).join(",") !== "move_common_bread_01,move_common_bread_02,move_common_rice_01"
) {
  errors.push("createMiracleCookingSkillInheritance should inherit all parent skills and deduplicate by MoveId.");
}
const manySkillParentA = {
  ...skillInheritanceParentA,
  knownMoveIds: Array.from({ length: 18 }, (_, index) => `move_many_a_${index}`),
};
const manySkillParentB = {
  ...statInheritanceParentB,
  knownMoveIds: Array.from({ length: 18 }, (_, index) => `move_many_b_${index}`),
};
if (createMiracleCookingSkillInheritance({ parentInstances: [manySkillParentA, manySkillParentB] }).length !== 36) {
  errors.push("createMiracleCookingSkillInheritance should not cap inherited skill count.");
}
const childBeforeInheritance = {
  ...miracleParent("hero_inheritance_child", "food_fried_egg", 1, ["move_common_egg_01"]),
  modifierIds: ["modifier_test"],
  progressionStatBonuses: { hp: 1, attack: 1, defense: 1, sp: 1 },
  inheritedStatBonuses: { hp: 1, attack: 2, defense: 3, sp: 4 },
};
const childAfterInheritance = applyMiracleCookingInheritance({
  childFoodInstance: childBeforeInheritance,
  inheritance: heroOnlyInheritance,
});
if (
  childAfterInheritance.isHero !== true ||
  childAfterInheritance.heroName !== "Tamago" ||
  childAfterInheritance.instanceId !== childBeforeInheritance.instanceId
) {
  errors.push("applyMiracleCookingInheritance should apply hero inheritance to the child FoodInstance.");
}
if (
  childAfterInheritance.modifierIds.join(",") !== childBeforeInheritance.modifierIds.join(",") ||
  JSON.stringify(childAfterInheritance.inheritedStatBonuses) !== JSON.stringify(childBeforeInheritance.inheritedStatBonuses)
) {
  errors.push("applyMiracleCookingInheritance must not apply modifier or inheritedStatBonuses inheritance.");
}
if (childAfterInheritance.knownMoveIds.join(",") !== "move_common_egg_01,move_common_bread_01,move_common_bread_02,move_common_rice_01") {
  errors.push("applyMiracleCookingInheritance should preserve child Lv1 skills and add inherited parent skills.");
}
if (
  JSON.stringify(childAfterInheritance.progressionStatBonuses) !==
  JSON.stringify({ hp: 3, attack: 4, defense: 3, sp: 2 })
) {
  errors.push("applyMiracleCookingInheritance should add stat inheritance to child progressionStatBonuses.");
}
const statOnlyChild = applyMiracleCookingStatInheritance({
  childFoodInstance: childBeforeInheritance,
  inheritedBonuses: expectedMiracleStatInheritance,
});
if (
  JSON.stringify(statOnlyChild.progressionStatBonuses) !==
  JSON.stringify({ hp: 3, attack: 4, defense: 3, sp: 2 })
) {
  errors.push("applyMiracleCookingStatInheritance should add inherited bonuses without mutating the child.");
}
if (JSON.stringify(childBeforeInheritance.progressionStatBonuses) !== JSON.stringify({ hp: 1, attack: 1, defense: 1, sp: 1 })) {
  errors.push("Miracle cooking stat inheritance must not mutate the parent or child input instances.");
}
const skillOnlyChild = applyMiracleCookingSkillInheritance({
  childFoodInstance: childBeforeInheritance,
  inheritedSkillIds: ["move_common_egg_01", "move_common_bread_01", "move_common_bread_02", "move_common_bread_01"],
});
if (skillOnlyChild.knownMoveIds.join(",") !== "move_common_egg_01,move_common_bread_01,move_common_bread_02") {
  errors.push("applyMiracleCookingSkillInheritance should add inherited skills without duplicates.");
}
if (childBeforeInheritance.knownMoveIds.join(",") !== "move_common_egg_01") {
  errors.push("Miracle cooking skill inheritance must not mutate the child input instance.");
}
const normalModifierDefinitions = getNormalMiracleCookingModifierDefinitions(modifierDefinitions);
const legendaryModifierDefinition = modifierDefinitions.find((modifierDefinition) => modifierDefinition.rarity === "legendary");
if (!legendaryModifierDefinition || legendaryModifierDefinition.id !== "modifier_legendary") {
  errors.push("Modifier master should expose modifier_legendary as the legendary miracle cooking modifier.");
}
if (normalModifierDefinitions.some((modifierDefinition) => modifierDefinition.id === "modifier_legendary")) {
  errors.push("Normal miracle cooking modifier candidates must not include the legendary modifier.");
}
if (normalModifierDefinitions.map((modifierDefinition) => modifierDefinition.id).join(",") !== "modifier_spicy,modifier_love_filled,modifier_sparkling") {
  errors.push("Normal miracle cooking modifier candidates should come from non-legendary modifier master entries.");
}
const noModifierGrant = createMiracleCookingModifierGrant({
  modifierDefinitions,
  grantRoll: 0.699999,
  rarityRoll: 0.999999,
  normalModifierRoll: 0.999999,
});
if (noModifierGrant.grantedModifierId !== null) {
  errors.push("grantRoll below 0.7 should grant no miracle cooking modifier.");
}
const normalModifierGrantAtBoundary = createMiracleCookingModifierGrant({
  modifierDefinitions,
  grantRoll: 0.7,
  rarityRoll: 0,
  normalModifierRoll: 0,
});
if (normalModifierGrantAtBoundary.grantedModifierId !== "modifier_spicy") {
  errors.push("grantRoll at 0.7 should grant a normal modifier when rarityRoll is below 0.99.");
}
const normalModifierGrantNearLegendary = createMiracleCookingModifierGrant({
  modifierDefinitions,
  grantRoll: 0.7,
  rarityRoll: 0.989999,
  normalModifierRoll: 0.999999,
});
if (normalModifierGrantNearLegendary.grantedModifierId === "modifier_legendary") {
  errors.push("rarityRoll below 0.99 should not grant the legendary modifier.");
}
const legendaryModifierGrant = createMiracleCookingModifierGrant({
  modifierDefinitions,
  grantRoll: 0.7,
  rarityRoll: 0.99,
  normalModifierRoll: 0,
});
if (legendaryModifierGrant.grantedModifierId !== "modifier_legendary") {
  errors.push("rarityRoll at 0.99 should grant the legendary modifier.");
}
const deterministicModifierGrant = createMiracleCookingModifierGrant({
  modifierDefinitions,
  grantRoll: 0.8,
  rarityRoll: 0.1,
  normalModifierRoll: 0.4,
});
if (
  deterministicModifierGrant.grantedModifierId !==
  createMiracleCookingModifierGrant({
    modifierDefinitions,
    grantRoll: 0.8,
    rarityRoll: 0.1,
    normalModifierRoll: 0.4,
  }).grantedModifierId
) {
  errors.push("createMiracleCookingModifierGrant should be deterministic for the same input rolls.");
}
const childAfterNoModifierGrant = applyMiracleCookingModifierGrant({
  childFoodInstance: childBeforeInheritance,
  modifierGrant: noModifierGrant,
});
if (childAfterNoModifierGrant.modifierIds.length !== 0) {
  errors.push("applyMiracleCookingModifierGrant should clear modifiers when no modifier is granted.");
}
const childAfterLegendaryModifierGrant = applyMiracleCookingModifierGrant({
  childFoodInstance: childBeforeInheritance,
  modifierGrant: legendaryModifierGrant,
});
if (childAfterLegendaryModifierGrant.modifierIds.join(",") !== "modifier_legendary") {
  errors.push("applyMiracleCookingModifierGrant should apply exactly one granted modifier.");
}
if (childBeforeInheritance.modifierIds.join(",") !== "modifier_test") {
  errors.push("applyMiracleCookingModifierGrant must not mutate the child input.");
}
const heroTransferMilk = miracleParent("hero_transfer_partner", "food_milk", 5);
const heroTransferVinegaredRice = miracleParent("hero_transfer_partner", "food_vinegared_rice", 5);
const heroTransferEggRoyale = miracleParent("hero_transfer_egg_royale", "food_egg_royale", 5);
const heroTransferGoldenLower = miracleParent("hero_transfer_golden_lower", "food_beef_wellington", 5);
const heroEggAndMilkSaveData = makeHeroTransferSaveData({
  ownedFoods: [heroTransferHeroEgg, heroTransferMilk],
});
assertHeroTransfersToMiracleChild({
  label: "hero_reincarnation",
  expectedResultFoodId: "food_egg",
  saveData: heroEggAndMilkSaveData,
  parentFoodInstanceIds: ["hero_transfer_hero", "hero_transfer_partner"],
  candidate: findPreviewMiracleCandidate([heroTransferHeroEgg, heroTransferMilk], "food_egg", "normal"),
});
assertHeroTransfersToMiracleChild({
  label: "hero_normal",
  expectedResultFoodId: "food_fried_egg",
  saveData: heroEggAndMilkSaveData,
  parentFoodInstanceIds: ["hero_transfer_hero", "hero_transfer_partner"],
  candidate: findPreviewMiracleCandidate([heroTransferHeroEgg, heroTransferMilk], "food_fried_egg", "normal"),
});
assertHeroTransfersToMiracleChild({
  label: "hero_special",
  expectedResultFoodId: "food_egg_sushi",
  saveData: makeHeroTransferSaveData({
    ownedFoods: [heroTransferHeroEgg, heroTransferVinegaredRice],
  }),
  parentFoodInstanceIds: ["hero_transfer_hero", "hero_transfer_partner"],
  candidate: findPreviewMiracleCandidate([heroTransferHeroEgg, heroTransferVinegaredRice], "food_egg_sushi", "special"),
});
assertHeroTransfersToMiracleChild({
  label: "hero_golden_egg",
  expectedResultFoodId: "food_golden_egg",
  saveData: makePreviewSaveData({
    discoveredFoodIds: ["food_egg", "food_egg_royale", "food_beef_wellington"],
    heroInstanceId: "hero_transfer_hero",
    ownedFoods: [heroTransferHeroEgg, heroTransferEggRoyale, heroTransferGoldenLower],
    partyInstanceIds: ["hero_transfer_hero", "hero_transfer_egg_royale"],
  }),
  parentFoodInstanceIds: ["hero_transfer_hero", "hero_transfer_egg_royale", "hero_transfer_golden_lower"],
  candidate: findPreviewMiracleCandidate(
    [heroTransferHeroEgg, heroTransferEggRoyale, heroTransferGoldenLower],
    "food_golden_egg",
    "golden-egg",
  ),
});

const previewKingA = miracleParent("preview_king_a", "food_king_of_food", 5);
const previewKingB = miracleParent("preview_king_b", "food_king_of_food", 5);
assertPreviewMatchesExecution({
  label: "preview_human",
  saveData: makePreviewSaveData({
    ownedFoods: [previewKingA, previewKingB],
    partyInstanceIds: ["preview_king_a", "preview_king_b"],
  }),
  parentFoodInstanceIds: ["preview_king_a", "preview_king_b"],
  candidate: findPreviewMiracleCandidate([previewKingA, previewKingB], "food_human", "human"),
});

let unknownInheritedMoveThrows = false;
try {
  createMiracleCookingInheritanceResult({
    parentA: miracleParent("inheritance_unknown_a", "food_bread", 5, ["move_unknown"]),
    parentB: miracleParent("inheritance_unknown_b", "food_white_rice", 5, []),
    childDefinition: shokupanDefinition,
    moveDefinitions,
  });
} catch (error) {
  unknownInheritedMoveThrows = error instanceof RangeError;
}
if (!unknownInheritedMoveThrows) errors.push("Miracle cooking inheritance should reject unknown MoveId.");

const miraclePreviewSource = readFileSync(resolve(root, "features/save/logic/createMiracleCookingPreview.ts"), "utf8");
const miracleExecutionSource = readFileSync(resolve(root, "features/save/logic/executeMiracleCooking.ts"), "utf8");
const miracleCookedFoodSource = readFileSync(resolve(root, "features/save/logic/createMiracleCookedFoodInstance.ts"), "utf8");
const miracleInheritanceSystemSource = readFileSync(resolve(root, "features/save/logic/createMiracleCookingInheritance.ts"), "utf8");
const miracleModifierGrantSource = readFileSync(resolve(root, "features/save/logic/createMiracleCookingModifierGrant.ts"), "utf8");
const miracleHeroInheritanceSource = readFileSync(resolve(root, "features/save/logic/createMiracleCookingHeroInheritanceResult.ts"), "utf8");
const foodTypesSource = readFileSync(resolve(root, "features/food/types.ts"), "utf8");
const miracleContainerSource = readFileSync(resolve(root, "features/cooking/components/MiracleCookingContainer.tsx"), "utf8");
const miraclePreviewPanelSource = readFileSync(resolve(root, "features/cooking/components/MiracleCookingPreviewPanel.tsx"), "utf8");
const miracleResultPanelSource = readFileSync(resolve(root, "features/cooking/components/MiracleCookingResultPanel.tsx"), "utf8");
const miracleResultViewModelSource = readFileSync(resolve(root, "features/cooking/logic/createMiracleCookingResultViewModel.ts"), "utf8");

for (const functionName of [
  "getSelectedMiracleCookingParents",
  "assertMiracleCookingCandidateIsAvailable",
  "getMiracleCookingResultDefinition",
  "assertNewMiracleCookingFoodInstanceId",
  "createMiracleCookingChild",
  "createMiracleCookingResult",
]) {
  if (!miracleExecutionSource.includes(`export const ${functionName}`)) {
    errors.push(`executeMiracleCooking orchestration helper missing: ${functionName}.`);
  }
}
const miracleApplyResultSource = readFileSync(resolve(root, "features/save/logic/applyMiracleCookingResult.ts"), "utf8");
for (const functionName of [
  "removeParentFoodInstances",
  "addMiracleCookingChild",
  "updatePartyAfterMiracleCooking",
]) {
  if (!miracleApplyResultSource.includes(`export const ${functionName}`)) {
    errors.push(`Miracle cooking save update helper missing: ${functionName}.`);
  }
}
const executeMiracleCookingBody = miracleExecutionSource.slice(
  miracleExecutionSource.indexOf("export const executeMiracleCooking ="),
);
const expectedExecutionStepOrder = [
  "validateMiracleCookingExecution",
  "assertNewMiracleCookingFoodInstanceId",
  "getSelectedMiracleCookingParents",
  "getMiracleCookingResultDefinition",
  "createMiracleCookingModifierGrant",
  "createMiracleCookingChild",
  "removeParentFoodInstances",
  "addMiracleCookingChild",
  "updatePartyAfterMiracleCooking",
  "applyMiracleCookingDiscovery",
  "createMiracleCookingResult",
];
let previousExecutionStepIndex = -1;
for (const functionName of expectedExecutionStepOrder) {
  const currentIndex = executeMiracleCookingBody.indexOf(functionName);
  if (currentIndex < 0) {
    errors.push(`executeMiracleCooking should call ${functionName}.`);
  } else if (currentIndex <= previousExecutionStepIndex) {
    errors.push("executeMiracleCooking should call orchestration helpers in the official order.");
  }
  previousExecutionStepIndex = currentIndex;
}
if (
  executeMiracleCookingBody.includes("createMiracleCookingCandidates") ||
  executeMiracleCookingBody.includes("createMiracleCookingHeroInheritanceResult") ||
  executeMiracleCookingBody.includes(".find(") ||
  executeMiracleCookingBody.includes("switch (") ||
  executeMiracleCookingBody.includes("case ")
) {
  errors.push("executeMiracleCooking should orchestrate helpers without candidate generation hero checks Food search or switch logic.");
}
const miracleCookingResultTypeSource = miracleExecutionSource.slice(
  miracleExecutionSource.indexOf("export type MiracleCookingResult"),
  miracleExecutionSource.indexOf("export type MiracleCookingExecutionInvalidReason"),
);
for (const fieldName of [
  "consumedParentFoodInstanceIds",
  "createdChildFoodInstanceId",
  "createdFoodId",
  "heroInheritance",
  "discovery",
  "isNewFoodDiscovery",
  "inheritance",
  "inheritedStatBonuses",
  "inheritedMoveIds",
  "modifierGrant",
]) {
  if (!miracleCookingResultTypeSource.includes(fieldName)) {
    errors.push(`MiracleCookingResult missing event field: ${fieldName}.`);
  }
}
if (
  miracleCookingResultTypeSource.includes("message") ||
  miracleCookingResultTypeSource.includes("label") ||
  miracleCookingResultTypeSource.includes("text") ||
  miracleCookingResultTypeSource.includes("React") ||
  miracleCookingResultTypeSource.includes("JSX") ||
  miracleCookingResultTypeSource.includes("Element")
) {
  errors.push("MiracleCookingResult must not contain UI strings React elements or UI state.");
}
const createMiracleCookingResultSource = miracleExecutionSource.slice(
  miracleExecutionSource.indexOf("export const createMiracleCookingResult"),
  miracleExecutionSource.indexOf("export const validateMiracleCookingExecution"),
);
if (createMiracleCookingResultSource.includes("nextPlayerSaveData") || createMiracleCookingResultSource.includes("ownedFoods")) {
  errors.push("createMiracleCookingResult should only build the event object, not save data.");
}
if (!executeMiracleCookingBody.includes("const miracleCookingResult = createMiracleCookingResult")) {
  errors.push("executeMiracleCooking should generate MiracleCookingResult only through createMiracleCookingResult.");
}
if (
  !miracleResultViewModelSource.includes("export const createMiracleCookingResultViewModel") ||
  !miracleResultViewModelSource.includes("miracleCookingResult.inheritance.inheritedStatBonuses") ||
  !miracleResultViewModelSource.includes("miracleCookingResult.inheritance.inheritedMoveIds") ||
  !miracleResultViewModelSource.includes("miracleCookingResult.modifierGrant.grantedModifierId") ||
  !miracleResultViewModelSource.includes("miracleCookingResult.discovery.isNewFoodDiscovery")
) {
  errors.push("Miracle cooking result ViewModel should be generated from MiracleCookingResult event data.");
}
if (
  miracleResultViewModelSource.includes("parentInstances") ||
  miracleResultViewModelSource.includes("parentFoodInstanceIds") ||
  miracleResultViewModelSource.includes("progressionStatBonuses") ||
  miracleResultViewModelSource.includes(".modifierIds") ||
  miracleResultViewModelSource.includes("ownedFoods")
) {
  errors.push("Miracle cooking result ViewModel must not recalculate from parents child modifiers or ownedFoods.");
}
if (
  !miracleContainerSource.includes("createMiracleCookingResultViewModel") ||
  !miracleContainerSource.includes("setResultViewModel(nextResultViewModel)") ||
  !miracleContainerSource.includes("setStep(\"result\")") ||
  !miracleContainerSource.includes("resetTransientCookingState")
) {
  errors.push("MiracleCookingContainer should show a result screen only after successful execution and reset transient state after closing it.");
}
const executeFunctionSource = miracleContainerSource.slice(
  miracleContainerSource.indexOf("const execute = () =>"),
  miracleContainerSource.indexOf("const resetTransientCookingState"),
);
const executeCatchSource = executeFunctionSource.slice(
  executeFunctionSource.indexOf("} catch"),
  executeFunctionSource.indexOf("} finally"),
);
if (executeCatchSource.includes("setSelectedCandidate(null)") || executeCatchSource.includes("setSelectedParentIds([])")) {
  errors.push("MiracleCookingContainer should keep parent and candidate selection on execution failure.");
}
if (
  !miracleResultPanelSource.includes("主人公の力を引き継いだ") ||
  !miracleResultPanelSource.includes("受け継いだ力") ||
  !miracleResultPanelSource.includes("覚えている技") ||
  !miracleResultPanelSource.includes("修飾詞") ||
  !miracleResultPanelSource.includes("図鑑に新しく登録された")
) {
  errors.push("MiracleCookingResultPanel should display birth hero stat move modifier and discovery result sections.");
}
if (!miracleModifierGrantSource.includes("export type MiracleCookingModifierGrant")) {
  errors.push("Miracle cooking modifier grant should have a dedicated event data type.");
}
if (
  !miracleModifierGrantSource.includes("grantRoll < MODIFIER_GRANT_THRESHOLD") ||
  !miracleModifierGrantSource.includes("rarityRoll >= LEGENDARY_MODIFIER_THRESHOLD")
) {
  errors.push("Miracle cooking modifier grant should implement the 70% / 99% two-stage boundaries.");
}
if (miracleModifierGrantSource.includes("Math.random")) {
  errors.push("Miracle cooking modifier grant pure logic must not call Math.random.");
}
const createMiracleCookingModifierGrantSource = miracleModifierGrantSource.slice(
  miracleModifierGrantSource.indexOf("export const createMiracleCookingModifierGrant"),
  miracleModifierGrantSource.indexOf("export const applyMiracleCookingModifierGrant"),
);
if (
  createMiracleCookingModifierGrantSource.includes("parentInstances") ||
  createMiracleCookingModifierGrantSource.includes("parentFoodInstance") ||
  createMiracleCookingModifierGrantSource.includes("modifierIds")
) {
  errors.push("Miracle cooking modifier grant must not inspect parent modifierIds.");
}
if (!miracleCookedFoodSource.includes("applyMiracleCookingModifierGrant")) {
  errors.push("createMiracleCookedFoodInstance should apply the generated modifier grant to the child.");
}
if (
  !miracleInheritanceSystemSource.includes("export type MiracleCookingInheritance") ||
  !miracleInheritanceSystemSource.includes("hero:") ||
  !miracleInheritanceSystemSource.includes("stats:") ||
  !miracleInheritanceSystemSource.includes("skills:")
) {
  errors.push("MiracleCookingInheritance should expose common inheritance slots for hero stats and skills.");
}
if (
  !miracleInheritanceSystemSource.includes("export const createMiracleCookingInheritance") ||
  !miracleInheritanceSystemSource.includes("export const applyMiracleCookingInheritance")
) {
  errors.push("Miracle cooking inheritance should be created and applied through dedicated pure functions.");
}
if (
  !miracleInheritanceSystemSource.includes("export const createMiracleCookingStatInheritance") ||
  !miracleInheritanceSystemSource.includes("export const applyMiracleCookingStatInheritance") ||
  !miracleInheritanceSystemSource.includes("export const createMiracleCookingSkillInheritance") ||
  !miracleInheritanceSystemSource.includes("export const applyMiracleCookingSkillInheritance") ||
  !miracleInheritanceSystemSource.includes("inheritedBonuses") ||
  !miracleInheritanceSystemSource.includes("inheritedSkillIds") ||
  !miracleInheritanceSystemSource.includes("progressionStatBonuses")
) {
  errors.push("MiracleCookingInheritance stats and skills must be implemented through dedicated pure functions.");
}
if (
  !miracleInheritanceSystemSource.includes("Math.floor") ||
  !miracleInheritanceSystemSource.includes("parentInstances.length") ||
  miracleInheritanceSystemSource.includes("currentHp") ||
  miracleInheritanceSystemSource.includes("currentSp") ||
  miracleInheritanceSystemSource.includes("statStages")
) {
  errors.push("Miracle cooking stat inheritance must use one shared floor(parent progression average / 3) rule and avoid battle-only stats.");
}
if (
  !miracleInheritanceSystemSource.includes("skills: {") ||
  !miracleInheritanceSystemSource.includes("appendUniqueMoveIds") ||
  !miracleInheritanceSystemSource.includes("parentInstance.knownMoveIds")
) {
  errors.push("MiracleCookingInheritance must implement skill inheritance from parent knownMoveIds.");
}
if (
  executeMiracleCookingBody.includes("knownMoveIds") ||
  executeMiracleCookingBody.includes("inheritedSkillIds") ||
  executeMiracleCookingBody.includes("appendUniqueMoveIds")
) {
  errors.push("executeMiracleCooking must not contain skill inheritance logic.");
}
if (miracleInheritanceSystemSource.includes("modifiers:") || miracleInheritanceSystemSource.includes("modifierInheritance")) {
  errors.push("MiracleCookingInheritance must not keep a parent modifier inheritance placeholder.");
}
if (
  executeMiracleCookingBody.includes("progressionStatBonuses") ||
  executeMiracleCookingBody.includes("Math.floor")
) {
  errors.push("executeMiracleCooking must not contain stat inheritance calculation.");
}
if (
  !miracleExecutionSource.includes("createMiracleCookingInheritance") ||
  miracleExecutionSource.includes("createMiracleCookingHeroInheritanceResult")
) {
  errors.push("executeMiracleCooking should use MiracleCookingInheritance instead of direct hero inheritance.");
}
if (
  !miracleCookedFoodSource.includes("applyMiracleCookingInheritance") ||
  miracleCookedFoodSource.includes("heroInheritanceResult")
) {
  errors.push("createMiracleCookedFoodInstance should apply MiracleCookingInheritance rather than direct hero inheritance.");
}
if (
  miracleExecutionSource.includes("Hero FoodInstance can only be consumed by golden egg") ||
  miracleExecutionSource.includes('candidate.kind !== "golden-egg"') ||
  miracleCookedFoodSource.includes("Hero FoodInstance can only be inherited by golden egg") ||
  miracleCookedFoodSource.includes('kind !== "golden-egg"')
) {
  errors.push("Hero miracle cooking inheritance must not be restricted to golden egg candidates.");
}
if (miracleHeroInheritanceSource.includes("food_golden_egg") || miracleHeroInheritanceSource.includes(".foodId")) {
  errors.push("Hero miracle cooking inheritance must be decided by FoodInstance hero identity, not FoodId.");
}
const foodDefinitionBaseSource = foodTypesSource.slice(
  foodTypesSource.indexOf("export type FoodDefinitionBase"),
  foodTypesSource.indexOf("export type FoodDefinition ="),
);
if (
  foodDefinitionBaseSource.includes("isHero") ||
  foodDefinitionBaseSource.includes("heroName") ||
  foodDefinitionBaseSource.includes("heroBonus")
) {
  errors.push("FoodDefinition must not own hero identity fields.");
}
if (
  miraclePreviewSource.includes("foodEnergy") ||
  miraclePreviewSource.includes("FoodEnergy") ||
  miraclePreviewSource.includes("allowInsufficientFoodEnergy") ||
  miracleExecutionSource.includes("insufficient-food-energy") ||
  miracleExecutionSource.includes("getMiracleCookingFeCost") ||
  miracleExecutionSource.includes("consumeMiracleCookingFe") ||
  miracleExecutionSource.includes("foodEnergyCost") ||
  miracleExecutionSource.includes("nextFoodEnergy") ||
  miracleExecutionSource.includes("previousFoodEnergy") ||
  miracleExecutionSource.includes("fe: nextFoodEnergy") ||
  miracleCookingResultTypeSource.includes("foodEnergy") ||
  miracleContainerSource.includes("foodEnergy") ||
  miracleContainerSource.includes(".fe -") ||
  miraclePreviewPanelSource.includes("preview.foodEnergy") ||
  miraclePreviewPanelSource.includes("必要FE") ||
  miraclePreviewPanelSource.includes("所持FE")
) {
  errors.push("Miracle cooking must not contain FE cost preview result execution or UI logic.");
}
if (!miraclePreviewPanelSource.includes("preview.willInheritHeroIdentity")) {
  errors.push("MiracleCookingPreviewPanel should show hero inheritance for any hero parent candidate.");
}

for (const item of evolutionCandidateLogicIssues) errors.push(`Invalid evolution candidate logic: ${item}`);

const reachableFoodIds = new Set();
for (const rule of evolutionRules) reachableFoodIds.add(rule.toFoodId);
for (const rule of normalCookingRules) {
  if ("resultFoodId" in rule) reachableFoodIds.add(rule.resultFoodId);
}
for (const rule of specialCookingRules) reachableFoodIds.add(rule.resultFoodId);
for (const rule of goldenCookingRules) reachableFoodIds.add(rule.resultFoodId);

const unreachableFoods = foodCatalog.filter((food) => !reachableFoodIds.has(food.id));
const unreachableFoodsAfterEntryExclusion = unreachableFoods.filter((food) => !entryFoodIds.has(food.id));
if (unreachableFoodsAfterEntryExclusion.length > 0) {
  warnings.push(
    `Unreachable foods after entry exclusion: ${unreachableFoodsAfterEntryExclusion
      .map((food) => `${food.encyclopediaNo}:${food.id}`)
      .join(", ")}`,
  );
}

const recipeDefinitionsById = new Map(recipeDefinitions.map((recipe) => [recipe.id, recipe]));
const recipeDefinitionsByResult = new Map(recipeDefinitions.map((recipe) => [recipe.resultFoodId, recipe]));
const duplicateRecipeDefinitionIds = duplicates(recipeDefinitions.map((recipe) => recipe.id));
for (const id of duplicateRecipeDefinitionIds) errors.push(`Duplicate RecipeDefinition id: ${id}`);

for (const recipe of recipeDefinitions) {
  if (!foodIds.has(recipe.resultFoodId)) {
    errors.push(`RecipeDefinition resultFoodId not found: ${recipe.id} -> ${recipe.resultFoodId}`);
  }
  if (typeof recipe.name !== "string" || recipe.name.length === 0) {
    errors.push(`RecipeDefinition name must be non-empty: ${recipe.id}`);
  }
  if (!Number.isSafeInteger(recipe.feCost) || recipe.feCost < 0) {
    errors.push(`RecipeDefinition feCost must be a non-negative safe integer: ${recipe.id}`);
  }
  if ("requiredFoodIds" in recipe) {
    errors.push(`RecipeDefinition must not include miracle ingredient requirements: ${recipe.id}`);
  }
}

for (const food of foodCatalog) {
  if (food.recipeId && !recipeDefinitionsById.has(food.recipeId)) {
    errors.push(`FoodDefinition recipeId has no RecipeDefinition: ${food.id} -> ${food.recipeId}`);
  }
  if (food.recipeId) {
    const recipe = recipeDefinitionsById.get(food.recipeId);
    if (recipe && recipe.resultFoodId !== food.id) {
      errors.push(
        `FoodDefinition recipeId result mismatch: ${food.id} uses ${food.recipeId}, recipe result is ${recipe.resultFoodId}`,
      );
    }
  }
}

for (const recipe of recipeDefinitions) {
  const food = foodsById.get(recipe.resultFoodId);
  if (!food?.recipeId) {
    errors.push(`RecipeDefinition exists for food without FoodDefinition.recipeId: ${recipe.id}`);
  } else if (food.recipeId !== recipe.id) {
    errors.push(`RecipeDefinition id mismatch for ${food.id}: food has ${food.recipeId}, recipe has ${recipe.id}`);
  }
}

const missingRecipeIds = foodCatalog
  .filter((food) => food.recipeId && !recipeDefinitionsByResult.has(food.id))
  .map((food) => food.id);

const referenceBreakCount = errors.filter((error) => error.includes("not found")).length;

console.log("Cooking master validation report");
console.log("");
console.log(`Evolution rules: ${evolutionRules.length}`);
console.log(`Normal cooking rules: ${normalCookingRules.length}`);
console.log(`Special cooking rules: ${specialCookingRules.length}`);
console.log(`Golden lower cooking rules: ${goldenLowerRules.length}`);
console.log(`Golden upper cooking rules: ${goldenUpperRules.length}`);
console.log(`Recipe definitions: ${recipeDefinitions.length}`);
console.log("");
console.log(`Duplicate EvolutionRuleId: ${duplicateCounts.evolutionRuleIds}`);
console.log(`Duplicate NormalCookingRuleId: ${duplicateCounts.normalCookingRuleIds}`);
console.log(`Duplicate SpecialCookingRuleId: ${duplicateCounts.specialCookingRuleIds}`);
console.log(`Duplicate GoldenCookingRuleId: ${duplicateCounts.goldenCookingRuleIds}`);
console.log(`Duplicate evolution signatures: ${duplicateCounts.evolutionSignatures}`);
console.log(`Duplicate special cooking signatures: ${duplicateCounts.specialCookingSignatures}`);
console.log(`Reference breaks: ${referenceBreakCount}`);
console.log(`Evolution cycles: ${cycles.length}`);
console.log(`Evolution candidate logic issues: ${evolutionCandidateLogicIssues.length}`);
console.log(`Unreachable foods: ${unreachableFoods.length}`);
console.log(`Unreachable foods after entry exclusion: ${unreachableFoodsAfterEntryExclusion.length}`);
console.log(`Missing recipe ids: ${missingRecipeIds.length}`);
console.log("");
console.log("Golden cooking checks:");
console.log(`- Golden lower 9 rules: ${goldenLowerRules.length === 9 ? "ok" : "failed"}`);
console.log(
  `- Golden lower 3 ingredients each: ${goldenLowerRules.every((rule) => rule.ingredients.length === 3) ? "ok" : "failed"}`,
);
console.log(`- Golden egg condition: ${goldenEgg ? "checked" : "missing"}`);
console.log(`- King of food condition: ${kingOfFood ? "checked" : "missing"}`);
console.log(`- Human condition: ${human ? "checked" : "missing"}`);

if (warnings.length > 0) {
  console.log("");
  console.log("Warnings:");
  for (const warning of warnings) console.log(`- ${warning}`);
}

if (errors.length > 0) {
  console.error("");
  console.error("Validation failed");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("");
console.log("Cooking master validation passed.");
