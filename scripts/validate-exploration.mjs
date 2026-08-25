import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import ts from "typescript";

const root = process.cwd();
const errors = [];

const assertScenario = (label, condition) => {
  if (!condition) errors.push(label);
};

const loadTypeScriptModule = (relativePath, contextValues = {}) => {
  const source = readFileSync(resolve(root, relativePath), "utf8").replace(
    /import[\s\S]*?from\s+"[^"]+";\r?\n/g,
    "",
  );
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const commonJsModule = { exports: {} };
  vm.runInNewContext(output, {
    Array,
    console,
    exports: commonJsModule.exports,
    Math,
    module: commonJsModule,
    Number,
    RangeError,
    Set,
    ...contextValues,
  }, { filename: relativePath });
  return commonJsModule.exports;
};

const imageModule = loadTypeScriptModule("features/exploration/data/explorationImageDefinitions.ts");
const definitionModule = loadTypeScriptModule("features/exploration/data/explorationDefinitions.ts", {
  EXPLORATION_BACKGROUND_IMAGES: imageModule.EXPLORATION_BACKGROUND_IMAGES,
  EXPLORATION_CHARACTER_IMAGES: imageModule.EXPLORATION_CHARACTER_IMAGES,
});
const randomEventsModule = loadTypeScriptModule("features/exploration/data/explorationEventDefinitions.ts");
const fixedEventsModule = loadTypeScriptModule("features/exploration/data/explorationFixedEventDefinitions.ts");
const nothingEventsModule = loadTypeScriptModule("features/exploration/data/explorationNothingEventDefinitions.ts");
const eventTablesModule = loadTypeScriptModule("features/exploration/data/explorationEventTables.ts");
const eventQueueModule = loadTypeScriptModule("features/exploration/logic/explorationEventQueue.ts");
const stateMachineModule = loadTypeScriptModule("features/exploration/logic/explorationStateMachine.ts", {
  getExplorationStepDefinitions: eventQueueModule.getExplorationStepDefinitions,
});
const weightedResolverModule = loadTypeScriptModule("features/exploration/logic/weightedEventResolver.ts");
const fixedResolverModule = loadTypeScriptModule("features/exploration/logic/fixedEventResolver.ts", {
  getExplorationStepDefinitions: eventQueueModule.getExplorationStepDefinitions,
});
const eventResolverModule = loadTypeScriptModule("features/exploration/logic/explorationEventResolver.ts", {
  EXPLORATION_EVENT_POOLS: nothingEventsModule.EXPLORATION_EVENT_POOLS,
  EXPLORATION_EVENT_TABLES: eventTablesModule.EXPLORATION_EVENT_TABLES,
  getExplorationStepDefinitions: eventQueueModule.getExplorationStepDefinitions,
  resolveFixedExplorationEvent: fixedResolverModule.resolveFixedExplorationEvent,
  resolveWeightedExplorationEvent: weightedResolverModule.resolveWeightedExplorationEvent,
});
const eventViewModelModule = loadTypeScriptModule("features/exploration/logic/explorationEventViewModel.ts", {
  FIXED_EXPLORATION_EVENT_DEFINITIONS: fixedEventsModule.FIXED_EXPLORATION_EVENT_DEFINITIONS,
  NOTHING_EXPLORATION_EVENT_DEFINITIONS: nothingEventsModule.NOTHING_EXPLORATION_EVENT_DEFINITIONS,
  RANDOM_EXPLORATION_EVENT_DEFINITIONS: randomEventsModule.RANDOM_EXPLORATION_EVENT_DEFINITIONS,
});
const eventResultModule = loadTypeScriptModule("features/exploration/logic/explorationEventResult.ts", {
  FIXED_EXPLORATION_EVENT_DEFINITIONS: fixedEventsModule.FIXED_EXPLORATION_EVENT_DEFINITIONS,
  NOTHING_EXPLORATION_EVENT_DEFINITIONS: nothingEventsModule.NOTHING_EXPLORATION_EVENT_DEFINITIONS,
  RANDOM_EXPLORATION_EVENT_DEFINITIONS: randomEventsModule.RANDOM_EXPLORATION_EVENT_DEFINITIONS,
  resolveWeightedExplorationEvent: weightedResolverModule.resolveWeightedExplorationEvent,
});
const battleGatewayModule = loadTypeScriptModule("features/exploration/logic/explorationBattleGateway.ts", {
  RANDOM_EXPLORATION_EVENT_DEFINITIONS: randomEventsModule.RANDOM_EXPLORATION_EVENT_DEFINITIONS,
  getEnemyFormalSkillLoadout: ({ battleRole }) => {
    if (battleRole === "normal") return ["common_001", "common_002"];
    if (battleRole === "strong") return ["common_001", "common_002", "common_005"];
    return ["common_001", "common_002", "common_005", "move_exclusive_food_white_rice_01"];
  },
  foodId: (value) => value,
  foodInstanceId: (value) => value,
});
const createLevelOneFoodInstanceModule = loadTypeScriptModule("features/save/logic/createLevelOneFoodInstance.ts");
const addOwnedFoodInstanceModule = loadTypeScriptModule("features/save/logic/addOwnedFoodInstanceToPlayerSaveData.ts");
const companionJoinModule = loadTypeScriptModule("features/exploration/logic/explorationCompanionJoin.ts", {
  RANDOM_EXPLORATION_EVENT_DEFINITIONS: randomEventsModule.RANDOM_EXPLORATION_EVENT_DEFINITIONS,
  addOwnedFoodInstanceToPlayerSaveData: addOwnedFoodInstanceModule.addOwnedFoodInstanceToPlayerSaveData,
  createLevelOneFoodInstance: createLevelOneFoodInstanceModule.createLevelOneFoodInstance,
  MAX_OWNED_FOOD_COUNT: 80,
});
const recipeRewardModule = loadTypeScriptModule("features/save/logic/applyRecipeRewardsToSave.ts");
const explorationRewardModule = loadTypeScriptModule("features/exploration/logic/applyExplorationBattleRewards.ts", {
  applyRecipeRewardsToPlayerSaveData: recipeRewardModule.applyRecipeRewardsToPlayerSaveData,
});
const feRewardModule = loadTypeScriptModule("features/exploration/logic/applyExplorationFeReward.ts");

const definitions = definitionModule.EXPLORATION_AREA_DEFINITIONS;
const area1 = definitions.find((area) => area.id === "exploration-area-1");
const eventTable = eventTablesModule.EXPLORATION_EVENT_TABLES.find((table) => table.id === area1?.eventTableId);
const randomEvents = randomEventsModule.RANDOM_EXPLORATION_EVENT_DEFINITIONS;
const nothingEvents = nothingEventsModule.NOTHING_EXPLORATION_EVENT_DEFINITIONS;
const fixedEvents = fixedEventsModule.FIXED_EXPLORATION_EVENT_DEFINITIONS;
const allEvents = [...randomEvents, ...nothingEvents, ...fixedEvents];
const eventIds = allEvents.map((event) => event.id);
const pageSource = readFileSync(resolve(root, "app/page.tsx"), "utf8");
const sceneSource = readFileSync(resolve(root, "features/exploration/components/ExplorationScene.tsx"), "utf8");
const overlaySource = readFileSync(resolve(root, "features/exploration/components/ExplorationEventOverlay.tsx"), "utf8");
const backgroundSource = readFileSync(resolve(root, "features/exploration/components/ScrollingExplorationBackground.tsx"), "utf8");
const battleGatewaySource = readFileSync(resolve(root, "features/exploration/logic/explorationBattleGateway.ts"), "utf8");
const companionJoinSource = readFileSync(resolve(root, "features/exploration/logic/explorationCompanionJoin.ts"), "utf8");
const saveTypesSource = readFileSync(resolve(root, "features/save/types.ts"), "utf8");
const packageJson = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const validEventTypes = new Set(["normal-battle", "rare-battle", "strong-battle", "friend", "fe", "nothing", "fixed-arrival"]);

const initialState = stateMachineModule.createInitialExplorationState({ areaId: "exploration-area-1", runKind: "first" });
const walkingState = stateMachineModule.advanceExplorationPhase(initialState, { type: "fade-in-complete" }, area1);
const resolvingState = stateMachineModule.advanceExplorationPhase(walkingState, { type: "walking-complete" }, area1);
const eventState = stateMachineModule.advanceExplorationPhase(resolvingState, { type: "event-ready", eventId: "area1-normal-battle" }, area1);
const nextWalkingState = stateMachineModule.advanceExplorationPhase(eventState, { type: "event-complete" }, area1);
const firstRunSteps = area1 ? eventQueueModule.getExplorationStepDefinitions({ definition: area1, runKind: "first" }) : [];
const normalRunSteps = area1 ? eventQueueModule.getExplorationStepDefinitions({ definition: area1, runKind: "normal" }) : [];
const tableWeightsByKey = new Map(eventTable?.entries.map((entry) => [entry.eventId ?? entry.eventPoolId, entry.weight]) ?? []);
const feEvent = randomEvents.find((event) => event.id === "area1-fe");
const normalBattle = randomEvents.find((event) => event.id === "area1-normal-battle");
const rareBattle = randomEvents.find((event) => event.id === "area1-rare-battle");
const strongBattle = randomEvents.find((event) => event.id === "area1-strong-battle");
const friendEvent = randomEvents.find((event) => event.id === "area1-friend");
const branchEvent = fixedEvents.find((event) => event.id === "area1-arrive-sakura-branch");
const strongVm = eventViewModelModule.createExplorationEventViewModel({ eventId: "area1-strong-battle", presentationPhase: "prompt", selectedChoiceIndex: 0 });
const normalVm = eventViewModelModule.createExplorationEventViewModel({ eventId: "area1-normal-battle", presentationPhase: "prompt", selectedChoiceIndex: 0 });
const nothingVm = eventViewModelModule.createExplorationEventViewModel({ eventId: "area1-nothing-24", presentationPhase: "prompt", selectedChoiceIndex: 0 });
const explorationBattleFoodDefinitions = [
  { id: "food_white_rice", experienceTableId: "early", recipeId: "recipe_food_white-rice", levelRewards: [{ kind: "move", level: 1, moveId: "move_rice_shot", isExclusive: true }] },
  { id: "food_fish", experienceTableId: "early", recipeId: "recipe_food_fish", levelRewards: [{ kind: "move", level: 1, moveId: "move_fish_slash", isExclusive: true }, { kind: "move", level: 5, moveId: "move_wave_cut", isExclusive: false }] },
  { id: "food_udon", name: "food", baseStats: { hp: 14, attack: 7, defense: 6, sp: 6 }, levelRewards: [{ kind: "move", level: 1, moveId: "move_noodle_whip", isExclusive: true }] },
  { id: "food_vegetables", name: "food", baseStats: { hp: 11, attack: 6, defense: 9, sp: 8 }, levelRewards: [{ kind: "move", level: 1, moveId: "move_leaf_toss", isExclusive: true }] },
  { id: "food_chikuzenni", experienceTableId: "early", recipeId: "recipe_food_chikuzenni", levelRewards: [{ kind: "move", level: 1, moveId: "move_stew_guard", isExclusive: true }, { kind: "move", level: 5, moveId: "move_root_charge", isExclusive: false }] },
];
const explorationBattleExperienceTables = [
  { id: "early", name: "early", cumulativeExperienceByLevel: [0, 18, 42, 72, 110] },
];
const normalBattleRequest = battleGatewayModule.createExplorationBattleRequest("area1-normal-battle");
const rareBattleRequest = battleGatewayModule.createExplorationBattleRequest("area1-rare-battle");
const strongBattleRequest = battleGatewayModule.createExplorationBattleRequest("area1-strong-battle");
const normalBattleStart = battleGatewayModule.createExplorationBattleStartDefinition(normalBattleRequest, {
  experienceTables: explorationBattleExperienceTables,
  foodDefinitions: explorationBattleFoodDefinitions,
  idPrefix: "validate_normal",
  randomSource: () => 0,
});
const rareBattleStart = battleGatewayModule.createExplorationBattleStartDefinition(rareBattleRequest, {
  experienceTables: explorationBattleExperienceTables,
  foodDefinitions: explorationBattleFoodDefinitions,
  idPrefix: "validate_rare",
  randomSource: () => 0,
});
const strongBattleStart = battleGatewayModule.createExplorationBattleStartDefinition(strongBattleRequest, {
  experienceTables: explorationBattleExperienceTables,
  foodDefinitions: explorationBattleFoodDefinitions,
  idPrefix: "validate_strong",
  randomSource: () => 0,
});
const explorationRewardSaveData = {
  id: "save_validate_exploration_reward",
  playerName: "validate",
  fe: 10,
  ownedFoods: [
    { instanceId: "food_instance_1", foodId: "food_egg", level: 1, experience: 0, stats: { hp: 1, attack: 1, defense: 1, sp: 1 }, progressionStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 }, inheritedStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 }, knownMoveIds: [], modifierIds: [], miracleCookingCount: 0, parentInstanceIds: [], createdAt: "2026-01-01T00:00:00.000Z", isHero: true, heroName: "Tamagou", heroBonus: {} },
  ],
  partyInstanceIds: ["food_instance_1"],
  learnedRecipeIds: [],
  discoveredFoodIds: ["food_egg"],
  recipeMapProgress: { unlockedLocationIds: ["food_town"], clearedDungeonIds: [], clearedStageIds: [] },
  worldLocation: { scene: "food-town" },
  storyProgress: { foodTown: "ready-to-depart" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
const explorationRecipeDefinitions = [
  { id: "recipe_food_white-rice" },
  { id: "recipe_food_fish" },
  { id: "recipe_food_udon" },
  { id: "recipe_food_vegetables" },
  { id: "recipe_food_chikuzenni" },
];
const companionJoinFoodDefinitions = [
  { id: "food_white_rice", name: "food", baseStats: { hp: 12, attack: 8, defense: 7, sp: 5 }, levelRewards: [{ kind: "move", level: 1, moveId: "move_rice_shot", isExclusive: true }] },
  { id: "food_fish", name: "food", baseStats: { hp: 10, attack: 9, defense: 5, sp: 7 }, levelRewards: [{ kind: "move", level: 1, moveId: "move_fish_slash", isExclusive: true }] },
  { id: "food_udon", name: "food", baseStats: { hp: 14, attack: 7, defense: 6, sp: 6 }, levelRewards: [{ kind: "move", level: 1, moveId: "move_noodle_whip", isExclusive: true }] },
  { id: "food_vegetables", name: "food", baseStats: { hp: 11, attack: 6, defense: 9, sp: 8 }, levelRewards: [{ kind: "move", level: 1, moveId: "move_leaf_toss", isExclusive: true }] },
];
const companionJoinSaveData = {
  id: "save_validate_companion_join",
  saveVersion: 1,
  heroInstanceId: "food_instance_hero",
  fe: 0,
  ownedFoods: [
    { instanceId: "food_instance_hero", foodId: "food_egg", level: 1, experience: 0, stats: { hp: 1, attack: 1, defense: 1, sp: 1 }, progressionStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 }, inheritedStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 }, knownMoveIds: [], modifierIds: [], miracleCookingCount: 0, parentInstanceIds: [], createdAt: "2026-01-01T00:00:00.000Z", isHero: true, heroName: "Tamagou", heroBonus: {} },
    { instanceId: "food_instance_white_rice_existing", foodId: "food_white_rice", level: 1, experience: 0, stats: { hp: 12, attack: 8, defense: 7, sp: 5 }, progressionStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 }, inheritedStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 }, knownMoveIds: ["move_rice_shot"], modifierIds: [], miracleCookingCount: 0, parentInstanceIds: [], createdAt: "2026-01-01T00:00:00.000Z" },
  ],
  partyInstanceIds: ["food_instance_hero"],
  discoveredFoodIds: ["food_egg", "food_white_rice"],
  learnedRecipeIds: [],
  defeatedBossIds: [],
  storyProgress: { currentChapter: "opening", unlockedAreas: [], flags: {} },
  recipeMapProgress: { unlockedLocationIds: ["food_town"], clearedStageIds: [] },
  currentWorldLocation: { destination: "food-town" },
  stageExplorationStates: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
const companionJoinNoJoinSnapshot = JSON.stringify(companionJoinSaveData);
const companionJoinRequestFirst = companionJoinModule.createExplorationCompanionJoinRequest({
  eventId: "area1-friend",
  randomSource: () => 0,
});
const companionJoinRequestLast = companionJoinModule.createExplorationCompanionJoinRequest({
  eventId: "area1-friend",
  randomSource: () => 0.999,
});
const companionJoinResult = companionJoinModule.applyExplorationCompanionJoin({
  createdAt: "2026-01-02T00:00:00.000Z",
  foodDefinitions: companionJoinFoodDefinitions,
  foodId: "food_white_rice",
  newFoodInstanceId: "food_instance_white_rice_joined",
  playerSaveData: companionJoinSaveData,
});
const companionJoinVegetableResult = companionJoinModule.applyExplorationCompanionJoin({
  createdAt: "2026-01-02T00:00:00.000Z",
  foodDefinitions: companionJoinFoodDefinitions,
  foodId: "food_vegetables",
  newFoodInstanceId: "food_instance_vegetables_joined",
  playerSaveData: companionJoinSaveData,
});
const explorationFeRewardSaveData = {
  ...companionJoinSaveData,
  id: "save_validate_exploration_fe",
  fe: 25,
};
const explorationFeRewardInputSnapshot = JSON.stringify(explorationFeRewardSaveData);
const explorationFeRewardResult = feRewardModule.applyExplorationFeReward({
  amount: 75,
  playerSaveData: explorationFeRewardSaveData,
});
const explorationRewardInputSnapshot = JSON.stringify(explorationRewardSaveData);
const learnedExplorationRecipeReward = explorationRewardModule.applyExplorationBattleVictoryRewards({
  saveData: explorationRewardSaveData,
  recipeDropDefinitions: normalBattleStart.recipeDropDefinitions,
  recipeDefinitions: explorationRecipeDefinitions,
  randomSource: () => 0,
});
const missedExplorationRecipeReward = explorationRewardModule.applyExplorationBattleVictoryRewards({
  saveData: explorationRewardSaveData,
  recipeDropDefinitions: normalBattleStart.recipeDropDefinitions,
  recipeDefinitions: explorationRecipeDefinitions,
  randomSource: () => 0.999,
});
const duplicateExplorationRecipeReward = explorationRewardModule.applyExplorationBattleVictoryRewards({
  saveData: learnedExplorationRecipeReward.saveData,
  recipeDropDefinitions: normalBattleStart.recipeDropDefinitions,
  recipeDefinitions: explorationRecipeDefinitions,
  randomSource: () => 0,
});

assertScenario("Exploration area 1 should exist", Boolean(area1));
assertScenario("Sakura Road should not be registered as an ExplorationDefinition", !definitions.some((area) => area.id === "exploration_sakura_road"));
assertScenario("Exploration area ids should be unique", definitions.length === new Set(definitions.map((area) => area.id)).size);
assertScenario("Background image path should live under /images/exploration/backgrounds", area1?.backgroundImagePath === "/images/exploration/backgrounds/area-1-sunny-grassland.png");
assertScenario("Background fallback and character image should exist in definitions", Boolean(area1?.fallbackBackground) && area1?.heroImagePath === "/images/characters/foods/food_egg/idle-front.png");
assertScenario("Walking and scroll durations should be valid", Number.isFinite(area1?.walkingDurationMs) && area1.walkingDurationMs > 0 && Number.isFinite(area1.backgroundScrollDurationMs) && area1.backgroundScrollDurationMs >= area1.walkingDurationMs);
assertScenario("World map BGM should be used", area1?.bgmId === "worldMap");
assertScenario("Package should expose validate:exploration", packageJson.scripts["validate:exploration"] === "node scripts/validate-exploration.mjs");

assertScenario("Event ids should be unique", eventIds.length === new Set(eventIds).size);
assertScenario("All event types should be valid", allEvents.every((event) => validEventTypes.has(event.type)));
assertScenario("Event table should exist and belong to area 1", Boolean(eventTable) && eventTable.areaId === "exploration-area-1");
assertScenario("Sakura Road should not have a separate exploration event table", !eventTablesModule.EXPLORATION_EVENT_TABLES.some((table) => table.id === "sakura-road-random-events"));
assertScenario("Event table should use formal category weights", tableWeightsByKey.get("area1-normal-battle") === 40 && tableWeightsByKey.get("area1-rare-battle") === 2 && tableWeightsByKey.get("area1-strong-battle") === 8 && tableWeightsByKey.get("area1-friend") === 5 && tableWeightsByKey.get("area1-fe") === 15 && tableWeightsByKey.get("area1-nothing-events") === 30);
assertScenario("Event table weights should total 100", eventTable?.entries.reduce((sum, entry) => sum + entry.weight, 0) === 100);
assertScenario("Event table should not directly register 24 nothing events", eventTable?.entries.filter((entry) => String(entry.eventId ?? entry.eventPoolId).includes("nothing")).length === 1 && eventTable.entries.some((entry) => entry.eventPoolId === "area1-nothing-events"));
assertScenario("Event table random event ids should exist and fixed event should not be weighted", eventTable?.entries.every((entry) => entry.eventPoolId || randomEvents.some((event) => event.id === entry.eventId)) && !eventTable.entries.some((entry) => entry.eventId === "area1-arrive-sakura-branch"));
assertScenario("All weighted entries should have positive finite weights", eventTable?.entries.every((entry) => Number.isFinite(entry.weight) && entry.weight > 0));

assertScenario("First exploration should fix the tutorial battle and then reach the Sakura branch", firstRunSteps.length === 6 && firstRunSteps[0]?.kind === "fixed" && firstRunSteps[0].eventId === "area1-tutorial-battle" && firstRunSteps[1]?.kind === "random" && firstRunSteps[2]?.kind === "random" && firstRunSteps[3]?.eventId === "area1-arrive-sakura-branch" && firstRunSteps[4]?.kind === "random" && firstRunSteps[5]?.eventId === "area1-main-route-end");
assertScenario("Normal exploration should continue after the Sakura branch when requested", normalRunSteps.length === 6 && normalRunSteps.slice(0, 3).every((step) => step.kind === "random") && normalRunSteps[3]?.eventId === "area1-arrive-sakura-branch" && normalRunSteps[4]?.kind === "random" && normalRunSteps[5]?.eventId === "area1-main-route-end");
assertScenario("Runtime should pass first or normal exploration without SaveVersion changes", pageSource.includes("hasStartedFirstExploration") && pageSource.includes('runKind: "first"') === false && pageSource.includes("runKind={gameView.runKind}") && !saveTypesSource.includes("ExplorationRunKind"));
assertScenario("First exploration tutorial state should be restored from Save tutorial flags", pageSource.includes('isTutorialCompleted(saveData, "first-battle")') && pageSource.includes('tutorialId: "first-battle"') && pageSource.includes('battleDefinition.eventId === "area1-tutorial-battle"') && !pageSource.includes("setHasStartedFirstExploration(true);\\n    setGameView({ type: \"exploration\""));
assertScenario("State machine should advance event loop without copying definitions", initialState.phase === "entering" && walkingState.phase === "walking" && resolvingState.phase === "resolving-event" && eventState.currentEventId === "area1-normal-battle" && nextWalkingState.phase === "walking" && nextWalkingState.currentStepIndex === 1);

assertScenario("Nothing event pool should define exactly 24 atmosphere events", nothingEvents.length === 24 && nothingEvents.every((event) => event.type === "nothing" && event.choices.length === 1));
assertScenario("Nothing event pool should reference all 24 nothing events", nothingEventsModule.EXPLORATION_EVENT_POOLS[0]?.id === "area1-nothing-events" && nothingEventsModule.EXPLORATION_EVENT_POOLS[0].eventIds.length === 24 && nothingEventsModule.EXPLORATION_EVENT_POOLS[0].eventIds.every((id) => nothingEvents.some((event) => event.id === id)));
assertScenario("Nothing event resolver should resolve through pool by injected random", eventResolverModule.resolveNextExplorationEvent({ definition: area1, runKind: "normal", stepIndex: 0, randomSource: (() => { const values = [0.999, 0]; return () => values.shift() ?? 0; })() }) === "area1-nothing-01" && eventResolverModule.resolveNextExplorationEvent({ definition: area1, runKind: "normal", stepIndex: 0, randomSource: (() => { const values = [0.999, 0.999]; return () => values.shift() ?? 0; })() }) === "area1-nothing-24");

assertScenario("Weighted resolver should reject invalid random values", [Number.NaN, -0.1, 1, Infinity].every((randomValue) => {
  try {
    weightedResolverModule.resolveWeightedExplorationEvent({ entries: eventTable.entries, randomValue });
    return false;
  } catch {
    return true;
  }
}));
assertScenario("Weighted resolver should return weighted entries at category boundaries", weightedResolverModule.resolveWeightedExplorationEvent({ entries: eventTable.entries, randomValue: 0 }).eventId === "area1-normal-battle" && weightedResolverModule.resolveWeightedExplorationEvent({ entries: eventTable.entries, randomValue: 0.41 }).eventId === "area1-rare-battle" && weightedResolverModule.resolveWeightedExplorationEvent({ entries: eventTable.entries, randomValue: 0.999 }).eventPoolId === "area1-nothing-events");

assertScenario("Normal battle should define formal enemies rewards and Battle gateway", normalBattle?.battle.enemyCandidates.length === 4 && normalBattle.battle.enemyCandidates.every((enemy) => enemy.level === 1) && normalBattle.battle.maxEnemyCount === 1 && normalBattle.battle.reward.experiencePerEnemy === 50 && normalBattle.battle.reward.fePerEnemy === 20 && normalBattle.battle.reward.recipeDropRate === 0.3 && battleGatewayModule.createExplorationBattleRequest("area1-normal-battle")?.battle.startsBattle === true);
assertScenario("Rare battle should define bonus enemy rewards", rareBattle?.battle.reward.experiencePerBattle === 250 && rareBattle.battle.reward.fePerBattle === 100 && rareBattle.battle.reward.recipeDropRate === 0.5);
assertScenario("Strong battle should define two choices and formal enemy party", strongBattle?.choices.length === 2 && strongBattle.choices.some((choice) => choice.id === "fight" && choice.action === "start-battle") && strongBattle.choices.some((choice) => choice.id === "avoid" && choice.action === "continue") && strongBattle.battle.enemyPartyCandidates[0].map((enemy) => `${enemy.foodId}:${enemy.level}`).join(",") === "food_chikuzenni:5,food_fish:3" && strongBattle.battle.reward.experiencePerBattle === 120 && strongBattle.battle.reward.fePerBattle === 50);
assertScenario("Sakura branch should offer route choices to Food Town 3D Sakura Road or Sakura Town route", branchEvent?.title === "分かれ道" && branchEvent.choices.length === 3 && branchEvent.choices.some((choice) => choice.id === "return-food-town" && choice.action === "start-food-town-return") && branchEvent.choices.some((choice) => choice.id === "go-sakura-road" && choice.action === "start-sakura-road") && branchEvent.choices.some((choice) => choice.id === "go-sakura-town" && choice.action === "start-sakura-town-route"));
assertScenario("Friend event should define formal candidates and two choices", friendEvent?.friendCandidates.length === 4 && friendEvent.friendCandidates.every((candidate) => candidate.level === 1) && friendEvent.choices.length === 2);
assertScenario("Friend event candidates should match formal companion FoodIds", friendEvent?.friendCandidates.map((candidate) => candidate.foodId).join(",") === "food_white_rice,food_fish,food_udon,food_vegetables");
assertScenario("FE event should define formal weighted rewards", feEvent?.feRewards.map((reward) => `${reward.id}:${reward.amount}:${reward.weight}`).join(",") === "large:100:10,medium:75:30,small:50:60" && feEvent.feRewards.reduce((sum, reward) => sum + reward.weight, 0) === 100);
assertScenario("FE event result should use injected random without changing save", eventResultModule.createExplorationEventResult({ eventId: "area1-fe", choiceIndex: 0, randomSource: () => 0 }).feReward.amount === 100 && eventResultModule.createExplorationEventResult({ eventId: "area1-fe", choiceIndex: 0, randomSource: () => 0.11 }).feReward.amount === 75 && eventResultModule.createExplorationEventResult({ eventId: "area1-fe", choiceIndex: 0, randomSource: () => 0.99 }).feReward.amount === 50);
assertScenario("Exploration FE reward should add only the resolved FE amount", explorationFeRewardResult.nextPlayerSaveData.fe === 100 && explorationFeRewardResult.resultMessage.includes("75FE"));
assertScenario("Exploration FE reward should not mutate owned foods recipes or input save", JSON.stringify(explorationFeRewardSaveData) === explorationFeRewardInputSnapshot && explorationFeRewardResult.nextPlayerSaveData.ownedFoods === explorationFeRewardSaveData.ownedFoods && explorationFeRewardResult.nextPlayerSaveData.learnedRecipeIds === explorationFeRewardSaveData.learnedRecipeIds);
assertScenario("Event ViewModel should hide choice list for direct battle prompts and expose choices for strong/nothing", normalVm.isChoiceListVisible === false && strongVm.isChoiceListVisible === true && strongVm.choices.length === 2 && nothingVm.eventType === "nothing" && nothingVm.choices.length === 1);
assertScenario("Event overlay should call Battle gateway without owning Battle internals", overlaySource.includes("createExplorationBattleRequest") && overlaySource.includes("onBattleRequest") && !overlaySource.includes("BattleContainer") && !overlaySource.includes("createBattleState") && !overlaySource.includes("setGameView"));
assertScenario("Event overlay should request 3D Sakura Road without owning app navigation", overlaySource.includes("onStartSakuraRoadRequest") && overlaySource.includes('selectedChoice?.action === "start-sakura-road"') && !overlaySource.includes("setGameView"));
assertScenario("Exploration Battle gateway should create concrete Battle inputs without BattleScene dependency", battleGatewaySource.includes("createExplorationBattleStartDefinition") && battleGatewaySource.includes("BattleEnemyInput") && battleGatewaySource.includes("BattleRewardDefinition") && !battleGatewaySource.includes("BattleContainer"));
assertScenario("Exploration Battle requests should classify normal rare and strong battles", normalBattleRequest?.battleType === "normal" && rareBattleRequest?.battleType === "rare" && strongBattleRequest?.battleType === "strong");
assertScenario("Exploration Battle start should resolve enemies levels moves and reward", normalBattleStart.enemyParty.length === 1 && normalBattleStart.enemyParty[0].foodId === "food_white_rice" && normalBattleStart.enemyParty[0].experience === 0 && normalBattleStart.rewardDefinition.partyExperience === 50 && normalBattleStart.rewardDefinition.earnedFe === 20);
assertScenario("Rare exploration Battle should keep rare identity while using normal BattleState type", rareBattleStart.battleType === "rare" && rareBattleStart.battleStateType === "normal" && rareBattleStart.rewardDefinition.partyExperience === 250 && rareBattleStart.rewardDefinition.earnedFe === 100);
assertScenario("Strong exploration Battle should resolve fixed party and per-battle reward", strongBattleStart.enemyParty.map((enemy) => `${enemy.foodId}:${enemy.experience}`).join(",") === "food_chikuzenni:110,food_fish:42" && strongBattleStart.rewardDefinition.partyExperience === 120 && strongBattleStart.rewardDefinition.earnedFe === 50);
assertScenario("Exploration Battle gateway should carry recipe drop definitions from resolved enemies", normalBattleStart.recipeDropDefinitions.length === 1 && normalBattleStart.recipeDropDefinitions[0].recipeId === "recipe_food_white-rice" && normalBattleStart.recipeDropDefinitions[0].dropRate === 0.3 && rareBattleStart.recipeDropDefinitions[0].dropRate === 0.5);
assertScenario("Strong exploration Battle should use food specific recipe drop rates once per enemy FoodId", strongBattleStart.recipeDropDefinitions.map((drop) => `${drop.foodId}:${drop.recipeId}:${drop.dropRate}`).join(",") === "food_chikuzenni:recipe_food_chikuzenni:0.3,food_fish:recipe_food_fish:0.5");
assertScenario("Exploration victory recipe rewards should add dropped recipes through save helper", learnedExplorationRecipeReward.learnedRecipeIds.join(",") === "recipe_food_white-rice" && learnedExplorationRecipeReward.saveData.learnedRecipeIds.join(",") === "recipe_food_white-rice");
assertScenario("Exploration victory recipe rewards should not add missed drops", missedExplorationRecipeReward.learnedRecipeIds.length === 0 && missedExplorationRecipeReward.saveData === explorationRewardSaveData);
assertScenario("Exploration victory recipe rewards should not duplicate already learned recipes", duplicateExplorationRecipeReward.learnedRecipeIds.length === 0 && duplicateExplorationRecipeReward.saveData === learnedExplorationRecipeReward.saveData);
assertScenario("Exploration victory recipe rewards should not mutate EXP FE party or owned foods", JSON.stringify(explorationRewardSaveData) === explorationRewardInputSnapshot && learnedExplorationRecipeReward.saveData.fe === explorationRewardSaveData.fe && learnedExplorationRecipeReward.saveData.ownedFoods === explorationRewardSaveData.ownedFoods && learnedExplorationRecipeReward.saveData.partyInstanceIds === explorationRewardSaveData.partyInstanceIds);
assertScenario("Exploration Battle completion should apply recipe drops after standard Battle reward save without duplicating growth logic", pageSource.includes("applyExplorationBattleVictoryRewards") && pageSource.includes("recipeDropDefinitions: battleDefinition.recipeDropDefinitions") && pageSource.includes("savePlayerSaveData") && !pageSource.includes("applyBattleRewardSummaryToPlayerSaveData") && !pageSource.includes("createBattleRewardResultFromSummary"));
assertScenario("Battle return state should complete the current exploration event before transition", sceneSource.includes("advanceExplorationPhase(state, { type: \"event-complete\" }, definition)") && sceneSource.includes("initialState") && pageSource.includes("returnState: ExplorationState") && pageSource.includes('source: "exploration"'));
assertScenario("Exploration completion should return to RecipeMap and Sakura branch should enter existing 3D SakuraRoadScene", sceneSource.includes("state.phase !== \"leaving\"") && sceneSource.includes("onComplete?.(definition.id)") && pageSource.includes("handleStartSakuraRoadFromExploration") && pageSource.includes("SAKURA_ROAD_DEFINITION.initialMapId") && pageSource.includes('type: "sakura-road"') && pageSource.includes("<SakuraRoadScene") && pageSource.includes("handleCompleteExploration") && pageSource.includes('setGameView({ type: "recipe-map" })'));
assertScenario("Exploration Battle completion should return victory to saved exploration state and route defeat to FoodTown TODO", pageSource.includes("gameView.battleInput.source === \"exploration\"") && pageSource.includes("result.outcome === \"victory\"") && pageSource.includes("returnState.areaId") && pageSource.includes("Replace this temporary defeat/surrender route"));
assertScenario("Companion join request should resolve one formal candidate by injected random", companionJoinRequestFirst.foodId === "food_white_rice" && companionJoinRequestLast.foodId === "food_vegetables");
assertScenario("Companion join should add exactly one owned FoodInstance", companionJoinResult.nextPlayerSaveData.ownedFoods.length === companionJoinSaveData.ownedFoods.length + 1 && companionJoinResult.joinedFoodInstance.foodId === "food_white_rice");
assertScenario("Companion join should allow same FoodId as a distinct FoodInstance", companionJoinResult.nextPlayerSaveData.ownedFoods.filter((food) => food.foodId === "food_white_rice").length === 2 && companionJoinResult.nextPlayerSaveData.ownedFoods.some((food) => food.instanceId === "food_instance_white_rice_joined"));
assertScenario("Companion join should create a unique instance id and reject duplicates", (() => {
  try {
    companionJoinModule.applyExplorationCompanionJoin({
      createdAt: "2026-01-02T00:00:00.000Z",
      foodDefinitions: companionJoinFoodDefinitions,
      foodId: "food_fish",
      newFoodInstanceId: "food_instance_hero",
      playerSaveData: companionJoinSaveData,
    });
    return false;
  } catch {
    return true;
  }
})());
assertScenario("Companion join should use existing level one generation spec", companionJoinResult.joinedFoodInstance.level === 1 && companionJoinResult.joinedFoodInstance.experience === 0 && companionJoinResult.joinedFoodInstance.progressionStatBonuses.hp === 0 && companionJoinResult.joinedFoodInstance.knownMoveIds.join(",") === "move_rice_shot");
assertScenario("Companion join should register discovery through owned food helper without duplicating existing discoveries", companionJoinResult.nextPlayerSaveData.discoveredFoodIds.filter((id) => id === "food_white_rice").length === 1 && companionJoinVegetableResult.nextPlayerSaveData.discoveredFoodIds.includes("food_vegetables"));
assertScenario("Choosing not to join should leave PlayerSaveData unchanged by not invoking join logic", JSON.stringify(companionJoinSaveData) === companionJoinNoJoinSnapshot && overlaySource.includes('selectedChoice?.id === "invite"') && !overlaySource.includes('selectedChoice?.id === "leave"'));
assertScenario("Companion join should guard against repeated prompt execution", overlaySource.includes("hasResolvedPromptRef") && overlaySource.includes("hasResolvedPromptRef.current = true") && overlaySource.includes("createExplorationCompanionJoinRequest"));
assertScenario("Companion join should reuse existing FoodInstance and OwnedFoods helpers", companionJoinSource.includes("createLevelOneFoodInstance") && companionJoinSource.includes("addOwnedFoodInstanceToPlayerSaveData") && companionJoinSource.includes("MAX_OWNED_FOOD_COUNT"));
assertScenario("Companion join should save PlayerSaveData through page storage path once per request", pageSource.includes("handleExplorationCompanionJoinRequest") && pageSource.includes("applyExplorationCompanionJoin") && pageSource.includes("savePlayerSaveData") && pageSource.includes("onCompanionJoinRequest={handleExplorationCompanionJoinRequest}"));
assertScenario("Exploration FE reward should save PlayerSaveData through page storage path once per request", pageSource.includes("handleExplorationFeRewardRequest") && pageSource.includes("applyExplorationFeReward") && pageSource.includes("onFeRewardRequest={handleExplorationFeRewardRequest}") && overlaySource.includes("eventResult.feReward") && overlaySource.includes("onFeRewardRequest?.(eventResult.feReward)"));
assertScenario("Exploration FE reward should share prompt execution guard against repeated input", overlaySource.includes("hasResolvedPromptRef") && overlaySource.includes("if (hasResolvedPromptRef.current) return;"));
assertScenario("Exploration screen should not own PlayerSaveData storage or direct owned food mutation", !sceneSource.includes("PlayerSaveData") && !overlaySource.includes("PlayerSaveData") && !overlaySource.includes("ownedFoods") && !overlaySource.includes("savePlayerSaveData") && !overlaySource.includes("applyExplorationFeReward"));
assertScenario("Background should preserve progress between events and avoid React frame rendering", backgroundSource.includes("--exploration-scroll-from") && backgroundSource.includes("--exploration-scroll-to") && backgroundSource.includes("translate3d") && sceneSource.includes("state.currentStepIndex * definition.walkingSegmentScrollDistancePercent"));
assertScenario("Exploration implementation files should exist", [
  "features/exploration/components/ExplorationEventOverlay.tsx",
  "features/exploration/components/ExplorationEventContent.tsx",
  "features/exploration/components/ExplorationEventChoiceList.tsx",
  "features/exploration/data/explorationEventDefinitions.ts",
  "features/exploration/data/explorationEventTables.ts",
  "features/exploration/data/explorationFixedEventDefinitions.ts",
  "features/exploration/data/explorationNothingEventDefinitions.ts",
  "features/exploration/logic/applyExplorationFeReward.ts",
  "features/exploration/logic/explorationBattleGateway.ts",
  "features/exploration/logic/explorationCompanionJoin.ts",
  "features/exploration/logic/explorationEventResult.ts",
  "features/exploration/logic/explorationEventResolver.ts",
  "features/exploration/logic/weightedEventResolver.ts",
].every((path) => existsSync(resolve(root, path))));
assertScenario("No alert should be used for exploration events", !overlaySource.includes("alert(") && !sceneSource.includes("alert("));

console.log("Exploration validation report");
console.log(`Areas: ${definitions.length}`);
console.log(`Events: ${allEvents.length}`);
console.log(`Nothing events: ${nothingEvents.length}`);
console.log(`Exploration validation issues: ${errors.length}`);

if (errors.length > 0) {
  console.log("");
  for (const error of errors) console.log(`- ${error}`);
  process.exit(1);
}

console.log("");
console.log("Exploration validation passed.");

