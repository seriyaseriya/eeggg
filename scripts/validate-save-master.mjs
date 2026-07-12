import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import ts from "typescript";

const root = process.cwd();

const idPrelude = `
const foodId = (value) => value;
const experienceTableId = (value) => value;
const growthCurveId = (value) => value;
const moveId = (value) => value;
const recipeId = (value) => value;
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
const levelRewardsLogicModule = loadTypeScriptModule("features/food/logic/levelRewards.ts");
const applyBattleRewardLogicModule = loadTypeScriptModule("features/food/logic/applyBattleReward.ts", "", {
  addFoodStats: levelRewardsLogicModule.addFoodStats,
});
const saveApplyLogicModule = loadTypeScriptModule("features/save/logic/applyBattleRewardToSave.ts", "", {
  applyBattleRewardsToFoodInstances: applyBattleRewardLogicModule.applyBattleRewardsToFoodInstances,
});
const finalizeSaveLogicModule = loadTypeScriptModule("features/save/logic/finalizePlayerSaveData.ts");
const saveSerializationModule = loadTypeScriptModule("features/save/logic/playerSaveSerialization.ts");
const createInitialSaveModule = loadTypeScriptModule("features/save/logic/createInitialPlayerSaveData.ts", "", {
  foodCatalog: foodsModule.foodCatalog,
  foodId: (value) => value,
  moveId: (value) => value,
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
const { finalizePlayerSaveData } = finalizeSaveLogicModule;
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
  knownMoveIds,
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
  heroName: "タマゴゥ！",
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
  saveVersion: 1,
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
  heroName: "タマゴゥ！",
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
