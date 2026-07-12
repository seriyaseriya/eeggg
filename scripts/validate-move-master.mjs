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
const experienceTableId = (value) => value;
const growthCurveId = (value) => value;
`;

const foodSystemValues = new Set([
  "bread",
  "rice",
  "noodle",
  "meat",
  "seafood",
  "vegetable",
  "dairy",
  "egg",
  "sweet",
  "none",
]);
const moveAttributeValues = new Set(["heat", "cold", "grass", "none"]);
const statKeys = new Set(["hp", "attack", "defense", "sp"]);
const rewardLevels = [1, 5, 10, 15, 20, 25, 30];
const rewardLevelKey = rewardLevels.join(",");

const foodsModule = loadTypeScriptModule("features/food/data/foods.ts", idPrelude);
const foodCatalog = foodsModule.foodCatalog;
const movesModule = loadTypeScriptModule("features/battle/data/moves.ts", idPrelude, { foodCatalog });
const moveDefinitions = movesModule.sampleMoveDefinitions;

const errors = [];
const warnings = [];

const duplicates = (items) => {
  const seen = new Set();
  const duplicated = new Set();
  for (const item of items) {
    if (seen.has(item)) duplicated.add(item);
    seen.add(item);
  }
  return [...duplicated];
};

const duplicateMoveIds = duplicates(moveDefinitions.map((move) => move.id));
for (const id of duplicateMoveIds) errors.push(`Duplicate MoveId: ${id}`);

const movesById = new Map(moveDefinitions.map((move) => [move.id, move]));
const moveRewardReferenceBreaks = [];
const foodsWithInvalidRewardCount = [];
const foodsWithInvalidLevels = [];
const foodsWithDuplicateLevels = [];
const foodsWithDuplicateRewardMoveIds = [];
const foodsWithExclusiveMismatch = [];
const foodsWithOnlyMoveRewards = [];
const foodsWithOnlyStatRewards = [];
const invalidStatBonusRewards = [];

let totalMoveRewards = 0;
let totalStatRewards = 0;

for (const food of foodCatalog) {
  const rewards = food.levelRewards ?? [];
  if (rewards.length !== 7) {
    foodsWithInvalidRewardCount.push(`${food.id}:${rewards.length}`);
  }

  const levels = rewards.map((reward) => reward.level).sort((a, b) => a - b);
  if (levels.join(",") !== rewardLevelKey) {
    foodsWithInvalidLevels.push(`${food.id}:${levels.join(",")}`);
  }

  const duplicatedLevels = duplicates(rewards.map((reward) => reward.level));
  if (duplicatedLevels.length > 0) {
    foodsWithDuplicateLevels.push(`${food.id}:${duplicatedLevels.join(",")}`);
  }

  const moveRewards = rewards.filter((reward) => reward.kind === "move");
  const statRewards = rewards.filter((reward) => reward.kind === "statBonus");
  totalMoveRewards += moveRewards.length;
  totalStatRewards += statRewards.length;

  if (moveRewards.length === 7) foodsWithOnlyMoveRewards.push(food.id);
  if (statRewards.length === 7) foodsWithOnlyStatRewards.push(food.id);

  const duplicatedRewardMoveIds = duplicates(moveRewards.map((reward) => reward.moveId));
  if (duplicatedRewardMoveIds.length > 0) {
    foodsWithDuplicateRewardMoveIds.push(`${food.id}:${duplicatedRewardMoveIds.join(",")}`);
  }

  const exclusiveMoveRewards = moveRewards.filter((reward) => reward.isExclusive);
  if (exclusiveMoveRewards.length !== food.exclusiveMoveCount) {
    foodsWithExclusiveMismatch.push(
      `${food.id}: expected ${food.exclusiveMoveCount}, got ${exclusiveMoveRewards.length}`,
    );
  }

  for (const reward of moveRewards) {
    const move = movesById.get(reward.moveId);
    if (!move) {
      moveRewardReferenceBreaks.push(`${food.id}:${reward.moveId}`);
      continue;
    }
    if (reward.isExclusive && move.isExclusive !== true) {
      errors.push(`Exclusive reward move definition is not exclusive: ${food.id}:${reward.moveId}`);
    }
    if (!reward.isExclusive && move.isExclusive !== false) {
      errors.push(`Common reward move definition is exclusive: ${food.id}:${reward.moveId}`);
    }
  }

  for (const reward of statRewards) {
    const bonusEntries = Object.entries(reward.bonuses);
    if (bonusEntries.length === 0) {
      invalidStatBonusRewards.push(`${food.id}:Lv${reward.level}: empty bonuses`);
    }
    for (const [stat, value] of bonusEntries) {
      if (!statKeys.has(stat)) {
        invalidStatBonusRewards.push(`${food.id}:Lv${reward.level}: unknown stat ${stat}`);
      }
      if (typeof value !== "number" || value <= 0) {
        invalidStatBonusRewards.push(`${food.id}:Lv${reward.level}: ${stat} must be greater than 0`);
      }
    }
  }
}

for (const item of foodsWithInvalidRewardCount) errors.push(`Invalid levelRewards count: ${item}`);
for (const item of foodsWithInvalidLevels) errors.push(`Invalid levelReward levels: ${item}`);
for (const item of foodsWithDuplicateLevels) errors.push(`Duplicate levelReward level in food: ${item}`);
for (const item of foodsWithDuplicateRewardMoveIds) errors.push(`Duplicate reward MoveId in food: ${item}`);
for (const item of foodsWithExclusiveMismatch) errors.push(`exclusiveMoveCount mismatch: ${item}`);
for (const item of moveRewardReferenceBreaks) errors.push(`Reward MoveId not found: ${item}`);
for (const item of invalidStatBonusRewards) errors.push(`Invalid statBonus reward: ${item}`);
for (const foodId of foodsWithOnlyMoveRewards) warnings.push(`Food has only move rewards: ${foodId}`);
for (const foodId of foodsWithOnlyStatRewards) warnings.push(`Food has only statBonus rewards: ${foodId}`);

for (const move of moveDefinitions) {
  if (!foodSystemValues.has(move.system)) {
    errors.push(`Invalid FoodSystem in move ${move.id}: ${move.system}`);
  }
  if (!moveAttributeValues.has(move.attribute)) {
    errors.push(`Invalid attribute in move ${move.id}: ${move.attribute}`);
  }
  if (move.accuracy < 0 || move.accuracy > 100) {
    errors.push(`Move accuracy out of range: ${move.id}:${move.accuracy}`);
  }
  if (move.spCost < 0) {
    errors.push(`Move spCost below zero: ${move.id}:${move.spCost}`);
  }
  if (move.role === "attack") {
    if (!("damageMultiplier" in move)) errors.push(`Attack move without damageMultiplier: ${move.id}`);
    if ("heal" in move) errors.push(`Attack move must not have heal: ${move.id}`);
  } else {
    if ("damageMultiplier" in move) errors.push(`Non-attack move has damageMultiplier: ${move.id}`);
  }
  if (move.role === "heal") {
    if (!("heal" in move)) errors.push(`Heal move without heal: ${move.id}`);
  } else if ("heal" in move) {
    errors.push(`Non-heal move has heal: ${move.id}`);
  }
  for (const effect of move.effects) {
    if ("durationTurns" in effect && (effect.durationTurns < 3 || effect.durationTurns > 6)) {
      errors.push(`Effect durationTurns out of range: ${move.id}:${effect.durationTurns}`);
    }
  }
  if (move.isExclusive) {
    if (!move.id.startsWith("move_exclusive_")) {
      errors.push(`Exclusive move id should use exclusive prefix: ${move.id}`);
    }
  } else if (move.id.startsWith("move_exclusive_")) {
    errors.push(`Common move id uses exclusive prefix: ${move.id}`);
  }
}

const commonMoveDefinitions = moveDefinitions.filter((move) => !move.isExclusive);
const exclusiveMoveDefinitions = moveDefinitions.filter((move) => move.isExclusive);
const commonMoveCountsBySystem = Object.fromEntries([...foodSystemValues].map((system) => [system, 0]));
for (const move of commonMoveDefinitions) {
  commonMoveCountsBySystem[move.system] += 1;
}

console.log("Move and level reward master validation report");
console.log("");
console.log(`Move definitions: ${moveDefinitions.length}`);
console.log(`Common moves: ${commonMoveDefinitions.length}`);
console.log(`Exclusive moves: ${exclusiveMoveDefinitions.length}`);
console.log(`Move rewards: ${totalMoveRewards}`);
console.log(`Stat bonus rewards: ${totalStatRewards}`);
console.log("");
for (const system of foodSystemValues) {
  console.log(`${system} common moves: ${commonMoveCountsBySystem[system]}`);
}
console.log("");
console.log(`Foods without 7 level rewards: ${foodsWithInvalidRewardCount.length}`);
console.log(`Foods with invalid reward levels: ${foodsWithInvalidLevels.length}`);
console.log(`Foods with duplicate reward levels: ${foodsWithDuplicateLevels.length}`);
console.log(`Foods with exclusive mismatch: ${foodsWithExclusiveMismatch.length}`);
console.log(`Reward MoveId reference breaks: ${moveRewardReferenceBreaks.length}`);
console.log(`Invalid statBonus rewards: ${invalidStatBonusRewards.length}`);
console.log(`Duplicate MoveId: ${duplicateMoveIds.length}`);
console.log(`Foods with only move rewards: ${foodsWithOnlyMoveRewards.length}`);
console.log(`Foods with only statBonus rewards: ${foodsWithOnlyStatRewards.length}`);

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
console.log("Move and level reward master validation passed.");
