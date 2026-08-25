import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import ts from "typescript";

const root = process.cwd();

const idPrelude = `
const foodId = (value) => value;
const experienceTableId = (value) => value;
const evolutionRuleId = (value) => value;
const goldenCookingRuleId = (value) => value;
const growthCurveId = (value) => value;
const moveId = (value) => value;
const normalCookingRuleId = (value) => value;
const recipeId = (value) => value;
const specialCookingRuleId = (value) => value;
const modifierId = (value) => value;
`;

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
    Date,
    Error,
    exports: commonJsModule.exports,
    JSON,
    Math,
    Map,
    module: commonJsModule,
    Number,
    Object,
    RangeError,
    Set,
    SyntaxError,
    TypeError,
    ...contextValues,
  };
  vm.runInNewContext(output, context, { filename: relativePath });
  return commonJsModule.exports;
};

const foodsModule = loadTypeScriptModule("features/food/data/foods.ts", idPrelude);
const modifiersModule = loadTypeScriptModule("features/food/data/modifiers.ts", idPrelude);
const generatedCommonMoves = JSON.parse(
  readFileSync(resolve(root, "features/battle/data/generated/commonMoves.json"), "utf8"),
);
const generatedUniqueMoves = JSON.parse(
  readFileSync(resolve(root, "features/battle/data/generated/uniqueMoves.json"), "utf8"),
);
const moveBalanceOverrides = JSON.parse(
  readFileSync(resolve(root, "features/battle/data/moveBalanceOverrides.json"), "utf8"),
);
const generatedBattleVfxRegistry = JSON.parse(
  readFileSync(resolve(root, "features/battle-vfx/data/generated/battleVfxRegistry.json"), "utf8"),
);
const generatedMoveVfxAssignments = JSON.parse(
  readFileSync(resolve(root, "features/battle-vfx/data/generated/moveVfxAssignments.json"), "utf8"),
);
const battleVfxDefinitionIds = (generatedBattleVfxRegistry.definitions ?? []).map((definition) => definition.id);
const applyBaseMoveVfxAssignments = (moves) =>
  moves.map((move) => ({
    ...move,
    visualEffects: (generatedMoveVfxAssignments.assignments?.[move.id] ?? []).map((binding) => ({ ...binding })),
  }));
const moveBalanceOverridesModule = loadTypeScriptModule("features/battle/logic/moveBalanceOverrides.ts", "", {
  battleVfxDefinitionIds,
});
const movesModule = loadTypeScriptModule("features/battle/data/moves.ts", idPrelude, {
  applyBaseMoveVfxAssignments,
  applyMoveBalanceOverrides: moveBalanceOverridesModule.applyMoveBalanceOverrides,
  foodCatalog: foodsModule.foodCatalog,
  generatedCommonMoves,
  generatedUniqueMoves,
  moveBalanceOverrides,
});
const recipesModule = loadTypeScriptModule("features/cooking/data/recipes.ts", idPrelude, {
  foodCatalog: foodsModule.foodCatalog,
});
const miracleInheritanceLogicModule = loadTypeScriptModule("features/cooking/logic/createMiracleCookingInheritanceResult.ts");
const experienceTablesModule = loadTypeScriptModule("features/food/data/experienceTables.ts", idPrelude);
const growthCurvesModule = loadTypeScriptModule("features/food/data/growthCurves.ts", idPrelude);
const foodSystemBonusesModule = loadTypeScriptModule("features/food/data/foodSystemBonuses.ts");
const miracleGenerationBonusesModule = loadTypeScriptModule("features/food/data/miracleGenerationBonuses.ts");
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
const growthLogicModule = loadTypeScriptModule("features/food/logic/growth.ts", "", {
  addFoodStats: levelRewardsLogicModule.addFoodStats,
  getLevelFromExperience: experienceLogicModule.getLevelFromExperience,
  getMiracleGenerationStatBonus: statBonusMastersLogicModule.getMiracleGenerationStatBonus,
  getModifierStatBonuses: modifierLogicModule.getModifierStatBonuses,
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
const recipeMapProgressLogicModule = loadTypeScriptModule("features/save/logic/recipeMapProgress.ts");
const partyFormationLogicModule = loadTypeScriptModule("features/save/logic/applyPartyFormationToSave.ts");
const recipeRewardsLogicModule = loadTypeScriptModule("features/save/logic/applyRecipeRewardsToSave.ts");
const createLevelOneFoodInstanceLogicModule = loadTypeScriptModule("features/save/logic/createLevelOneFoodInstance.ts");
const addOwnedFoodInstanceLogicModule = loadTypeScriptModule("features/save/logic/addOwnedFoodInstanceToPlayerSaveData.ts");
const cookRecipeLogicModule = loadTypeScriptModule("features/save/logic/cookRecipe.ts", "", {
  addOwnedFoodInstanceToPlayerSaveData: addOwnedFoodInstanceLogicModule.addOwnedFoodInstanceToPlayerSaveData,
  createLevelOneFoodInstance: createLevelOneFoodInstanceLogicModule.createLevelOneFoodInstance,
});
const applyNormalCookingLogicModule = loadTypeScriptModule("features/save/logic/applyNormalCooking.ts", "", {
  cookRecipe: cookRecipeLogicModule.cookRecipe,
  unlockAdventureDiaryEntry: ({ entryId, saveData }) => ({
    ...saveData,
    adventureDiaryProgress: {
      readEntryIds: saveData.adventureDiaryProgress?.readEntryIds ?? [],
      unlockedEntryIds: Array.from(new Set([...(saveData.adventureDiaryProgress?.unlockedEntryIds ?? []), entryId])),
    },
  }),
});
const miracleCandidatesLogicModule = loadTypeScriptModule("features/cooking/logic/createMiracleCookingCandidates.ts");
const applyMiracleCookingResultLogicModule = loadTypeScriptModule("features/save/logic/applyMiracleCookingResult.ts", "", {
  addOwnedFoodInstance: addOwnedFoodInstanceLogicModule.addOwnedFoodInstance,
  unlockAdventureDiaryEntry: ({ entryId, saveData }) => ({
    ...saveData,
    adventureDiaryProgress: {
      readEntryIds: saveData.adventureDiaryProgress?.readEntryIds ?? [],
      unlockedEntryIds: Array.from(new Set([...(saveData.adventureDiaryProgress?.unlockedEntryIds ?? []), entryId])),
    },
  }),
});
const miracleHeroInheritanceLogicModule = loadTypeScriptModule("features/save/logic/createMiracleCookingHeroInheritanceResult.ts");
const miracleInheritanceSystemLogicModule = loadTypeScriptModule("features/save/logic/createMiracleCookingInheritance.ts", "", {
  calculateParentFoodSystemStatBonuses: statBonusMastersLogicModule.calculateParentFoodSystemStatBonuses,
  createMiracleCookingHeroInheritanceResult: miracleHeroInheritanceLogicModule.createMiracleCookingHeroInheritanceResult,
  getCurrentFoodStats: growthLogicModule.getCurrentFoodStats,
});
const miracleModifierGrantLogicModule = loadTypeScriptModule("features/save/logic/createMiracleCookingModifierGrant.ts");
const createMiracleCookedFoodInstanceLogicModule = loadTypeScriptModule(
  "features/save/logic/createMiracleCookedFoodInstance.ts",
  "",
  {
    applyMiracleCookingInheritance: miracleInheritanceSystemLogicModule.applyMiracleCookingInheritance,
    applyMiracleCookingModifierGrant: miracleModifierGrantLogicModule.applyMiracleCookingModifierGrant,
    createLevelOneFoodInstance: createLevelOneFoodInstanceLogicModule.createLevelOneFoodInstance,
  },
);
const cookMiracleFoodLogicModule = loadTypeScriptModule("features/save/logic/cookMiracleFood.ts", "", {
  applyMiracleCookingResult: applyMiracleCookingResultLogicModule.applyMiracleCookingResult,
  createMiracleCookedFoodInstance: createMiracleCookedFoodInstanceLogicModule.createMiracleCookedFoodInstance,
  createMiracleCookingInheritance: miracleInheritanceSystemLogicModule.createMiracleCookingInheritance,
  experienceTables: experienceTablesModule.experienceTables,
  foodCatalog: foodsModule.foodCatalog,
  growthCurves: growthCurvesModule.growthCurves,
});
const executeMiracleCookingLogicModule = loadTypeScriptModule("features/save/logic/executeMiracleCooking.ts", "", {
  addMiracleCookingChild: applyMiracleCookingResultLogicModule.addMiracleCookingChild,
  createMiracleCookedFoodInstance: createMiracleCookedFoodInstanceLogicModule.createMiracleCookedFoodInstance,
  createMiracleCookingCandidates: miracleCandidatesLogicModule.createMiracleCookingCandidates,
  createMiracleCookingInheritance: miracleInheritanceSystemLogicModule.createMiracleCookingInheritance,
  createMiracleCookingInheritanceResult: miracleInheritanceLogicModule.createMiracleCookingInheritanceResult,
  createMiracleCookingModifierGrant: miracleModifierGrantLogicModule.createMiracleCookingModifierGrant,
  getCurrentFoodStats: growthLogicModule.getCurrentFoodStats,
  getMiracleGenerationStatBonus: statBonusMastersLogicModule.getMiracleGenerationStatBonus,
  getModifierStatBonuses: modifierLogicModule.getModifierStatBonuses,
  removeParentFoodInstances: applyMiracleCookingResultLogicModule.removeParentFoodInstances,
  updatePartyAfterMiracleCooking: applyMiracleCookingResultLogicModule.updatePartyAfterMiracleCooking,
});
const saveApplyLogicModule = loadTypeScriptModule("features/save/logic/applyBattleRewardToSave.ts", "", {
  applyBattleRewardsToFoodInstances: applyBattleRewardLogicModule.applyBattleRewardsToFoodInstances,
});
const saveApplySummaryLogicModule = loadTypeScriptModule("features/save/logic/applyBattleRewardSummaryToSave.ts", "", {
  applyBattleRewardToPlayerSaveData: saveApplyLogicModule.applyBattleRewardToPlayerSaveData,
  calculateBattleRewardResult: battleRewardLogicModule.calculateBattleRewardResult,
});
const saveApplyDefeatPenaltyLogicModule = loadTypeScriptModule("features/save/logic/applyBattleDefeatPenaltyToSave.ts");
const finalizeSaveLogicModule = loadTypeScriptModule("features/save/logic/finalizePlayerSaveData.ts");
const saveSerializationModule = loadTypeScriptModule("features/save/logic/playerSaveSerialization.ts", "", {
  createInitialAdventureDiaryProgress: () => ({
    unlockedEntryIds: ["chapter1_departure"],
    readEntryIds: [],
  }),
  createInitialRecipeMapProgress: recipeMapProgressLogicModule.createInitialRecipeMapProgress,
  normalizeModifierIds: modifierLogicModule.normalizeModifierIds,
});
const saveSnapshotLogicModule = loadTypeScriptModule("features/save/logic/createSaveSnapshot.ts");
const createInitialSaveModule = loadTypeScriptModule("features/save/logic/createInitialPlayerSaveData.ts", "", {
  addOwnedFoodInstanceToPlayerSaveData: addOwnedFoodInstanceLogicModule.addOwnedFoodInstanceToPlayerSaveData,
  createInitialAdventureDiaryProgress: () => ({
    unlockedEntryIds: ["chapter1_departure"],
    readEntryIds: [],
  }),
  foodCatalog: foodsModule.foodCatalog,
  foodId: (value) => value,
  moveId: (value) => value,
  createInitialRecipeMapProgress: recipeMapProgressLogicModule.createInitialRecipeMapProgress,
  SUPPORTED_PLAYER_SAVE_VERSION: saveSerializationModule.SUPPORTED_PLAYER_SAVE_VERSION,
});
const playerSaveStorageModule = loadTypeScriptModule("features/save/storage/playerSaveStorage.ts", "", {
  deserializePlayerSaveData: saveSerializationModule.deserializePlayerSaveData,
  finalizePlayerSaveData: finalizeSaveLogicModule.finalizePlayerSaveData,
  serializePlayerSaveData: saveSerializationModule.serializePlayerSaveData,
});
const loadOrCreateSaveModule = loadTypeScriptModule("features/save/storage/loadOrCreatePlayerSaveData.ts", "", {
  createInitialPlayerSaveData: createInitialSaveModule.createInitialPlayerSaveData,
  loadPlayerSaveData: playerSaveStorageModule.loadPlayerSaveData,
  PLAYER_SAVE_STORAGE_KEY: playerSaveStorageModule.PLAYER_SAVE_STORAGE_KEY,
  savePlayerSaveData: playerSaveStorageModule.savePlayerSaveData,
});
const titleSaveActionsModule = loadTypeScriptModule("features/save/storage/titleSaveActions.ts", "", {
  createInitialPlayerSaveData: createInitialSaveModule.createInitialPlayerSaveData,
  loadPlayerSaveData: playerSaveStorageModule.loadPlayerSaveData,
  savePlayerSaveData: playerSaveStorageModule.savePlayerSaveData,
});
const localStorageAdapterModule = loadTypeScriptModule("features/save/storage/localStorageAdapter.ts");

const { applyBattleRewardToPlayerSaveData } = saveApplyLogicModule;
const {
  applyBattleRewardResultToPlayerSaveData,
  applyBattleRewardSummaryToPlayerSaveData,
  createBattleRewardResultFromSummary,
} = saveApplySummaryLogicModule;
const { applyBattleDefeatPenaltyToPlayerSaveData } = saveApplyDefeatPenaltyLogicModule;
const {
  applyDungeonStageClearToRecipeMapProgress,
  applyRecipeMapProgressToPlayerSaveData,
  createInitialRecipeMapProgress,
} = recipeMapProgressLogicModule;
const { applyPartyFormationToPlayerSaveData } = partyFormationLogicModule;
const { applyRecipeRewardsToPlayerSaveData } = recipeRewardsLogicModule;
const { addOwnedFoodInstance } = addOwnedFoodInstanceLogicModule;
const { createMiracleCookingInheritanceResult } = miracleInheritanceLogicModule;
const { cookRecipe } = cookRecipeLogicModule;
const { applyNormalCooking } = applyNormalCookingLogicModule;
const { cookMiracleFood } = cookMiracleFoodLogicModule;
const { executeMiracleCooking, validateMiracleCookingExecution } = executeMiracleCookingLogicModule;
const { finalizePlayerSaveData } = finalizeSaveLogicModule;
const { createSaveSnapshot } = saveSnapshotLogicModule;
const modifierDefinitions = modifiersModule.sampleModifierDefinitions;
const experienceTables = experienceTablesModule.experienceTables;
const growthCurves = growthCurvesModule.growthCurves;
const noModifierGrantRolls = {
  grantRoll: 0,
  rarityRoll: 0,
  normalModifierRoll: 0,
};
const { deserializePlayerSaveData, serializePlayerSaveData } = saveSerializationModule;
const {
  createInitialPlayerSaveData,
  INITIAL_FE,
  INITIAL_HERO_EXPERIENCE,
  INITIAL_HERO_FOOD_ID,
  INITIAL_HERO_LEVEL,
} = createInitialSaveModule;
const {
  loadPlayerSaveData,
  PLAYER_SAVE_STORAGE_KEY,
  removePlayerSaveData,
  savePlayerSaveData,
} = playerSaveStorageModule;
const { loadOrCreatePlayerSaveData } = loadOrCreateSaveModule;
const {
  continuePlayerSave,
  hasLoadablePlayerSave,
  startNewPlayerSave,
} = titleSaveActionsModule;
const { localStorageAdapter } = localStorageAdapterModule;

const errors = [];

const zeroStats = () => ({
  hp: 0,
  attack: 0,
  defense: 0,
  sp: 0,
});

const makeFoodInstance = ({
  instanceId,
  foodId,
  level = 4,
  experience = 100,
  knownMoveIds = [],
  progressionStatBonuses = zeroStats(),
} = {}) => ({
  instanceId,
  foodId,
  level,
  experience,
  stats: {
    hp: 20,
    attack: 10,
    defense: 9,
    sp: 8,
  },
  progressionStatBonuses,
  inheritedStatBonuses: {
    hp: 1,
    attack: 1,
    defense: 1,
    sp: 1,
  },
  foodSystemStatBonuses: zeroStats(),
  knownMoveIds,
  knownBenefitIds: [],
  equippedSkillIds: [],
  modifierIds: [],
  miracleCookingCount: 0,
  parentInstanceIds: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  isHero: false,
});

const heroFood = {
  ...makeFoodInstance({
    instanceId: "instance_hero",
    foodId: "food_egg",
    knownMoveIds: ["move_hero_old"],
  }),
  isHero: true,
  heroName: "Tamago",
  heroBonus: {
    multiplier: {
      hp: 1.1,
    },
    flatBonus: {
      attack: 1,
    },
  },
};

const participantFood = makeFoodInstance({
  instanceId: "instance_participant",
  foodId: "food_bread",
  knownMoveIds: ["move_old"],
  progressionStatBonuses: {
    hp: 1,
    attack: 2,
    defense: 3,
    sp: 4,
  },
});

const homeFood = makeFoodInstance({
  instanceId: "instance_home",
  foodId: "food_shokupan",
  knownMoveIds: ["move_home_old"],
  experience: 200,
});

const untouchedFood = makeFoodInstance({
  instanceId: "instance_untouched",
  foodId: "food_toast",
  experience: 300,
});

const makeSaveData = (ownedFoods = [heroFood, participantFood, homeFood, untouchedFood]) => ({
  id: "save_validation",
  saveVersion: saveSerializationModule.SUPPORTED_PLAYER_SAVE_VERSION,
  heroInstanceId: "instance_hero",
  fe: 999,
  partyInstanceIds: ["instance_hero", "instance_participant"],
  ownedFoods,
  discoveredFoodIds: ["food_egg", "food_bread"],
  learnedRecipeIds: ["recipe_food_egg_sandwich"],
  defeatedBossIds: ["boss_test"],
  storyProgress: {
    currentChapter: "validation",
    unlockedAreas: ["starting_town"],
    flags: {
      test_flag: true,
    },
  },
  recipeMapProgress: createInitialRecipeMapProgress(),
  currentWorldLocation: {
    destination: "food-town",
    position: { x: 0, y: 0, z: 4.8 },
  },
  stageExplorationStates: [],
  foodTownStoryProgress: "ready-to-depart",
  tutorialProgress: {
    completedIds: [
      "basic-movement",
      "mayor-travel-preparation",
      "menu",
      "formation",
      "save",
      "first-battle",
      "first-recipe-guidance",
      "normal-cooking",
      "miracle-cooking",
      "first-level-up",
    ],
  },
  presentationProgress: {
    completedAreaIntroIds: [
      "presentation.areaIntro.foodTown",
      "presentation.areaIntro.sakuraRoad",
      "presentation.areaIntro.sakuraTown",
    ],
    completedOpeningIds: [
      "presentation.opening.chapter1",
    ],
  },
  adventureDiaryProgress: {
    unlockedEntryIds: ["chapter1_departure"],
    readEntryIds: [],
  },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
});

const participantReward = {
  instanceId: "instance_participant",
  foodId: "food_bread",
  experienceRate: 1,
  requestedExperience: 50,
  appliedExperience: 50,
  previousExperience: 100,
  nextExperience: 150,
  previousLevel: 4,
  nextLevel: 5,
  levelsGained: 1,
  newlyLearnedMoveIds: ["move_old", "move_new"],
  newlyEarnedStatBonuses: {
    hp: 5,
    attack: 0,
    defense: 7,
    sp: 0,
  },
  newlyUnlockedEvolutionCandidates: [],
  reachedMaxLevel: false,
  wasAlreadyMaxLevel: false,
  experienceGain: {},
};

const homeReward = {
  instanceId: "instance_home",
  foodId: "food_shokupan",
  experienceRate: 0.75,
  requestedExperience: 37,
  appliedExperience: 37,
  previousExperience: 200,
  nextExperience: 237,
  previousLevel: 4,
  nextLevel: 4,
  levelsGained: 0,
  newlyLearnedMoveIds: ["move_home_new"],
  newlyEarnedStatBonuses: {
    hp: 0,
    attack: 1,
    defense: 0,
    sp: 2,
  },
  newlyUnlockedEvolutionCandidates: [],
  reachedMaxLevel: false,
  wasAlreadyMaxLevel: false,
  experienceGain: {},
};

const makeRewardResult = ({ participantResults = [participantReward], homeResults = [homeReward] } = {}) => ({
  participantResults,
  homeResults,
});

const assertScenario = (label, condition) => {
  if (!condition) errors.push(label);
};

const saveData = makeSaveData();
const saveSnapshot = JSON.stringify(saveData);
const originalOwnedFoods = saveData.ownedFoods;
const resultSaveData = applyBattleRewardToPlayerSaveData({
  saveData,
  rewardResult: makeRewardResult(),
});

assertScenario("save object should be replaced", resultSaveData !== saveData);
assertScenario("ownedFoods array should be replaced", resultSaveData.ownedFoods !== saveData.ownedFoods);
assertScenario("participant food should be updated", resultSaveData.ownedFoods[1].experience === 150);
assertScenario("home food should be updated", resultSaveData.ownedFoods[2].experience === 237);
assertScenario("participant and home foods should be new objects", resultSaveData.ownedFoods[1] !== participantFood && resultSaveData.ownedFoods[2] !== homeFood);
assertScenario("untouched food should keep same reference", resultSaveData.ownedFoods[3] === untouchedFood);
assertScenario("hero untouched food should keep same reference", resultSaveData.ownedFoods[0] === heroFood);
assertScenario(
  "participant progression bonuses should be applied",
  resultSaveData.ownedFoods[1].progressionStatBonuses.hp === 6 &&
    resultSaveData.ownedFoods[1].progressionStatBonuses.attack === 2 &&
    resultSaveData.ownedFoods[1].progressionStatBonuses.defense === 10 &&
    resultSaveData.ownedFoods[1].progressionStatBonuses.sp === 4,
);
assertScenario(
  "knownMoveIds should preserve order and remove duplicates",
  resultSaveData.ownedFoods[1].knownMoveIds.join(",") === ["move_old", "move_new"].join(","),
);
assertScenario("original save should not be mutated", JSON.stringify(saveData) === saveSnapshot);
assertScenario("original ownedFoods array should not be mutated", saveData.ownedFoods === originalOwnedFoods);

for (const key of [
  "id",
  "saveVersion",
  "heroInstanceId",
  "fe",
  "createdAt",
  "updatedAt",
]) {
  assertScenario(`${key} should stay unchanged`, resultSaveData[key] === saveData[key]);
}

for (const key of [
  "partyInstanceIds",
  "discoveredFoodIds",
  "learnedRecipeIds",
  "defeatedBossIds",
  "storyProgress",
]) {
  assertScenario(`${key} reference should stay unchanged`, resultSaveData[key] === saveData[key]);
}

const foodDefinitionsById = new Map(foodsModule.foodCatalog.map((food) => [food.id, food]));
const experienceTablesById = new Map(experienceTablesModule.experienceTables.map((table) => [table.id, table]));
const getRewardCompatibleFoodInstance = ({ foodId, instanceId, level = 4, knownMoveIds = [] }) => {
  const foodDefinition = foodDefinitionsById.get(foodId);
  const experienceTable = experienceTablesById.get(foodDefinition?.experienceTableId);

  if (!foodDefinition || !experienceTable) {
    throw new RangeError(`Missing reward compatible food fixture: ${foodId}.`);
  }

  return makeFoodInstance({
    instanceId,
    foodId,
    level,
    experience: experienceTable.cumulativeExperienceByLevel[level - 1],
    knownMoveIds,
  });
};

const summaryHeroFood = {
  ...getRewardCompatibleFoodInstance({
    foodId: "food_egg",
    instanceId: "summary_hero",
    level: 4,
  }),
  isHero: true,
  heroName: "Tamago",
  heroBonus: {
    multiplier: {
      hp: 1.1,
    },
    flatBonus: {
      attack: 1,
    },
  },
};
const summaryPartyFood = getRewardCompatibleFoodInstance({
  foodId: "food_bread",
  instanceId: "summary_party",
  level: 4,
});
const summaryBenchFood = getRewardCompatibleFoodInstance({
  foodId: "food_toast",
  instanceId: "summary_bench",
  level: 4,
});
const summarySaveData = makeSaveData([summaryHeroFood, summaryPartyFood, summaryBenchFood]);
summarySaveData.heroInstanceId = summaryHeroFood.instanceId;
summarySaveData.partyInstanceIds = [summaryHeroFood.instanceId, summaryPartyFood.instanceId];
summarySaveData.fe = 100;
const summaryInput = {
  saveData: summarySaveData,
  partyInstanceIds: summarySaveData.partyInstanceIds,
  rewardSummary: {
    partyExperience: 120,
    earnedFe: 80,
  },
  foodDefinitions: foodsModule.foodCatalog,
  experienceTables: experienceTablesModule.experienceTables,
  evolutionRules: recipesModule.sampleEvolutionRules,
};
const summarySaveSnapshot = JSON.stringify(summarySaveData);
const summaryRewardResult = createBattleRewardResultFromSummary(summaryInput);
const summaryAppliedSaveData = applyBattleRewardSummaryToPlayerSaveData(summaryInput);
const resultAppliedSaveData = applyBattleRewardResultToPlayerSaveData({
  saveData: summarySaveData,
  rewardResult: summaryRewardResult,
  rewardSummary: summaryInput.rewardSummary,
});
assertScenario("summary reward should create one participant result per party member and one home result per non-party owned food", summaryRewardResult.participantResults.length === 2 && summaryRewardResult.homeResults.length === 1);
assertScenario("summary reward should apply 100 percent experience to all party members", summaryRewardResult.participantResults.every((reward) => reward.requestedExperience === 120));
assertScenario("summary reward should apply 75 percent rounded-up bench experience to home foods", summaryRewardResult.homeResults[0]?.instanceId === summaryBenchFood.instanceId && summaryRewardResult.homeResults[0]?.requestedExperience === 90);
assertScenario("summary reward should update participant experience from existing reward result", summaryAppliedSaveData.ownedFoods[0].experience === summaryRewardResult.participantResults[0].nextExperience && summaryAppliedSaveData.ownedFoods[1].experience === summaryRewardResult.participantResults[1].nextExperience);
assertScenario("summary reward should update participant levels from existing reward result", summaryAppliedSaveData.ownedFoods[0].level === summaryRewardResult.participantResults[0].nextLevel && summaryAppliedSaveData.ownedFoods[1].level === summaryRewardResult.participantResults[1].nextLevel);
assertScenario("summary reward should apply progression bonuses from existing reward result", JSON.stringify(summaryAppliedSaveData.ownedFoods[0].progressionStatBonuses) === JSON.stringify(applyBattleRewardLogicModule.applyBattleRewardToFoodInstance({ foodInstance: summaryHeroFood, rewardResult: summaryRewardResult.participantResults[0] }).progressionStatBonuses));
assertScenario("summary reward should update non-party home food through existing reward result", summaryAppliedSaveData.ownedFoods[2].experience === summaryRewardResult.homeResults[0].nextExperience);
assertScenario("summary reward should add FE exactly once", summaryAppliedSaveData.fe === 180);
assertScenario("summary reward should allow applying a precomputed reward result", JSON.stringify(resultAppliedSaveData) === JSON.stringify(summaryAppliedSaveData));
assertScenario("summary reward should not mutate save data", JSON.stringify(summarySaveData) === summarySaveSnapshot);
assertScenario("summary reward should keep timestamps unchanged", summaryAppliedSaveData.createdAt === summarySaveData.createdAt && summaryAppliedSaveData.updatedAt === summarySaveData.updatedAt);
assertScenario("summary reward should keep unrelated save references", summaryAppliedSaveData.storyProgress === summarySaveData.storyProgress && summaryAppliedSaveData.discoveredFoodIds === summarySaveData.discoveredFoodIds);

let staleSummaryRewardThrows = false;
try {
  applyBattleRewardToPlayerSaveData({
    saveData: applyBattleRewardToPlayerSaveData({
      saveData: summarySaveData,
      rewardResult: summaryRewardResult,
    }),
    rewardResult: summaryRewardResult,
  });
} catch (error) {
  staleSummaryRewardThrows = error instanceof RangeError;
}
assertScenario("summary reward should preserve existing stale reward double application protection", staleSummaryRewardThrows);

const expectSummaryRangeErrorWithoutMutation = (label, inputFactory) => {
  const input = inputFactory();
  const before = JSON.stringify(input.saveData);
  let threw = false;

  try {
    applyBattleRewardSummaryToPlayerSaveData(input);
  } catch (error) {
    threw = error instanceof RangeError;
  }

  assertScenario(label, threw);
  assertScenario(`${label}: input should not mutate`, JSON.stringify(input.saveData) === before);
};

expectSummaryRangeErrorWithoutMutation("summary reward should reject missing party instance id", () => ({
  ...summaryInput,
  partyInstanceIds: ["missing_instance"],
}));
expectSummaryRangeErrorWithoutMutation("summary reward should reject duplicate party instance ids", () => ({
  ...summaryInput,
  partyInstanceIds: [summaryHeroFood.instanceId, summaryHeroFood.instanceId],
}));
expectSummaryRangeErrorWithoutMutation("summary reward should reject non party owned food", () => ({
  ...summaryInput,
  partyInstanceIds: [summaryBenchFood.instanceId],
}));
expectSummaryRangeErrorWithoutMutation("summary reward should reject negative experience", () => ({
  ...summaryInput,
  rewardSummary: {
    ...summaryInput.rewardSummary,
    partyExperience: -1,
  },
}));
expectSummaryRangeErrorWithoutMutation("summary reward should reject unsafe FE total", () => ({
  ...summaryInput,
  saveData: {
    ...summarySaveData,
    fe: Number.MAX_SAFE_INTEGER,
  },
  rewardSummary: {
    ...summaryInput.rewardSummary,
    earnedFe: 1,
  },
}));

const summaryApplySource = readFileSync(resolve(root, "features/save/logic/applyBattleRewardSummaryToSave.ts"), "utf8");
const addOwnedFoodInstanceSource = readFileSync(resolve(root, "features/save/logic/addOwnedFoodInstanceToPlayerSaveData.ts"), "utf8");
const cookRecipeSource = readFileSync(resolve(root, "features/save/logic/cookRecipe.ts"), "utf8");
const applyNormalCookingSource = readFileSync(resolve(root, "features/save/logic/applyNormalCooking.ts"), "utf8");
const applyMiracleCookingResultSource = readFileSync(resolve(root, "features/save/logic/applyMiracleCookingResult.ts"), "utf8");
const executeMiracleCookingSource = readFileSync(resolve(root, "features/save/logic/executeMiracleCooking.ts"), "utf8");
const createInitialPlayerSaveDataSource = readFileSync(resolve(root, "features/save/logic/createInitialPlayerSaveData.ts"), "utf8");
const battleDevClientSource = readFileSync(resolve(root, "app/battle-dev/BattleDevClient.tsx"), "utf8");
const battleContainerSource = readFileSync(resolve(root, "features/battle/components/BattleContainer.tsx"), "utf8");
assertScenario("summary reward source should reuse existing reward calculation", summaryApplySource.includes("calculateBattleRewardResult") && summaryApplySource.includes("applyBattleRewardToPlayerSaveData"));
assertScenario("summary reward source should not call storage or save services", !summaryApplySource.includes("localStorage") && !summaryApplySource.includes("savePlayerSaveData") && !summaryApplySource.includes("updatedAt"));
assertScenario("BattleContainer should call reward save connector without calculating growth or FE directly", battleContainerSource.includes("applyBattleRewardResultToPlayerSaveData") && battleContainerSource.includes("savePlayerSaveData") && !battleContainerSource.includes("calculateBattleRewardResult") && !battleContainerSource.includes(".fe +"));
assertScenario("battle-dev should delegate save operations to BattleContainer", battleDevClientSource.includes("BattleContainer") && !battleDevClientSource.includes("savePlayerSaveData") && !battleDevClientSource.includes("applyBattleRewardSummaryToPlayerSaveData"));

const defeatPenaltySaveData = makeSaveData();
defeatPenaltySaveData.fe = 100;
const defeatPenaltySnapshot = JSON.stringify(defeatPenaltySaveData);
const defeatPenaltyAppliedSaveData = applyBattleDefeatPenaltyToPlayerSaveData({
  saveData: defeatPenaltySaveData,
  penaltyResult: {
    previousFe: 100,
    lostFe: 20,
    nextFe: 80,
  },
});
assertScenario("defeat penalty should replace save object", defeatPenaltyAppliedSaveData !== defeatPenaltySaveData);
assertScenario("defeat penalty should subtract FE once", defeatPenaltyAppliedSaveData.fe === 80);
assertScenario("defeat penalty should preserve owned foods reference", defeatPenaltyAppliedSaveData.ownedFoods === defeatPenaltySaveData.ownedFoods);
assertScenario("defeat penalty should preserve party ids reference", defeatPenaltyAppliedSaveData.partyInstanceIds === defeatPenaltySaveData.partyInstanceIds);
assertScenario("defeat penalty should preserve timestamps for finalize to update later", defeatPenaltyAppliedSaveData.createdAt === defeatPenaltySaveData.createdAt && defeatPenaltyAppliedSaveData.updatedAt === defeatPenaltySaveData.updatedAt);
assertScenario("defeat penalty should not mutate input save data", JSON.stringify(defeatPenaltySaveData) === defeatPenaltySnapshot);
assertScenario("defeat penalty should not change FoodInstance data", JSON.stringify(defeatPenaltyAppliedSaveData.ownedFoods) === JSON.stringify(defeatPenaltySaveData.ownedFoods));

const expectDefeatPenaltyRangeErrorWithoutMutation = (label, inputFactory) => {
  const input = inputFactory();
  const before = JSON.stringify(input.saveData);
  let threw = false;

  try {
    applyBattleDefeatPenaltyToPlayerSaveData(input);
  } catch (error) {
    threw = error instanceof RangeError;
  }

  assertScenario(label, threw);
  assertScenario(`${label}: input should not mutate`, JSON.stringify(input.saveData) === before);
};

expectDefeatPenaltyRangeErrorWithoutMutation("defeat penalty should reject stale previous FE", () => ({
  saveData: defeatPenaltySaveData,
  penaltyResult: {
    previousFe: 120,
    lostFe: 24,
    nextFe: 96,
  },
}));
expectDefeatPenaltyRangeErrorWithoutMutation("defeat penalty should reject negative lost FE", () => ({
  saveData: defeatPenaltySaveData,
  penaltyResult: {
    previousFe: 100,
    lostFe: -1,
    nextFe: 101,
  },
}));
expectDefeatPenaltyRangeErrorWithoutMutation("defeat penalty should reject inconsistent next FE", () => ({
  saveData: defeatPenaltySaveData,
  penaltyResult: {
    previousFe: 100,
    lostFe: 20,
    nextFe: 90,
  },
}));
expectDefeatPenaltyRangeErrorWithoutMutation("defeat penalty should reject fractional save FE", () => ({
  saveData: {
    ...defeatPenaltySaveData,
    fe: 100.5,
  },
  penaltyResult: {
    previousFe: 100.5,
    lostFe: 20,
    nextFe: 80.5,
  },
}));
const defeatPenaltyApplySource = readFileSync(resolve(root, "features/save/logic/applyBattleDefeatPenaltyToSave.ts"), "utf8");
assertScenario("defeat penalty source should not call storage or save services", !defeatPenaltyApplySource.includes("localStorage") && !defeatPenaltyApplySource.includes("savePlayerSaveData") && !defeatPenaltyApplySource.includes("updatedAt"));
assertScenario("BattleContainer should call defeat penalty save connector without FE arithmetic", battleContainerSource.includes("applyBattleDefeatPenaltyToPlayerSaveData") && battleContainerSource.includes("hasSavedBattleDefeatPenaltyRef") && !battleContainerSource.includes(".fe -") && !battleContainerSource.includes("* 0.2"));

const expectRangeErrorWithoutMutation = (label, inputFactory) => {
  const input = inputFactory();
  const before = JSON.stringify(input.saveData);
  let threw = false;

  try {
    applyBattleRewardToPlayerSaveData(input);
  } catch (error) {
    threw = error instanceof RangeError;
  }

  assertScenario(`${label} should throw RangeError`, threw);
  assertScenario(`${label} should not mutate save data`, JSON.stringify(input.saveData) === before);
};

expectRangeErrorWithoutMutation("missing reward target", () => ({
  saveData: makeSaveData(),
  rewardResult: makeRewardResult({
    participantResults: [
      {
        ...participantReward,
        instanceId: "instance_missing",
      },
    ],
    homeResults: [],
  }),
}));

expectRangeErrorWithoutMutation("same reward reapplied to already updated save", () => ({
  saveData: resultSaveData,
  rewardResult: makeRewardResult(),
}));

expectRangeErrorWithoutMutation("stale reward result", () => ({
  saveData: makeSaveData([
    heroFood,
    {
      ...participantFood,
      experience: participantFood.experience + 1,
    },
    homeFood,
    untouchedFood,
  ]),
  rewardResult: makeRewardResult(),
}));

expectRangeErrorWithoutMutation("duplicate reward results", () => ({
  saveData: makeSaveData(),
  rewardResult: makeRewardResult({
    participantResults: [participantReward],
    homeResults: [
      {
        ...participantReward,
      },
    ],
  }),
}));

expectRangeErrorWithoutMutation("id mismatch through unknown reward target", () => ({
  saveData: makeSaveData(),
  rewardResult: makeRewardResult({
    participantResults: [
      {
        ...participantReward,
        instanceId: "instance_wrong",
      },
    ],
    homeResults: [],
  }),
}));

expectRangeErrorWithoutMutation("duplicate owned food instance ids", () => ({
  saveData: makeSaveData([
    heroFood,
    participantFood,
    {
      ...homeFood,
      instanceId: participantFood.instanceId,
    },
  ]),
  rewardResult: makeRewardResult({
    participantResults: [],
    homeResults: [],
  }),
}));

const finalizeSaveData = makeSaveData();
const finalizeSnapshot = JSON.stringify(finalizeSaveData);
const finalizedSaveData = finalizePlayerSaveData({
  saveData: finalizeSaveData,
  updatedAt: "2026-01-03T12:34:56.789Z",
});

assertScenario("finalize should replace save object", finalizedSaveData !== finalizeSaveData);
assertScenario("finalize should set provided updatedAt", finalizedSaveData.updatedAt === "2026-01-03T12:34:56.789Z");
assertScenario("finalize should keep createdAt unchanged", finalizedSaveData.createdAt === finalizeSaveData.createdAt);
assertScenario("finalize should not mutate original save", JSON.stringify(finalizeSaveData) === finalizeSnapshot);

for (const key of [
  "ownedFoods",
  "partyInstanceIds",
  "discoveredFoodIds",
  "learnedRecipeIds",
  "defeatedBossIds",
  "storyProgress",
]) {
  assertScenario(`finalize should keep ${key} reference`, finalizedSaveData[key] === finalizeSaveData[key]);
}

for (const key of [
  "id",
  "saveVersion",
  "heroInstanceId",
  "fe",
]) {
  assertScenario(`finalize should keep ${key} unchanged`, finalizedSaveData[key] === finalizeSaveData[key]);
}

const expectFinalizeRangeErrorWithoutMutation = (label, inputFactory) => {
  const input = inputFactory();
  const before = JSON.stringify(input.saveData);
  let threw = false;

  try {
    finalizePlayerSaveData(input);
  } catch (error) {
    threw = error instanceof RangeError;
  }

  assertScenario(`${label} should throw RangeError`, threw);
  assertScenario(`${label} should not mutate save data`, JSON.stringify(input.saveData) === before);
};

expectFinalizeRangeErrorWithoutMutation("empty updatedAt", () => ({
  saveData: makeSaveData(),
  updatedAt: "",
}));

expectFinalizeRangeErrorWithoutMutation("invalid updatedAt", () => ({
  saveData: makeSaveData(),
  updatedAt: "not-a-date",
}));

expectFinalizeRangeErrorWithoutMutation("updatedAt before createdAt", () => ({
  saveData: makeSaveData(),
  updatedAt: "2025-12-31T23:59:59.999Z",
}));

const serializationSaveData = makeSaveData();
const serializationSnapshot = JSON.stringify(serializationSaveData);
const serializedSaveData = serializePlayerSaveData(serializationSaveData);
let parsedSerializedSaveData;

try {
  parsedSerializedSaveData = JSON.parse(serializedSaveData);
} catch {
  parsedSerializedSaveData = undefined;
}

assertScenario("serialize should return a string", typeof serializedSaveData === "string");
assertScenario("serialized save should be parseable JSON", parsedSerializedSaveData !== undefined);
assertScenario("serialize should not mutate save data", JSON.stringify(serializationSaveData) === serializationSnapshot);
assertScenario("serialize should keep updatedAt value", parsedSerializedSaveData?.updatedAt === serializationSaveData.updatedAt);
assertScenario("serialize should keep createdAt value", parsedSerializedSaveData?.createdAt === serializationSaveData.createdAt);
assertScenario(
  "serialize should keep ownedFoods order",
  parsedSerializedSaveData?.ownedFoods?.map((food) => food.instanceId).join(",") ===
    serializationSaveData.ownedFoods.map((food) => food.instanceId).join(","),
);

const originalSerializedText = serializedSaveData;
const deserializedSaveData = deserializePlayerSaveData(serializedSaveData);
assertScenario("deserialize should keep saveVersion", deserializedSaveData.saveVersion === serializationSaveData.saveVersion);
assertScenario("deserialize should keep ownedFoods", JSON.stringify(deserializedSaveData.ownedFoods) === JSON.stringify(serializationSaveData.ownedFoods));
assertScenario(
  "deserialize should keep party references",
  deserializedSaveData.partyInstanceIds.join(",") === serializationSaveData.partyInstanceIds.join(","),
);
assertScenario("deserialize should keep hero reference", deserializedSaveData.heroInstanceId === serializationSaveData.heroInstanceId);
assertScenario("deserialize should keep timestamps", deserializedSaveData.createdAt === serializationSaveData.createdAt && deserializedSaveData.updatedAt === serializationSaveData.updatedAt);
assertScenario("deserialize should keep Food Town story progress", deserializedSaveData.foodTownStoryProgress === serializationSaveData.foodTownStoryProgress);
assertScenario("deserialize should keep tutorial completion ids", deserializedSaveData.tutorialProgress.completedIds.join(",") === serializationSaveData.tutorialProgress.completedIds.join(","));
assertScenario("deserialize should keep area intro completion ids", deserializedSaveData.presentationProgress.completedAreaIntroIds.join(",") === serializationSaveData.presentationProgress.completedAreaIntroIds.join(","));
assertScenario("deserialize should keep opening completion ids", deserializedSaveData.presentationProgress.completedOpeningIds.join(",") === serializationSaveData.presentationProgress.completedOpeningIds.join(","));
assertScenario(
  "deserialize serialize round trip should preserve value",
  JSON.stringify(deserializedSaveData) === JSON.stringify(serializationSaveData),
);
assertScenario("deserialize should not modify source string", serializedSaveData === originalSerializedText);

const expectDeserializeError = (label, serialized, expectedErrorConstructor) => {
  let threwExpected = false;

  try {
    deserializePlayerSaveData(serialized);
  } catch (error) {
    threwExpected = error instanceof expectedErrorConstructor;
  }

  assertScenario(`${label} should throw ${expectedErrorConstructor.name}`, threwExpected);
};

const serializedFromPatch = (patch) =>
  JSON.stringify({
    ...makeSaveData(),
    ...patch,
  });

const serializedWithoutField = (fieldName) => {
  const saveDataWithoutField = {
    ...makeSaveData(),
  };
  delete saveDataWithoutField[fieldName];
  return JSON.stringify(saveDataWithoutField);
};

const legacySaveWithoutRecipeMapProgress = deserializePlayerSaveData(serializedWithoutField("recipeMapProgress"));
assertScenario(
  "deserialize should fill missing recipe map progress for backward compatibility",
  legacySaveWithoutRecipeMapProgress.recipeMapProgress.clearedStageIds.length === 0 &&
    legacySaveWithoutRecipeMapProgress.recipeMapProgress.unlockedLocationIds.join(",") === "food_town,sakura_road",
);

const legacySaveWithoutLearnedRecipes = deserializePlayerSaveData(serializedWithoutField("learnedRecipeIds"));
assertScenario(
  "deserialize should fill missing learned recipes for backward compatibility",
  Array.isArray(legacySaveWithoutLearnedRecipes.learnedRecipeIds) &&
    legacySaveWithoutLearnedRecipes.learnedRecipeIds.length === 0,
);

const legacySaveWithoutCurrentWorldLocation = deserializePlayerSaveData(serializedWithoutField("currentWorldLocation"));
assertScenario(
  "deserialize should fill missing current world location for backward compatibility",
  legacySaveWithoutCurrentWorldLocation.currentWorldLocation.destination === "food-town" &&
    legacySaveWithoutCurrentWorldLocation.currentWorldLocation.position?.z === 4.8,
);

const legacySaveWithoutStageExplorationStates = deserializePlayerSaveData(serializedWithoutField("stageExplorationStates"));
assertScenario(
  "deserialize should fill missing stage exploration states for backward compatibility",
  Array.isArray(legacySaveWithoutStageExplorationStates.stageExplorationStates) &&
    legacySaveWithoutStageExplorationStates.stageExplorationStates.length === 0,
);

const legacySaveWithoutFoodTownProgress = deserializePlayerSaveData(serializedWithoutField("foodTownStoryProgress"));
assertScenario(
  "deserialize should fill missing Food Town story progress without replaying early story",
  legacySaveWithoutFoodTownProgress.foodTownStoryProgress === "ready-to-depart",
);

const legacySaveWithoutTutorialProgress = deserializePlayerSaveData(serializedWithoutField("tutorialProgress"));
assertScenario(
  "deserialize should fill missing tutorial progress without replaying old tutorials",
    legacySaveWithoutTutorialProgress.tutorialProgress.completedIds.includes("basic-movement") &&
    legacySaveWithoutTutorialProgress.tutorialProgress.completedIds.includes("first-battle") &&
    legacySaveWithoutTutorialProgress.tutorialProgress.completedIds.includes("normal-cooking") &&
    legacySaveWithoutTutorialProgress.tutorialProgress.completedIds.includes("miracle-cooking"),
);

const legacySaveWithoutPresentationProgress = deserializePlayerSaveData(serializedWithoutField("presentationProgress"));
assertScenario(
  "deserialize should fill missing presentation progress without replaying old area intros",
  legacySaveWithoutPresentationProgress.presentationProgress.completedAreaIntroIds.includes("presentation.areaIntro.foodTown") &&
    legacySaveWithoutPresentationProgress.presentationProgress.completedAreaIntroIds.includes("presentation.areaIntro.sakuraRoad") &&
    legacySaveWithoutPresentationProgress.presentationProgress.completedAreaIntroIds.includes("presentation.areaIntro.sakuraTown") &&
    legacySaveWithoutPresentationProgress.presentationProgress.completedOpeningIds.includes("presentation.opening.chapter1"),
);

const legacyPresentationProgressWithoutOpening = deserializePlayerSaveData(JSON.stringify({
  ...makeSaveData(),
  presentationProgress: {
    completedAreaIntroIds: [
      "presentation.areaIntro.foodTown",
      "presentation.areaIntro.sakuraRoad",
      "presentation.areaIntro.sakuraTown",
    ],
  },
}));
assertScenario(
  "deserialize should fill missing opening progress without replaying old opening",
  legacyPresentationProgressWithoutOpening.presentationProgress.completedOpeningIds.includes("presentation.opening.chapter1"),
);

const migratedVersionOneSave = deserializePlayerSaveData(serializedFromPatch({ saveVersion: 1 }));
assertScenario(
  "deserialize should migrate version 1 save data to supported version",
  migratedVersionOneSave.saveVersion === saveSerializationModule.SUPPORTED_PLAYER_SAVE_VERSION,
);

const serializedWithFirstOwnedFoodPatch = (foodPatch) => {
  const saveData = makeSaveData();
  return JSON.stringify({
    ...saveData,
    ownedFoods: [
      {
        ...saveData.ownedFoods[0],
        ...foodPatch,
      },
      ...saveData.ownedFoods.slice(1),
    ],
  });
};

const legacySaveWithoutModifierIds = (() => {
  const saveData = makeSaveData();
  const firstFood = { ...saveData.ownedFoods[0] };
  delete firstFood.modifierIds;
  return deserializePlayerSaveData(JSON.stringify({
    ...saveData,
    ownedFoods: [firstFood, ...saveData.ownedFoods.slice(1)],
  }));
})();
assertScenario(
  "deserialize should fill missing modifierIds as an empty array",
  legacySaveWithoutModifierIds.ownedFoods[0].modifierIds.length === 0,
);

const legacySaveWithInvalidModifierIds = deserializePlayerSaveData(
  serializedWithFirstOwnedFoodPatch({ modifierIds: ["modifier_unknown"] }),
);
assertScenario(
  "deserialize should remove invalid modifierIds",
  legacySaveWithInvalidModifierIds.ownedFoods[0].modifierIds.length === 0,
);

const legacySaveWithDuplicateModifierIds = deserializePlayerSaveData(
  serializedWithFirstOwnedFoodPatch({ modifierIds: ["modifier_spicy", "modifier_spicy"] }),
);
assertScenario(
  "deserialize should remove duplicate modifierIds",
  legacySaveWithDuplicateModifierIds.ownedFoods[0].modifierIds.join(",") === "modifier_spicy",
);

const legacySaveWithMultipleModifierIds = deserializePlayerSaveData(
  serializedWithFirstOwnedFoodPatch({ modifierIds: ["modifier_sparkling", "modifier_spicy"] }),
);
assertScenario(
  "deserialize should keep only the first valid modifierId",
  legacySaveWithMultipleModifierIds.ownedFoods[0].modifierIds.join(",") === "modifier_sparkling",
);

const legacySaveWithOldModifierId = deserializePlayerSaveData(
  serializedWithFirstOwnedFoodPatch({ modifierIds: ["modifier_love_filled"] }),
);
assertScenario(
  "deserialize should migrate old modifier_love_filled to modifier_rich",
  legacySaveWithOldModifierId.ownedFoods[0].modifierIds.join(",") === "modifier_rich",
);

const snapshotSaveData = makeSaveData();
const snapshotSaveDataBefore = JSON.stringify(snapshotSaveData);
const stageExplorationSnapshot = {
  stageId: "sakura-stage",
  currentMapId: "sakura-shrine",
  playerPosition: [1.5, 0, -2.5],
  defeatedEnemySymbolIds: ["enemy-a"],
  openedChestIds: ["chest-a"],
  sparringVictoryIds: ["npc-a"],
  defeatedBossGateIds: ["boss-gate-a"],
};
const savedSnapshot = createSaveSnapshot({
  saveData: snapshotSaveData,
  worldLocation: {
    destination: "sakura-stage",
    stageId: "sakura-stage",
    mapId: "sakura-shrine",
    position: { x: 1.5, y: 0, z: -2.5 },
  },
  stageExplorationState: stageExplorationSnapshot,
});
assertScenario(
  "save snapshot should store current world location",
  savedSnapshot.currentWorldLocation.destination === "sakura-stage" &&
    savedSnapshot.currentWorldLocation.mapId === "sakura-shrine" &&
    savedSnapshot.currentWorldLocation.position?.x === 1.5,
);
assertScenario(
  "save snapshot should store stage exploration state",
  savedSnapshot.stageExplorationStates.length === 1 &&
    savedSnapshot.stageExplorationStates[0].currentMapId === "sakura-shrine" &&
    savedSnapshot.stageExplorationStates[0].openedChestIds.join(",") === "chest-a",
);
assertScenario(
  "save snapshot should not mutate input save data",
  JSON.stringify(snapshotSaveData) === snapshotSaveDataBefore,
);
assertScenario(
  "save snapshot should copy arrays",
  savedSnapshot.stageExplorationStates[0].openedChestIds !== stageExplorationSnapshot.openedChestIds,
);

const recipeMapProgressDungeon = {
  stages: [
    { id: "sakura_road_stage_1" },
    { id: "sakura_road_stage_2" },
    { id: "sakura_road_stage_3" },
  ],
  clearUnlockLocationIds: ["sakura_town"],
};
const initialRecipeMapProgress = createInitialRecipeMapProgress();
const initialRecipeMapProgressBefore = JSON.stringify(initialRecipeMapProgress);
const afterStage1Progress = applyDungeonStageClearToRecipeMapProgress({
  progress: initialRecipeMapProgress,
  dungeon: recipeMapProgressDungeon,
  clearedStageId: "sakura_road_stage_1",
});
const afterStage2Progress = applyDungeonStageClearToRecipeMapProgress({
  progress: afterStage1Progress,
  dungeon: recipeMapProgressDungeon,
  clearedStageId: "sakura_road_stage_2",
});
const afterStage3Progress = applyDungeonStageClearToRecipeMapProgress({
  progress: afterStage2Progress,
  dungeon: recipeMapProgressDungeon,
  clearedStageId: "sakura_road_stage_3",
});
const afterStage3AgainProgress = applyDungeonStageClearToRecipeMapProgress({
  progress: afterStage3Progress,
  dungeon: recipeMapProgressDungeon,
  clearedStageId: "sakura_road_stage_3",
});

assertScenario(
  "new recipe map progress should unlock only Food Town and Sakura Road",
  initialRecipeMapProgress.clearedStageIds.length === 0 &&
    initialRecipeMapProgress.unlockedLocationIds.join(",") === "food_town,sakura_road",
);
assertScenario("recipe map stage 1 clear should not unlock Sakura Town", afterStage1Progress.clearedStageIds.join(",") === "sakura_road_stage_1" && !afterStage1Progress.unlockedLocationIds.includes("sakura_town"));
assertScenario("recipe map stage 2 clear should keep stage order", afterStage2Progress.clearedStageIds.join(",") === "sakura_road_stage_1,sakura_road_stage_2" && !afterStage2Progress.unlockedLocationIds.includes("sakura_town"));
assertScenario("recipe map final stage clear should unlock Sakura Town", afterStage3Progress.clearedStageIds.join(",") === "sakura_road_stage_1,sakura_road_stage_2,sakura_road_stage_3" && afterStage3Progress.unlockedLocationIds.includes("sakura_town"));
assertScenario("recipe map re-clear should not duplicate ids", afterStage3AgainProgress.clearedStageIds.join(",") === afterStage3Progress.clearedStageIds.join(",") && afterStage3AgainProgress.unlockedLocationIds.join(",") === afterStage3Progress.unlockedLocationIds.join(","));
assertScenario("recipe map progress clear should not mutate input", JSON.stringify(initialRecipeMapProgress) === initialRecipeMapProgressBefore);

const expectRecipeMapProgressRangeError = (label, inputFactory) => {
  const input = inputFactory();
  const before = JSON.stringify(input);
  let threw = false;

  try {
    applyDungeonStageClearToRecipeMapProgress(input);
  } catch (error) {
    threw = error instanceof RangeError;
  }

  assertScenario(`${label} should reject invalid recipe map clear`, threw);
  assertScenario(`${label} should not mutate recipe map input`, JSON.stringify(input) === before);
};

expectRecipeMapProgressRangeError("unknown stage", () => ({
  progress: initialRecipeMapProgress,
  dungeon: recipeMapProgressDungeon,
  clearedStageId: "unknown_stage",
}));
expectRecipeMapProgressRangeError("skipped stage", () => ({
  progress: initialRecipeMapProgress,
  dungeon: recipeMapProgressDungeon,
  clearedStageId: "sakura_road_stage_2",
}));

const progressSaveData = makeSaveData();
const progressSaveDataBefore = JSON.stringify(progressSaveData);
const saveDataWithProgress = applyRecipeMapProgressToPlayerSaveData({
  saveData: progressSaveData,
  recipeMapProgress: afterStage3Progress,
});
assertScenario("applying recipe map progress should update only progress", saveDataWithProgress.recipeMapProgress.unlockedLocationIds.includes("sakura_town") && saveDataWithProgress.fe === progressSaveData.fe && saveDataWithProgress.ownedFoods === progressSaveData.ownedFoods);
assertScenario("applying recipe map progress should not mutate save data", JSON.stringify(progressSaveData) === progressSaveDataBefore);
assertScenario("applying recipe map progress should copy arrays", saveDataWithProgress.recipeMapProgress.clearedStageIds !== afterStage3Progress.clearedStageIds && saveDataWithProgress.recipeMapProgress.unlockedLocationIds !== afterStage3Progress.unlockedLocationIds);

const recipeRewardSaveData = makeSaveData();
const recipeRewardSaveDataBefore = JSON.stringify(recipeRewardSaveData);
const saveDataWithRecipeRewards = applyRecipeRewardsToPlayerSaveData({
  saveData: recipeRewardSaveData,
  recipeIds: ["recipe_food_chocolate", "recipe_food_toast"],
  recipeDefinitions: recipesModule.sampleRecipeDefinitions,
});
assertScenario(
  "recipe rewards should add only unowned recipes",
  saveDataWithRecipeRewards.learnedRecipeIds.join(",") ===
    "recipe_food_egg_sandwich,recipe_food_chocolate,recipe_food_toast",
);
assertScenario(
  "recipe rewards should update only learned recipes",
  saveDataWithRecipeRewards.ownedFoods === recipeRewardSaveData.ownedFoods &&
    saveDataWithRecipeRewards.fe === recipeRewardSaveData.fe &&
    saveDataWithRecipeRewards.partyInstanceIds === recipeRewardSaveData.partyInstanceIds &&
    saveDataWithRecipeRewards.recipeMapProgress === recipeRewardSaveData.recipeMapProgress,
);
assertScenario("recipe rewards should not mutate save data", JSON.stringify(recipeRewardSaveData) === recipeRewardSaveDataBefore);
assertScenario(
  "recipe rewards should copy learned recipes when changed",
  saveDataWithRecipeRewards.learnedRecipeIds !== recipeRewardSaveData.learnedRecipeIds,
);

const saveDataWithDuplicateRecipeRewards = applyRecipeRewardsToPlayerSaveData({
  saveData: saveDataWithRecipeRewards,
  recipeIds: ["recipe_food_chocolate", "recipe_food_toast"],
  recipeDefinitions: recipesModule.sampleRecipeDefinitions,
});
assertScenario(
  "duplicate recipe rewards should not add ids",
  saveDataWithDuplicateRecipeRewards.learnedRecipeIds.join(",") ===
    saveDataWithRecipeRewards.learnedRecipeIds.join(","),
);
assertScenario(
  "duplicate recipe rewards should keep save data unchanged",
  saveDataWithDuplicateRecipeRewards === saveDataWithRecipeRewards,
);

const unknownRecipeRewardInput = {
  saveData: recipeRewardSaveData,
  recipeIds: ["recipe_unknown"],
  recipeDefinitions: recipesModule.sampleRecipeDefinitions,
};
const unknownRecipeRewardInputBefore = JSON.stringify(unknownRecipeRewardInput);
let unknownRecipeRewardThrew = false;
try {
  applyRecipeRewardsToPlayerSaveData(unknownRecipeRewardInput);
} catch (error) {
  unknownRecipeRewardThrew = error instanceof RangeError;
}
assertScenario("recipe rewards should reject unknown RecipeId", unknownRecipeRewardThrew);
assertScenario(
  "unknown recipe reward should not mutate input",
  JSON.stringify(unknownRecipeRewardInput) === unknownRecipeRewardInputBefore,
);

const shokupanRecipeDefinition = recipesModule.sampleRecipeDefinitions.find(
  (recipe) => recipe.id === "recipe_food_shokupan",
);
const shokupanFoodDefinition = foodsModule.foodCatalog.find((food) => food.id === "food_shokupan");
const cookRecipeSaveData = {
  ...makeSaveData(),
  learnedRecipeIds: ["recipe_food_egg_sandwich", "recipe_food_shokupan"],
  fe: 999,
};
const cookRecipeSaveDataBefore = JSON.stringify(cookRecipeSaveData);
const cookedSaveData = cookRecipe({
  saveData: cookRecipeSaveData,
  recipeDefinition: shokupanRecipeDefinition,
  recipeDefinitions: recipesModule.sampleRecipeDefinitions,
  foodDefinitions: foodsModule.foodCatalog,
  newFoodInstanceId: "instance_cooked_shokupan",
  createdAt: "2026-01-06T02:00:00.000Z",
});
const cookedFoodInstance = cookedSaveData.ownedFoods.find(
  (food) => food.instanceId === "instance_cooked_shokupan",
);
assertScenario("cook recipe should require the recipe master entry", shokupanRecipeDefinition !== undefined);
assertScenario("cook recipe should create a new FoodInstance", cookedFoodInstance?.foodId === "food_shokupan");
assertScenario("cook recipe should create level 1 experience 0 child", cookedFoodInstance?.level === 1 && cookedFoodInstance?.experience === 0);
assertScenario(
  "cook recipe should use normal result FoodDefinition stats",
  JSON.stringify(cookedFoodInstance?.stats) === JSON.stringify(shokupanFoodDefinition?.baseStats),
);
assertScenario(
  "cook recipe should create child without modifiers inheritance or parents",
  cookedFoodInstance?.modifierIds.length === 0 &&
    cookedFoodInstance?.miracleCookingCount === 0 &&
    cookedFoodInstance?.parentInstanceIds.length === 0 &&
    JSON.stringify(cookedFoodInstance?.inheritedStatBonuses) === JSON.stringify({ hp: 0, attack: 0, defense: 0, sp: 0 }),
);
assertScenario(
  "cook recipe should spend FE exactly once",
  cookedSaveData.fe === cookRecipeSaveData.fe - shokupanRecipeDefinition.feCost,
);
assertScenario(
  "cook recipe should add one FoodInstance without removing existing foods",
  cookedSaveData.ownedFoods.length === cookRecipeSaveData.ownedFoods.length + 1 &&
    cookRecipeSaveData.ownedFoods.every((food) => cookedSaveData.ownedFoods.some((nextFood) => nextFood.instanceId === food.instanceId)),
);
assertScenario(
  "cook recipe should discover the cooked FoodId when first obtained",
  !cookRecipeSaveData.discoveredFoodIds.includes("food_shokupan") &&
    cookedSaveData.discoveredFoodIds.includes("food_shokupan") &&
    cookedSaveData.discoveredFoodIds.length === cookRecipeSaveData.discoveredFoodIds.length + 1,
);
assertScenario(
  "cook recipe should not change party recipe progress or story",
  cookedSaveData.partyInstanceIds === cookRecipeSaveData.partyInstanceIds &&
    cookedSaveData.learnedRecipeIds === cookRecipeSaveData.learnedRecipeIds &&
    cookedSaveData.recipeMapProgress === cookRecipeSaveData.recipeMapProgress &&
    cookedSaveData.storyProgress === cookRecipeSaveData.storyProgress,
);
assertScenario("cook recipe should not mutate save data", JSON.stringify(cookRecipeSaveData) === cookRecipeSaveDataBefore);

const secondCookedSaveData = cookRecipe({
  saveData: cookedSaveData,
  recipeDefinition: shokupanRecipeDefinition,
  recipeDefinitions: recipesModule.sampleRecipeDefinitions,
  foodDefinitions: foodsModule.foodCatalog,
  newFoodInstanceId: "instance_cooked_shokupan_2",
  createdAt: "2026-01-06T02:05:00.000Z",
});
assertScenario(
  "cook recipe should allow the same recipe to create multiple foods without consuming recipe",
  secondCookedSaveData.ownedFoods.filter((food) => food.foodId === "food_shokupan").length ===
    cookedSaveData.ownedFoods.filter((food) => food.foodId === "food_shokupan").length + 1 &&
    secondCookedSaveData.learnedRecipeIds === cookedSaveData.learnedRecipeIds,
);
assertScenario(
  "cook recipe should not duplicate discovered FoodIds",
  secondCookedSaveData.discoveredFoodIds.filter((foodId) => foodId === "food_shokupan").length === 1,
);
const commonOwnedFoodAddition = addOwnedFoodInstance({
  ownedFoods: cookRecipeSaveData.ownedFoods,
  discoveredFoodIds: cookRecipeSaveData.discoveredFoodIds,
  foodInstance: cookedFoodInstance,
});
const repeatedCommonOwnedFoodAddition = addOwnedFoodInstance({
  ownedFoods: commonOwnedFoodAddition.nextOwnedFoods,
  discoveredFoodIds: commonOwnedFoodAddition.nextDiscoveredFoodIds,
  foodInstance: {
    ...cookedFoodInstance,
    instanceId: "instance_cooked_shokupan_common_duplicate",
  },
});
assertScenario(
  "owned food addition helper should register discovery only when a FoodInstance joins",
  commonOwnedFoodAddition.isNewFoodDiscovery === true &&
    commonOwnedFoodAddition.nextOwnedFoods.length === cookRecipeSaveData.ownedFoods.length + 1 &&
    commonOwnedFoodAddition.nextDiscoveredFoodIds.includes(cookedFoodInstance.foodId),
);
assertScenario(
  "owned food addition helper should not duplicate discovered FoodIds",
  repeatedCommonOwnedFoodAddition.isNewFoodDiscovery === false &&
    repeatedCommonOwnedFoodAddition.nextDiscoveredFoodIds.filter((foodId) => foodId === cookedFoodInstance.foodId).length === 1,
);
assertScenario(
  "owned food addition helper should centralize ownedFoods and discoveredFoodIds updates",
  addOwnedFoodInstanceSource.includes("export const addOwnedFoodInstance") &&
    addOwnedFoodInstanceSource.includes("nextOwnedFoods") &&
    addOwnedFoodInstanceSource.includes("nextDiscoveredFoodIds") &&
    addOwnedFoodInstanceSource.includes("isNewFoodDiscovery") &&
    addOwnedFoodInstanceSource.includes("foodInstance.foodId"),
);
assertScenario(
  "cook recipe should use the shared owned food addition helper for discovery",
  cookRecipeSource.includes("addOwnedFoodInstanceToPlayerSaveData") &&
    !cookRecipeSource.includes("appendDiscoveredFoodId") &&
    !cookRecipeSource.includes("discoveredFoodIds: ["),
);

const expectCookRecipeRangeError = (label, inputFactory) => {
  const input = inputFactory();
  const before = JSON.stringify(input);
  let threw = false;

  try {
    cookRecipe(input);
  } catch (error) {
    threw = error instanceof RangeError;
  }

  assertScenario(`${label} should reject invalid cooking input`, threw);
  assertScenario(`${label} should not mutate cooking input`, JSON.stringify(input) === before);
};

expectCookRecipeRangeError("unknown recipe", () => ({
  saveData: cookRecipeSaveData,
  recipeDefinition: {
    ...shokupanRecipeDefinition,
    id: "recipe_unknown",
  },
  recipeDefinitions: recipesModule.sampleRecipeDefinitions,
  foodDefinitions: foodsModule.foodCatalog,
  newFoodInstanceId: "instance_cooked_unknown",
  createdAt: "2026-01-06T02:00:00.000Z",
}));
expectCookRecipeRangeError("unowned recipe", () => ({
  saveData: makeSaveData(),
  recipeDefinition: shokupanRecipeDefinition,
  recipeDefinitions: recipesModule.sampleRecipeDefinitions,
  foodDefinitions: foodsModule.foodCatalog,
  newFoodInstanceId: "instance_cooked_unowned",
  createdAt: "2026-01-06T02:00:00.000Z",
}));
expectCookRecipeRangeError("not enough FE", () => ({
  saveData: {
    ...cookRecipeSaveData,
    fe: shokupanRecipeDefinition.feCost - 1,
  },
  recipeDefinition: shokupanRecipeDefinition,
  recipeDefinitions: recipesModule.sampleRecipeDefinitions,
  foodDefinitions: foodsModule.foodCatalog,
  newFoodInstanceId: "instance_cooked_no_fe",
  createdAt: "2026-01-06T02:00:00.000Z",
}));
expectCookRecipeRangeError("full owned food box", () => ({
  saveData: {
    ...cookRecipeSaveData,
    ownedFoods: Array.from({ length: 80 }, (_, index) =>
      makeFoodInstance({
        instanceId: `instance_full_${index}`,
        foodId: "food_bread",
      }),
    ),
  },
  recipeDefinition: shokupanRecipeDefinition,
  recipeDefinitions: recipesModule.sampleRecipeDefinitions,
  foodDefinitions: foodsModule.foodCatalog,
  newFoodInstanceId: "instance_cooked_full",
  createdAt: "2026-01-06T02:00:00.000Z",
}));
expectCookRecipeRangeError("unknown result FoodId", () => ({
  saveData: cookRecipeSaveData,
  recipeDefinition: {
    ...shokupanRecipeDefinition,
    resultFoodId: "food_unknown",
  },
  recipeDefinitions: recipesModule.sampleRecipeDefinitions,
  foodDefinitions: foodsModule.foodCatalog,
  newFoodInstanceId: "instance_cooked_unknown_food",
  createdAt: "2026-01-06T02:00:00.000Z",
}));
expectCookRecipeRangeError("existing new FoodInstanceId", () => ({
  saveData: cookRecipeSaveData,
  recipeDefinition: shokupanRecipeDefinition,
  recipeDefinitions: recipesModule.sampleRecipeDefinitions,
  foodDefinitions: foodsModule.foodCatalog,
  newFoodInstanceId: "instance_hero",
  createdAt: "2026-01-06T02:00:00.000Z",
}));

const appliedNormalCookingResult = applyNormalCooking({
  playerSaveData: cookRecipeSaveData,
  recipeDefinitions: recipesModule.sampleRecipeDefinitions,
  foodDefinitions: foodsModule.foodCatalog,
  recipeId: "recipe_food_shokupan",
  newFoodInstanceId: "instance_applied_normal_shokupan",
  createdAt: "2026-01-06T03:00:00.000Z",
});
assertScenario("apply normal cooking should succeed for a learned recipe", appliedNormalCookingResult.ok === true);
assertScenario(
  "apply normal cooking should return the created FoodInstance",
  appliedNormalCookingResult.ok &&
    appliedNormalCookingResult.createdFoodInstance.instanceId === "instance_applied_normal_shokupan" &&
    appliedNormalCookingResult.createdFoodInstance.foodId === "food_shokupan",
);
assertScenario(
  "apply normal cooking should spend FE through cookRecipe",
  appliedNormalCookingResult.ok &&
    appliedNormalCookingResult.nextPlayerSaveData.fe === cookRecipeSaveData.fe - shokupanRecipeDefinition.feCost &&
    appliedNormalCookingResult.spentFe === shokupanRecipeDefinition.feCost,
);
assertScenario(
  "apply normal cooking should register discovery through the shared owned food helper",
  appliedNormalCookingResult.ok &&
    appliedNormalCookingResult.nextPlayerSaveData.discoveredFoodIds.includes("food_shokupan"),
);
const failedNormalCookingResult = applyNormalCooking({
  playerSaveData: {
    ...cookRecipeSaveData,
    fe: shokupanRecipeDefinition.feCost - 1,
  },
  recipeDefinitions: recipesModule.sampleRecipeDefinitions,
  foodDefinitions: foodsModule.foodCatalog,
  recipeId: "recipe_food_shokupan",
  newFoodInstanceId: "instance_failed_normal_shokupan",
  createdAt: "2026-01-06T03:05:00.000Z",
});
assertScenario(
  "apply normal cooking should report failure without partial save data",
  !failedNormalCookingResult.ok &&
    failedNormalCookingResult.reason === "not-enough-fe" &&
    failedNormalCookingResult.playerSaveData.ownedFoods.length === cookRecipeSaveData.ownedFoods.length,
);
assertScenario(
  "applyNormalCooking should delegate normal recipe creation to cookRecipe",
  applyNormalCookingSource.includes("cookRecipe({") &&
    !applyNormalCookingSource.includes("ownedFoods: [") &&
    !applyNormalCookingSource.includes("discoveredFoodIds: ["),
);

const miracleParentBread = makeFoodInstance({
  instanceId: "instance_miracle_bread",
  foodId: "food_bread",
  level: 5,
  experience: 500,
  knownMoveIds: ["move_common_bread_01", "move_common_bread_02"],
  progressionStatBonuses: { hp: 9, attack: 6, defense: 3, sp: 0 },
});
const miracleParentRice = makeFoodInstance({
  instanceId: "instance_miracle_rice",
  foodId: "food_white_rice",
  level: 5,
  experience: 500,
  knownMoveIds: ["move_common_bread_02", "move_common_rice_01"],
  progressionStatBonuses: { hp: 3, attack: 12, defense: 9, sp: 6 },
});
const miracleBenchFood = makeFoodInstance({
  instanceId: "instance_miracle_bench",
  foodId: "food_jelly",
  level: 5,
});
const miracleSaveData = {
  ...makeSaveData([heroFood, miracleParentBread, miracleParentRice, miracleBenchFood]),
  partyInstanceIds: ["instance_hero", "instance_miracle_bread", "instance_miracle_rice"],
};
const miracleSaveDataBefore = JSON.stringify(miracleSaveData);
const miracleInheritanceResult = createMiracleCookingInheritanceResult({
  parentA: miracleParentBread,
  parentB: miracleParentRice,
  childDefinition: shokupanFoodDefinition,
  moveDefinitions: movesModule.sampleMoveDefinitions,
});
const miracleCookedSaveData = cookMiracleFood({
  saveData: miracleSaveData,
  parentInstanceIds: ["instance_miracle_bread", "instance_miracle_rice"],
  resultFoodId: "food_shokupan",
  foodDefinitions: foodsModule.foodCatalog,
  newInstanceId: "instance_miracle_child",
  createdAt: "2026-01-06T03:00:00.000Z",
  inheritanceResult: miracleInheritanceResult,
});
const miracleChildFood = miracleCookedSaveData.ownedFoods.find(
  (food) => food.instanceId === "instance_miracle_child",
);
const getFoodDefinitionForSaveValidator = (foodId) => {
  const definition = foodsModule.foodCatalog.find((food) => food.id === foodId);
  if (!definition) throw new RangeError(`FoodDefinition not found in save validator: ${foodId}`);
  return definition;
};
const getExperienceTableForSaveValidator = (id) => {
  const table = experienceTables.find((candidate) => candidate.id === id);
  if (!table) throw new RangeError(`ExperienceTable not found in save validator: ${id}`);
  return table;
};
const getGrowthCurveForSaveValidator = (id) => {
  const curve = growthCurves.find((candidate) => candidate.id === id);
  if (!curve) throw new RangeError(`GrowthCurve not found in save validator: ${id}`);
  return curve;
};
const calculateExpectedMiracleInheritedStatBonuses = (parents) => {
  const parentStats = parents.map((parent) => {
    const definition = getFoodDefinitionForSaveValidator(parent.foodId);
    return growthLogicModule.getCurrentFoodStats(
      definition,
      parent,
      getExperienceTableForSaveValidator(definition.experienceTableId),
      getGrowthCurveForSaveValidator(definition.growthCurveId),
    );
  });
  return {
    hp: Math.floor(Math.floor(parentStats.reduce((sum, stats) => sum + stats.hp, 0) / parentStats.length) / 3),
    attack: Math.floor(Math.floor(parentStats.reduce((sum, stats) => sum + stats.attack, 0) / parentStats.length) / 3),
    defense: Math.floor(Math.floor(parentStats.reduce((sum, stats) => sum + stats.defense, 0) / parentStats.length) / 3),
    sp: Math.floor(Math.floor(parentStats.reduce((sum, stats) => sum + stats.sp, 0) / parentStats.length) / 3),
  };
};
const expectedMiracleInheritedStatBonuses = calculateExpectedMiracleInheritedStatBonuses([
  miracleParentBread,
  miracleParentRice,
]);
assertScenario(
  "miracle cooking should remove exactly the selected parents",
  !miracleCookedSaveData.ownedFoods.some((food) => food.instanceId === "instance_miracle_bread") &&
    !miracleCookedSaveData.ownedFoods.some((food) => food.instanceId === "instance_miracle_rice") &&
    miracleCookedSaveData.ownedFoods.some((food) => food.instanceId === "instance_hero") &&
    miracleCookedSaveData.ownedFoods.some((food) => food.instanceId === "instance_miracle_bench"),
);
assertScenario(
  "miracle cooking should add one level 1 child",
  miracleCookedSaveData.ownedFoods.length === miracleSaveData.ownedFoods.length - 1 &&
    miracleChildFood?.foodId === "food_shokupan" &&
    miracleChildFood?.level === 1 &&
    miracleChildFood?.experience === 0,
);
assertScenario(
  "miracle cooking child should use base stats inherited stat bonuses and no modifiers or FE",
  JSON.stringify(miracleChildFood?.stats) === JSON.stringify(shokupanFoodDefinition?.baseStats) &&
    JSON.stringify(miracleChildFood?.progressionStatBonuses) === JSON.stringify(zeroStats()) &&
    JSON.stringify(miracleChildFood?.inheritedStatBonuses) === JSON.stringify(expectedMiracleInheritedStatBonuses) &&
    miracleChildFood?.modifierIds.length === 0 &&
    miracleChildFood?.miracleCookingCount === miracleInheritanceResult.miracleCookingCount &&
    miracleCookedSaveData.fe === miracleSaveData.fe,
);
assertScenario(
  "miracle cooking child should inherit moves and record selected parents without changing recipes",
  miracleChildFood?.parentInstanceIds.join(",") === "instance_miracle_bread,instance_miracle_rice" &&
    miracleChildFood?.knownMoveIds.join(",") === miracleInheritanceResult.inheritedMoveIds.join(",") &&
    miracleCookedSaveData.learnedRecipeIds === miracleSaveData.learnedRecipeIds,
);
assertScenario(
  "miracle cooking should remove parents from party only",
  miracleCookedSaveData.partyInstanceIds.join(",") === "instance_hero",
);
assertScenario("miracle cooking should not mutate save data", JSON.stringify(miracleSaveData) === miracleSaveDataBefore);

const expectCookMiracleRangeError = (label, inputFactory) => {
  const input = inputFactory();
  const before = JSON.stringify(input);
  let threw = false;

  try {
    cookMiracleFood(input);
  } catch (error) {
    threw = error instanceof RangeError;
  }

  assertScenario(`${label} should reject invalid miracle cooking input`, threw);
  assertScenario(`${label} should not mutate miracle cooking input`, JSON.stringify(input) === before);
};

expectCookMiracleRangeError("same miracle parent", () => ({
  saveData: miracleSaveData,
  parentInstanceIds: ["instance_miracle_bread", "instance_miracle_bread"],
  resultFoodId: "food_shokupan",
  foodDefinitions: foodsModule.foodCatalog,
  newInstanceId: "instance_miracle_same_parent",
  createdAt: "2026-01-06T03:00:00.000Z",
  inheritanceResult: miracleInheritanceResult,
}));
expectCookMiracleRangeError("missing miracle parent", () => ({
  saveData: miracleSaveData,
  parentInstanceIds: ["instance_miracle_bread", "instance_missing"],
  resultFoodId: "food_shokupan",
  foodDefinitions: foodsModule.foodCatalog,
  newInstanceId: "instance_miracle_missing_parent",
  createdAt: "2026-01-06T03:00:00.000Z",
  inheritanceResult: miracleInheritanceResult,
}));
expectCookMiracleRangeError("low level miracle parent", () => ({
  saveData: {
    ...miracleSaveData,
    ownedFoods: [
      heroFood,
      { ...miracleParentBread, level: 4 },
      miracleParentRice,
      miracleBenchFood,
    ],
  },
  parentInstanceIds: ["instance_miracle_bread", "instance_miracle_rice"],
  resultFoodId: "food_shokupan",
  foodDefinitions: foodsModule.foodCatalog,
  newInstanceId: "instance_miracle_low_level",
  createdAt: "2026-01-06T03:00:00.000Z",
  inheritanceResult: miracleInheritanceResult,
}));
expectCookMiracleRangeError("unknown miracle result FoodId", () => ({
  saveData: miracleSaveData,
  parentInstanceIds: ["instance_miracle_bread", "instance_miracle_rice"],
  resultFoodId: "food_unknown",
  foodDefinitions: foodsModule.foodCatalog,
  newInstanceId: "instance_miracle_unknown_result",
  createdAt: "2026-01-06T03:00:00.000Z",
  inheritanceResult: miracleInheritanceResult,
}));
expectCookMiracleRangeError("duplicate miracle child FoodInstanceId", () => ({
  saveData: miracleSaveData,
  parentInstanceIds: ["instance_miracle_bread", "instance_miracle_rice"],
  resultFoodId: "food_shokupan",
  foodDefinitions: foodsModule.foodCatalog,
  newInstanceId: "instance_hero",
  createdAt: "2026-01-06T03:00:00.000Z",
  inheritanceResult: miracleInheritanceResult,
}));

const miracleHeroEggParent = {
  ...makeFoodInstance({
    instanceId: "instance_miracle_hero",
    foodId: "food_egg",
    level: 5,
    knownMoveIds: ["move_common_egg_01"],
  }),
  isHero: true,
  heroName: "Tamago",
  heroBonus: {
    multiplier: { hp: 1.1 },
    flatBonus: { attack: 1 },
  },
};
const miracleGoldenEggSaveData = {
  ...makeSaveData([
    miracleHeroEggParent,
    makeFoodInstance({
      instanceId: "instance_miracle_egg_royale",
      foodId: "food_egg_royale",
      level: 5,
      knownMoveIds: ["move_common_egg_01"],
    }),
    makeFoodInstance({
      instanceId: "instance_miracle_golden_lower",
      foodId: "food_beef_wellington",
      level: 5,
      knownMoveIds: ["move_common_bread_01"],
    }),
    miracleBenchFood,
  ]),
  heroInstanceId: "instance_miracle_hero",
  fe: 3000,
  partyInstanceIds: ["instance_miracle_hero", "instance_miracle_egg_royale", "instance_miracle_bench"],
  discoveredFoodIds: ["food_egg", "food_egg_royale", "food_beef_wellington"],
};
const miracleGoldenEggSaveDataBefore = JSON.stringify(miracleGoldenEggSaveData);
const miracleGoldenEggExecutionResult = executeMiracleCooking({
  saveData: miracleGoldenEggSaveData,
  parentFoodInstanceIds: [
    "instance_miracle_hero",
    "instance_miracle_egg_royale",
    "instance_miracle_golden_lower",
  ],
  candidate: {
    kind: "golden-egg",
    resultFoodId: "food_golden_egg",
    foodId: "food_golden_egg",
    recipeId: "golden_golden_egg",
  },
  foodDefinitions: foodsModule.foodCatalog,
  experienceTables,
  growthCurves,
  normalCookingRules: recipesModule.sampleNormalCookingRules,
  specialCookingRules: recipesModule.sampleSpecialCookingRules,
  goldenCookingRules: recipesModule.sampleGoldenCookingRules,
  moveDefinitions: movesModule.sampleMoveDefinitions,
  modifierDefinitions,
  modifierGrantRolls: noModifierGrantRolls,
  newInstanceId: "instance_miracle_golden_egg_child",
  createdAt: "2026-01-06T04:00:00.000Z",
});
const miracleGoldenEggChild = miracleGoldenEggExecutionResult.childFoodInstance;
assertScenario(
  "miracle cooking execution should structure result and preserve hero identity for golden egg",
  miracleGoldenEggExecutionResult.kind === "golden-egg" &&
    miracleGoldenEggExecutionResult.resultFoodId === "food_golden_egg" &&
    miracleGoldenEggExecutionResult.consumedParentFoodInstanceIds.join(",") ===
      "instance_miracle_hero,instance_miracle_egg_royale,instance_miracle_golden_lower" &&
    miracleGoldenEggChild.foodId === "food_golden_egg" &&
    miracleGoldenEggChild.isHero === true &&
    miracleGoldenEggChild.heroName === "Tamago" &&
    miracleGoldenEggExecutionResult.nextPlayerSaveData.heroInstanceId === "instance_miracle_golden_egg_child",
);
assertScenario(
  "miracle cooking execution should consume parents add child update party discovery and keep FE",
  !miracleGoldenEggExecutionResult.nextPlayerSaveData.ownedFoods.some((food) => food.instanceId === "instance_miracle_hero") &&
    !miracleGoldenEggExecutionResult.nextPlayerSaveData.ownedFoods.some((food) => food.instanceId === "instance_miracle_egg_royale") &&
    !miracleGoldenEggExecutionResult.nextPlayerSaveData.ownedFoods.some((food) => food.instanceId === "instance_miracle_golden_lower") &&
    miracleGoldenEggExecutionResult.nextPlayerSaveData.ownedFoods.some((food) => food.instanceId === "instance_miracle_golden_egg_child") &&
    miracleGoldenEggExecutionResult.nextPlayerSaveData.partyInstanceIds.join(",") ===
      "instance_miracle_golden_egg_child,instance_miracle_bench" &&
    miracleGoldenEggExecutionResult.nextPlayerSaveData.fe === miracleGoldenEggSaveData.fe &&
    miracleGoldenEggExecutionResult.isNewFoodDiscovery === true &&
    miracleGoldenEggExecutionResult.nextPlayerSaveData.discoveredFoodIds.includes("food_golden_egg"),
);
assertScenario(
  "miracle cooking should register discovery through the shared owned food addition helper",
  applyMiracleCookingResultSource.includes("addOwnedFoodInstance") &&
    executeMiracleCookingSource.includes("addMiracleCookingChild") &&
    !applyMiracleCookingResultSource.includes("applyMiracleCookingDiscovery") &&
    !executeMiracleCookingSource.includes("applyMiracleCookingDiscovery"),
);
assertScenario(
  "miracle cooking execution should not mutate source save data",
  JSON.stringify(miracleGoldenEggSaveData) === miracleGoldenEggSaveDataBefore,
);

let normalHeroConsumptionThrows = false;
try {
  validateMiracleCookingExecution({
    saveData: {
      ...miracleGoldenEggSaveData,
      ownedFoods: [
        miracleHeroEggParent,
        makeFoodInstance({
          instanceId: "instance_miracle_bread_for_hero_reject",
          foodId: "food_bread",
          level: 5,
        }),
      ],
    },
    parentFoodInstanceIds: ["instance_miracle_hero", "instance_miracle_bread_for_hero_reject"],
    candidate: {
      kind: "normal",
      resultFoodId: "food_fried_egg",
      foodId: "food_fried_egg",
      recipeId: "normal_basic_lower_to_middle",
    },
    foodDefinitions: foodsModule.foodCatalog,
    experienceTables,
    growthCurves,
    normalCookingRules: recipesModule.sampleNormalCookingRules,
    specialCookingRules: recipesModule.sampleSpecialCookingRules,
    goldenCookingRules: recipesModule.sampleGoldenCookingRules,
  });
} catch (error) {
  normalHeroConsumptionThrows = error instanceof RangeError;
}
assertScenario("normal miracle cooking should reject hero consumption", normalHeroConsumptionThrows);

const formationSaveData = makeSaveData();
const formationSaveDataBefore = JSON.stringify(formationSaveData);
const appliedFormationSaveData = applyPartyFormationToPlayerSaveData({
  saveData: formationSaveData,
  partyInstanceIds: ["instance_participant", "instance_hero", "instance_untouched"],
});
assertScenario(
  "party formation should preserve selection order",
  appliedFormationSaveData.partyInstanceIds.join(",") === "instance_participant,instance_hero,instance_untouched",
);
assertScenario("party formation should update only party ids", appliedFormationSaveData.ownedFoods === formationSaveData.ownedFoods && appliedFormationSaveData.fe === formationSaveData.fe && appliedFormationSaveData.recipeMapProgress === formationSaveData.recipeMapProgress);
assertScenario("party formation should not mutate save data", JSON.stringify(formationSaveData) === formationSaveDataBefore);
assertScenario("party formation should copy party ids", appliedFormationSaveData.partyInstanceIds !== formationSaveData.partyInstanceIds);

const expectPartyFormationRangeError = (label, inputFactory) => {
  const input = inputFactory();
  const before = JSON.stringify(input);
  let threw = false;

  try {
    applyPartyFormationToPlayerSaveData(input);
  } catch (error) {
    threw = error instanceof RangeError;
  }

  assertScenario(`${label} should reject invalid party formation`, threw);
  assertScenario(`${label} should not mutate party formation input`, JSON.stringify(input) === before);
};

expectPartyFormationRangeError("empty party", () => ({
  saveData: formationSaveData,
  partyInstanceIds: [],
}));
expectPartyFormationRangeError("four member party", () => ({
  saveData: formationSaveData,
  partyInstanceIds: ["instance_hero", "instance_participant", "instance_home", "instance_untouched"],
}));
expectPartyFormationRangeError("duplicate party id", () => ({
  saveData: formationSaveData,
  partyInstanceIds: ["instance_hero", "instance_hero"],
}));
expectPartyFormationRangeError("unknown party id", () => ({
  saveData: formationSaveData,
  partyInstanceIds: ["missing_instance"],
}));

expectDeserializeError("empty serialized save", "", TypeError);
expectDeserializeError("blank serialized save", "   ", TypeError);
expectDeserializeError("invalid JSON serialized save", "{", SyntaxError);
expectDeserializeError("null serialized save", "null", TypeError);
expectDeserializeError("array serialized save", "[]", TypeError);
expectDeserializeError("string serialized save", JSON.stringify("save"), TypeError);
expectDeserializeError("number serialized save", "123", TypeError);
expectDeserializeError("missing required field", serializedWithoutField("heroInstanceId"), TypeError);
expectDeserializeError("field type mismatch", serializedFromPatch({ saveVersion: "1" }), TypeError);
expectDeserializeError("unsupported save version", serializedFromPatch({ saveVersion: 999 }), RangeError);
expectDeserializeError("invalid createdAt", serializedFromPatch({ createdAt: "not-a-date" }), RangeError);
expectDeserializeError("invalid updatedAt", serializedFromPatch({ updatedAt: "not-a-date" }), RangeError);
expectDeserializeError("updatedAt earlier than createdAt", serializedFromPatch({ updatedAt: "2025-12-31T23:59:59.999Z" }), RangeError);
expectDeserializeError("ownedFoods not array", serializedFromPatch({ ownedFoods: {} }), TypeError);
expectDeserializeError("partyInstanceIds not array", serializedFromPatch({ partyInstanceIds: {} }), TypeError);

const createMemoryStorage = (initialEntries = []) => {
  const values = new Map(initialEntries);
  const calls = [];

  return {
    values,
    calls,
    adapter: {
      getItem(key) {
        calls.push(["getItem", key]);
        return values.has(key) ? values.get(key) : null;
      },
      setItem(key, value) {
        calls.push(["setItem", key, value]);
        values.set(key, value);
      },
      removeItem(key) {
        calls.push(["removeItem", key]);
        values.delete(key);
      },
    },
  };
};

const storageSaveData = makeSaveData();
const storageSnapshot = JSON.stringify(storageSaveData);
const memoryStorage = createMemoryStorage([["other-key", "keep-me"]]);
const savedSaveData = savePlayerSaveData({
  saveData: storageSaveData,
  updatedAt: "2026-01-04T00:00:00.000Z",
  storage: memoryStorage.adapter,
});
const storedSerializedSave = memoryStorage.values.get(PLAYER_SAVE_STORAGE_KEY);
const storedDeserializedSave = deserializePlayerSaveData(storedSerializedSave);

assertScenario("save storage should write JSON to player save key", typeof storedSerializedSave === "string");
assertScenario("save storage should update updatedAt before writing", savedSaveData.updatedAt === "2026-01-04T00:00:00.000Z");
assertScenario(
  "save storage should store value matching returned finalized save",
  JSON.stringify(storedDeserializedSave) === JSON.stringify(savedSaveData),
);
assertScenario("save storage should not mutate input save data", JSON.stringify(storageSaveData) === storageSnapshot);
assertScenario("save storage should not change unrelated keys", memoryStorage.values.get("other-key") === "keep-me");
assertScenario("save storage should preserve finalized nested references", savedSaveData.ownedFoods === storageSaveData.ownedFoods && savedSaveData.storyProgress === storageSaveData.storyProgress);

const loadedSaveData = loadPlayerSaveData({
  storage: memoryStorage.adapter,
});
assertScenario("load storage should load stored save data", JSON.stringify(loadedSaveData) === JSON.stringify(savedSaveData));
assertScenario("load storage should not rewrite stored save data", memoryStorage.values.get(PLAYER_SAVE_STORAGE_KEY) === storedSerializedSave);

const recipeMapProgressStorage = createMemoryStorage();
const savedRecipeMapProgressSaveData = savePlayerSaveData({
  saveData: saveDataWithProgress,
  updatedAt: "2026-01-05T00:00:00.000Z",
  storage: recipeMapProgressStorage.adapter,
});
const reloadedRecipeMapProgressSaveData = loadPlayerSaveData({
  storage: recipeMapProgressStorage.adapter,
});
assertScenario(
  "save storage should restore saved recipe map progress",
  reloadedRecipeMapProgressSaveData?.recipeMapProgress.clearedStageIds.join(",") ===
    savedRecipeMapProgressSaveData.recipeMapProgress.clearedStageIds.join(",") &&
    reloadedRecipeMapProgressSaveData?.recipeMapProgress.unlockedLocationIds.join(",") ===
      savedRecipeMapProgressSaveData.recipeMapProgress.unlockedLocationIds.join(","),
);

const recipeRewardsStorage = createMemoryStorage();
const savedRecipeRewardsSaveData = savePlayerSaveData({
  saveData: saveDataWithRecipeRewards,
  updatedAt: "2026-01-05T01:00:00.000Z",
  storage: recipeRewardsStorage.adapter,
});
const reloadedRecipeRewardsSaveData = loadPlayerSaveData({
  storage: recipeRewardsStorage.adapter,
});
assertScenario(
  "save storage should restore saved learned recipes",
  reloadedRecipeRewardsSaveData?.learnedRecipeIds.join(",") ===
    savedRecipeRewardsSaveData.learnedRecipeIds.join(","),
);

const cookedStorage = createMemoryStorage();
const savedCookedSaveData = savePlayerSaveData({
  saveData: cookedSaveData,
  updatedAt: "2026-01-06T02:30:00.000Z",
  storage: cookedStorage.adapter,
});
const reloadedCookedSaveData = loadPlayerSaveData({
  storage: cookedStorage.adapter,
});
assertScenario(
  "save storage should restore cooked FoodInstance",
  reloadedCookedSaveData?.ownedFoods.some((food) => food.instanceId === "instance_cooked_shokupan" && food.foodId === "food_shokupan") &&
    reloadedCookedSaveData?.ownedFoods.some((food) => food.instanceId === "instance_participant") &&
    reloadedCookedSaveData.fe === savedCookedSaveData.fe,
);
assertScenario(
  "save storage should restore unchanged cooked party",
  reloadedCookedSaveData?.partyInstanceIds.join(",") === savedCookedSaveData.partyInstanceIds.join(","),
);

const miracleCookedStorage = createMemoryStorage();
const savedMiracleCookedSaveData = savePlayerSaveData({
  saveData: miracleCookedSaveData,
  updatedAt: "2026-01-06T03:30:00.000Z",
  storage: miracleCookedStorage.adapter,
});
const reloadedMiracleCookedSaveData = loadPlayerSaveData({
  storage: miracleCookedStorage.adapter,
});
assertScenario(
  "save storage should restore miracle cooked FoodInstance and removed parents",
  reloadedMiracleCookedSaveData?.ownedFoods.some(
    (food) =>
      food.instanceId === "instance_miracle_child" &&
      food.foodId === "food_shokupan" &&
      food.knownMoveIds.join(",") === miracleInheritanceResult.inheritedMoveIds.join(",") &&
      JSON.stringify(food.progressionStatBonuses) === JSON.stringify(zeroStats()) &&
      JSON.stringify(food.inheritedStatBonuses) === JSON.stringify(expectedMiracleInheritedStatBonuses) &&
      food.miracleCookingCount === miracleInheritanceResult.miracleCookingCount,
  ) &&
    !reloadedMiracleCookedSaveData?.ownedFoods.some((food) => food.instanceId === "instance_miracle_bread") &&
    !reloadedMiracleCookedSaveData?.ownedFoods.some((food) => food.instanceId === "instance_miracle_rice") &&
    reloadedMiracleCookedSaveData.fe === savedMiracleCookedSaveData.fe,
);
assertScenario(
  "save storage should restore miracle cooked party without parents",
  reloadedMiracleCookedSaveData?.partyInstanceIds.join(",") === savedMiracleCookedSaveData.partyInstanceIds.join(","),
);

const partyFormationStorage = createMemoryStorage();
const savedPartyFormationSaveData = savePlayerSaveData({
  saveData: appliedFormationSaveData,
  updatedAt: "2026-01-06T00:00:00.000Z",
  storage: partyFormationStorage.adapter,
});
const reloadedPartyFormationSaveData = loadPlayerSaveData({
  storage: partyFormationStorage.adapter,
});
assertScenario(
  "save storage should restore saved party formation",
  reloadedPartyFormationSaveData?.partyInstanceIds.join(",") ===
    savedPartyFormationSaveData.partyInstanceIds.join(","),
);

const emptyStorage = createMemoryStorage();
assertScenario("load storage should return null when save is missing", loadPlayerSaveData({ storage: emptyStorage.adapter }) === null);

const invalidJsonStorage = createMemoryStorage([[PLAYER_SAVE_STORAGE_KEY, "{"]]);
let invalidJsonLoadThrows = false;
try {
  loadPlayerSaveData({ storage: invalidJsonStorage.adapter });
} catch (error) {
  invalidJsonLoadThrows = error instanceof SyntaxError;
}
assertScenario("load storage should propagate invalid JSON errors", invalidJsonLoadThrows);

const invalidStructureStorage = createMemoryStorage([[PLAYER_SAVE_STORAGE_KEY, JSON.stringify({ saveVersion: 1 })]]);
let invalidStructureLoadThrows = false;
try {
  loadPlayerSaveData({ storage: invalidStructureStorage.adapter });
} catch (error) {
  invalidStructureLoadThrows = error instanceof TypeError;
}
assertScenario("load storage should propagate invalid structure errors", invalidStructureLoadThrows);

const unsupportedVersionStorage = createMemoryStorage([
  [PLAYER_SAVE_STORAGE_KEY, serializedFromPatch({ saveVersion: 999 })],
]);
let unsupportedVersionLoadThrows = false;
try {
  loadPlayerSaveData({ storage: unsupportedVersionStorage.adapter });
} catch (error) {
  unsupportedVersionLoadThrows = error instanceof RangeError;
}
assertScenario("load storage should propagate unsupported version errors", unsupportedVersionLoadThrows);

const removeStorage = createMemoryStorage([
  [PLAYER_SAVE_STORAGE_KEY, storedSerializedSave],
  ["other-key", "keep-me"],
]);
removePlayerSaveData({ storage: removeStorage.adapter });
assertScenario("remove storage should delete player save key", !removeStorage.values.has(PLAYER_SAVE_STORAGE_KEY));
assertScenario("remove storage should keep unrelated keys", removeStorage.values.get("other-key") === "keep-me");
removePlayerSaveData({ storage: removeStorage.adapter });
assertScenario("remove storage should safely complete when key is missing", removeStorage.values.get("other-key") === "keep-me");

const invalidTimeStorage = createMemoryStorage();
let invalidTimeSaveThrows = false;
try {
  savePlayerSaveData({
    saveData: makeSaveData(),
    updatedAt: "invalid-time",
    storage: invalidTimeStorage.adapter,
  });
} catch (error) {
  invalidTimeSaveThrows = error instanceof RangeError;
}
assertScenario("save storage should reject invalid updatedAt", invalidTimeSaveThrows);
assertScenario("invalid save time should not write storage", !invalidTimeStorage.values.has(PLAYER_SAVE_STORAGE_KEY));

const failingSetStorage = {
  getItem() {
    return null;
  },
  setItem() {
    throw new Error("set failed");
  },
  removeItem() {},
};
let setFailurePropagates = false;
try {
  savePlayerSaveData({
    saveData: makeSaveData(),
    updatedAt: "2026-01-04T00:00:00.000Z",
    storage: failingSetStorage,
  });
} catch (error) {
  setFailurePropagates = error instanceof Error && error.message === "set failed";
}
assertScenario("save storage should propagate setItem errors", setFailurePropagates);

const failingGetStorage = {
  getItem() {
    throw new Error("get failed");
  },
  setItem() {},
  removeItem() {},
};
let getFailurePropagates = false;
try {
  loadPlayerSaveData({
    storage: failingGetStorage,
  });
} catch (error) {
  getFailurePropagates = error instanceof Error && error.message === "get failed";
}
assertScenario("load storage should propagate getItem errors", getFailurePropagates);

let localStorageModuleLoadIsSafe = false;
let localStorageGetFailsClearly = false;
try {
  localStorageModuleLoadIsSafe = !!localStorageAdapter;
  localStorageAdapter.getItem(PLAYER_SAVE_STORAGE_KEY);
} catch (error) {
  localStorageGetFailsClearly =
    error instanceof Error && error.message === "localStorage is not available in this environment.";
}
assertScenario("localStorage adapter module load should be safe without browser globals", localStorageModuleLoadIsSafe);
assertScenario("localStorage adapter should fail clearly outside browser environment", localStorageGetFailsClearly);

const initialInput = {
  saveId: "save_initial",
    heroName: "Tamago",
  createdAt: "2026-01-05T00:00:00.000Z",
  heroInstanceId: "instance_initial_hero",
};
const initialInputSnapshot = JSON.stringify(initialInput);
const initialSaveData = createInitialPlayerSaveData(initialInput);
const initialHeroFood = initialSaveData.ownedFoods[0];
const initialHeroDefinition = foodsModule.foodCatalog.find((food) => food.id === INITIAL_HERO_FOOD_ID);
const initialSerializedRoundTrip = deserializePlayerSaveData(serializePlayerSaveData(initialSaveData));
const repeatedInitialSaveData = createInitialPlayerSaveData(initialInput);

assertScenario("initial save should use supported saveVersion", initialSaveData.saveVersion === saveSerializationModule.SUPPORTED_PLAYER_SAVE_VERSION);
assertScenario("initial save createdAt should equal updatedAt", initialSaveData.createdAt === initialSaveData.updatedAt);
assertScenario("initial save should contain exactly one owned food", initialSaveData.ownedFoods.length === 1);
assertScenario("initial save heroInstanceId should reference hero food", initialSaveData.heroInstanceId === initialHeroFood?.instanceId);
assertScenario(
  "initial save party should contain only hero instance id",
  initialSaveData.partyInstanceIds.length === 1 && initialSaveData.partyInstanceIds[0] === initialSaveData.heroInstanceId,
);
assertScenario("initial hero food should be marked as hero", initialHeroFood?.isHero === true);
assertScenario("initial hero name should be preserved", initialHeroFood?.heroName === initialInput.heroName);
assertScenario("initial hero foodId should be initial egg", initialHeroFood?.foodId === INITIAL_HERO_FOOD_ID);
assertScenario("initial hero level should match initial level", initialHeroFood?.level === INITIAL_HERO_LEVEL);
assertScenario("initial hero experience should match initial experience", initialHeroFood?.experience === INITIAL_HERO_EXPERIENCE);
assertScenario(
  "initial hero stats should come from food master baseStats",
  JSON.stringify(initialHeroFood?.stats) === JSON.stringify(initialHeroDefinition?.baseStats),
);
assertScenario(
  "initial hero known moves should come from Lv1 move rewards",
  initialHeroFood?.knownMoveIds.join(",") ===
    initialHeroDefinition?.levelRewards
      .filter((reward) => reward.level === 1 && reward.kind === "move")
      .map((reward) => reward.moveId)
      .join(","),
);
assertScenario(
  "initial hero permanent bonuses should be zero",
  JSON.stringify(initialHeroFood?.progressionStatBonuses) === JSON.stringify(zeroStats()) &&
    JSON.stringify(initialHeroFood?.inheritedStatBonuses) === JSON.stringify(zeroStats()),
);
assertScenario("initial hero should have no modifiers", initialHeroFood?.modifierIds.length === 0);
assertScenario("initial save should use initial FE", initialSaveData.fe === INITIAL_FE);
assertScenario("initial save discovered foods should include hero food", initialSaveData.discoveredFoodIds.join(",") === INITIAL_HERO_FOOD_ID);
assertScenario(
  "initial save should register the initial hero through the shared owned food addition helper",
  createInitialPlayerSaveDataSource.includes("addOwnedFoodInstanceToPlayerSaveData") &&
    createInitialPlayerSaveDataSource.includes("ownedFoods: []") &&
    createInitialPlayerSaveDataSource.includes("discoveredFoodIds: []") &&
    !createInitialPlayerSaveDataSource.includes("discoveredFoodIds: [initialHeroFoodDefinition.id]"),
);
assertScenario("initial save learned recipes should be empty", initialSaveData.learnedRecipeIds.length === 0);
assertScenario("initial save defeated bosses should be empty", initialSaveData.defeatedBossIds.length === 0);
assertScenario("initial save story progress should be initialized", initialSaveData.storyProgress.currentChapter === "opening" && initialSaveData.storyProgress.unlockedAreas.length === 0);
assertScenario(
  "initial save references should be internally consistent",
  new Set(initialSaveData.ownedFoods.map((food) => food.instanceId)).size === initialSaveData.ownedFoods.length &&
    initialSaveData.partyInstanceIds.every((instanceId) =>
      initialSaveData.ownedFoods.some((food) => food.instanceId === instanceId),
    ) &&
    initialSaveData.ownedFoods.some((food) => food.instanceId === initialSaveData.heroInstanceId) &&
    initialSaveData.ownedFoods.filter((food) => food.isHero === true).length === 1,
);
assertScenario(
  "initial save should round trip through serialization",
  JSON.stringify(initialSerializedRoundTrip) === JSON.stringify(initialSaveData),
);
assertScenario("initial save input should not be mutated", JSON.stringify(initialInput) === initialInputSnapshot);
assertScenario(
  "initial save generation should be deterministic for the same input",
  JSON.stringify(repeatedInitialSaveData) === JSON.stringify(initialSaveData),
);

const expectInitialSaveRangeError = (label, patch) => {
  const input = {
    ...initialInput,
    ...patch,
  };
  const before = JSON.stringify(input);
  let threw = false;

  try {
    createInitialPlayerSaveData(input);
  } catch (error) {
    threw = error instanceof RangeError;
  }

  assertScenario(`${label} should throw RangeError`, threw);
  assertScenario(`${label} should not mutate input`, JSON.stringify(input) === before);
};

expectInitialSaveRangeError("empty heroName", { heroName: "" });
expectInitialSaveRangeError("blank heroName", { heroName: "   " });
expectInitialSaveRangeError("invalid createdAt", { createdAt: "not-a-date" });
expectInitialSaveRangeError("empty heroInstanceId", { heroInstanceId: "" });

const loadOrCreateInitialInput = {
  saveId: "save_load_or_create",
  heroName: "New Hero",
  createdAt: "2026-01-06T00:00:00.000Z",
  heroInstanceId: "instance_new_hero",
};
const loadOrCreateInitialInputSnapshot = JSON.stringify(loadOrCreateInitialInput);

const existingSaveData = makeSaveData();
const existingSerializedSaveData = serializePlayerSaveData(existingSaveData);
const loadOrCreateLoadedStorage = createMemoryStorage([
  [PLAYER_SAVE_STORAGE_KEY, existingSerializedSaveData],
  ["other-key", "keep-me"],
]);
let loadedInitialFactoryCalls = 0;
const loadedStartupResult = loadOrCreatePlayerSaveData({
  storage: loadOrCreateLoadedStorage.adapter,
  createInitialSaveInput: () => {
    loadedInitialFactoryCalls += 1;
    throw new Error("initial input factory should not be called on loaded path");
  },
});

assertScenario("load-or-create should return loaded source when save exists", loadedStartupResult.source === "loaded");
assertScenario("load-or-create should not call initial factory when save exists", loadedInitialFactoryCalls === 0);
assertScenario(
  "load-or-create should return existing save data when save exists",
  JSON.stringify(loadedStartupResult.saveData) === JSON.stringify(existingSaveData),
);
assertScenario(
  "load-or-create should not write storage when save exists",
  loadOrCreateLoadedStorage.calls.filter(([operation]) => operation === "setItem").length === 0,
);
assertScenario(
  "load-or-create should not change existing serialized save",
  loadOrCreateLoadedStorage.values.get(PLAYER_SAVE_STORAGE_KEY) === existingSerializedSaveData,
);
assertScenario(
  "load-or-create should not mix initial hero input into loaded save",
  loadedStartupResult.saveData.heroInstanceId !== loadOrCreateInitialInput.heroInstanceId &&
    loadedStartupResult.saveData.ownedFoods[0]?.heroName !== loadOrCreateInitialInput.heroName,
);
assertScenario("load-or-create loaded path should keep unrelated keys", loadOrCreateLoadedStorage.values.get("other-key") === "keep-me");
assertScenario(
  "load-or-create should not mutate initial input on loaded path",
  JSON.stringify(loadOrCreateInitialInput) === loadOrCreateInitialInputSnapshot,
);

const loadOrCreateEmptyStorage = createMemoryStorage([["other-key", "keep-me"]]);
let createdInitialFactoryCalls = 0;
const createdStartupResult = loadOrCreatePlayerSaveData({
  storage: loadOrCreateEmptyStorage.adapter,
  createInitialSaveInput: () => {
    createdInitialFactoryCalls += 1;
    return loadOrCreateInitialInput;
  },
});
const createdStoredSerializedSave = loadOrCreateEmptyStorage.values.get(PLAYER_SAVE_STORAGE_KEY);
const createdStoredSaveData = deserializePlayerSaveData(createdStoredSerializedSave);

assertScenario("load-or-create should return created source when save is missing", createdStartupResult.source === "created");
assertScenario("load-or-create should call initial factory once when save is missing", createdInitialFactoryCalls === 1);
assertScenario("load-or-create should create initial save when save is missing", createdStartupResult.saveData.id === loadOrCreateInitialInput.saveId);
assertScenario("load-or-create created save should preserve heroName", createdStartupResult.saveData.ownedFoods[0]?.heroName === loadOrCreateInitialInput.heroName);
assertScenario("load-or-create created save should keep createdAt equal updatedAt", createdStartupResult.saveData.createdAt === createdStartupResult.saveData.updatedAt);
assertScenario(
  "load-or-create should save created data to storage",
  typeof createdStoredSerializedSave === "string" &&
    JSON.stringify(createdStoredSaveData) === JSON.stringify(createdStartupResult.saveData),
);
assertScenario("load-or-create created path should keep unrelated keys", loadOrCreateEmptyStorage.values.get("other-key") === "keep-me");
assertScenario(
  "load-or-create should only write player save key on created path",
  loadOrCreateEmptyStorage.calls.filter(([operation]) => operation === "setItem").length === 1 &&
    loadOrCreateEmptyStorage.calls.some(
      ([operation, key]) => operation === "setItem" && key === PLAYER_SAVE_STORAGE_KEY,
    ),
);
assertScenario(
  "load-or-create should not mutate initial input on created path",
  JSON.stringify(loadOrCreateInitialInput) === loadOrCreateInitialInputSnapshot,
);

const expectLoadOrCreateError = (label, storage, ErrorClass = Error) => {
  const beforeValues = storage.values ? new Map(storage.values) : null;
  const beforeInput = JSON.stringify(loadOrCreateInitialInput);
  let factoryCalls = 0;
  let threw = false;

  try {
    loadOrCreatePlayerSaveData({
      storage: storage.adapter ?? storage,
      createInitialSaveInput: () => {
        factoryCalls += 1;
        return loadOrCreateInitialInput;
      },
    });
  } catch (error) {
    threw = error instanceof ErrorClass;
  }

  assertScenario(`${label} should throw ${ErrorClass.name}`, threw);
  assertScenario(`${label} should not call initial factory`, factoryCalls === 0);
  assertScenario(`${label} should not mutate initial input`, JSON.stringify(loadOrCreateInitialInput) === beforeInput);

  if (beforeValues) {
    assertScenario(
      `${label} should not replace storage contents`,
      JSON.stringify([...storage.values.entries()]) === JSON.stringify([...beforeValues.entries()]),
    );
  }
};

expectLoadOrCreateError(
  "load-or-create invalid JSON",
  createMemoryStorage([[PLAYER_SAVE_STORAGE_KEY, "{"]]),
  SyntaxError,
);
expectLoadOrCreateError(
  "load-or-create invalid structure",
  createMemoryStorage([[PLAYER_SAVE_STORAGE_KEY, JSON.stringify({ saveVersion: 1 })]]),
  TypeError,
);
expectLoadOrCreateError(
  "load-or-create unsupported version",
  createMemoryStorage([[PLAYER_SAVE_STORAGE_KEY, serializedFromPatch({ saveVersion: 999 })]]),
  RangeError,
);

const loadOrCreateFailingGetStorage = {
  getItem() {
    throw new Error("startup get failed");
  },
  setItem() {},
  removeItem() {},
};
let loadOrCreateGetFailurePropagates = false;
let getFailureInitialFactoryCalls = 0;
try {
  loadOrCreatePlayerSaveData({
    storage: loadOrCreateFailingGetStorage,
    createInitialSaveInput: () => {
      getFailureInitialFactoryCalls += 1;
      return loadOrCreateInitialInput;
    },
  });
} catch (error) {
  loadOrCreateGetFailurePropagates = error instanceof Error && error.message === "startup get failed";
}
assertScenario("load-or-create should propagate getItem errors", loadOrCreateGetFailurePropagates);
assertScenario("load-or-create should not call initial factory when getItem fails", getFailureInitialFactoryCalls === 0);

const loadOrCreateInvalidInitialStorage = createMemoryStorage([["other-key", "keep-me"]]);
let invalidInitialInputPropagates = false;
let invalidInitialFactoryCalls = 0;
try {
  loadOrCreatePlayerSaveData({
    storage: loadOrCreateInvalidInitialStorage.adapter,
    createInitialSaveInput: () => {
      invalidInitialFactoryCalls += 1;
      return {
        ...loadOrCreateInitialInput,
        heroName: "",
      };
    },
  });
} catch (error) {
  invalidInitialInputPropagates = error instanceof RangeError;
}
assertScenario("load-or-create should propagate invalid initial input errors", invalidInitialInputPropagates);
assertScenario("load-or-create should call invalid initial factory once", invalidInitialFactoryCalls === 1);
assertScenario("load-or-create invalid initial input should not save player key", !loadOrCreateInvalidInitialStorage.values.has(PLAYER_SAVE_STORAGE_KEY));
assertScenario("load-or-create invalid initial input should keep unrelated keys", loadOrCreateInvalidInitialStorage.values.get("other-key") === "keep-me");

const loadOrCreateThrowingFactoryStorage = createMemoryStorage([["other-key", "keep-me"]]);
let throwingFactoryPropagates = false;
let throwingFactoryCalls = 0;
try {
  loadOrCreatePlayerSaveData({
    storage: loadOrCreateThrowingFactoryStorage.adapter,
    createInitialSaveInput: () => {
      throwingFactoryCalls += 1;
      throw new Error("factory failed");
    },
  });
} catch (error) {
  throwingFactoryPropagates = error instanceof Error && error.message === "factory failed";
}
assertScenario("load-or-create should propagate initial factory errors", throwingFactoryPropagates);
assertScenario("load-or-create should call throwing initial factory once", throwingFactoryCalls === 1);
assertScenario("load-or-create factory failure should not save player key", !loadOrCreateThrowingFactoryStorage.values.has(PLAYER_SAVE_STORAGE_KEY));
assertScenario("load-or-create factory failure should keep unrelated keys", loadOrCreateThrowingFactoryStorage.values.get("other-key") === "keep-me");

const loadOrCreateFailingSetStorage = {
  values: new Map([["other-key", "keep-me"]]),
  calls: [],
  adapter: {
    getItem(key) {
      loadOrCreateFailingSetStorage.calls.push(["getItem", key]);
      return null;
    },
    setItem(key) {
      loadOrCreateFailingSetStorage.calls.push(["setItem", key]);
      throw new Error("startup set failed");
    },
    removeItem() {},
  },
};
let loadOrCreateSetFailurePropagates = false;
let setFailureInitialFactoryCalls = 0;
try {
  loadOrCreatePlayerSaveData({
    storage: loadOrCreateFailingSetStorage.adapter,
    createInitialSaveInput: () => {
      setFailureInitialFactoryCalls += 1;
      return loadOrCreateInitialInput;
    },
  });
} catch (error) {
  loadOrCreateSetFailurePropagates = error instanceof Error && error.message === "startup set failed";
}
assertScenario("load-or-create should propagate setItem errors", loadOrCreateSetFailurePropagates);
assertScenario("load-or-create should call initial factory once when setItem fails", setFailureInitialFactoryCalls === 1);
assertScenario("load-or-create set failure should not create player save key", !loadOrCreateFailingSetStorage.values.has(PLAYER_SAVE_STORAGE_KEY));
assertScenario("load-or-create set failure should keep unrelated keys", loadOrCreateFailingSetStorage.values.get("other-key") === "keep-me");

const titleExistingSaveData = makeSaveData();
const titleExistingSerializedSaveData = serializePlayerSaveData(titleExistingSaveData);
const titleExistingStorage = createMemoryStorage([
  [PLAYER_SAVE_STORAGE_KEY, titleExistingSerializedSaveData],
  ["other-key", "keep-me"],
]);
const hasExistingSave = hasLoadablePlayerSave({ storage: titleExistingStorage.adapter });
const continuedSaveData = continuePlayerSave({ storage: titleExistingStorage.adapter });

assertScenario("title hasLoadable should return true for valid save", hasExistingSave === true);
assertScenario(
  "title continue should return valid save",
  JSON.stringify(continuedSaveData) === JSON.stringify(titleExistingSaveData),
);
assertScenario(
  "title continue should not change updatedAt",
  continuedSaveData?.updatedAt === titleExistingSaveData.updatedAt,
);
assertScenario(
  "title read actions should not write storage",
  titleExistingStorage.calls.filter(([operation]) => operation === "setItem").length === 0,
);
assertScenario(
  "title read actions should not change existing serialized save",
  titleExistingStorage.values.get(PLAYER_SAVE_STORAGE_KEY) === titleExistingSerializedSaveData,
);
assertScenario("title read actions should keep unrelated keys", titleExistingStorage.values.get("other-key") === "keep-me");

const titleEmptyStorage = createMemoryStorage([["other-key", "keep-me"]]);
assertScenario("title hasLoadable should return false when save is missing", hasLoadablePlayerSave({ storage: titleEmptyStorage.adapter }) === false);
assertScenario("title continue should return null when save is missing", continuePlayerSave({ storage: titleEmptyStorage.adapter }) === null);
assertScenario(
  "title missing-save read actions should not write storage",
  titleEmptyStorage.calls.filter(([operation]) => operation === "setItem").length === 0,
);
assertScenario("title missing-save read actions should keep unrelated keys", titleEmptyStorage.values.get("other-key") === "keep-me");

const titleInvalidJsonStorage = createMemoryStorage([[PLAYER_SAVE_STORAGE_KEY, "{"]]);
let titleHasInvalidJsonThrows = false;
try {
  hasLoadablePlayerSave({ storage: titleInvalidJsonStorage.adapter });
} catch (error) {
  titleHasInvalidJsonThrows = error instanceof SyntaxError;
}
assertScenario("title hasLoadable should propagate invalid JSON errors", titleHasInvalidJsonThrows);
assertScenario("title hasLoadable invalid JSON should not write storage", !titleInvalidJsonStorage.calls.some(([operation]) => operation === "setItem"));

const titleInvalidStructureStorage = createMemoryStorage([[PLAYER_SAVE_STORAGE_KEY, JSON.stringify({ saveVersion: 1 })]]);
let titleContinueInvalidStructureThrows = false;
try {
  continuePlayerSave({ storage: titleInvalidStructureStorage.adapter });
} catch (error) {
  titleContinueInvalidStructureThrows = error instanceof TypeError;
}
assertScenario("title continue should propagate invalid structure errors", titleContinueInvalidStructureThrows);
assertScenario("title continue invalid structure should not write storage", !titleInvalidStructureStorage.calls.some(([operation]) => operation === "setItem"));

const titleUnsupportedVersionStorage = createMemoryStorage([
  [PLAYER_SAVE_STORAGE_KEY, serializedFromPatch({ saveVersion: 999 })],
]);
let titleContinueUnsupportedVersionThrows = false;
try {
  continuePlayerSave({ storage: titleUnsupportedVersionStorage.adapter });
} catch (error) {
  titleContinueUnsupportedVersionThrows = error instanceof RangeError;
}
assertScenario("title continue should propagate unsupported version errors", titleContinueUnsupportedVersionThrows);
assertScenario("title continue unsupported version should not write storage", !titleUnsupportedVersionStorage.calls.some(([operation]) => operation === "setItem"));

const titleFailingGetStorage = {
  getItem() {
    throw new Error("title get failed");
  },
  setItem() {},
  removeItem() {},
};
let titleHasGetFailurePropagates = false;
try {
  hasLoadablePlayerSave({ storage: titleFailingGetStorage });
} catch (error) {
  titleHasGetFailurePropagates = error instanceof Error && error.message === "title get failed";
}
assertScenario("title hasLoadable should propagate getItem errors", titleHasGetFailurePropagates);

const titleStartNewStorage = createMemoryStorage([["other-key", "keep-me"]]);
let titleStartNewFactoryCalls = 0;
const newTitleSaveData = startNewPlayerSave({
  storage: titleStartNewStorage.adapter,
  createInitialSaveInput: () => {
    titleStartNewFactoryCalls += 1;
    return loadOrCreateInitialInput;
  },
});
const titleStartNewStoredSerializedSave = titleStartNewStorage.values.get(PLAYER_SAVE_STORAGE_KEY);
const titleStartNewStoredSaveData = deserializePlayerSaveData(titleStartNewStoredSerializedSave);

assertScenario("title startNew should call factory once when save is missing", titleStartNewFactoryCalls === 1);
assertScenario("title startNew should create save from factory input", newTitleSaveData.id === loadOrCreateInitialInput.saveId);
assertScenario("title startNew should keep createdAt equal updatedAt", newTitleSaveData.createdAt === newTitleSaveData.updatedAt);
assertScenario(
  "title startNew should save JSON matching returned value",
  typeof titleStartNewStoredSerializedSave === "string" &&
    JSON.stringify(titleStartNewStoredSaveData) === JSON.stringify(newTitleSaveData),
);
assertScenario(
  "title startNew should write only player save key",
  titleStartNewStorage.calls.filter(([operation]) => operation === "setItem").length === 1 &&
    titleStartNewStorage.calls.some(
      ([operation, key]) => operation === "setItem" && key === PLAYER_SAVE_STORAGE_KEY,
    ),
);
assertScenario("title startNew should keep unrelated keys", titleStartNewStorage.values.get("other-key") === "keep-me");

const titleStartExistingStorage = createMemoryStorage([
  [PLAYER_SAVE_STORAGE_KEY, titleExistingSerializedSaveData],
  ["other-key", "keep-me"],
]);
let titleExistingStartFactoryCalls = 0;
let titleStartExistingThrows = false;
try {
  startNewPlayerSave({
    storage: titleStartExistingStorage.adapter,
    createInitialSaveInput: () => {
      titleExistingStartFactoryCalls += 1;
      throw new Error("startNew factory should not be called when save exists");
    },
  });
} catch (error) {
  titleStartExistingThrows = error instanceof Error && error.message === "A player save already exists.";
}
assertScenario("title startNew should fail clearly when save exists", titleStartExistingThrows);
assertScenario("title startNew existing-save path should not call factory", titleExistingStartFactoryCalls === 0);
assertScenario("title startNew existing-save path should not write storage", !titleStartExistingStorage.calls.some(([operation]) => operation === "setItem"));
assertScenario("title startNew existing-save path should not change existing JSON", titleStartExistingStorage.values.get(PLAYER_SAVE_STORAGE_KEY) === titleExistingSerializedSaveData);
assertScenario("title startNew existing-save path should keep unrelated keys", titleStartExistingStorage.values.get("other-key") === "keep-me");

const titleStartInvalidJsonStorage = createMemoryStorage([[PLAYER_SAVE_STORAGE_KEY, "{"]]);
let titleStartInvalidJsonFactoryCalls = 0;
let titleStartInvalidJsonThrows = false;
try {
  startNewPlayerSave({
    storage: titleStartInvalidJsonStorage.adapter,
    createInitialSaveInput: () => {
      titleStartInvalidJsonFactoryCalls += 1;
      return loadOrCreateInitialInput;
    },
  });
} catch (error) {
  titleStartInvalidJsonThrows = error instanceof SyntaxError;
}
assertScenario("title startNew should propagate invalid JSON errors", titleStartInvalidJsonThrows);
assertScenario("title startNew invalid JSON should not call factory", titleStartInvalidJsonFactoryCalls === 0);
assertScenario("title startNew invalid JSON should not write storage", !titleStartInvalidJsonStorage.calls.some(([operation]) => operation === "setItem"));

const titleStartInvalidStructureStorage = createMemoryStorage([[PLAYER_SAVE_STORAGE_KEY, JSON.stringify({ saveVersion: 1 })]]);
let titleStartInvalidStructureFactoryCalls = 0;
let titleStartInvalidStructureThrows = false;
try {
  startNewPlayerSave({
    storage: titleStartInvalidStructureStorage.adapter,
    createInitialSaveInput: () => {
      titleStartInvalidStructureFactoryCalls += 1;
      return loadOrCreateInitialInput;
    },
  });
} catch (error) {
  titleStartInvalidStructureThrows = error instanceof TypeError;
}
assertScenario("title startNew should propagate invalid structure errors", titleStartInvalidStructureThrows);
assertScenario("title startNew invalid structure should not call factory", titleStartInvalidStructureFactoryCalls === 0);
assertScenario("title startNew invalid structure should not write storage", !titleStartInvalidStructureStorage.calls.some(([operation]) => operation === "setItem"));

const titleStartUnsupportedVersionStorage = createMemoryStorage([
  [PLAYER_SAVE_STORAGE_KEY, serializedFromPatch({ saveVersion: 999 })],
]);
let titleStartUnsupportedVersionFactoryCalls = 0;
let titleStartUnsupportedVersionThrows = false;
try {
  startNewPlayerSave({
    storage: titleStartUnsupportedVersionStorage.adapter,
    createInitialSaveInput: () => {
      titleStartUnsupportedVersionFactoryCalls += 1;
      return loadOrCreateInitialInput;
    },
  });
} catch (error) {
  titleStartUnsupportedVersionThrows = error instanceof RangeError;
}
assertScenario("title startNew should propagate unsupported version errors", titleStartUnsupportedVersionThrows);
assertScenario("title startNew unsupported version should not call factory", titleStartUnsupportedVersionFactoryCalls === 0);
assertScenario("title startNew unsupported version should not write storage", !titleStartUnsupportedVersionStorage.calls.some(([operation]) => operation === "setItem"));

let titleStartGetFailureFactoryCalls = 0;
let titleStartGetFailurePropagates = false;
try {
  startNewPlayerSave({
    storage: titleFailingGetStorage,
    createInitialSaveInput: () => {
      titleStartGetFailureFactoryCalls += 1;
      return loadOrCreateInitialInput;
    },
  });
} catch (error) {
  titleStartGetFailurePropagates = error instanceof Error && error.message === "title get failed";
}
assertScenario("title startNew should propagate getItem errors", titleStartGetFailurePropagates);
assertScenario("title startNew getItem failure should not call factory", titleStartGetFailureFactoryCalls === 0);

const titleThrowingFactoryStorage = createMemoryStorage([["other-key", "keep-me"]]);
let titleThrowingFactoryCalls = 0;
let titleThrowingFactoryPropagates = false;
try {
  startNewPlayerSave({
    storage: titleThrowingFactoryStorage.adapter,
    createInitialSaveInput: () => {
      titleThrowingFactoryCalls += 1;
      throw new Error("title factory failed");
    },
  });
} catch (error) {
  titleThrowingFactoryPropagates = error instanceof Error && error.message === "title factory failed";
}
assertScenario("title startNew should propagate factory errors", titleThrowingFactoryPropagates);
assertScenario("title startNew factory error should call factory once", titleThrowingFactoryCalls === 1);
assertScenario("title startNew factory error should not write storage", !titleThrowingFactoryStorage.calls.some(([operation]) => operation === "setItem"));
assertScenario("title startNew factory error should keep unrelated keys", titleThrowingFactoryStorage.values.get("other-key") === "keep-me");

const titleFailingSetStorage = {
  values: new Map([["other-key", "keep-me"]]),
  calls: [],
  adapter: {
    getItem(key) {
      titleFailingSetStorage.calls.push(["getItem", key]);
      return null;
    },
    setItem(key) {
      titleFailingSetStorage.calls.push(["setItem", key]);
      throw new Error("title set failed");
    },
    removeItem() {},
  },
};
let titleSetFailureFactoryCalls = 0;
let titleSetFailurePropagates = false;
try {
  startNewPlayerSave({
    storage: titleFailingSetStorage.adapter,
    createInitialSaveInput: () => {
      titleSetFailureFactoryCalls += 1;
      return loadOrCreateInitialInput;
    },
  });
} catch (error) {
  titleSetFailurePropagates = error instanceof Error && error.message === "title set failed";
}
assertScenario("title startNew should propagate setItem errors", titleSetFailurePropagates);
assertScenario("title startNew setItem failure should call factory once", titleSetFailureFactoryCalls === 1);
assertScenario("title startNew setItem failure should keep unrelated keys", titleFailingSetStorage.values.get("other-key") === "keep-me");

console.log("Save master validation report");
console.log("");
console.log(`Save logic issues: ${errors.length}`);

if (errors.length > 0) {
  console.error("");
  console.error("Validation failed");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("");
console.log("Save master validation passed.");
