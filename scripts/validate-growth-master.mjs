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
    Object,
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
const experienceTableId = (value) => value;
const growthCurveId = (value) => value;
`;

const foodsSource = readFileSync(resolve(root, "features/food/data/foods.ts"), "utf8");
const foodsModule = loadTypeScriptModule("features/food/data/foods.ts", idPrelude);
const experienceTablesModule = loadTypeScriptModule("features/food/data/experienceTables.ts", idPrelude);
const growthCurvesModule = loadTypeScriptModule("features/food/data/growthCurves.ts", idPrelude);
const foodSystemBonusesModule = loadTypeScriptModule("features/food/data/foodSystemBonuses.ts");
const miracleGenerationBonusesModule = loadTypeScriptModule("features/food/data/miracleGenerationBonuses.ts");
const modifiersModule = loadTypeScriptModule("features/food/data/modifiers.ts", `${idPrelude}
const modifierId = (value) => value;
`);
const experienceLogicModule = loadTypeScriptModule("features/food/logic/experience.ts");
const levelRewardsLogicModule = loadTypeScriptModule("features/food/logic/levelRewards.ts");
const modifierLogicModule = loadTypeScriptModule("features/food/logic/modifier.ts", "", {
  addFoodStats: levelRewardsLogicModule.addFoodStats,
  modifierId: (value) => value,
  sampleModifierDefinitions: modifiersModule.sampleModifierDefinitions,
  zeroFoodStats: levelRewardsLogicModule.zeroFoodStats,
});
const statBonusMastersLogicModule = loadTypeScriptModule("features/food/logic/statBonusMasters.ts", "", {
  addFoodStats: levelRewardsLogicModule.addFoodStats,
  foodSystemBonusBySystem: foodSystemBonusesModule.foodSystemBonusBySystem,
  miracleGenerationBonusDefinitions: miracleGenerationBonusesModule.miracleGenerationBonusDefinitions,
  zeroFoodStats: levelRewardsLogicModule.zeroFoodStats,
});
const experienceGainLogicModule = loadTypeScriptModule("features/food/logic/experienceGain.ts", "", {
  addPartialFoodStats: levelRewardsLogicModule.addPartialFoodStats,
  getLevelFromExperience: experienceLogicModule.getLevelFromExperience,
  getNewlyEarnedLevelRewards: levelRewardsLogicModule.getNewlyEarnedLevelRewards,
  zeroFoodStats: levelRewardsLogicModule.zeroFoodStats,
});
const evolutionLogicModule = loadTypeScriptModule("features/food/logic/evolution.ts");
const battleRewardLogicModule = loadTypeScriptModule("features/food/logic/battleReward.ts", "", {
  calculateExperienceGain: experienceGainLogicModule.calculateExperienceGain,
  getNewlyUnlockedEvolutionCandidates: evolutionLogicModule.getNewlyUnlockedEvolutionCandidates,
});
const applyBattleRewardLogicModule = loadTypeScriptModule("features/food/logic/applyBattleReward.ts", "", {
  addFoodStats: levelRewardsLogicModule.addFoodStats,
});
const growthLogicModule = loadTypeScriptModule("features/food/logic/growth.ts", "", {
  addFoodStats: levelRewardsLogicModule.addFoodStats,
  getEarnedLevelRewardSummary: levelRewardsLogicModule.getEarnedLevelRewardSummary,
  getLevelFromExperience: experienceLogicModule.getLevelFromExperience,
  getMiracleGenerationStatBonus: statBonusMastersLogicModule.getMiracleGenerationStatBonus,
  getModifierStatBonuses: modifierLogicModule.getModifierStatBonuses,
});

const foodCatalog = foodsModule.foodCatalog;
const experienceTables = experienceTablesModule.experienceTables;
const growthCurves = growthCurvesModule.growthCurves;
const foodSystemBonusDefinitions = foodSystemBonusesModule.foodSystemBonusDefinitions;
const miracleGenerationBonusDefinitions = miracleGenerationBonusesModule.miracleGenerationBonusDefinitions;
const modifierDefinitions = modifiersModule.sampleModifierDefinitions;
const { getLevelFromExperience } = experienceLogicModule;
const { getEarnedLevelRewardSummary, zeroFoodStats } = levelRewardsLogicModule;
const {
  calculateParentFoodSystemStatBonuses,
  getFoodSystemStatBonus,
  getMiracleGenerationStatBonus,
} = statBonusMastersLogicModule;
const { calculateExperienceGain } = experienceGainLogicModule;
const { calculateBattleRewardResult } = battleRewardLogicModule;
const { applyBattleRewardToFoodInstance, applyBattleRewardsToFoodInstances } = applyBattleRewardLogicModule;
const { addPermanentStatBonuses, calculateNormalLevelStats, getCurrentFoodStats } = growthLogicModule;
const { getModifierStatBonuses } = modifierLogicModule;

const errors = [];
const warnings = [];
const statsKeys = ["hp", "attack", "defense", "sp"];
const requiredProgressionIds = ["early", "normal", "late"];
const allowedFloatError = 0.000_001;

const duplicates = (items) => {
  const seen = new Set();
  const duplicated = new Set();
  for (const item of items) {
    if (seen.has(item)) duplicated.add(item);
    seen.add(item);
  }
  return [...duplicated];
};

const isNonDecreasing = (values) => values.every((value, index) => index === 0 || value >= values[index - 1]);
const hasAtLeastOneIncrease = (values) => values.some((value, index) => index > 0 && value > values[index - 1]);

const duplicateExperienceTableIds = duplicates(experienceTables.map((table) => table.id));
for (const id of duplicateExperienceTableIds) errors.push(`Duplicate ExperienceTableId: ${id}`);

const duplicateGrowthCurveIds = duplicates(growthCurves.map((curve) => curve.id));
for (const id of duplicateGrowthCurveIds) errors.push(`Duplicate GrowthCurveId: ${id}`);

const experienceByName = new Map(experienceTables.map((table) => [table.name, table]));
const growthByName = new Map(growthCurves.map((curve) => [curve.name, curve]));

for (const id of requiredProgressionIds) {
  if (!experienceByName.has(id)) errors.push(`Missing experience table: ${id}`);
  if (!growthByName.has(id)) errors.push(`Missing growth curve: ${id}`);
}

for (const table of experienceTables) {
  const values = table.cumulativeExperienceByLevel;
  if (values.length !== 30) errors.push(`Experience table must have 30 values: ${table.id}`);
  if (values[0] !== 0) errors.push(`Experience table Lv1 must be 0: ${table.id}`);
  if (!values.every((value) => Number.isInteger(value) && value >= 0)) {
    errors.push(`Experience table values must be non-negative integers: ${table.id}`);
  }
  if (!isNonDecreasing(values) || !hasAtLeastOneIncrease(values)) {
    errors.push(`Experience table must be non-decreasing with increases: ${table.id}`);
  }
}

const earlyExp = experienceByName.get("early")?.cumulativeExperienceByLevel;
const normalExp = experienceByName.get("normal")?.cumulativeExperienceByLevel;
const lateExp = experienceByName.get("late")?.cumulativeExperienceByLevel;
if (earlyExp && normalExp && lateExp) {
  const identical = JSON.stringify(earlyExp) === JSON.stringify(normalExp) || JSON.stringify(normalExp) === JSON.stringify(lateExp);
  if (identical) errors.push("Experience tables early, normal, and late must not be identical");
  for (let index = 1; index < 30; index += 1) {
    if (!(earlyExp[index] < normalExp[index] && normalExp[index] < lateExp[index])) {
      errors.push(`Experience tendency mismatch at Lv${index + 1}: expected early < normal < late`);
      break;
    }
  }
}

for (const curve of growthCurves) {
  const values = curve.cumulativeRateByLevel;
  if (values.length !== 30) errors.push(`Growth curve must have 30 values: ${curve.id}`);
  if (Math.abs(values[0] - 0) > allowedFloatError) errors.push(`Growth curve Lv1 must be 0: ${curve.id}`);
  if (Math.abs(values[29] - 1) > allowedFloatError) errors.push(`Growth curve Lv30 must be 1: ${curve.id}`);
  if (!values.every((value) => typeof value === "number" && value >= 0 && value <= 1)) {
    errors.push(`Growth curve values must be between 0 and 1: ${curve.id}`);
  }
  if (!isNonDecreasing(values)) errors.push(`Growth curve must be non-decreasing: ${curve.id}`);
}

const earlyGrowth = growthByName.get("early")?.cumulativeRateByLevel;
const normalGrowth = growthByName.get("normal")?.cumulativeRateByLevel;
const lateGrowth = growthByName.get("late")?.cumulativeRateByLevel;
if (earlyGrowth && normalGrowth && lateGrowth) {
  const identical =
    JSON.stringify(earlyGrowth) === JSON.stringify(normalGrowth) || JSON.stringify(normalGrowth) === JSON.stringify(lateGrowth);
  if (identical) errors.push("Growth curves early, normal, and late must not be identical");
  for (const level of [5, 10, 15, 20, 25]) {
    const index = level - 1;
    if (!(earlyGrowth[index] > normalGrowth[index] && normalGrowth[index] > lateGrowth[index])) {
      errors.push(`Growth tendency mismatch at Lv${level}: expected early > normal > late`);
      break;
    }
  }
}

const experienceTableIds = new Set(experienceTables.map((table) => table.id));
const growthCurveIds = new Set(growthCurves.map((curve) => curve.id));
const experienceTableById = new Map(experienceTables.map((table) => [table.id, table]));
const growthCurveById = new Map(growthCurves.map((curve) => [curve.id, curve]));
const foodsWithoutExperienceTable = [];
const foodsWithoutGrowthCurve = [];
const missingExperienceRefs = [];
const missingGrowthRefs = [];
const statInconsistencies = [];
const unknownStatKeys = [];
const levelLogicIssues = [];
const normalGrowthIssues = [];
const rewardLogicIssues = [];
const currentStatsIssues = [];
const foodSystemBonusIssues = [];
const miracleGenerationBonusIssues = [];
const experienceGainIssues = [];
const battleRewardIssues = [];
const applyBattleRewardIssues = [];

for (const food of foodCatalog) {
  if (!food.experienceTableId) foodsWithoutExperienceTable.push(food.id);
  else if (!experienceTableIds.has(food.experienceTableId)) {
    missingExperienceRefs.push(`${food.id}:${food.experienceTableId}`);
  }

  if (!food.growthCurveId) foodsWithoutGrowthCurve.push(food.id);
  else if (!growthCurveIds.has(food.growthCurveId)) {
    missingGrowthRefs.push(`${food.id}:${food.growthCurveId}`);
  }

  for (const statBlockName of ["baseStats", "maxStats"]) {
    const keys = Object.keys(food[statBlockName] ?? {});
    for (const key of keys) {
      if (!statsKeys.includes(key)) unknownStatKeys.push(`${food.id}:${statBlockName}.${key}`);
    }
    for (const stat of statsKeys) {
      const value = food[statBlockName]?.[stat];
      if (!Number.isInteger(value) || value <= 0) {
        statInconsistencies.push(`${food.id}: ${statBlockName}.${stat} must be a positive integer`);
      }
    }
  }

  for (const stat of statsKeys) {
    if (food.maxStats?.[stat] < food.baseStats?.[stat]) {
      statInconsistencies.push(`${food.id}: maxStats.${stat} must be greater than or equal to baseStats.${stat}`);
    }
  }
}

const isIntegerFoodStats = (stats) => statsKeys.every((stat) => Number.isInteger(stats[stat]));
const isNonNegativeFoodStats = (stats) => statsKeys.every((stat) => stats[stat] >= 0);
const isSameStats = (left, right) => statsKeys.every((stat) => left[stat] === right[stat]);
const isWithinNormalGrowthRange = (food, stats) =>
  statsKeys.every((stat) => stats[stat] >= food.baseStats[stat] && stats[stat] <= food.maxStats[stat]);
const hasAnyPositiveStat = (stats) => statsKeys.some((stat) => stats[stat] > 0);

const foodSystems = ["bread", "rice", "noodle", "meat", "seafood", "vegetable", "dairy", "egg", "sweet", "none"];
const foodSystemBonusSystems = foodSystemBonusDefinitions.map((definition) => definition.system);
for (const system of foodSystems) {
  if (!foodSystemBonusSystems.includes(system)) {
    foodSystemBonusIssues.push(`FoodSystemBonusMaster missing system: ${system}`);
  }
}
for (const system of duplicates(foodSystemBonusSystems)) {
  foodSystemBonusIssues.push(`FoodSystemBonusMaster duplicate system: ${system}`);
}
for (const definition of foodSystemBonusDefinitions) {
  if (!foodSystems.includes(definition.system)) {
    foodSystemBonusIssues.push(`FoodSystemBonusMaster unknown system: ${definition.system}`);
  }
  if (!isIntegerFoodStats(definition.statBonuses) || !isNonNegativeFoodStats(definition.statBonuses)) {
    foodSystemBonusIssues.push(`FoodSystemBonusMaster has invalid stat bonuses: ${definition.system}`);
  }
}
const breadSystemBonus = getFoodSystemStatBonus("bread");
const riceSystemBonus = getFoodSystemStatBonus("rice");
const parentSystemBonus = calculateParentFoodSystemStatBonuses({
  foodDefinitions: [
    { id: "food_bread", system: "bread" },
    { id: "food_white_rice", system: "rice" },
  ],
  parentInstances: [
    { foodId: "food_bread" },
    { foodId: "food_white_rice" },
  ],
});
if (
  !isSameStats(parentSystemBonus, {
    hp: breadSystemBonus.hp + riceSystemBonus.hp,
    attack: breadSystemBonus.attack + riceSystemBonus.attack,
    defense: breadSystemBonus.defense + riceSystemBonus.defense,
    sp: breadSystemBonus.sp + riceSystemBonus.sp,
  })
) {
  foodSystemBonusIssues.push("Parent FoodSystem bonuses should sum both parents.");
}

const generationMinimums = miracleGenerationBonusDefinitions.map((definition) => definition.minimumMiracleCookingCount);
for (const minimum of duplicates(generationMinimums)) {
  miracleGenerationBonusIssues.push(`MiracleGenerationBonusMaster duplicate minimum: ${minimum}`);
}
if (!generationMinimums.includes(0)) {
  miracleGenerationBonusIssues.push("MiracleGenerationBonusMaster must include minimum 0.");
}
for (const definition of miracleGenerationBonusDefinitions) {
  if (
    !Number.isSafeInteger(definition.minimumMiracleCookingCount) ||
    definition.minimumMiracleCookingCount < 0
  ) {
    miracleGenerationBonusIssues.push(`Invalid miracle generation minimum: ${definition.minimumMiracleCookingCount}`);
  }
  if (!isIntegerFoodStats(definition.statBonuses) || !isNonNegativeFoodStats(definition.statBonuses)) {
    miracleGenerationBonusIssues.push(`Invalid miracle generation stat bonuses: ${definition.minimumMiracleCookingCount}`);
  }
  if (definition.statBonuses.sp !== 0) {
    miracleGenerationBonusIssues.push(`MiracleGenerationBonusMaster SP must stay 0: ${definition.minimumMiracleCookingCount}`);
  }
}
const expectedGenerationBonuses = new Map([
  [0, { hp: 0, attack: 0, defense: 0, sp: 0 }],
  [4, { hp: 0, attack: 0, defense: 0, sp: 0 }],
  [5, { hp: 1, attack: 1, defense: 1, sp: 0 }],
  [9, { hp: 1, attack: 1, defense: 1, sp: 0 }],
  [10, { hp: 2, attack: 2, defense: 2, sp: 0 }],
  [19, { hp: 2, attack: 2, defense: 2, sp: 0 }],
  [20, { hp: 4, attack: 3, defense: 3, sp: 0 }],
  [39, { hp: 4, attack: 3, defense: 3, sp: 0 }],
  [40, { hp: 6, attack: 5, defense: 5, sp: 0 }],
  [80, { hp: 6, attack: 5, defense: 5, sp: 0 }],
]);
for (const [count, expectedBonus] of expectedGenerationBonuses) {
  if (!isSameStats(getMiracleGenerationStatBonus(count), expectedBonus)) {
    miracleGenerationBonusIssues.push(`Miracle generation count ${count} resolved to the wrong bonus.`);
  }
}
if (!isSameStats(getMiracleGenerationStatBonus(-1), expectedGenerationBonuses.get(0))) {
  miracleGenerationBonusIssues.push("Negative miracleCookingCount should resolve as 0.");
}

for (const table of experienceTables) {
  for (const expectedLevel of [1, 15, 30]) {
    const experience = table.cumulativeExperienceByLevel[expectedLevel - 1];
    const actualLevel = getLevelFromExperience({ experience }, table);

    if (actualLevel !== expectedLevel) {
      levelLogicIssues.push(`${table.id}: expected Lv${expectedLevel}, got Lv${actualLevel}`);
    }
  }
}

for (const food of foodCatalog) {
  const table = experienceTableById.get(food.experienceTableId);
  const curve = growthCurveById.get(food.growthCurveId);
  if (!table || !curve) continue;

  for (const level of [1, 15, 30]) {
    const normalLevelStats = calculateNormalLevelStats(food, curve, level);
    if (!isIntegerFoodStats(normalLevelStats) || !isWithinNormalGrowthRange(food, normalLevelStats)) {
      normalGrowthIssues.push(`${food.id}: invalid normal stats at Lv${level}`);
    }
    if (level === 1 && !isSameStats(normalLevelStats, food.baseStats)) {
      normalGrowthIssues.push(`${food.id}: Lv1 normal stats must equal baseStats`);
    }
    if (level === 30 && !isSameStats(normalLevelStats, food.maxStats)) {
      normalGrowthIssues.push(`${food.id}: Lv30 normal stats must equal maxStats`);
    }

    const progressionStatBonuses = zeroFoodStats();
    const inheritedStatBonuses = zeroFoodStats();
    const foodSystemStatBonuses = zeroFoodStats();
    const miracleGenerationStatBonuses = zeroFoodStats();
    const modifierStatBonuses = zeroFoodStats();
    const currentStats = addPermanentStatBonuses(
      normalLevelStats,
      progressionStatBonuses,
      inheritedStatBonuses,
      foodSystemStatBonuses,
      miracleGenerationStatBonuses,
      modifierStatBonuses,
    );
    if (!isIntegerFoodStats(currentStats) || !isNonNegativeFoodStats(currentStats)) {
      currentStatsIssues.push(`${food.id}: invalid current stats at Lv${level}`);
    }

    const instanceDrivenStats = getCurrentFoodStats(
      food,
      {
        experience: table.cumulativeExperienceByLevel[level - 1],
        progressionStatBonuses,
        inheritedStatBonuses,
        foodSystemStatBonuses,
        miracleCookingCount: 0,
      },
      table,
      curve,
    );
    if (!isSameStats(instanceDrivenStats, currentStats)) {
      currentStatsIssues.push(`${food.id}: getCurrentFoodStats mismatch at Lv${level}`);
    }
  }

  const bonusDrivenStats = getCurrentFoodStats(
    food,
    {
      experience: table.cumulativeExperienceByLevel[0],
      progressionStatBonuses: { hp: 1, attack: 2, defense: 3, sp: 4 },
      inheritedStatBonuses: { hp: 5, attack: 6, defense: 7, sp: 8 },
      foodSystemStatBonuses: { hp: 9, attack: 10, defense: 11, sp: 12 },
      miracleCookingCount: 10,
      modifierIds: ["modifier_spicy"],
      modifierDefinitions,
    },
    table,
    curve,
  );
  const spicyModifierStatBonuses = getModifierStatBonuses(["modifier_spicy"], modifierDefinitions);
  const expectedBonusDrivenStats = {
    hp: Math.min(food.maxStats.hp, food.baseStats.hp + 17 + spicyModifierStatBonuses.hp),
    attack: Math.min(food.maxStats.attack, food.baseStats.attack + 20 + spicyModifierStatBonuses.attack),
    defense: Math.min(food.maxStats.defense, food.baseStats.defense + 23 + spicyModifierStatBonuses.defense),
    sp: Math.min(food.maxStats.sp, food.baseStats.sp + 24 + spicyModifierStatBonuses.sp),
  };
  if (!isSameStats(bonusDrivenStats, expectedBonusDrivenStats)) {
    currentStatsIssues.push(`${food.id}: getCurrentFoodStats must use saved permanent bonuses and modifier stat bonuses`);
  }

  const lv1Rewards = getEarnedLevelRewardSummary(food, 1);
  const lv5Rewards = getEarnedLevelRewardSummary(food, 5);
  const lv10Rewards = getEarnedLevelRewardSummary(food, 10);
  const lv30Rewards = getEarnedLevelRewardSummary(food, 30);

  if (lv1Rewards.learnedMoveIds.length < 1) rewardLogicIssues.push(`${food.id}: Lv1 move reward missing`);
  if (!hasAnyPositiveStat(lv5Rewards.progressionStatBonuses)) {
    rewardLogicIssues.push(`${food.id}: Lv5 stat reward missing`);
  }
  if (lv10Rewards.learnedMoveIds.length < 2) rewardLogicIssues.push(`${food.id}: Lv10 move reward missing`);
  if (lv30Rewards.learnedMoveIds.length < food.exclusiveMoveCount) {
    rewardLogicIssues.push(`${food.id}: Lv30 exclusive reward count looks too low`);
  }
  if (!isIntegerFoodStats(lv30Rewards.progressionStatBonuses) || !isNonNegativeFoodStats(lv30Rewards.progressionStatBonuses)) {
    rewardLogicIssues.push(`${food.id}: Lv30 progressionStatBonuses must be non-negative integers`);
  }
}

const hasRewardAtLevel = (rewards, level) => rewards.some((reward) => reward.level === level);
const assertExperienceGainScenario = (label, condition) => {
  if (!condition) experienceGainIssues.push(label);
};
const normalTable = experienceByName.get("normal");
const sampleFood = foodCatalog.find((food) => food.experienceTableId === normalTable?.id) ?? foodCatalog[0];

if (normalTable && sampleFood) {
  const tableValues = normalTable.cumulativeExperienceByLevel;
  const zeroGain = calculateExperienceGain({
    currentExperience: 0,
    gainedExperience: 0,
    experienceTable: normalTable,
    levelRewards: sampleFood.levelRewards,
  });
  assertExperienceGainScenario(
    "zero gain should not change level, experience, or rewards",
    zeroGain.appliedExperience === 0 &&
      zeroGain.nextExperience === 0 &&
      zeroGain.previousLevel === 1 &&
      zeroGain.nextLevel === 1 &&
      zeroGain.newlyEarnedRewards.length === 0,
  );

  const belowLv2Gain = calculateExperienceGain({
    currentExperience: 0,
    gainedExperience: tableValues[1] - 1,
    experienceTable: normalTable,
    levelRewards: sampleFood.levelRewards,
  });
  assertExperienceGainScenario(
    "Lv1 to below Lv2 should not earn rewards",
    belowLv2Gain.previousLevel === 1 &&
      belowLv2Gain.nextLevel === 1 &&
      belowLv2Gain.levelsGained === 0 &&
      belowLv2Gain.newlyEarnedRewards.length === 0,
  );

  const lv4ToLv5Gain = calculateExperienceGain({
    currentExperience: tableValues[3],
    gainedExperience: tableValues[4] - tableValues[3],
    experienceTable: normalTable,
    levelRewards: sampleFood.levelRewards,
  });
  assertExperienceGainScenario(
    "Lv4 to Lv5 should earn exactly the Lv5 reward",
    lv4ToLv5Gain.previousLevel === 4 &&
      lv4ToLv5Gain.nextLevel === 5 &&
      lv4ToLv5Gain.levelsGained === 1 &&
      lv4ToLv5Gain.newlyEarnedRewards.length === 1 &&
      hasRewardAtLevel(lv4ToLv5Gain.newlyEarnedRewards, 5),
  );

  const lv4ToLv11Gain = calculateExperienceGain({
    currentExperience: tableValues[3],
    gainedExperience: tableValues[10] - tableValues[3],
    experienceTable: normalTable,
    levelRewards: sampleFood.levelRewards,
  });
  assertExperienceGainScenario(
    "Lv4 to Lv11 should earn Lv5 and Lv10 rewards",
    lv4ToLv11Gain.previousLevel === 4 &&
      lv4ToLv11Gain.nextLevel === 11 &&
      lv4ToLv11Gain.levelsGained === 7 &&
      lv4ToLv11Gain.newlyEarnedRewards.length === 2 &&
      hasRewardAtLevel(lv4ToLv11Gain.newlyEarnedRewards, 5) &&
      hasRewardAtLevel(lv4ToLv11Gain.newlyEarnedRewards, 10),
  );

  const lv29ToLv30Gain = calculateExperienceGain({
    currentExperience: tableValues[28],
    gainedExperience: tableValues[29] - tableValues[28],
    experienceTable: normalTable,
    levelRewards: sampleFood.levelRewards,
  });
  assertExperienceGainScenario(
    "Lv29 to Lv30 should earn Lv30 reward and reach max level",
    lv29ToLv30Gain.previousLevel === 29 &&
      lv29ToLv30Gain.nextLevel === 30 &&
      lv29ToLv30Gain.reachedMaxLevel &&
      hasRewardAtLevel(lv29ToLv30Gain.newlyEarnedRewards, 30),
  );

  const maxLevelGain = calculateExperienceGain({
    currentExperience: tableValues[29],
    gainedExperience: 999,
    experienceTable: normalTable,
    levelRewards: sampleFood.levelRewards,
  });
  assertExperienceGainScenario(
    "Lv30 should not gain additional experience or rewards",
    maxLevelGain.wasAlreadyMaxLevel &&
      maxLevelGain.appliedExperience === 0 &&
      maxLevelGain.nextExperience === tableValues[29] &&
      maxLevelGain.previousLevel === 30 &&
      maxLevelGain.nextLevel === 30 &&
      maxLevelGain.newlyEarnedRewards.length === 0,
  );

  const largeGain = calculateExperienceGain({
    currentExperience: 0,
    gainedExperience: Number.MAX_SAFE_INTEGER,
    experienceTable: normalTable,
    levelRewards: sampleFood.levelRewards,
  });
  assertExperienceGainScenario(
    "large gain should stop at Lv30 cumulative experience",
    largeGain.nextExperience === tableValues[29] && largeGain.appliedExperience === tableValues[29],
  );

  let negativeGainThrows = false;
  try {
    calculateExperienceGain({
      currentExperience: 0,
      gainedExperience: -1,
      experienceTable: normalTable,
      levelRewards: sampleFood.levelRewards,
    });
  } catch (error) {
    negativeGainThrows = error instanceof RangeError;
  }
  assertExperienceGainScenario("negative gainedExperience should throw RangeError", negativeGainThrows);

  const duplicateMoveRewardResult = calculateExperienceGain({
    currentExperience: tableValues[3],
    gainedExperience: tableValues[10] - tableValues[3],
    experienceTable: normalTable,
    levelRewards: [
      { level: 5, kind: "move", moveId: "duplicated_move" },
      { level: 10, kind: "move", moveId: "duplicated_move" },
    ],
  });
  assertExperienceGainScenario(
    "newlyLearnedMoveIds should be deduplicated",
    duplicateMoveRewardResult.newlyLearnedMoveIds.length === 1,
  );

  const statRewardResult = calculateExperienceGain({
    currentExperience: tableValues[3],
    gainedExperience: tableValues[15] - tableValues[3],
    experienceTable: normalTable,
    levelRewards: [
      { level: 5, kind: "statBonus", bonuses: { attack: 5 } },
      { level: 10, kind: "statBonus", bonuses: { attack: 2, sp: 3 } },
      { level: 15, kind: "statBonus", bonuses: { hp: 4 } },
    ],
  });
  assertExperienceGainScenario(
    "newlyEarnedStatBonuses should sum all earned stat rewards",
    statRewardResult.newlyEarnedStatBonuses.hp === 4 &&
      statRewardResult.newlyEarnedStatBonuses.attack === 7 &&
      statRewardResult.newlyEarnedStatBonuses.defense === 0 &&
      statRewardResult.newlyEarnedStatBonuses.sp === 3,
  );

  const assertBattleRewardScenario = (label, condition) => {
    if (!condition) battleRewardIssues.push(label);
  };
  const makeBattleRewardTarget = ({
    foodId = "food_bread",
    experience = 0,
    levelRewards = sampleFood.levelRewards,
  } = {}) => ({
    foodDefinition: {
      id: foodId,
      levelRewards,
    },
    foodInstance: {
      instanceId: `instance_${foodId}`,
      foodId,
      experience,
    },
    experienceTable: normalTable,
  });
  const distributionResult = calculateBattleRewardResult({
    baseExperience: 100,
    participantFoods: [makeBattleRewardTarget()],
    homeFoods: [makeBattleRewardTarget({ foodId: "food_shokupan" })],
    evolutionRules: [],
  });
  assertBattleRewardScenario(
    "battle participants should receive 100 percent requested experience",
    distributionResult.participantResults[0].requestedExperience === 100,
  );
  assertBattleRewardScenario(
    "home foods should receive 75 percent requested experience",
    distributionResult.homeResults[0].requestedExperience === 75,
  );

  const lv30BattleReward = calculateBattleRewardResult({
    baseExperience: 100,
    participantFoods: [makeBattleRewardTarget({ experience: tableValues[29] })],
    homeFoods: [],
    evolutionRules: [],
  });
  assertBattleRewardScenario(
    "Lv30 battle reward should request experience but apply none",
    lv30BattleReward.participantResults[0].requestedExperience === 100 &&
      lv30BattleReward.participantResults[0].appliedExperience === 0 &&
      lv30BattleReward.participantResults[0].wasAlreadyMaxLevel,
  );

  const levelUpBattleReward = calculateBattleRewardResult({
    baseExperience: tableValues[4] - tableValues[3],
    participantFoods: [makeBattleRewardTarget({ experience: tableValues[3] })],
    homeFoods: [],
    evolutionRules: [],
  });
  assertBattleRewardScenario(
    "battle reward should surface level up result",
    levelUpBattleReward.participantResults[0].previousLevel === 4 &&
      levelUpBattleReward.participantResults[0].nextLevel === 5 &&
      levelUpBattleReward.participantResults[0].levelsGained === 1,
  );

  const rewardSurfaceResult = calculateBattleRewardResult({
    baseExperience: tableValues[10] - tableValues[3],
    participantFoods: [
      makeBattleRewardTarget({
        foodId: "food_bread",
        experience: tableValues[3],
        levelRewards: [
          { level: 5, kind: "statBonus", bonuses: { defense: 5 } },
          { level: 10, kind: "move", moveId: "move_battle_reward_test", isExclusive: false },
        ],
      }),
    ],
    homeFoods: [],
    evolutionRules: [
      {
        id: "evolution_battle_reward_test",
        fromFoodId: "food_bread",
        toFoodId: "food_shokupan",
        requiredLevel: 5,
        canCancel: true,
      },
    ],
  });
  assertBattleRewardScenario(
    "battle reward should surface newly learned moves",
    rewardSurfaceResult.participantResults[0].newlyLearnedMoveIds.length === 1 &&
      rewardSurfaceResult.participantResults[0].newlyLearnedMoveIds[0] === "move_battle_reward_test",
  );
  assertBattleRewardScenario(
    "battle reward should surface newly earned stat bonuses",
    rewardSurfaceResult.participantResults[0].newlyEarnedStatBonuses.defense === 5,
  );
  assertBattleRewardScenario(
    "battle reward should surface newly unlocked evolution candidates",
    rewardSurfaceResult.participantResults[0].newlyUnlockedEvolutionCandidates.length === 1 &&
      rewardSurfaceResult.participantResults[0].newlyUnlockedEvolutionCandidates[0].toFoodId === "food_shokupan",
  );

  const assertApplyBattleRewardScenario = (label, condition) => {
    if (!condition) applyBattleRewardIssues.push(label);
  };
  const makeFoodInstance = ({
    instanceId = "instance_food_bread",
    foodId = "food_bread",
    level = 4,
    experience = tableValues[3],
    progressionStatBonuses = { hp: 1, attack: 2, defense: 3, sp: 4 },
    inheritedStatBonuses = { hp: 10, attack: 11, defense: 12, sp: 13 },
    knownMoveIds = ["move_existing"],
  } = {}) => ({
    instanceId,
    foodId,
    level,
    experience,
    stats: { hp: 20, attack: 21, defense: 22, sp: 23 },
    progressionStatBonuses,
    inheritedStatBonuses,
    knownMoveIds,
    modifierIds: ["modifier_existing"],
    miracleCookingCount: 1,
    parentInstanceIds: ["instance_parent"],
    createdAt: "2026-01-01T00:00:00.000Z",
    isHero: true,
    heroName: "タマゴゥ！",
    heroBonus: {
      multiplier: { hp: 1.1 },
      flatBonus: { attack: 1 },
    },
  });
  const applyRewardResult = {
    instanceId: "instance_food_bread",
    foodId: "food_bread",
    experienceRate: 1,
    requestedExperience: 100,
    appliedExperience: 100,
    previousExperience: tableValues[3],
    nextExperience: tableValues[4],
    previousLevel: 4,
    nextLevel: 5,
    levelsGained: 1,
    newlyLearnedMoveIds: ["move_existing", "move_new"],
    newlyEarnedStatBonuses: { hp: 5, attack: 0, defense: 7, sp: 0 },
    newlyUnlockedEvolutionCandidates: [],
    reachedMaxLevel: false,
    wasAlreadyMaxLevel: false,
    experienceGain: {},
  };
  const originalInstance = makeFoodInstance();
  const originalSnapshot = JSON.stringify(originalInstance);
  const updatedInstance = applyBattleRewardToFoodInstance({
    foodInstance: originalInstance,
    rewardResult: applyRewardResult,
  });
  assertApplyBattleRewardScenario(
    "applied battle reward should update experience from nextExperience",
    updatedInstance.experience === applyRewardResult.nextExperience,
  );
  assertApplyBattleRewardScenario(
    "applied battle reward should synchronize level to nextLevel",
    updatedInstance.level === applyRewardResult.nextLevel,
  );
  assertApplyBattleRewardScenario(
    "applied battle reward should add progression stat bonuses",
    updatedInstance.progressionStatBonuses.hp === 6 &&
      updatedInstance.progressionStatBonuses.attack === 2 &&
      updatedInstance.progressionStatBonuses.defense === 10 &&
      updatedInstance.progressionStatBonuses.sp === 4,
  );
  assertApplyBattleRewardScenario(
    "applied battle reward should keep inherited stat bonuses unchanged",
    JSON.stringify(updatedInstance.inheritedStatBonuses) === JSON.stringify(originalInstance.inheritedStatBonuses),
  );
  assertApplyBattleRewardScenario(
    "applied battle reward should append new moves without duplicates",
    updatedInstance.knownMoveIds.join(",") === ["move_existing", "move_new"].join(","),
  );
  assertApplyBattleRewardScenario(
    "applied battle reward should keep stats unchanged",
    JSON.stringify(updatedInstance.stats) === JSON.stringify(originalInstance.stats),
  );
  assertApplyBattleRewardScenario(
    "applying battle reward should not mutate original food instance",
    JSON.stringify(originalInstance) === originalSnapshot,
  );

  let reapplyThrows = false;
  const updatedInstanceSnapshot = JSON.stringify(updatedInstance);
  try {
    applyBattleRewardToFoodInstance({
      foodInstance: updatedInstance,
      rewardResult: applyRewardResult,
    });
  } catch (error) {
    reapplyThrows = error instanceof RangeError;
  }
  assertApplyBattleRewardScenario("reapplying the same reward should throw RangeError", reapplyThrows);
  assertApplyBattleRewardScenario(
    "failed reapply should not mutate the already-updated instance",
    JSON.stringify(updatedInstance) === updatedInstanceSnapshot,
  );

  let staleExperienceThrows = false;
  const staleExperienceInstance = {
    ...originalInstance,
    experience: originalInstance.experience + 1,
  };
  const staleExperienceSnapshot = JSON.stringify(staleExperienceInstance);
  try {
    applyBattleRewardToFoodInstance({
      foodInstance: staleExperienceInstance,
      rewardResult: applyRewardResult,
    });
  } catch (error) {
    staleExperienceThrows = error instanceof RangeError;
  }
  assertApplyBattleRewardScenario(
    "applying reward to instance with different experience should throw RangeError",
    staleExperienceThrows,
  );
  assertApplyBattleRewardScenario(
    "experience mismatch failure should not mutate instance",
    JSON.stringify(staleExperienceInstance) === staleExperienceSnapshot,
  );

  let staleLevelThrows = false;
  const staleLevelInstance = {
    ...originalInstance,
    level: originalInstance.level + 1,
  };
  const staleLevelSnapshot = JSON.stringify(staleLevelInstance);
  try {
    applyBattleRewardToFoodInstance({
      foodInstance: staleLevelInstance,
      rewardResult: applyRewardResult,
    });
  } catch (error) {
    staleLevelThrows = error instanceof RangeError;
  }
  assertApplyBattleRewardScenario(
    "applying reward to instance with different level should throw RangeError",
    staleLevelThrows,
  );
  assertApplyBattleRewardScenario(
    "level mismatch failure should not mutate instance",
    JSON.stringify(staleLevelInstance) === staleLevelSnapshot,
  );

  const lv30AppliedInstance = applyBattleRewardToFoodInstance({
    foodInstance: makeFoodInstance({
      level: 30,
      experience: tableValues[29],
      progressionStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 },
      knownMoveIds: ["move_existing"],
    }),
    rewardResult: {
      ...applyRewardResult,
      previousExperience: tableValues[29],
      nextExperience: tableValues[29],
      previousLevel: 30,
      nextLevel: 30,
      newlyLearnedMoveIds: [],
      newlyEarnedStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 },
      reachedMaxLevel: true,
      wasAlreadyMaxLevel: true,
    },
  });
  assertApplyBattleRewardScenario(
    "Lv30 applied reward should keep max experience and avoid unnecessary additions",
    lv30AppliedInstance.experience === tableValues[29] &&
      lv30AppliedInstance.level === 30 &&
      lv30AppliedInstance.knownMoveIds.join(",") === "move_existing" &&
      JSON.stringify(lv30AppliedInstance.progressionStatBonuses) === JSON.stringify({ hp: 0, attack: 0, defense: 0, sp: 0 }),
  );

  let mismatchThrows = false;
  try {
    applyBattleRewardToFoodInstance({
      foodInstance: originalInstance,
      rewardResult: {
        ...applyRewardResult,
        instanceId: "instance_other",
      },
    });
  } catch (error) {
    mismatchThrows = error instanceof RangeError;
  }
  assertApplyBattleRewardScenario("single apply should throw on instance id mismatch", mismatchThrows);

  const participantInstance = makeFoodInstance({ instanceId: "instance_participant", foodId: "food_bread" });
  const homeInstance = makeFoodInstance({ instanceId: "instance_home", foodId: "food_shokupan", knownMoveIds: ["move_home"] });
  const untouchedInstance = makeFoodInstance({ instanceId: "instance_untouched", foodId: "food_toast" });
  const originalInstances = [participantInstance, homeInstance, untouchedInstance];
  const originalInstancesSnapshot = JSON.stringify(originalInstances);
  const batchResult = applyBattleRewardsToFoodInstances({
    foodInstances: originalInstances,
    battleRewardResult: {
      participantResults: [
        {
          ...applyRewardResult,
          instanceId: "instance_participant",
          foodId: "food_bread",
          nextExperience: tableValues[4],
          newlyLearnedMoveIds: ["move_participant"],
        },
      ],
      homeResults: [
        {
          ...applyRewardResult,
          instanceId: "instance_home",
          foodId: "food_shokupan",
          nextExperience: tableValues[5],
          newlyLearnedMoveIds: ["move_home", "move_home_new"],
        },
      ],
    },
  });
  assertApplyBattleRewardScenario(
    "batch apply should update participant and home instances",
    batchResult[0].experience === tableValues[4] &&
      batchResult[0].knownMoveIds.includes("move_participant") &&
      batchResult[1].experience === tableValues[5] &&
      batchResult[1].knownMoveIds.join(",") === ["move_home", "move_home_new"].join(","),
  );
  assertApplyBattleRewardScenario(
    "batch apply should keep non-target instance unchanged",
    batchResult[2] === untouchedInstance,
  );
  assertApplyBattleRewardScenario(
    "batch apply should not mutate original array or instances",
    JSON.stringify(originalInstances) === originalInstancesSnapshot,
  );

  let duplicateResultThrows = false;
  try {
    applyBattleRewardsToFoodInstances({
      foodInstances: originalInstances,
      battleRewardResult: {
        participantResults: [{ ...applyRewardResult, instanceId: "instance_participant" }],
        homeResults: [{ ...applyRewardResult, instanceId: "instance_participant" }],
      },
    });
  } catch (error) {
    duplicateResultThrows = error instanceof RangeError;
  }
  assertApplyBattleRewardScenario("batch apply should throw on duplicate reward results", duplicateResultThrows);

  let missingTargetThrows = false;
  try {
    applyBattleRewardsToFoodInstances({
      foodInstances: originalInstances,
      battleRewardResult: {
        participantResults: [{ ...applyRewardResult, instanceId: "instance_missing" }],
        homeResults: [],
      },
    });
  } catch (error) {
    missingTargetThrows = error instanceof RangeError;
  }
  assertApplyBattleRewardScenario("batch apply should throw when reward target is missing", missingTargetThrows);

  let staleBatchThrows = false;
  const staleBatchInstances = [
    {
      ...participantInstance,
      experience: participantInstance.experience + 1,
    },
    homeInstance,
    untouchedInstance,
  ];
  const staleBatchSnapshot = JSON.stringify(staleBatchInstances);
  try {
    applyBattleRewardsToFoodInstances({
      foodInstances: staleBatchInstances,
      battleRewardResult: {
        participantResults: [{ ...applyRewardResult, instanceId: "instance_participant" }],
        homeResults: [{ ...applyRewardResult, instanceId: "instance_home", foodId: "food_shokupan" }],
      },
    });
  } catch (error) {
    staleBatchThrows = error instanceof RangeError;
  }
  assertApplyBattleRewardScenario("batch apply should throw when it includes a stale reward", staleBatchThrows);
  assertApplyBattleRewardScenario(
    "failed batch apply should not mutate input array or instances",
    JSON.stringify(staleBatchInstances) === staleBatchSnapshot,
  );
}

if (/speed\s*:/.test(foodsSource)) errors.push("speed must not appear in food stats");

for (const id of foodsWithoutExperienceTable) errors.push(`Food without experienceTableId: ${id}`);
for (const id of foodsWithoutGrowthCurve) errors.push(`Food without growthCurveId: ${id}`);
for (const item of missingExperienceRefs) errors.push(`Unknown experienceTableId reference: ${item}`);
for (const item of missingGrowthRefs) errors.push(`Unknown growthCurveId reference: ${item}`);
for (const item of statInconsistencies) errors.push(`Invalid stats: ${item}`);
for (const item of unknownStatKeys) errors.push(`Unknown stat key: ${item}`);
for (const item of levelLogicIssues) errors.push(`Invalid level logic: ${item}`);
for (const item of normalGrowthIssues) errors.push(`Invalid normal growth logic: ${item}`);
for (const item of rewardLogicIssues) errors.push(`Invalid level reward logic: ${item}`);
for (const item of currentStatsIssues) errors.push(`Invalid current stats logic: ${item}`);
for (const item of foodSystemBonusIssues) errors.push(`Invalid FoodSystemBonusMaster: ${item}`);
for (const item of miracleGenerationBonusIssues) errors.push(`Invalid MiracleGenerationBonusMaster: ${item}`);
for (const item of experienceGainIssues) errors.push(`Invalid experience gain logic: ${item}`);
for (const item of battleRewardIssues) errors.push(`Invalid battle reward logic: ${item}`);
for (const item of applyBattleRewardIssues) errors.push(`Invalid apply battle reward logic: ${item}`);

const encyclopediaNumbers = foodCatalog.map((food) => food.encyclopediaNo);
const duplicateEncyclopediaNumbers = duplicates(encyclopediaNumbers);
for (const no of duplicateEncyclopediaNumbers) errors.push(`Duplicate encyclopediaNo: ${no}`);
for (let no = 1; no <= 123; no += 1) {
  if (!encyclopediaNumbers.includes(no)) errors.push(`Missing encyclopediaNo: ${no}`);
}
const duplicateFoodIds = duplicates(foodCatalog.map((food) => food.id));
for (const id of duplicateFoodIds) errors.push(`Duplicate FoodId: ${id}`);

const countBy = (items, getter) => {
  const counts = {};
  for (const item of items) {
    const key = getter(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
};

const statSummary = (items, statBlockName) => {
  const summary = {};
  for (const food of items) {
    const key = food.rank;
    summary[key] ??= Object.fromEntries(statsKeys.map((stat) => [stat, { min: Infinity, max: -Infinity, sum: 0 }]));
    for (const stat of statsKeys) {
      const bucket = summary[key][stat];
      const value = food[statBlockName][stat];
      bucket.min = Math.min(bucket.min, value);
      bucket.max = Math.max(bucket.max, value);
      bucket.sum += value;
    }
  }
  for (const rank of Object.keys(summary)) {
    for (const stat of statsKeys) {
      const bucket = summary[rank][stat];
      bucket.average = Number((bucket.sum / items.filter((food) => food.rank === rank).length).toFixed(2));
      delete bucket.sum;
    }
  }
  return summary;
};

const referenceBreakCount = missingExperienceRefs.length + missingGrowthRefs.length;
const experienceFoodCounts = countBy(foodCatalog, (food) => food.experienceTableId);
const growthFoodCounts = countBy(foodCatalog, (food) => food.growthCurveId);

console.log("Growth master validation report");
console.log("");
console.log(`Experience tables: ${experienceTables.length}`);
console.log(`Growth curves: ${growthCurves.length}`);
console.log("");
for (const table of experienceTables) {
  console.log(`${table.name} Lv30 cumulative experience: ${table.cumulativeExperienceByLevel[29]}`);
}
console.log("");
for (const curve of growthCurves) {
  console.log(`${curve.name} Lv15/Lv30 cumulative rate: ${curve.cumulativeRateByLevel[14]} / ${curve.cumulativeRateByLevel[29]}`);
}
console.log("");
console.log(`Foods without experienceTableId: ${foodsWithoutExperienceTable.length}`);
console.log(`Foods without growthCurveId: ${foodsWithoutGrowthCurve.length}`);
console.log(`Reference breaks: ${referenceBreakCount}`);
console.log(`baseStats/maxStats inconsistencies: ${statInconsistencies.length}`);
console.log(`Unknown stat keys: ${unknownStatKeys.length}`);
console.log(`Duplicate ExperienceTableId: ${duplicateExperienceTableIds.length}`);
console.log(`Duplicate GrowthCurveId: ${duplicateGrowthCurveIds.length}`);
console.log(`Level logic issues: ${levelLogicIssues.length}`);
console.log(`Normal growth logic issues: ${normalGrowthIssues.length}`);
console.log(`Level reward logic issues: ${rewardLogicIssues.length}`);
console.log(`Current stats logic issues: ${currentStatsIssues.length}`);
console.log(`FoodSystemBonusMaster issues: ${foodSystemBonusIssues.length}`);
console.log(`MiracleGenerationBonusMaster issues: ${miracleGenerationBonusIssues.length}`);
console.log(`Experience gain logic issues: ${experienceGainIssues.length}`);
console.log(`Battle reward logic issues: ${battleRewardIssues.length}`);
console.log(`Apply battle reward logic issues: ${applyBattleRewardIssues.length}`);
console.log("");
console.log(`Foods by experience table: ${JSON.stringify(experienceFoodCounts)}`);
console.log(`Foods by growth curve: ${JSON.stringify(growthFoodCounts)}`);
console.log(`baseStats rank summary: ${JSON.stringify(statSummary(foodCatalog, "baseStats"))}`);
console.log(`maxStats rank summary: ${JSON.stringify(statSummary(foodCatalog, "maxStats"))}`);
console.log("");
console.log("Growth curve model: cumulative normal-growth ratio from Lv1 to Lv30. Lv1 is 0, Lv30 is 1.");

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
console.log("Growth master validation passed.");
