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
`;

const foodsModule = loadTypeScriptModule("features/food/data/foods.ts", idPrelude);
const recipesModule = loadTypeScriptModule("features/cooking/data/recipes.ts", idPrelude);
const evolutionLogicModule = loadTypeScriptModule("features/food/logic/evolution.ts");

const foodCatalog = foodsModule.foodCatalog;
const evolutionRules = recipesModule.sampleEvolutionRules;
const normalCookingRules = recipesModule.sampleNormalCookingRules;
const specialCookingRules = recipesModule.sampleSpecialCookingRules;
const goldenCookingRules = recipesModule.sampleGoldenCookingRules;
const recipeDefinitions = recipesModule.sampleRecipeDefinitions;
const { getAvailableEvolutionCandidates, getNewlyUnlockedEvolutionCandidates } = evolutionLogicModule;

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
