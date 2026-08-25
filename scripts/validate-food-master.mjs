import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const foodsSource = readFileSync(resolve(root, "features/food/data/foods.ts"), "utf8");
const recipesSource = readFileSync(resolve(root, "features/cooking/data/recipes.ts"), "utf8");
const foodTreeSource = readFileSync(resolve(root, "docs/FOOD_TREE_MASTER.md"), "utf8");

const expectedSystemCounts = {
  bread: 10,
  rice: 14,
  noodle: 11,
  meat: 13,
  seafood: 15,
  vegetable: 18,
  dairy: 13,
  egg: 15,
  sweet: 12,
  none: 2,
};

const validRankLayers = {
  basic: new Set(["basicLower", "basicMiddle", "basicUpper"]),
  popular: new Set(["popularLowest", "popularLower", "popularMiddle", "popularUpper"]),
  premium: new Set(["premiumLower", "premiumMiddle", "premiumUpper"]),
  golden: new Set(["goldenLower", "goldenUpper"]),
};

const foodTreeRowsByNo = new Map(
  [...foodTreeSource.matchAll(/^\|(\d{3})\|([^|]+)\|([^|]+)\|([^|]+)\|/gm)].map((match) => [
    Number(match[1]),
    {
      name: match[2],
      rankLabel: match[3],
      layerLabel: match[4],
    },
  ]),
);

const expectedGoldenLowerNames = [...foodTreeRowsByNo.entries()]
  .filter(([, row]) => row.rankLabel === "黄金" && row.layerLabel === "下層")
  .map(([, row]) => row.name);

const expectedGoldenUpperByNo = new Map(
  [121, 122, 123].map((no) => [no, foodTreeRowsByNo.get(no)?.name]),
);

const foodLines = foodsSource
  .split(/\r?\n/)
  .filter((line) => line.trim().startsWith("{ id: foodId("));

const extract = (line, pattern, label) => {
  const match = line.match(pattern);
  if (!match) throw new Error(`Could not parse ${label}: ${line}`);
  return match[1];
};

const parseStats = (line, fieldName) => {
  const statsSource = extract(
    line,
    new RegExp(`${fieldName}: \\{ hp: (\\d+), attack: (\\d+), defense: (\\d+), sp: (\\d+) \\}`),
    fieldName,
  );
  const match = line.match(
    new RegExp(`${fieldName}: \\{ hp: (\\d+), attack: (\\d+), defense: (\\d+), sp: (\\d+) \\}`),
  );
  return {
    hp: Number(match[1]),
    attack: Number(match[2]),
    defense: Number(match[3]),
    sp: Number(match[4]),
    __source: statsSource,
  };
};

const foods = foodLines.map((line) => ({
  id: extract(line, /id: foodId\("([^"]+)"\)/, "FoodId"),
  encyclopediaNo: Number(extract(line, /encyclopediaNo: (\d+)/, "encyclopediaNo")),
  name: extract(line, /name: "([^"]+)"/, "name"),
  system: extract(line, /system: "([^"]+)"/, "system"),
  rank: extract(line, /rank: "([^"]+)"/, "rank"),
  layer: extract(line, /layer: "([^"]+)"/, "layer"),
  baseStats: parseStats(line, "baseStats"),
  maxStats: parseStats(line, "maxStats"),
  experienceTableId: extract(line, /experienceTableId: experienceTableId\("([^"]+)"\)/, "experienceTableId"),
  growthCurveId: extract(line, /growthCurveId: growthCurveId\("([^"]+)"\)/, "growthCurveId"),
  acquisitionMethods: extract(line, /acquisitionMethods: \[([^\]]*)\]/, "acquisitionMethods")
    .split(",")
    .map((value) => value.trim().replaceAll('"', ""))
    .filter(Boolean),
  recipeId: line.match(/recipeId: recipeId\("([^"]+)"\)/)?.[1],
  spritePath: extract(line, /spritePath: "([^"]+)"/, "spritePath"),
}));

const errors = [];
const warnings = [];
const statsKeys = ["hp", "attack", "defense", "sp"];

const duplicates = (items) => {
  const seen = new Set();
  const duplicated = new Set();
  for (const item of items) {
    if (seen.has(item)) duplicated.add(item);
    seen.add(item);
  }
  return [...duplicated];
};

if (foods.length !== 123) errors.push(`Expected 123 foods, got ${foods.length}`);

const encyclopediaNumbers = foods.map((food) => food.encyclopediaNo);
const duplicateNumbers = duplicates(encyclopediaNumbers);
if (duplicateNumbers.length > 0) errors.push(`Duplicate encyclopediaNo: ${duplicateNumbers.join(", ")}`);

const missingNumbers = [];
for (let no = 1; no <= 123; no += 1) {
  if (!encyclopediaNumbers.includes(no)) missingNumbers.push(no);
}
if (missingNumbers.length > 0) errors.push(`Missing encyclopediaNo: ${missingNumbers.join(", ")}`);

const duplicateFoodIds = duplicates(foods.map((food) => food.id));
if (duplicateFoodIds.length > 0) errors.push(`Duplicate FoodId: ${duplicateFoodIds.join(", ")}`);

const duplicateNames = duplicates(foods.map((food) => food.name));
if (duplicateNames.length > 0) errors.push(`Duplicate food name: ${duplicateNames.join(", ")}`);

for (const food of foods) {
  const expected = foodTreeRowsByNo.get(food.encyclopediaNo);
  if (expected && food.name !== expected.name) {
    errors.push(`Name mismatch with FOOD_TREE_MASTER: ${food.encyclopediaNo}:${food.name} expected ${expected.name}`);
  }
}

const invalidRankLayers = foods.filter((food) => !validRankLayers[food.rank]?.has(food.layer));
if (invalidRankLayers.length > 0) {
  errors.push(
    `Invalid rank/layer pairs: ${invalidRankLayers
      .map((food) => `${food.encyclopediaNo}:${food.name}(${food.rank}/${food.layer})`)
      .join(", ")}`,
  );
}

const goldenLowerFoods = foods.filter((food) => food.rank === "golden" && food.layer === "goldenLower");
const goldenUpperFoods = foods.filter((food) => food.rank === "golden" && food.layer === "goldenUpper");
if (goldenLowerFoods.length !== 9) errors.push(`Expected 9 golden lower foods, got ${goldenLowerFoods.length}`);

const goldenLowerNames = new Set(goldenLowerFoods.map((food) => food.name));
const missingGoldenLowerNames = expectedGoldenLowerNames.filter((name) => !goldenLowerNames.has(name));
if (missingGoldenLowerNames.length > 0) {
  errors.push(`Missing golden lower foods: ${missingGoldenLowerNames.join(", ")}`);
}

if (goldenUpperFoods.length !== 3) errors.push(`Expected 3 golden upper foods, got ${goldenUpperFoods.length}`);
for (const [no, name] of expectedGoldenUpperByNo) {
  const food = foods.find((candidate) => candidate.encyclopediaNo === no);
  if (!food || food.name !== name || food.rank !== "golden" || food.layer !== "goldenUpper") {
    errors.push(`Invalid golden upper fixed entry ${no}: expected ${name}`);
  }
}

const systemCounts = Object.fromEntries(Object.keys(expectedSystemCounts).map((system) => [system, 0]));
for (const food of foods) systemCounts[food.system] = (systemCounts[food.system] ?? 0) + 1;
for (const [system, expected] of Object.entries(expectedSystemCounts)) {
  if (systemCounts[system] !== expected) {
    errors.push(`System count mismatch for ${system}: expected ${expected}, got ${systemCounts[system]}`);
  }
}

const statInconsistencies = [];
for (const food of foods) {
  for (const stat of statsKeys) {
    if (!Number.isInteger(food.baseStats[stat]) || food.baseStats[stat] <= 0) {
      statInconsistencies.push(`${food.encyclopediaNo}:${food.name}: baseStats.${stat}`);
    }
    if (!Number.isInteger(food.maxStats[stat]) || food.maxStats[stat] < food.baseStats[stat]) {
      statInconsistencies.push(`${food.encyclopediaNo}:${food.name}: maxStats.${stat}`);
    }
  }
}
if (statInconsistencies.length > 0) errors.push(`Invalid stats: ${statInconsistencies.join(", ")}`);

if (/speed\s*:/.test(foodsSource)) errors.push("speed must not appear in food stats");

const invalidSpritePaths = foods.filter(
  (food) =>
    food.spritePath.length === 0 ||
    !food.spritePath.startsWith("/sprites/foods/") ||
    !food.spritePath.endsWith(".png"),
);
if (invalidSpritePaths.length > 0) {
  errors.push(
    `Invalid spritePath: ${invalidSpritePaths
      .map((food) => `${food.encyclopediaNo}:${food.name}:${food.spritePath}`)
      .join(", ")}`,
  );
}

const duplicateSpritePaths = duplicates(foods.map((food) => food.spritePath));
if (duplicateSpritePaths.length > 0) errors.push(`Duplicate spritePath: ${duplicateSpritePaths.join(", ")}`);

const duplicateRecipeIds = duplicates(foods.map((food) => food.recipeId).filter(Boolean));
if (duplicateRecipeIds.length > 0) errors.push(`Duplicate recipeId in foods: ${duplicateRecipeIds.join(", ")}`);

const emptyAcquisitionMethods = foods.filter((food) => food.acquisitionMethods.length === 0);
if (emptyAcquisitionMethods.length > 0) {
  errors.push(
    `Foods with empty acquisitionMethods: ${emptyAcquisitionMethods
      .map((food) => `${food.encyclopediaNo}:${food.name}`)
      .join(", ")}`,
  );
}

const goldenEgg = foods.find((food) => food.encyclopediaNo === 121);
if (!goldenEgg?.acquisitionMethods.includes("goldenCooking") || !goldenEgg?.acquisitionMethods.includes("heroOnly")) {
  errors.push("Golden egg must include goldenCooking and heroOnly acquisitionMethods");
}

for (const no of [122, 123]) {
  const food = foods.find((candidate) => candidate.encyclopediaNo === no);
  if (!food?.acquisitionMethods.includes("goldenCooking")) {
    errors.push(`${food?.name ?? no} must include goldenCooking acquisitionMethods`);
  }
}

const foodIds = new Set(foods.map((food) => food.id));
const recipeFoodIdsSource = recipesSource.match(/const recipeFoodIds = \[([\s\S]*?)\] as const;/)?.[1] ?? "";
const recipeDefinitions = [...recipeFoodIdsSource.matchAll(/"([^"]+)"/g)].map((match) => {
  const resultFoodId = match[1];
  const recipeIdValue =
    resultFoodId === "food_fish_burger"
      ? "recipe_food_fish_burger"
      : `recipe_food_${resultFoodId.slice("food_".length).split("_").join("-")}`;

  return { recipeId: recipeIdValue, resultFoodId };
});
for (const recipe of recipeDefinitions) {
  if (!foodIds.has(recipe.resultFoodId)) {
    errors.push(`RecipeDefinition resultFoodId not found: ${recipe.recipeId} -> ${recipe.resultFoodId}`);
  }
}

const recipeDefinitionIds = new Set(recipeDefinitions.map((recipe) => recipe.recipeId));
const missingRecipeDefinitions = foods
  .filter((food) => food.recipeId && !recipeDefinitionIds.has(food.recipeId))
  .map((food) => `${food.encyclopediaNo}:${food.name}:${food.recipeId}`);
if (missingRecipeDefinitions.length > 0) {
  warnings.push(
    `RecipeDefinition not implemented for ${missingRecipeDefinitions.length} food recipeId(s): ${missingRecipeDefinitions.join(", ")}`,
  );
}

const referencedFoodIds = [...recipesSource.matchAll(/foodId\("([^"]+)"\)/g)].map((match) => match[1]);
const missingReferencedFoodIds = [...new Set(referencedFoodIds.filter((id) => !foodIds.has(id)))];
if (missingReferencedFoodIds.length > 0) {
  errors.push(`Referenced FoodId not found in foodCatalog: ${missingReferencedFoodIds.join(", ")}`);
}

if (errors.length > 0) {
  console.error("Validation failed");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Food master validation passed.");
console.log("");
console.log(`Total foods: ${foods.length}`);
console.log("Encyclopedia numbers: 1-123, no duplicates, no gaps");
console.log("FoodId duplicates: none");
console.log("Name duplicates: none");
console.log("Invalid rank/layer pairs: none");
console.log(`Golden lower foods: ${goldenLowerFoods.length}`);
console.log(`Golden upper foods: ${goldenUpperFoods.length}`);
console.log(`baseStats/maxStats inconsistencies: ${statInconsistencies.length}`);
console.log("Missing sprite paths: none");
console.log("Duplicate sprite paths: none");
console.log("");
for (const system of Object.keys(expectedSystemCounts)) console.log(`${system}: ${systemCounts[system]}`);
if (warnings.length > 0) {
  console.log("");
  console.log("Warnings:");
  for (const warning of warnings) console.log(`- ${warning}`);
}
