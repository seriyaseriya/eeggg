import { existsSync, readFileSync } from "node:fs";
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
    Map,
    Math,
    module: commonJsModule,
    Number,
    RangeError,
    Set,
    String,
    ...contextValues,
  };
  vm.runInNewContext(output, context, { filename: relativePath });
  return commonJsModule.exports;
};

const idPrelude = `
const foodId = (value) => value;
const foodInstanceId = (value) => value;
const moveId = (value) => value;
const recipeId = (value) => value;
const experienceTableId = (value) => value;
const growthCurveId = (value) => value;
`;

const errors = [];

const assertScenario = (label, condition) => {
  if (!condition) errors.push(label);
};

const expectThrows = (label, fn) => {
  try {
    fn();
    errors.push(`${label}: expected an error.`);
  } catch (error) {
    if (!(error instanceof RangeError)) {
      errors.push(`${label}: expected RangeError, got ${error?.constructor?.name ?? typeof error}.`);
    }
  }
};

const cloneJson = (value) => JSON.parse(JSON.stringify(value));
const asJson = (value) => JSON.stringify(value);

const experienceModule = loadTypeScriptModule("features/food/logic/experience.ts");
const levelRewardsModule = loadTypeScriptModule("features/food/logic/levelRewards.ts");
const growthModule = loadTypeScriptModule("features/food/logic/growth.ts", "", {
  addFoodStats: levelRewardsModule.addFoodStats,
  getEarnedLevelRewardSummary: levelRewardsModule.getEarnedLevelRewardSummary,
  getLevelFromExperience: experienceModule.getLevelFromExperience,
});
const foodsModule = loadTypeScriptModule("features/food/data/foods.ts", idPrelude);
const dungeonEncountersModule = loadTypeScriptModule("features/dungeon/data/dungeonEncounters.ts", idPrelude);
const experienceTablesModule = loadTypeScriptModule("features/food/data/experienceTables.ts", idPrelude);
const growthCurvesModule = loadTypeScriptModule("features/food/data/growthCurves.ts", idPrelude);
const movesModule = loadTypeScriptModule("features/battle/data/moves.ts", idPrelude, {
  foodCatalog: foodsModule.foodCatalog,
});
const createBattleStateModule = loadTypeScriptModule("features/battle/logic/createBattleState.ts", "", {
  getCurrentFoodStats: growthModule.getCurrentFoodStats,
  getLevelFromExperience: experienceModule.getLevelFromExperience,
});
const battleLogModule = loadTypeScriptModule("features/battle/logic/battleLog.ts");
const actionSelectionModule = loadTypeScriptModule("features/battle/logic/battleActionSelection.ts");
const actionQueueModule = loadTypeScriptModule("features/battle/logic/createBattleActionQueue.ts");
const beginActionResolutionModule = loadTypeScriptModule("features/battle/logic/beginBattleActionResolution.ts", "", {
  areAllPlayerActionsSelected: actionSelectionModule.areAllPlayerActionsSelected,
  createBattleActionQueue: actionQueueModule.createBattleActionQueue,
});
const typeEffectivenessModule = loadTypeScriptModule("features/battle/logic/getTypeEffectiveness.ts");
const typeEffectivenessAgainstAttributesModule = loadTypeScriptModule(
  "features/battle/logic/getTypeEffectivenessAgainstAttributes.ts",
  "",
  {
    getTypeEffectiveness: typeEffectivenessModule.getTypeEffectiveness,
  },
);
const normalAttackModule = loadTypeScriptModule("features/battle/logic/calculateNormalAttack.ts", "", {
  getTypeEffectiveness: typeEffectivenessModule.getTypeEffectiveness,
});
const battleRestModule = loadTypeScriptModule("features/battle/logic/battleRest.ts");
const { BATTLE_REST_DURATION_TURNS } = battleRestModule;
const applyNormalAttackResultModule = loadTypeScriptModule("features/battle/logic/applyNormalAttackResult.ts", "", {
  BATTLE_REST_DURATION_TURNS,
});
const applyGuardActionModule = loadTypeScriptModule("features/battle/logic/applyGuardAction.ts");
const applyMoveSpCostModule = loadTypeScriptModule("features/battle/logic/applyMoveSpCost.ts");
const moveEffectCategoryModule = loadTypeScriptModule("features/battle/logic/getMoveEffectCategory.ts");
const moveDamageModule = loadTypeScriptModule("features/battle/logic/calculateMoveDamage.ts", "", {
  calculateBattleDamage: normalAttackModule.calculateBattleDamage,
  getTypeEffectiveness: typeEffectivenessModule.getTypeEffectiveness,
  getMoveEffectCategory: moveEffectCategoryModule.getMoveEffectCategory,
});
const moveHealModule = loadTypeScriptModule("features/battle/logic/calculateMoveHeal.ts", "", {
  getMoveEffectCategory: moveEffectCategoryModule.getMoveEffectCategory,
});
const moveStatStageModule = loadTypeScriptModule("features/battle/logic/calculateMoveStatStage.ts", "", {
  getMoveEffectCategory: moveEffectCategoryModule.getMoveEffectCategory,
});
const moveSupportModule = loadTypeScriptModule("features/battle/logic/calculateMoveSupport.ts", "", {
  getMoveEffectCategory: moveEffectCategoryModule.getMoveEffectCategory,
});
const enemyActionsModule = loadTypeScriptModule("features/battle/logic/createEnemyBattleActions.ts", "", {
  getMoveEffectCategory: moveEffectCategoryModule.getMoveEffectCategory,
});
const roundActionQueueModule = loadTypeScriptModule("features/battle/logic/createRoundActionQueue.ts");
const applyMoveDamageResultModule = loadTypeScriptModule("features/battle/logic/applyMoveDamageResult.ts", "", {
  BATTLE_REST_DURATION_TURNS,
});
const applyMoveHealResultModule = loadTypeScriptModule("features/battle/logic/applyMoveHealResult.ts");
const applyMoveStatStageResultModule = loadTypeScriptModule("features/battle/logic/applyMoveStatStageResult.ts");
const applyMoveSupportResultModule = loadTypeScriptModule("features/battle/logic/applyMoveSupportResult.ts");
const applyBattleSurrenderResultModule = loadTypeScriptModule("features/battle/logic/applyBattleSurrenderResult.ts");
const endBattleTurnModule = loadTypeScriptModule("features/battle/logic/endBattleTurn.ts");
const battleResultModule = loadTypeScriptModule("features/battle/logic/evaluateBattleResult.ts");
const battleDefeatPenaltyModule = loadTypeScriptModule("features/battle/logic/calculateBattleDefeatPenalty.ts");
const battleRewardSummaryModule = loadTypeScriptModule("features/battle/logic/createBattleRewardSummary.ts");
const battleGrowthResultViewModelModule = loadTypeScriptModule("features/battle/logic/createBattleGrowthResultViewModel.ts");
const battleRewardViewModelModule = loadTypeScriptModule("features/battle/logic/createBattleRewardViewModel.ts");
const resolveNextBattleActionModule = loadTypeScriptModule("features/battle/logic/resolveNextBattleAction.ts", "", {
  applyGuardAction: applyGuardActionModule.applyGuardAction,
  applyMoveDamageResult: applyMoveDamageResultModule.applyMoveDamageResult,
  applyMoveHealResult: applyMoveHealResultModule.applyMoveHealResult,
  applyMoveSpCost: applyMoveSpCostModule.applyMoveSpCost,
  applyMoveStatStageResult: applyMoveStatStageResultModule.applyMoveStatStageResult,
  applyMoveSupportResult: applyMoveSupportResultModule.applyMoveSupportResult,
  applyNormalAttackResult: applyNormalAttackResultModule.applyNormalAttackResult,
  applyBattleSurrenderResult: applyBattleSurrenderResultModule.applyBattleSurrenderResult,
  applyBattleLogEntries: battleLogModule.applyBattleLogEntries,
  calculateMoveDamage: moveDamageModule.calculateMoveDamage,
  calculateMoveHeal: moveHealModule.calculateMoveHeal,
  calculateMoveStatStage: moveStatStageModule.calculateMoveStatStage,
  calculateMoveSupport: moveSupportModule.calculateMoveSupport,
  calculateNormalAttack: normalAttackModule.calculateNormalAttack,
  createGuardStartedBattleLogEntry: battleLogModule.createGuardStartedBattleLogEntry,
  createSurrenderedBattleLogEntry: battleLogModule.createSurrenderedBattleLogEntry,
  createMoveDamageBattleLogEntries: battleLogModule.createMoveDamageBattleLogEntries,
  createMoveEvasionUpBattleLogEntries: battleLogModule.createMoveEvasionUpBattleLogEntries,
  createMoveHealBattleLogEntries: battleLogModule.createMoveHealBattleLogEntries,
  createMoveSpRecoveryBattleLogEntries: battleLogModule.createMoveSpRecoveryBattleLogEntries,
  createMoveStatStageBattleLogEntries: battleLogModule.createMoveStatStageBattleLogEntries,
  createNormalAttackBattleLogEntries: battleLogModule.createNormalAttackBattleLogEntries,
  getMoveEffectCategory: moveEffectCategoryModule.getMoveEffectCategory,
  getTypeEffectivenessAgainstAttributes: typeEffectivenessAgainstAttributesModule.getTypeEffectivenessAgainstAttributes,
});
const advanceBattleActionResolutionModule = loadTypeScriptModule(
  "features/battle/logic/advanceBattleActionResolution.ts",
  "",
  {
    applyBattleLogEntries: battleLogModule.applyBattleLogEntries,
    createBattleResultBattleLogEntries: battleLogModule.createBattleResultBattleLogEntries,
    createExpiredEvasionUpBattleLogEntries: battleLogModule.createExpiredEvasionUpBattleLogEntries,
    createExpiredStatStageBattleLogEntries: battleLogModule.createExpiredStatStageBattleLogEntries,
    createRestRecoveredBattleLogEntries: battleLogModule.createRestRecoveredBattleLogEntries,
    endBattleTurn: endBattleTurnModule.endBattleTurn,
    evaluateAndApplyBattleResult: battleResultModule.evaluateAndApplyBattleResult,
    resolveNextBattleAction: resolveNextBattleActionModule.resolveNextBattleAction,
  },
);
const runBattleTurnModule = loadTypeScriptModule("features/battle/logic/runBattleTurn.ts", "", {
  applyBattleLogEntries: battleLogModule.applyBattleLogEntries,
  createBattleResultBattleLogEntries: battleLogModule.createBattleResultBattleLogEntries,
  createExpiredEvasionUpBattleLogEntries: battleLogModule.createExpiredEvasionUpBattleLogEntries,
  createExpiredStatStageBattleLogEntries: battleLogModule.createExpiredStatStageBattleLogEntries,
  createRestRecoveredBattleLogEntries: battleLogModule.createRestRecoveredBattleLogEntries,
  endBattleTurn: endBattleTurnModule.endBattleTurn,
  evaluateAndApplyBattleResult: battleResultModule.evaluateAndApplyBattleResult,
  getMoveEffectCategory: moveEffectCategoryModule.getMoveEffectCategory,
  resolveNextBattleAction: resolveNextBattleActionModule.resolveNextBattleAction,
});
const runBattleRoundModule = loadTypeScriptModule("features/battle/logic/runBattleRound.ts", "", {
  createBattleActionQueue: actionQueueModule.createBattleActionQueue,
  createEnemyBattleActions: enemyActionsModule.createEnemyBattleActions,
  createRoundActionQueue: roundActionQueueModule.createRoundActionQueue,
  runBattleTurn: runBattleTurnModule.runBattleTurn,
});
const battleLogPresentationCueModule = loadTypeScriptModule("features/battle/logic/createBattleLogPresentationCue.ts");
const battleLogViewModelModule = loadTypeScriptModule("features/battle/logic/createBattleLogViewModelEntries.ts", "", {
  createBattleLogPresentationCue: battleLogPresentationCueModule.createBattleLogPresentationCue,
});
const viewModelModule = loadTypeScriptModule("features/battle/logic/getBattleViewModel.ts", "", {
  createBattleLogViewModelEntries: battleLogViewModelModule.createBattleLogViewModelEntries,
});
const battleAdvanceKindModule = loadTypeScriptModule("features/battle/components/getBattleAdvanceKind.ts");
const damageNumberPresentationModule = loadTypeScriptModule("features/battle/components/getDamageNumberPresentation.ts");
const healNumberPresentationModule = loadTypeScriptModule("features/battle/components/getHealNumberPresentation.ts");
const spRecoveryNumberPresentationModule = loadTypeScriptModule("features/battle/components/getSpRecoveryNumberPresentation.ts");
const battleCameraPresentationModule = loadTypeScriptModule("features/battle/components/getBattleCameraPresentation.ts");
const battleResultPresentationModule = loadTypeScriptModule("features/battle/components/getBattleResultPresentation.ts");
const visibleBattleLogsModule = loadTypeScriptModule("features/battle/components/getVisibleBattleLogs.ts");
const selectableTargetsModule = loadTypeScriptModule("features/battle/logic/getSelectableTargets.ts");
const foodTownMovementModule = loadTypeScriptModule("features/food-town/logic/foodTownMovement.ts");

const { foodCatalog } = foodsModule;
const { experienceTables } = experienceTablesModule;
const { growthCurves } = growthCurvesModule;
const moveDefinitions = movesModule.sampleMoveDefinitions;
const { createBattleState } = createBattleStateModule;
const {
  appendBattleLog,
  appendBattleLogs,
  applyBattleLogEntries,
  applyBattleLogs,
  createAttackStartedBattleLogEntry,
  createBattleStartBattleLogEntry,
  createBattleResultBattleLogEntries,
  createCriticalBattleLogEntry,
  createDamageBattleLogEntry,
  createDefeatBattleLogEntry,
  createEvasionUpDurationRefreshedBattleLogEntry,
  createEvasionUpExpiredBattleLogEntry,
  createEvasionUpStartedBattleLogEntry,
  createExpiredEvasionUpBattleLogEntries,
  createExpiredStatStageBattleLogEntries,
  createGuardStartedBattleLogEntry,
  createHealBattleLogEntry,
  createMoveUsedBattleLogEntry,
  createMoveDamageBattleLogEntries,
  createMoveEvasionUpBattleLogEntries,
  createMoveHealBattleLogEntries,
  createMoveSpRecoveryBattleLogEntries,
  createMoveStatStageBattleLogEntries,
  createMissBattleLogEntry,
  createNormalAttackBattleLogEntries,
  createNoEffectBattleLogEntry,
  createRestRecoveredBattleLogEntries,
  createRestRecoveredBattleLogEntry,
  createRestStartedBattleLogEntry,
  createNotVeryEffectiveBattleLogEntry,
  createEvadedBattleLogEntry,
  createStatStageChangedBattleLogEntry,
  createStatStageDurationRefreshedBattleLogEntry,
  createStatStageExpiredBattleLogEntry,
  createSpRecoveredBattleLogEntry,
  createSurrenderedBattleLogEntry,
  createSuperEffectiveBattleLogEntry,
  createTurnEndBattleLogEntry,
  createTurnStartBattleLogEntry,
  createVictoryBattleLogEntry,
} = battleLogModule;
const {
  areAllPlayerActionsSelected,
  beginPlayerCommandSelection,
  getNextPlayerCombatantToSelect,
  removeLastPlayerBattleAction,
  selectPlayerBattleAction,
} = actionSelectionModule;
const { createBattleActionQueue } = actionQueueModule;
const { beginBattleActionResolution } = beginActionResolutionModule;
const { calculateNormalAttack, getBattleStatStageMultiplier } = normalAttackModule;
const { applyNormalAttackResult } = applyNormalAttackResultModule;
const { applyGuardAction } = applyGuardActionModule;
const { applyMoveSpCost } = applyMoveSpCostModule;
const { getMoveEffectCategory } = moveEffectCategoryModule;
const { getTypeEffectiveness } = typeEffectivenessModule;
const { getTypeEffectivenessAgainstAttributes } = typeEffectivenessAgainstAttributesModule;
const { calculateMoveDamage } = moveDamageModule;
const { calculateMoveHeal } = moveHealModule;
const { calculateMoveStatStage } = moveStatStageModule;
const { calculateMoveSupport } = moveSupportModule;
const { createEnemyBattleActions } = enemyActionsModule;
const { createEnemyBattleActionQueue, createRoundActionQueue, mergeBattleActionQueues } = roundActionQueueModule;
const { applyMoveDamageResult } = applyMoveDamageResultModule;
const { applyMoveHealResult } = applyMoveHealResultModule;
const { applyMoveStatStageResult } = applyMoveStatStageResultModule;
const { applyMoveSupportResult } = applyMoveSupportResultModule;
const { applyBattleSurrenderResult } = applyBattleSurrenderResultModule;
const { endBattleTurn } = endBattleTurnModule;
const { applyBattleResult, evaluateAndApplyBattleResult, evaluateBattleResult } = battleResultModule;
const { calculateBattleDefeatPenalty, createBattleDefeatPenaltyViewModel } = battleDefeatPenaltyModule;
const { createBattleRewardSummary } = battleRewardSummaryModule;
const { createBattleGrowthResultViewModels } = battleGrowthResultViewModelModule;
const { createBattleRewardViewModel } = battleRewardViewModelModule;
const { resolveNextBattleAction } = resolveNextBattleActionModule;
const { advanceBattleActionResolution, canResolveQueuedBattleAction, endBattleActionResolutionTurn } = advanceBattleActionResolutionModule;
const { runBattleTurn } = runBattleTurnModule;
const { runBattleRound } = runBattleRoundModule;
const { createBattleLogPresentationCue } = battleLogPresentationCueModule;
const { createBattleLogViewModelEntries, createBattleLogViewModelEntry } = battleLogViewModelModule;
const { getBattleViewModel } = viewModelModule;
const { getBattleAdvanceKind } = battleAdvanceKindModule;
const { getDamageNumberPresentation } = damageNumberPresentationModule;
const { getHealNumberPresentation } = healNumberPresentationModule;
const { getSpRecoveryNumberPresentation } = spRecoveryNumberPresentationModule;
const { getBattleAdvancedActorId, getBattleCameraPresentation } = battleCameraPresentationModule;
const { getBattleResultPresentation } = battleResultPresentationModule;
const { getCurrentVisibleBattleLog, getNextVisibleLogCount, getVisibleBattleLogs, hasPendingBattleLogs, normalizeVisibleLogCount } = visibleBattleLogsModule;
const { getSelectableTargets } = selectableTargetsModule;

const experienceTablesById = new Map(experienceTables.map((table) => [table.id, table]));
const growthCurvesById = new Map(growthCurves.map((curve) => [curve.id, curve]));

const zeroStats = () => ({
  hp: 0,
  attack: 0,
  defense: 0,
  sp: 0,
});

const timedStage = (stage, remainingTurns = stage === 0 ? 0 : 3) => ({
  stage,
  remainingTurns,
});

const firstMoveId = (foodDefinition) => foodDefinition.levelRewards.find((reward) => reward.kind === "move")?.moveId;

const createFoodInstance = (foodDefinition, instanceId, experience = 0) => ({
  instanceId,
  foodId: foodDefinition.id,
  level: 1,
  experience,
  stats: {
    hp: 999,
    attack: 999,
    defense: 999,
    sp: 999,
  },
  progressionStatBonuses: zeroStats(),
  inheritedStatBonuses: zeroStats(),
  knownMoveIds: [firstMoveId(foodDefinition)],
  modifierIds: [],
  miracleCookingCount: 0,
  parentInstanceIds: [],
  createdAt: "2026-07-10T00:00:00.000Z",
  isHero: false,
});

const createEnemyInput = (foodDefinition, instanceId, experience = 0) => ({
  instanceId,
  foodId: foodDefinition.id,
  experience,
  inheritedStatBonuses: zeroStats(),
  knownMoveIds: [firstMoveId(foodDefinition)],
});

const basePlayerParty = [
  createFoodInstance(foodCatalog[0], "battle_player_1"),
  createFoodInstance(foodCatalog[1], "battle_player_2"),
  createFoodInstance(foodCatalog[2], "battle_player_3"),
];
const baseEnemyParty = [
  createEnemyInput(foodCatalog[3], "battle_enemy_1"),
  createEnemyInput(foodCatalog[4], "battle_enemy_2"),
  createEnemyInput(foodCatalog[5], "battle_enemy_3"),
];

const baseInput = {
  battleId: "battle_validation",
  battleType: "normal",
  firstSide: "player",
  playerParty: basePlayerParty,
  enemyParty: baseEnemyParty,
  foodDefinitions: foodCatalog,
  moveDefinitions,
  experienceTables,
  growthCurves,
};

const basePlayerPartyBefore = asJson(basePlayerParty);
const baseEnemyPartyBefore = asJson(baseEnemyParty);
const state = createBattleState(baseInput);

assertScenario("player 3 combatants should be created", state.playerCombatants.length === 3);
assertScenario("enemy 3 combatants should be created", state.enemyCombatants.length === 3);
assertScenario("player party order should be preserved", state.playerCombatants[1].instanceId === "battle_player_2");
assertScenario("enemy party order should be preserved", state.enemyCombatants[2].instanceId === "battle_enemy_3");
assertScenario("partyIndex should start at 0", state.playerCombatants[0].partyIndex === 0);
assertScenario("partyIndex should follow input order", state.enemyCombatants[2].partyIndex === 2);
assertScenario("combatant name should come from FoodDefinition", state.playerCombatants[0].name === foodCatalog[0].name);
assertScenario(
  "combatant spritePath should come from FoodDefinition",
  state.playerCombatants[0].spritePath === foodCatalog[0].spritePath,
);
assertScenario(
  "knownMoveIds should be copied",
  state.playerCombatants[0].knownMoveIds[0] === basePlayerParty[0].knownMoveIds[0],
);
assertScenario("maxHp and currentHp should match at battle start", state.playerCombatants[0].maxHp === state.playerCombatants[0].currentHp);
assertScenario("maxSp and currentSp should match at battle start", state.playerCombatants[0].maxSp === state.playerCombatants[0].currentSp);
assertScenario("rest should be inactive initially", state.playerCombatants[0].rest.isResting === false);
assertScenario("rest remaining turns should be 0 initially", state.playerCombatants[0].rest.remainingTurns === 0);
assertScenario("attack stage should be 0 initially", state.playerCombatants[0].statStages.attack.stage === 0);
assertScenario("attack stage turns should be 0 initially", state.playerCombatants[0].statStages.attack.remainingTurns === 0);
assertScenario("defense stage should be 0 initially", state.playerCombatants[0].statStages.defense.stage === 0);
assertScenario("defense stage turns should be 0 initially", state.playerCombatants[0].statStages.defense.remainingTurns === 0);
assertScenario("guard should be inactive initially", state.playerCombatants[0].guard.isActive === false);
assertScenario("evasionUp should be inactive initially", state.playerCombatants[0].evasionUp.isActive === false);
assertScenario("phase should be intro initially", state.phase === "intro");
assertScenario("turnNumber should be 1 initially", state.turnNumber === 1);
assertScenario("result should be ongoing initially", state.result.status === "ongoing");
assertScenario("selectedActions should be empty initially", state.selectedActions.length === 0);
assertScenario("logs should be empty initially", state.logs.length === 0);
assertScenario("firstSide player should set currentSide player", state.currentSide === "player");
assertScenario("missing FoodDefinition attributes should become no attributes", state.playerCombatants[0].attributes.length === 0);
assertScenario("player party input should not be mutated", asJson(basePlayerParty) === basePlayerPartyBefore);
assertScenario("enemy party input should not be mutated", asJson(baseEnemyParty) === baseEnemyPartyBefore);

const attackLog = createAttackStartedBattleLogEntry(state.playerCombatants[0].instanceId, state.enemyCombatants[0].instanceId);
const moveLogTargetIds = [state.enemyCombatants[0].instanceId];
const moveLog = createMoveUsedBattleLogEntry({
  actorId: state.playerCombatants[0].instanceId,
  moveId: state.playerCombatants[0].knownMoveIds[0],
  targetIds: moveLogTargetIds,
});
const damageLog = createDamageBattleLogEntry(state.enemyCombatants[0].instanceId, 15);
const healLog = createHealBattleLogEntry(state.playerCombatants[0].instanceId, 20);
const spRecoveredLog = createSpRecoveredBattleLogEntry(state.playerCombatants[0].instanceId, 4);
const evasionUpStartedLog = createEvasionUpStartedBattleLogEntry(state.playerCombatants[0].instanceId, 3);
const evasionUpDurationLog = createEvasionUpDurationRefreshedBattleLogEntry({
  targetId: state.playerCombatants[0].instanceId,
  previousRemainingTurns: 1,
  nextRemainingTurns: 3,
});
const statStageLog = createStatStageChangedBattleLogEntry({
  targetId: state.playerCombatants[0].instanceId,
  stat: "attack",
  previousStage: 0,
  nextStage: 1,
  stagesApplied: 1,
});
const statStageDurationLog = createStatStageDurationRefreshedBattleLogEntry({
  targetId: state.playerCombatants[0].instanceId,
  stat: "attack",
  stage: 2,
  previousRemainingTurns: 1,
  nextRemainingTurns: 3,
});
const guardLog = createGuardStartedBattleLogEntry(state.playerCombatants[0].instanceId);
const restStartedLog = createRestStartedBattleLogEntry(state.enemyCombatants[0].instanceId);
const restRecoveredLog = createRestRecoveredBattleLogEntry(state.playerCombatants[0].instanceId, 12);
const battleStartLog = createBattleStartBattleLogEntry();
const turnStartLog = createTurnStartBattleLogEntry(1);
const turnEndLog = createTurnEndBattleLogEntry(1);
const victoryLog = createVictoryBattleLogEntry();
const defeatLog = createDefeatBattleLogEntry();
const surrenderedLog = createSurrenderedBattleLogEntry();
assertScenario("attack log should be structured", attackLog.type === "attack-started" && attackLog.actorId === state.playerCombatants[0].instanceId);
assertScenario("move log should copy target ids", moveLog.type === "move-used" && moveLog.targetIds !== moveLogTargetIds && moveLog.targetIds[0] === moveLogTargetIds[0]);
assertScenario("damage log should keep numeric value", damageLog.type === "damage" && damageLog.value === 15);
assertScenario("heal log should keep numeric value", healLog.type === "heal" && healLog.value === 20);
assertScenario("SP recovered log should keep positive value", spRecoveredLog.type === "sp-recovered" && spRecoveredLog.value === 4);
assertScenario("evasion up started log should keep remaining turns", evasionUpStartedLog.type === "evasion-up-started" && evasionUpStartedLog.remainingTurns === 3);
assertScenario("evasion up duration log should keep previous and next turns", evasionUpDurationLog.type === "evasion-up-duration-refreshed" && evasionUpDurationLog.previousRemainingTurns === 1 && evasionUpDurationLog.nextRemainingTurns === 3);
assertScenario("stat stage log should keep stage data", statStageLog.type === "stat-stage-changed" && statStageLog.nextStage === 1);
assertScenario("stat stage duration log should keep duration data", statStageDurationLog.type === "stat-stage-duration-refreshed" && statStageDurationLog.previousRemainingTurns === 1 && statStageDurationLog.nextRemainingTurns === 3);
assertScenario("guard log should keep actor", guardLog.type === "guard-started" && guardLog.actorId === state.playerCombatants[0].instanceId);
assertScenario("guard log should not include target, move, value, message, or id", !("targetId" in guardLog) && !("moveId" in guardLog) && !("value" in guardLog) && !("message" in guardLog) && !("id" in guardLog));
assertScenario("rest logs should keep target and recovered HP", restStartedLog.type === "rest-started" && restRecoveredLog.recoveredHp === 12);
assertScenario("battle lifecycle logs should be structured", battleStartLog.type === "battle-start" && turnStartLog.turnNumber === 1 && turnEndLog.turnNumber === 1);
assertScenario("result logs should be structured", victoryLog.type === "victory" && defeatLog.type === "defeat" && surrenderedLog.type === "surrendered");
assertScenario("victory log should not include result metadata", asJson(Object.keys(victoryLog).sort()) === asJson(["type"]));
assertScenario("defeat log should not include result metadata", asJson(Object.keys(defeatLog).sort()) === asJson(["type"]));
assertScenario("surrendered log should not include result metadata", asJson(Object.keys(surrenderedLog).sort()) === asJson(["type"]));
assertScenario("log entries should not include UI message", !("message" in attackLog) && !("message" in damageLog));
assertScenario("log entries should not include React ids", !("id" in attackLog) && !("id" in moveLog));

const resultLogPrevious = { status: "ongoing" };
const resultLogVictoryNext = { status: "victory" };
const resultLogDefeatNext = { status: "defeat" };
const resultLogPreviousBefore = asJson(resultLogPrevious);
const resultLogVictoryBefore = asJson(resultLogVictoryNext);
const victoryResultLogs = createBattleResultBattleLogEntries({
  previousResult: resultLogPrevious,
  nextResult: resultLogVictoryNext,
});
const defeatResultLogs = createBattleResultBattleLogEntries({
  previousResult: resultLogPrevious,
  nextResult: resultLogDefeatNext,
});
assertScenario("battle result logs should create victory from confirmed result", victoryResultLogs.length === 1 && victoryResultLogs[0].type === "victory");
assertScenario("battle result logs should create defeat from confirmed result", defeatResultLogs.length === 1 && defeatResultLogs[0].type === "defeat");
assertScenario("battle result logs should not create logs for ongoing result", createBattleResultBattleLogEntries({ previousResult: resultLogPrevious, nextResult: { status: "ongoing" } }).length === 0);
assertScenario("battle result logs should not create logs for surrendered result", createBattleResultBattleLogEntries({ previousResult: resultLogPrevious, nextResult: { status: "surrendered" } }).length === 0);
assertScenario("battle result logs should not duplicate existing victory", createBattleResultBattleLogEntries({ previousResult: resultLogVictoryNext, nextResult: resultLogVictoryNext }).length === 0);
assertScenario("battle result logs should not duplicate existing defeat", createBattleResultBattleLogEntries({ previousResult: resultLogDefeatNext, nextResult: resultLogDefeatNext }).length === 0);
assertScenario("battle result logs should not mutate previous result", asJson(resultLogPrevious) === resultLogPreviousBefore);
assertScenario("battle result logs should not mutate next result", asJson(resultLogVictoryNext) === resultLogVictoryBefore);
const surrenderedViewLog = createBattleLogViewModelEntry({
  entry: surrenderedLog,
  index: 0,
  combatants: [...state.playerCombatants, ...state.enemyCombatants],
  moveDefinitions,
});
assertScenario("surrendered log ViewModel should use gentle text", surrenderedViewLog.plainText === "今回はここまでにしよう");
assertScenario("surrendered log ViewModel should use no presentation cue", surrenderedViewLog.presentation.kind === "none");

const rewardDefinition = { partyExperience: 120, earnedFe: 80 };
const rewardDefinitionBefore = asJson(rewardDefinition);
const victoryRewardSummary = createBattleRewardSummary({
  battleResult: { status: "victory" },
  rewardDefinition,
});
const victoryRewardViewModel = createBattleRewardViewModel(victoryRewardSummary);
assertScenario("battle reward summary should be generated only for victory", victoryRewardSummary.partyExperience === 120 && victoryRewardSummary.earnedFe === 80);
assertScenario("battle reward summary should not be generated for defeat", createBattleRewardSummary({ battleResult: { status: "defeat" }, rewardDefinition }) === null);
assertScenario("battle reward summary should not be generated for surrender", createBattleRewardSummary({ battleResult: { status: "surrendered" }, rewardDefinition }) === null);
assertScenario("battle reward summary should not be generated for ongoing battle", createBattleRewardSummary({ battleResult: { status: "ongoing" }, rewardDefinition }) === null);
assertScenario("battle reward summary should allow zero values", createBattleRewardSummary({ battleResult: { status: "victory" }, rewardDefinition: { partyExperience: 0, earnedFe: 0 } }).earnedFe === 0);
assertScenario("battle reward summary should not mutate reward definition", asJson(rewardDefinition) === rewardDefinitionBefore);
assertScenario("battle reward ViewModel should expose clear labels and plus-prefixed values", victoryRewardViewModel.experience.label.length > 0 && victoryRewardViewModel.experience.value === 120 && victoryRewardViewModel.experience.displayValue === "+120" && victoryRewardViewModel.fe.label === "FE" && victoryRewardViewModel.fe.value === 80 && victoryRewardViewModel.fe.displayValue === "+80");
assertScenario("battle reward ViewModel should default growth results to an empty list", Array.isArray(victoryRewardViewModel.growthResults) && victoryRewardViewModel.growthResults.length === 0);
expectThrows("battle reward summary should reject negative experience", () =>
  createBattleRewardSummary({ battleResult: { status: "victory" }, rewardDefinition: { partyExperience: -1, earnedFe: 1 } }),
);
expectThrows("battle reward summary should reject negative FE", () =>
  createBattleRewardSummary({ battleResult: { status: "victory" }, rewardDefinition: { partyExperience: 1, earnedFe: -1 } }),
);
expectThrows("battle reward summary should reject NaN experience", () =>
  createBattleRewardSummary({ battleResult: { status: "victory" }, rewardDefinition: { partyExperience: Number.NaN, earnedFe: 1 } }),
);
expectThrows("battle reward summary should reject infinite FE", () =>
  createBattleRewardSummary({ battleResult: { status: "victory" }, rewardDefinition: { partyExperience: 1, earnedFe: Number.POSITIVE_INFINITY } }),
);
expectThrows("battle reward summary should reject fractional values", () =>
  createBattleRewardSummary({ battleResult: { status: "victory" }, rewardDefinition: { partyExperience: 1.5, earnedFe: 1 } }),
);

const growthViewMoveA = {
  ...moveDefinitions[0],
  id: "move_growth_view_a",
  name: "Growth Move A",
};
const growthViewMoveB = {
  ...moveDefinitions[1],
  id: "move_growth_view_b",
  name: "Growth Move B",
};
const growthViewFoodA = {
  ...foodCatalog[0],
  id: "food_growth_view_a",
  name: "Growth Food A",
};
const growthViewFoodB = {
  ...foodCatalog[1],
  id: "food_growth_view_b",
  name: "Growth Food B",
};
const growthViewFoodC = {
  ...foodCatalog[2],
  id: "food_growth_view_c",
  name: "Growth Food C",
};
const growthFoodInstances = [
  {
    ...createFoodInstance(growthViewFoodA, "growth_view_a", 100),
    foodId: growthViewFoodA.id,
    level: 4,
  },
  {
    ...createFoodInstance(growthViewFoodB, "growth_view_b", 200),
    foodId: growthViewFoodB.id,
    level: 7,
  },
  {
    ...createFoodInstance(growthViewFoodC, "growth_view_c", 300),
    foodId: growthViewFoodC.id,
    level: 2,
  },
];
const growthRewardResult = {
  participantResults: [
    {
      instanceId: growthFoodInstances[1].instanceId,
      foodId: growthViewFoodB.id,
      experienceRate: 1,
      requestedExperience: 120,
      appliedExperience: 120,
      previousExperience: 200,
      nextExperience: 320,
      previousLevel: 7,
      nextLevel: 7,
      levelsGained: 0,
      newlyLearnedMoveIds: [],
      newlyEarnedStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 },
      newlyUnlockedEvolutionCandidates: [],
      reachedMaxLevel: false,
      wasAlreadyMaxLevel: false,
      experienceGain: {},
    },
    {
      instanceId: growthFoodInstances[0].instanceId,
      foodId: growthViewFoodA.id,
      experienceRate: 1,
      requestedExperience: 120,
      appliedExperience: 120,
      previousExperience: 100,
      nextExperience: 220,
      previousLevel: 4,
      nextLevel: 5,
      levelsGained: 1,
      newlyLearnedMoveIds: [growthViewMoveA.id, growthViewMoveB.id],
      newlyEarnedStatBonuses: { hp: 2, attack: 1, defense: 1, sp: 1 },
      newlyUnlockedEvolutionCandidates: [],
      reachedMaxLevel: false,
      wasAlreadyMaxLevel: false,
      experienceGain: {},
    },
  ],
  homeResults: [
    {
      instanceId: growthFoodInstances[2].instanceId,
      foodId: growthViewFoodC.id,
      experienceRate: 0.75,
      requestedExperience: 90,
      appliedExperience: 90,
      previousExperience: 300,
      nextExperience: 390,
      previousLevel: 2,
      nextLevel: 3,
      levelsGained: 1,
      newlyLearnedMoveIds: [],
      newlyEarnedStatBonuses: { hp: 9, attack: 9, defense: 9, sp: 9 },
      newlyUnlockedEvolutionCandidates: [],
      reachedMaxLevel: false,
      wasAlreadyMaxLevel: false,
      experienceGain: {},
    },
  ],
};
const growthInputsBefore = asJson({
  foodInstances: growthFoodInstances,
  rewardResult: growthRewardResult,
  foodDefinitions: [growthViewFoodA, growthViewFoodB, growthViewFoodC],
  moveDefinitions: [growthViewMoveA, growthViewMoveB],
});
const growthResultViewModels = createBattleGrowthResultViewModels({
  foodInstances: growthFoodInstances,
  rewardResult: growthRewardResult,
  foodDefinitions: [growthViewFoodA, growthViewFoodB, growthViewFoodC],
  moveDefinitions: [growthViewMoveA, growthViewMoveB],
  partyInstanceIds: [growthFoodInstances[0].instanceId, growthFoodInstances[1].instanceId],
});
assertScenario(
  "battle growth result ViewModel should preserve party order and exclude non-participants",
  growthResultViewModels.length === 2 &&
    growthResultViewModels[0].instanceId === growthFoodInstances[0].instanceId &&
    growthResultViewModels[1].instanceId === growthFoodInstances[1].instanceId &&
    !growthResultViewModels.some((viewModel) => viewModel.instanceId === growthFoodInstances[2].instanceId),
);
assertScenario(
  "battle growth result ViewModel should use existing reward experience and levels",
  growthResultViewModels[0].experienceGained.value === 120 &&
    growthResultViewModels[0].experienceGained.displayValue === "+120" &&
    growthResultViewModels[0].level.previous === 4 &&
    growthResultViewModels[0].level.next === 5 &&
    growthResultViewModels[0].level.leveledUp === true &&
    growthResultViewModels[0].level.displayValue === "Lv.4 → Lv.5" &&
    growthResultViewModels[1].level.leveledUp === false &&
    growthResultViewModels[1].level.displayValue === null,
);
assertScenario(
  "battle growth result ViewModel should use existing stat bonuses",
  growthResultViewModels[0].statIncreases.hp === 2 &&
    growthResultViewModels[0].statIncreases.attack === 1 &&
    growthResultViewModels[0].statIncreases.defense === 1 &&
    growthResultViewModels[0].statIncreases.sp === 1 &&
    growthResultViewModels[1].statIncreases.hp === 0,
);
assertScenario(
  "battle growth result ViewModel should resolve newly learned move names",
  growthResultViewModels[0].learnedMoveNames.join(",") === "Growth Move A,Growth Move B" &&
    growthResultViewModels[1].learnedMoveNames.length === 0,
);
assertScenario(
  "battle growth result ViewModel should resolve food names from FoodDefinition",
  growthResultViewModels[0].foodName === "Growth Food A" && growthResultViewModels[1].foodName === "Growth Food B",
);
assertScenario(
  "battle growth result ViewModel should not mutate inputs",
  asJson({
    foodInstances: growthFoodInstances,
    rewardResult: growthRewardResult,
    foodDefinitions: [growthViewFoodA, growthViewFoodB, growthViewFoodC],
    moveDefinitions: [growthViewMoveA, growthViewMoveB],
  }) === growthInputsBefore,
);
expectThrows("battle growth result ViewModel should reject missing food instance", () =>
  createBattleGrowthResultViewModels({
    foodInstances: growthFoodInstances.slice(1),
    rewardResult: growthRewardResult,
    foodDefinitions: [growthViewFoodA, growthViewFoodB],
    moveDefinitions: [growthViewMoveA, growthViewMoveB],
    partyInstanceIds: [growthFoodInstances[0].instanceId],
  }),
);
expectThrows("battle growth result ViewModel should reject missing move definition", () =>
  createBattleGrowthResultViewModels({
    foodInstances: growthFoodInstances,
    rewardResult: growthRewardResult,
    foodDefinitions: [growthViewFoodA, growthViewFoodB],
    moveDefinitions: [growthViewMoveA],
    partyInstanceIds: [growthFoodInstances[0].instanceId],
  }),
);
expectThrows("battle growth result ViewModel should reject reward and instance mismatch", () =>
  createBattleGrowthResultViewModels({
    foodInstances: [{ ...growthFoodInstances[0], level: 3 }, growthFoodInstances[1]],
    rewardResult: growthRewardResult,
    foodDefinitions: [growthViewFoodA, growthViewFoodB],
    moveDefinitions: [growthViewMoveA, growthViewMoveB],
    partyInstanceIds: [growthFoodInstances[0].instanceId],
  }),
);

const defeatPenalty100 = calculateBattleDefeatPenalty(100);
const defeatPenalty103 = calculateBattleDefeatPenalty(103);
const defeatPenaltyZero = calculateBattleDefeatPenalty(0);
const defeatPenaltyViewModel = createBattleDefeatPenaltyViewModel(defeatPenalty100);
const defeatPenaltyBefore = asJson(defeatPenalty100);
assertScenario("battle defeat penalty should lose 20 percent FE", defeatPenalty100.previousFe === 100 && defeatPenalty100.lostFe === 20 && defeatPenalty100.nextFe === 80);
assertScenario("battle defeat penalty should round fractional FE loss to an integer", defeatPenalty103.lostFe === 21 && defeatPenalty103.nextFe === 82);
assertScenario("battle defeat penalty should not make FE negative", defeatPenaltyZero.lostFe === 0 && defeatPenaltyZero.nextFe === 0);
assertScenario("battle defeat penalty ViewModel should expose a loss label and negative display", defeatPenaltyViewModel.lostFe.value === 20 && defeatPenaltyViewModel.lostFe.displayValue === "-20");
assertScenario("battle defeat penalty ViewModel should not mutate result", asJson(defeatPenalty100) === defeatPenaltyBefore);
expectThrows("battle defeat penalty should reject negative FE", () => calculateBattleDefeatPenalty(-1));
expectThrows("battle defeat penalty should reject NaN FE", () => calculateBattleDefeatPenalty(Number.NaN));
expectThrows("battle defeat penalty should reject infinite FE", () => calculateBattleDefeatPenalty(Number.POSITIVE_INFINITY));
expectThrows("battle defeat penalty should reject fractional FE", () => calculateBattleDefeatPenalty(10.5));
expectThrows("battle defeat penalty ViewModel should reject inconsistent result", () =>
  createBattleDefeatPenaltyViewModel({
    previousFe: 100,
    lostFe: 20,
    nextFe: 90,
  }),
);

const baseLogs = [battleStartLog, turnStartLog];
const baseLogsBefore = asJson(baseLogs);
const appendedLog = appendBattleLog(baseLogs, attackLog);
assertScenario("appendBattleLog should append one log", appendedLog.length === 3 && appendedLog[2].type === "attack-started");
assertScenario("appendBattleLog should preserve original order", appendedLog[0].type === "battle-start" && appendedLog[1].type === "turn-start");
assertScenario("appendBattleLog should return a new array", appendedLog !== baseLogs);
assertScenario("appendBattleLog should not mutate source logs", asJson(baseLogs) === baseLogsBefore);
const appendedLogs = appendBattleLogs(baseLogs, [damageLog, healLog]);
assertScenario("appendBattleLogs should append multiple logs in order", appendedLogs.map((log) => log.type).join(",") === "battle-start,turn-start,damage,heal");
assertScenario("appendBattleLogs should handle empty entries", appendBattleLogs(baseLogs, []).length === baseLogs.length);

const stateBeforeApplyLogs = asJson(state);
const appliedLogsState = applyBattleLogs(state, appendedLogs);
assertScenario("applyBattleLogs should replace logs", appliedLogsState.logs.length === appendedLogs.length);
assertScenario("applyBattleLogs should not mutate BattleState", asJson(state) === stateBeforeApplyLogs);
assertScenario("applyBattleLogs should preserve player combatants reference", appliedLogsState.playerCombatants === state.playerCombatants);
assertScenario("applyBattleLogs should preserve selectedActions reference", appliedLogsState.selectedActions === state.selectedActions);
assertScenario("applyBattleLogs should copy logs array", appliedLogsState.logs !== appendedLogs);
const appliedEntriesState = applyBattleLogEntries(appliedLogsState, [guardLog]);
assertScenario("applyBattleLogEntries should append to existing state logs", appliedEntriesState.logs.length === appliedLogsState.logs.length + 1 && appliedEntriesState.logs.at(-1)?.type === "guard-started");
assertScenario("log application should not add message or id", !("message" in appliedEntriesState.logs[0]) && !("id" in appliedEntriesState.logs[0]));

const logViewCombatants = [...state.playerCombatants, ...state.enemyCombatants];
const logViewActor = state.playerCombatants[0];
const logViewTarget = state.enemyCombatants[0];
const logViewMove = moveDefinitions[0];
const allViewLogEntries = [
  createBattleStartBattleLogEntry(),
  createTurnStartBattleLogEntry(1),
  createAttackStartedBattleLogEntry(logViewActor.instanceId, logViewTarget.instanceId),
  createMoveUsedBattleLogEntry({
    actorId: logViewActor.instanceId,
    moveId: logViewMove.id,
    targetIds: [logViewTarget.instanceId],
  }),
  createDamageBattleLogEntry(logViewTarget.instanceId, 15),
  createHealBattleLogEntry(logViewActor.instanceId, 20),
  createSpRecoveredBattleLogEntry(logViewActor.instanceId, 4),
  createStatStageChangedBattleLogEntry({
    targetId: logViewActor.instanceId,
    stat: "attack",
    previousStage: 0,
    nextStage: 1,
    stagesApplied: 1,
  }),
  createStatStageChangedBattleLogEntry({
    targetId: logViewActor.instanceId,
    stat: "defense",
    previousStage: 1,
    nextStage: 0,
    stagesApplied: -1,
  }),
  createStatStageDurationRefreshedBattleLogEntry({
    targetId: logViewActor.instanceId,
    stat: "attack",
    stage: 2,
    previousRemainingTurns: 1,
    nextRemainingTurns: 3,
  }),
  createStatStageDurationRefreshedBattleLogEntry({
    targetId: logViewTarget.instanceId,
    stat: "defense",
    stage: -1,
    previousRemainingTurns: 1,
    nextRemainingTurns: 3,
  }),
  createStatStageExpiredBattleLogEntry({
    targetId: logViewActor.instanceId,
    stat: "attack",
    previousStage: 1,
  }),
  createGuardStartedBattleLogEntry(logViewActor.instanceId),
  createRestStartedBattleLogEntry(logViewTarget.instanceId),
  createRestRecoveredBattleLogEntry(logViewActor.instanceId, 12),
  createMissBattleLogEntry(logViewActor.instanceId, logViewTarget.instanceId),
  createEvadedBattleLogEntry(logViewTarget.instanceId, logViewActor.instanceId),
  createNoEffectBattleLogEntry(logViewTarget.instanceId),
  createNoEffectBattleLogEntry(),
  createCriticalBattleLogEntry(logViewTarget.instanceId),
  createSuperEffectiveBattleLogEntry(logViewTarget.instanceId),
  createNotVeryEffectiveBattleLogEntry(logViewTarget.instanceId),
  createEvasionUpStartedBattleLogEntry(logViewActor.instanceId, 3),
  createEvasionUpDurationRefreshedBattleLogEntry({
    targetId: logViewActor.instanceId,
    previousRemainingTurns: 1,
    nextRemainingTurns: 3,
  }),
  createEvasionUpExpiredBattleLogEntry(logViewActor.instanceId),
  createTurnEndBattleLogEntry(1),
  createVictoryBattleLogEntry(),
  createDefeatBattleLogEntry(),
];
const allViewLogEntriesBefore = asJson(allViewLogEntries);
const logViewCombatantsBefore = asJson(logViewCombatants);
const logViewMovesBefore = asJson(moveDefinitions);
const allViewLogs = createBattleLogViewModelEntries({
  entries: allViewLogEntries,
  combatants: logViewCombatants,
  moveDefinitions,
});
assertScenario("battle log ViewModel should convert every current log entry", allViewLogs.length === allViewLogEntries.length);
assertScenario("battle log ViewModel should keep all log types", allViewLogs.map((log) => log.type).join(",") === allViewLogEntries.map((log) => log.type).join(","));
assertScenario("battle log ViewModel should not leave raw type labels", allViewLogs.every((log) => log.label !== log.type));
assertScenario("battle log ViewModel should expose plainText", allViewLogs.every((log) => log.plainText === log.label && log.plainText.length > 0));
assertScenario("attack log ViewModel should separate combatant and text tokens", allViewLogs[2].tokens[0].type === "combatant-name" && allViewLogs[2].tokens[1].type === "text");
assertScenario("move log ViewModel should separate combatant and move tokens", allViewLogs[3].tokens.some((token) => token.type === "combatant-name") && allViewLogs[3].tokens.some((token) => token.type === "move-name"));
assertScenario("damage log ViewModel should expose value token", allViewLogs[4].tokens.some((token) => token.type === "value" && token.value === 15));
assertScenario("heal log ViewModel should expose value token", allViewLogs[5].tokens.some((token) => token.type === "value" && token.value === 20));
assertScenario("SP recovery log ViewModel should expose value token", allViewLogs[6].tokens.some((token) => token.type === "value" && token.value === 4));
const allPresentationCues = allViewLogEntries.map((entry) => createBattleLogPresentationCue(entry));
assertScenario("battle log presentation cue should convert every current log entry", allPresentationCues.length === allViewLogEntries.length);
assertScenario("battle log ViewModel should expose presentation cues", allViewLogs.every((log, index) => asJson(log.presentation) === asJson(allPresentationCues[index])));
assertScenario(
  "battle log presentation cue should use none only for explicit non-presentation logs",
  allViewLogs.filter((log) => log.presentation.kind === "none").length === 3 &&
    allViewLogs[0].presentation.kind === "none" &&
    allViewLogs[1].presentation.kind === "none" &&
    allViewLogs[25].presentation.kind === "none",
);
assertScenario(
  "attack presentation should focus actor without move id",
  allViewLogs[2].presentation.kind === "focus-actor" &&
    allViewLogs[2].presentation.actorId === logViewActor.instanceId &&
    !("moveId" in allViewLogs[2].presentation),
);
assertScenario(
  "move presentation should focus actor and preserve move id",
  allViewLogs[3].presentation.kind === "focus-actor" &&
    allViewLogs[3].presentation.actorId === logViewActor.instanceId &&
    allViewLogs[3].presentation.moveId === logViewMove.id,
);
assertScenario(
  "damage presentation should preserve target and value",
  allViewLogs[4].presentation.kind === "damage" &&
    allViewLogs[4].presentation.targetId === logViewTarget.instanceId &&
    allViewLogs[4].presentation.value === 15,
);
assertScenario(
  "heal presentation should preserve target and value",
  allViewLogs[5].presentation.kind === "heal" &&
    allViewLogs[5].presentation.targetId === logViewActor.instanceId &&
    allViewLogs[5].presentation.value === 20,
);
assertScenario(
  "SP recovery presentation should preserve target and value",
  allViewLogs[6].presentation.kind === "sp-recovery" &&
    allViewLogs[6].presentation.targetId === logViewActor.instanceId &&
    allViewLogs[6].presentation.value === 4,
);
assertScenario(
  "stat presentation should distinguish increased and decreased stages",
  allViewLogs[7].presentation.kind === "status-change" &&
    allViewLogs[7].presentation.status === "attack" &&
    allViewLogs[7].presentation.change === "increased" &&
    allViewLogs[8].presentation.kind === "status-change" &&
    allViewLogs[8].presentation.status === "defense" &&
    allViewLogs[8].presentation.change === "decreased",
);
assertScenario(
  "stat presentation should distinguish refreshed and expired effects",
  allViewLogs[9].presentation.kind === "status-change" &&
    allViewLogs[9].presentation.status === "attack" &&
    allViewLogs[9].presentation.change === "refreshed" &&
    allViewLogs[11].presentation.kind === "status-change" &&
    allViewLogs[11].presentation.status === "attack" &&
    allViewLogs[11].presentation.change === "expired",
);
assertScenario(
  "guard rest and evasion presentation should not be mixed",
  allViewLogs[12].presentation.kind === "status-change" &&
    allViewLogs[12].presentation.status === "guard" &&
    allViewLogs[12].presentation.change === "started" &&
    allViewLogs[13].presentation.kind === "status-change" &&
    allViewLogs[13].presentation.status === "rest" &&
    allViewLogs[13].presentation.change === "started" &&
    allViewLogs[22].presentation.kind === "status-change" &&
    allViewLogs[22].presentation.status === "evasion" &&
    allViewLogs[22].presentation.change === "started" &&
    allViewLogs[23].presentation.kind === "status-change" &&
    allViewLogs[23].presentation.status === "evasion" &&
    allViewLogs[23].presentation.change === "refreshed" &&
    allViewLogs[24].presentation.kind === "status-change" &&
    allViewLogs[24].presentation.status === "evasion" &&
    allViewLogs[24].presentation.change === "expired",
);
assertScenario(
  "miss evaded and no-effect presentation should be distinct",
  allViewLogs[15].presentation.kind === "miss" &&
    allViewLogs[15].presentation.targetId === logViewTarget.instanceId &&
    allViewLogs[16].presentation.kind === "evaded" &&
    allViewLogs[16].presentation.targetId === logViewActor.instanceId &&
    allViewLogs[17].presentation.kind === "no-effect" &&
    allViewLogs[17].presentation.targetId === logViewTarget.instanceId &&
    allViewLogs[18].presentation.kind === "no-effect" &&
    !("targetId" in allViewLogs[18].presentation),
);
assertScenario(
  "critical and effectiveness presentation should be distinct",
  allViewLogs[19].presentation.kind === "critical" &&
    allViewLogs[19].presentation.targetId === logViewTarget.instanceId &&
    allViewLogs[20].presentation.kind === "effectiveness" &&
    allViewLogs[20].presentation.effectiveness === "super-effective" &&
    allViewLogs[21].presentation.kind === "effectiveness" &&
    allViewLogs[21].presentation.effectiveness === "not-very-effective",
);
assertScenario(
  "battle result presentation should distinguish victory and defeat",
  allViewLogs[26].presentation.kind === "battle-result" &&
    allViewLogs[26].presentation.result === "victory" &&
    allViewLogs[27].presentation.kind === "battle-result" &&
    allViewLogs[27].presentation.result === "defeat",
);
assertScenario(
  "battle log presentation cue should not contain display or runtime fields",
  allViewLogs.every(
    (log) =>
      !("message" in log.presentation) &&
      !("text" in log.presentation) &&
      !("className" in log.presentation) &&
      !("animation" in log.presentation) &&
      !("durationMs" in log.presentation) &&
      !("soundPath" in log.presentation) &&
      !("imagePath" in log.presentation) &&
      !("reactKey" in log.presentation),
  ),
);
const presentationEntryBefore = asJson(allViewLogEntries[3]);
const singlePresentationCue = createBattleLogPresentationCue(allViewLogEntries[3]);
assertScenario("battle log presentation cue should not mutate entries", asJson(allViewLogEntries[3]) === presentationEntryBefore);
assertScenario("battle log presentation cue should return a separate object", singlePresentationCue !== allViewLogEntries[3]);
const damageNumberLogBefore = asJson(allViewLogs[4]);
const damageNumberPresentation = getDamageNumberPresentation(allViewLogs[4].presentation);
assertScenario(
  "damage number presentation should use damage cue target and value",
  damageNumberPresentation?.targetId === logViewTarget.instanceId && damageNumberPresentation.value === 15,
);
assertScenario(
  "damage number presentation should use cue value without recalculation",
  getDamageNumberPresentation({
    kind: "damage",
    targetId: logViewTarget.instanceId,
    value: 37,
  })?.value === 37,
);
assertScenario(
  "damage number presentation should return null for non-damage cues",
  [
    allViewLogs[2],
    allViewLogs[3],
    allViewLogs[5],
    allViewLogs[6],
    allViewLogs[7],
    allViewLogs[15],
    allViewLogs[16],
    allViewLogs[17],
    allViewLogs[20],
    allViewLogs[26],
    allViewLogs[0],
  ].every((log) => getDamageNumberPresentation(log.presentation) === null),
);
assertScenario("damage number presentation should not mutate BattleLogViewModelEntry", asJson(allViewLogs[4]) === damageNumberLogBefore);
assertScenario("damage number presentation should not mutate presentation cue", asJson(allViewLogs[4].presentation) === asJson(allPresentationCues[4]));
const healNumberLogBefore = asJson(allViewLogs[5]);
const healNumberPresentation = getHealNumberPresentation(allViewLogs[5].presentation);
assertScenario(
  "heal number presentation should use heal cue target and value",
  healNumberPresentation?.targetId === logViewActor.instanceId && healNumberPresentation.value === 20,
);
assertScenario(
  "heal number presentation should use cue value without recalculation",
  getHealNumberPresentation({
    kind: "heal",
    targetId: logViewActor.instanceId,
    value: 11,
  })?.value === 11,
);
assertScenario(
  "heal number presentation should return null for non-heal cues",
  [
    allViewLogs[2],
    allViewLogs[3],
    allViewLogs[4],
    allViewLogs[6],
    allViewLogs[7],
    allViewLogs[15],
    allViewLogs[16],
    allViewLogs[17],
    allViewLogs[20],
    allViewLogs[26],
    allViewLogs[0],
  ].every((log) => getHealNumberPresentation(log.presentation) === null),
);
assertScenario("heal number presentation should not mutate BattleLogViewModelEntry", asJson(allViewLogs[5]) === healNumberLogBefore);
assertScenario("heal number presentation should not mutate presentation cue", asJson(allViewLogs[5].presentation) === asJson(allPresentationCues[5]));
assertScenario(
  "heal number should appear only while the current visible log is heal",
  getHealNumberPresentation(allViewLogs.slice(0, 4).at(-1)?.presentation) === null &&
    getHealNumberPresentation(allViewLogs.slice(0, 6).at(-1)?.presentation)?.value === 20 &&
    getHealNumberPresentation(allViewLogs.slice(0, 7).at(-1)?.presentation) === null,
);
assertScenario(
  "heal number should update to the next heal value",
  getHealNumberPresentation({
    kind: "heal",
    targetId: logViewTarget.instanceId,
    value: 8,
  })?.value === 8,
);
assertScenario(
  "heal and damage number presentations should be separated",
  getHealNumberPresentation(allViewLogs[4].presentation) === null &&
    getDamageNumberPresentation(allViewLogs[5].presentation) === null,
);
assertScenario(
  "heal number presentation should support player and enemy targets",
  healNumberPresentation?.targetId === logViewActor.instanceId &&
    getHealNumberPresentation({
      kind: "heal",
      targetId: logViewTarget.instanceId,
      value: 9,
    })?.targetId === logViewTarget.instanceId,
);
const spRecoveryNumberLogBefore = asJson(allViewLogs[6]);
const spRecoveryNumberPresentation = getSpRecoveryNumberPresentation(allViewLogs[6].presentation);
assertScenario(
  "SP recovery number presentation should use SP recovery cue target and value",
  spRecoveryNumberPresentation?.targetId === logViewActor.instanceId && spRecoveryNumberPresentation.value === 4,
);
assertScenario(
  "SP recovery number presentation should use cue value without recalculation",
  getSpRecoveryNumberPresentation({
    kind: "sp-recovery",
    targetId: logViewActor.instanceId,
    value: 6,
  })?.value === 6,
);
assertScenario(
  "SP recovery number presentation should return null for non-SP-recovery cues",
  [
    allViewLogs[2],
    allViewLogs[3],
    allViewLogs[4],
    allViewLogs[5],
    allViewLogs[7],
    allViewLogs[15],
    allViewLogs[16],
    allViewLogs[17],
    allViewLogs[20],
    allViewLogs[26],
    allViewLogs[0],
  ].every((log) => getSpRecoveryNumberPresentation(log.presentation) === null),
);
assertScenario("SP recovery number presentation should not mutate BattleLogViewModelEntry", asJson(allViewLogs[6]) === spRecoveryNumberLogBefore);
assertScenario("SP recovery number presentation should not mutate presentation cue", asJson(allViewLogs[6].presentation) === asJson(allPresentationCues[6]));
assertScenario(
  "SP recovery number should appear only while the current visible log is SP recovery",
  getSpRecoveryNumberPresentation(allViewLogs.slice(0, 4).at(-1)?.presentation) === null &&
    getSpRecoveryNumberPresentation(allViewLogs.slice(0, 7).at(-1)?.presentation)?.value === 4 &&
    getSpRecoveryNumberPresentation(allViewLogs.slice(0, 8).at(-1)?.presentation) === null,
);
assertScenario(
  "SP recovery number should update to the next SP recovery value",
  getSpRecoveryNumberPresentation({
    kind: "sp-recovery",
    targetId: logViewTarget.instanceId,
    value: 3,
  })?.value === 3,
);
assertScenario(
  "SP recovery damage and heal number presentations should be separated",
  getSpRecoveryNumberPresentation(allViewLogs[4].presentation) === null &&
    getSpRecoveryNumberPresentation(allViewLogs[5].presentation) === null &&
    getDamageNumberPresentation(allViewLogs[6].presentation) === null &&
    getHealNumberPresentation(allViewLogs[6].presentation) === null,
);
assertScenario(
  "SP recovery number presentation should support player enemy and self targets",
  spRecoveryNumberPresentation?.targetId === logViewActor.instanceId &&
    getSpRecoveryNumberPresentation({
      kind: "sp-recovery",
      targetId: logViewTarget.instanceId,
      value: 2,
    })?.targetId === logViewTarget.instanceId,
);
const damageResultReaction = getBattleResultPresentation(allViewLogs[4].presentation);
const healResultReaction = getBattleResultPresentation(allViewLogs[5].presentation);
const spRecoveryResultReaction = getBattleResultPresentation(allViewLogs[6].presentation);
const missResultReaction = getBattleResultPresentation(allViewLogs[15].presentation);
const evadedResultReaction = getBattleResultPresentation(allViewLogs[16].presentation);
const noEffectResultReaction = getBattleResultPresentation(allViewLogs[17].presentation);
const noTargetNoEffectResultReaction = getBattleResultPresentation(allViewLogs[18].presentation);
assertScenario(
  "battle result reaction should use damage heal and SP recovery cue targets",
  damageResultReaction?.kind === "damage" &&
    damageResultReaction.targetId === logViewTarget.instanceId &&
    healResultReaction?.kind === "heal" &&
    healResultReaction.targetId === logViewActor.instanceId &&
    spRecoveryResultReaction?.kind === "sp-recovery" &&
    spRecoveryResultReaction.targetId === logViewActor.instanceId,
);
assertScenario(
  "battle result reaction should distinguish miss evaded and no-effect text",
  missResultReaction?.kind === "miss" &&
    missResultReaction.targetId === logViewTarget.instanceId &&
    missResultReaction.text === "ミス！" &&
    evadedResultReaction?.kind === "evaded" &&
    evadedResultReaction.targetId === logViewActor.instanceId &&
    evadedResultReaction.text === "よけた！" &&
    noEffectResultReaction?.kind === "no-effect" &&
    noEffectResultReaction.targetId === logViewTarget.instanceId &&
    noEffectResultReaction.text === "効果なし",
);
assertScenario("battle result reaction should not invent a target for targetless no-effect", noTargetNoEffectResultReaction === null);
assertScenario(
  "battle result reaction should return null for non-result cues",
  [
    allViewLogs[0],
    allViewLogs[2],
    allViewLogs[3],
    allViewLogs[7],
    allViewLogs[20],
    allViewLogs[26],
  ].every((log) => getBattleResultPresentation(log.presentation) === null),
);
assertScenario(
  "battle result reaction should support player and enemy targets by FoodInstanceId",
  getBattleResultPresentation({
    kind: "damage",
    targetId: state.playerCombatants[0].instanceId,
    value: 5,
  })?.targetId === state.playerCombatants[0].instanceId &&
    getBattleResultPresentation({
      kind: "heal",
      targetId: state.enemyCombatants[0].instanceId,
      value: 5,
    })?.targetId === state.enemyCombatants[0].instanceId,
);
const resultReactionCueBefore = asJson(allViewLogs[4].presentation);
getBattleResultPresentation(allViewLogs[4].presentation);
assertScenario("battle result reaction should not mutate presentation cue", asJson(allViewLogs[4].presentation) === resultReactionCueBefore);
assertScenario(
  "battle result reaction should use only the current visible log",
  getBattleResultPresentation(getCurrentVisibleBattleLog(allViewLogs, 5)?.presentation)?.kind === "damage" &&
    getBattleResultPresentation(getCurrentVisibleBattleLog(allViewLogs, 6)?.presentation)?.kind === "heal" &&
    getBattleResultPresentation(getCurrentVisibleBattleLog(allViewLogs, 7)?.presentation)?.kind === "sp-recovery",
);
const focusActorCameraPresentation = getBattleCameraPresentation(allViewLogs[2].presentation);
const damageCameraPresentation = getBattleCameraPresentation(allViewLogs[4].presentation);
const healCameraPresentation = getBattleCameraPresentation(allViewLogs[5].presentation);
const spRecoveryCameraPresentation = getBattleCameraPresentation(allViewLogs[6].presentation);
assertScenario(
  "battle camera presentation should focus actor from focus-actor cue",
  focusActorCameraPresentation.type === "actor" && focusActorCameraPresentation.combatantId === logViewActor.instanceId,
);
assertScenario(
  "battle actor advance should use focus-actor cue actor only",
  getBattleAdvancedActorId(allViewLogs[2].presentation) === logViewActor.instanceId &&
    getBattleAdvancedActorId(allViewLogs[4].presentation) === null,
);
assertScenario(
  "battle camera presentation should focus result targets",
  damageCameraPresentation.type === "target" &&
    damageCameraPresentation.combatantId === logViewTarget.instanceId &&
    healCameraPresentation.type === "target" &&
    healCameraPresentation.combatantId === logViewActor.instanceId &&
    spRecoveryCameraPresentation.type === "target" &&
    spRecoveryCameraPresentation.combatantId === logViewActor.instanceId,
);
assertScenario(
  "battle camera presentation should focus target for miss evaded and targetted no-effect cues",
  getBattleCameraPresentation(allViewLogs[15].presentation).type === "target" &&
    getBattleCameraPresentation(allViewLogs[15].presentation).combatantId === logViewTarget.instanceId &&
    getBattleCameraPresentation(allViewLogs[16].presentation).type === "target" &&
    getBattleCameraPresentation(allViewLogs[16].presentation).combatantId === logViewActor.instanceId &&
    getBattleCameraPresentation(allViewLogs[17].presentation).type === "target" &&
    getBattleCameraPresentation(allViewLogs[17].presentation).combatantId === logViewTarget.instanceId,
);
assertScenario(
  "battle camera presentation should stay neutral without a target id",
  getBattleCameraPresentation(allViewLogs[18].presentation).type === "neutral" &&
    getBattleCameraPresentation({ kind: "none" }).type === "neutral" &&
    getBattleCameraPresentation(undefined).type === "neutral",
);
assertScenario(
  "battle camera presentation should use only the latest visible log",
  getBattleCameraPresentation(allViewLogs.slice(0, 3).at(-1)?.presentation).type === "actor" &&
    getBattleCameraPresentation(allViewLogs.slice(0, 5).at(-1)?.presentation).type === "target" &&
    getBattleCameraPresentation(allViewLogs.slice(0, 19).at(-1)?.presentation).type === "neutral",
);
assertScenario(
  "battle camera timeline should focus player actor then enemy target for player attack",
  getBattleCameraPresentation({
    kind: "focus-actor",
    actorId: state.playerCombatants[0].instanceId,
  }).type === "actor" &&
    getBattleCameraPresentation({
      kind: "focus-actor",
      actorId: state.playerCombatants[0].instanceId,
    }).combatantId === state.playerCombatants[0].instanceId &&
    getBattleCameraPresentation({
      kind: "damage",
      targetId: state.enemyCombatants[0].instanceId,
      value: 10,
    }).type === "target" &&
    getBattleCameraPresentation({
      kind: "damage",
      targetId: state.enemyCombatants[0].instanceId,
      value: 10,
    }).combatantId === state.enemyCombatants[0].instanceId,
);
assertScenario(
  "battle camera timeline should focus enemy actor then player target for enemy attack",
  getBattleCameraPresentation({
    kind: "focus-actor",
    actorId: state.enemyCombatants[0].instanceId,
  }).type === "actor" &&
    getBattleCameraPresentation({
      kind: "focus-actor",
      actorId: state.enemyCombatants[0].instanceId,
    }).combatantId === state.enemyCombatants[0].instanceId &&
    getBattleCameraPresentation({
      kind: "damage",
      targetId: state.playerCombatants[0].instanceId,
      value: 10,
    }).type === "target" &&
    getBattleCameraPresentation({
      kind: "damage",
      targetId: state.playerCombatants[0].instanceId,
      value: 10,
    }).combatantId === state.playerCombatants[0].instanceId,
);
assertScenario(
  "battle camera timeline should focus move actor then heal target",
  getBattleCameraPresentation({
    kind: "focus-actor",
    actorId: state.playerCombatants[1].instanceId,
    moveId: moveDefinitions[0].id,
  }).combatantId === state.playerCombatants[1].instanceId &&
    getBattleCameraPresentation({
      kind: "heal",
      targetId: state.playerCombatants[0].instanceId,
      value: 8,
    }).combatantId === state.playerCombatants[0].instanceId,
);
assertScenario(
  "battle camera timeline should focus move actor then SP recovery target",
  getBattleCameraPresentation({
    kind: "focus-actor",
    actorId: state.playerCombatants[1].instanceId,
    moveId: moveDefinitions[0].id,
  }).combatantId === state.playerCombatants[1].instanceId &&
    getBattleCameraPresentation({
      kind: "sp-recovery",
      targetId: state.playerCombatants[2].instanceId,
      value: 4,
    }).combatantId === state.playerCombatants[2].instanceId,
);
const cameraPresentationCueBefore = asJson(allViewLogs[4].presentation);
getBattleCameraPresentation(allViewLogs[4].presentation);
getBattleAdvancedActorId(allViewLogs[4].presentation);
assertScenario("battle camera presentation should not mutate cue", asJson(allViewLogs[4].presentation) === cameraPresentationCueBefore);
assertScenario("stat stage changed ViewModel should expose status-change presentation", allViewLogs[7].presentation.kind === "status-change" && allViewLogs[8].presentation.kind === "status-change");
assertScenario("duration refresh ViewModel should expose refreshed status changes", allViewLogs[9].presentation.kind === "status-change" && allViewLogs[9].presentation.change === "refreshed" && allViewLogs[10].presentation.kind === "status-change" && allViewLogs[10].presentation.change === "refreshed");
assertScenario("expired ViewModel should distinguish stat and evasion as expired status changes", allViewLogs[11].presentation.kind === "status-change" && allViewLogs[11].presentation.change === "expired" && allViewLogs[24].presentation.kind === "status-change" && allViewLogs[24].presentation.change === "expired");
assertScenario("rest ViewModel should expose rest recovery presentation", allViewLogs.some((log) => log.presentation.kind === "status-change" && log.presentation.status === "rest" && log.presentation.change === "recovered"));
assertScenario("effectiveness ViewModel should use emphasis tokens", allViewLogs[20].tokens[0].type === "emphasis" && allViewLogs[21].tokens[0].type === "emphasis");
assertScenario("victory and defeat ViewModel should expose battle-result presentation", allViewLogs.at(-2)?.presentation.kind === "battle-result" && allViewLogs.at(-2)?.presentation.result === "victory" && allViewLogs.at(-1)?.presentation.kind === "battle-result" && allViewLogs.at(-1)?.presentation.result === "defeat");assertScenario("battle log ViewModel should copy move-used entry targetIds", allViewLogs[3].entry.type === "move-used" && allViewLogs[3].entry.targetIds !== allViewLogEntries[3].targetIds);
assertScenario("battle log ViewModel should not mutate entries", asJson(allViewLogEntries) === allViewLogEntriesBefore);
assertScenario("battle log ViewModel should not mutate combatants", asJson(logViewCombatants) === logViewCombatantsBefore);
assertScenario("battle log ViewModel should not mutate move definitions", asJson(moveDefinitions) === logViewMovesBefore);
const visibleViewLogsBefore = asJson(allViewLogs);
const zeroPlayedViewLogs = getVisibleBattleLogs(allViewLogs, 0, 3);
const onePlayedViewLog = getVisibleBattleLogs(allViewLogs, 1, 3);
const threePlayedViewLogs = getVisibleBattleLogs(allViewLogs, 3, 3);
const allPlayedLatestThreeViewLogs = getVisibleBattleLogs(allViewLogs, allViewLogs.length, 3);
assertScenario("BattleLog playback should show no logs when visible count is 0", zeroPlayedViewLogs.length === 0);
assertScenario("BattleLog playback should show the first played log when visible count is 1", onePlayedViewLog.length === 1 && onePlayedViewLog[0] === allViewLogs[0]);
assertScenario("BattleLog playback should show played logs in old-to-new order", threePlayedViewLogs.map((log) => log.key).join(",") === allViewLogs.slice(0, 3).map((log) => log.key).join(","));
assertScenario("BattleLog playback should target latest 3 played logs", allPlayedLatestThreeViewLogs.length === 3);
assertScenario("BattleLog playback should preserve old-to-new visible order", allPlayedLatestThreeViewLogs[0] === allViewLogs.at(-3) && allPlayedLatestThreeViewLogs[2] === allViewLogs.at(-1));
assertScenario("BattleLog playback should not include unplayed logs", getVisibleBattleLogs(allViewLogs, 2, 3).at(-1) === allViewLogs[1]);
assertScenario("BattleLog playback should expose the exact current log by visible count", getCurrentVisibleBattleLog(allViewLogs, 0) === undefined && getCurrentVisibleBattleLog(allViewLogs, 3) === allViewLogs[2] && getCurrentVisibleBattleLog(allViewLogs, allViewLogs.length + 10) === allViewLogs.at(-1));
assertScenario("BattleLog current log should match the latest visible log without off-by-one", getCurrentVisibleBattleLog(allViewLogs, 5) === getVisibleBattleLogs(allViewLogs, 5, 3).at(-1));
assertScenario("BattleLog UI should not mutate viewModel.logs", asJson(allViewLogs) === visibleViewLogsBefore);
assertScenario("BattleLog UI should return a new visible logs array", allPlayedLatestThreeViewLogs !== allViewLogs);
assertScenario("BattleLog UI should allow hiding empty logs", getVisibleBattleLogs([], 0, 3).length === 0);
assertScenario("BattleLog UI should allow zero visible log limit", getVisibleBattleLogs(allViewLogs, allViewLogs.length, 0).length === 0);
assertScenario("BattleLog playback should detect pending logs", hasPendingBattleLogs(2, allViewLogs.length) === true && hasPendingBattleLogs(allViewLogs.length, allViewLogs.length) === false);
assertScenario("BattleLog playback should advance one log at a time", getNextVisibleLogCount(0, allViewLogs.length) === 1 && getNextVisibleLogCount(allViewLogs.length, allViewLogs.length) === allViewLogs.length);
assertScenario("BattleLog playback should preserve count when logs are appended", normalizeVisibleLogCount(2, 7) === 2);
assertScenario("BattleLog playback should clamp count when logs are reset", normalizeVisibleLogCount(10, 0) === 0);
expectThrows("BattleLog UI should reject negative visible log limit", () => getVisibleBattleLogs(allViewLogs, allViewLogs.length, -1));
expectThrows("BattleLog UI should reject fractional visible log limit", () => getVisibleBattleLogs(allViewLogs, allViewLogs.length, 2.5));
expectThrows("BattleLog UI should reject negative visible log count", () => getVisibleBattleLogs(allViewLogs, -1, 3));
expectThrows("BattleLog playback should reject negative next count", () => getNextVisibleLogCount(-1, allViewLogs.length));
expectThrows("BattleLog playback should reject fractional total count", () => hasPendingBattleLogs(1, 2.5));
const battleLogPanelSource = readFileSync(resolve(root, "features/battle/components/BattleLogPanel.tsx"), "utf8");
const battleScreenSource = readFileSync(resolve(root, "features/battle/components/BattleScreen.tsx"), "utf8");
const battleScreenStylesSource = readFileSync(resolve(root, "features/battle/components/BattleScreen.module.css"), "utf8");
const battleDamageNumberSource = readFileSync(resolve(root, "features/battle/components/BattleDamageNumber.tsx"), "utf8");
const battleHealNumberSource = readFileSync(resolve(root, "features/battle/components/BattleHealNumber.tsx"), "utf8");
const battleSpRecoveryNumberSource = readFileSync(resolve(root, "features/battle/components/BattleSpRecoveryNumber.tsx"), "utf8");
const battleOutcomePanelSource = readFileSync(resolve(root, "features/battle/components/BattleOutcomePanel.tsx"), "utf8");
const battleResultPanelSource = readFileSync(resolve(root, "features/battle/components/BattleResultPanel.tsx"), "utf8");
const battleGrowthResultViewModelSource = readFileSync(resolve(root, "features/battle/logic/createBattleGrowthResultViewModel.ts"), "utf8");
const damageNumberPresentationSource = readFileSync(resolve(root, "features/battle/components/getDamageNumberPresentation.ts"), "utf8");
const healNumberPresentationSource = readFileSync(resolve(root, "features/battle/components/getHealNumberPresentation.ts"), "utf8");
const spRecoveryNumberPresentationSource = readFileSync(resolve(root, "features/battle/components/getSpRecoveryNumberPresentation.ts"), "utf8");
const battleCameraPresentationSource = readFileSync(resolve(root, "features/battle/components/getBattleCameraPresentation.ts"), "utf8");
const battleResultPresentationSource = readFileSync(resolve(root, "features/battle/components/getBattleResultPresentation.ts"), "utf8");
const appPageSource = readFileSync(resolve(root, "app/page.tsx"), "utf8");
const miracleCookingContainerSource = readFileSync(resolve(root, "features/cooking/components/MiracleCookingContainer.tsx"), "utf8");
const miracleCookingPreviewPanelSource = readFileSync(resolve(root, "features/cooking/components/MiracleCookingPreviewPanel.tsx"), "utf8");
const gameViewportSource = readFileSync(resolve(root, "features/game-shell/components/GameViewport.tsx"), "utf8");
const battleDevClientSource = readFileSync(resolve(root, "app/battle-dev/BattleDevClient.tsx"), "utf8");
const battleContainerSource = readFileSync(resolve(root, "features/battle/components/BattleContainer.tsx"), "utf8");
const battleNavigationSource = readFileSync(resolve(root, "features/battle/logic/battleNavigation.ts"), "utf8");
const battleSessionSource = readFileSync(resolve(root, "features/battle/logic/battleSession.ts"), "utf8");
const foodTownSceneSource = readFileSync(resolve(root, "features/food-town/components/FoodTownScene.tsx"), "utf8");
const foodTownPlayerSource = readFileSync(resolve(root, "features/food-town/components/FoodTownPlayer.tsx"), "utf8");
const foodTownCameraSource = readFileSync(resolve(root, "features/food-town/components/FoodTownCamera.tsx"), "utf8");
const foodTownEnvironmentSource = readFileSync(resolve(root, "features/food-town/components/FoodTownEnvironment.tsx"), "utf8");
const worldIllustrationObjectSource = readFileSync(resolve(root, "features/world/components/WorldIllustrationObject.tsx"), "utf8");
const foodTownIllustrationObjectExists = existsSync(resolve(root, "features/food-town/components/FoodTownIllustrationObject.tsx"));
const foodTownMovementSource = readFileSync(resolve(root, "features/food-town/logic/foodTownMovement.ts"), "utf8");
const recipeMapSceneSource = readFileSync(resolve(root, "features/recipe-map/components/RecipeMapScene.tsx"), "utf8");
const recipeMapLandmarkObjectExists = existsSync(resolve(root, "features/recipe-map/components/RecipeMapLandmarkObject.tsx"));
const recipeMapDefinitionSource = readFileSync(resolve(root, "features/recipe-map/logic/recipeMapDefinition.ts"), "utf8");
const dungeonSceneSource = readFileSync(resolve(root, "features/dungeon/components/DungeonScene.tsx"), "utf8");
const dungeonEnemySymbolSource = readFileSync(resolve(root, "features/dungeon/components/DungeonEnemySymbol.tsx"), "utf8");
const dungeonDefinitionSource = readFileSync(resolve(root, "features/dungeon/logic/dungeonDefinition.ts"), "utf8");
const dungeonEncountersSource = readFileSync(resolve(root, "features/dungeon/data/dungeonEncounters.ts"), "utf8");
const sakuraRoadSceneSource = readFileSync(resolve(root, "features/sakura-road/components/SakuraRoadScene.tsx"), "utf8");
const sakuraRoadDefinitionSource = readFileSync(resolve(root, "features/sakura-road/logic/sakuraRoadDefinition.ts"), "utf8");
const worldWalkingPlayerSource = readFileSync(resolve(root, "features/world/components/WorldWalkingPlayer.tsx"), "utf8");
const worldFollowCameraSource = readFileSync(resolve(root, "features/world/components/WorldFollowCamera.tsx"), "utf8");
const worldMovementSource = readFileSync(resolve(root, "features/world/logic/worldMovement.ts"), "utf8");
const worldNavigationSource = readFileSync(resolve(root, "features/world/logic/worldNavigation.ts"), "utf8");
const worldDebugMenuSource = readFileSync(resolve(root, "features/debug/components/WorldDebugMenu.tsx"), "utf8");
const movesSource = readFileSync(resolve(root, "features/battle/data/moves.ts"), "utf8");
const foodTownIllustrationAssetPaths = [
  "public/images/world/food-town/mayor-house.png",
  "public/images/world/food-town/player-house.png",
  "public/images/world/food-town/inn.png",
  "public/images/world/food-town/bakery.png",
  "public/images/world/food-town/researcher-house.png",
  "public/images/world/food-town/miracle-pot.png",
];
for (const assetPath of foodTownIllustrationAssetPaths) {
  readFileSync(resolve(root, assetPath));
}
const recipeMapLandmarkAssetPaths = [
  "public/images/world/recipe-map/food-town.png",
  "public/images/world/recipe-map/sakura-town.png",
];
for (const assetPath of recipeMapLandmarkAssetPaths) {
  readFileSync(resolve(root, assetPath));
}
const foodTownSceneryDefinitionsStart = foodTownEnvironmentSource.indexOf("export const FOOD_TOWN_SCENERY_DEFINITIONS");
const foodTownSceneryDefinitionsEnd = foodTownEnvironmentSource.indexOf("export const FoodTownEnvironment", foodTownSceneryDefinitionsStart);
const foodTownSceneryDefinitionsSource =
  foodTownSceneryDefinitionsStart >= 0 && foodTownSceneryDefinitionsEnd >= 0
    ? foodTownEnvironmentSource.slice(foodTownSceneryDefinitionsStart, foodTownSceneryDefinitionsEnd)
    : "";
const foodTownSceneryTexturePaths = [
  ...foodTownSceneryDefinitionsSource.matchAll(/texturePath:\s+"([^"]+)"/g),
].map((match) => match[1]);
for (const texturePath of foodTownSceneryTexturePaths) {
  readFileSync(resolve(root, texturePath.startsWith("/images/") ? `public${texturePath}` : texturePath));
}
const menuContainerSource = readFileSync(resolve(root, "features/menu/components/MenuContainer.tsx"), "utf8");
const menuBookSource = readFileSync(resolve(root, "features/menu/components/MenuBook.tsx"), "utf8");
const menuTabsSource = readFileSync(resolve(root, "features/menu/components/MenuTabs.tsx"), "utf8");
const menuPageSource = readFileSync(resolve(root, "features/menu/components/MenuPage.tsx"), "utf8");
const foodDisplayLabelsSource = readFileSync(resolve(root, "features/food/logic/foodDisplayLabels.ts"), "utf8");
const applyBattleSurrenderResultSource = readFileSync(resolve(root, "features/battle/logic/applyBattleSurrenderResult.ts"), "utf8");
const battleRestSource = readFileSync(resolve(root, "features/battle/logic/battleRest.ts"), "utf8");
const applyNormalAttackResultSource = readFileSync(resolve(root, "features/battle/logic/applyNormalAttackResult.ts"), "utf8");
const applyMoveDamageResultSource = readFileSync(resolve(root, "features/battle/logic/applyMoveDamageResult.ts"), "utf8");
const battleScreenKeyboardSource = battleScreenSource.slice(battleScreenSource.indexOf("const handleKeyDown"));
const brokenJapanesePattern = new RegExp(
  [
    "\\?{3}",
    "\\uFFFD",
    "\\u7E3A",
    "\\u7E67",
    "\\u8757",
    "\\u87B3",
    "\\u8B7C\\uFF79",
    "\\u8B1A",
    "\\u86FB",
    "\\u7B33",
  ].join("|"),
);
assertScenario(
  "World-facing source should not contain broken Japanese placeholder text",
  [
    appPageSource,
    movesSource,
    recipeMapDefinitionSource,
    recipeMapSceneSource,
    sakuraRoadDefinitionSource,
    sakuraRoadSceneSource,
    dungeonSceneSource,
    worldDebugMenuSource,
  ].every((source) => !brokenJapanesePattern.test(source)),
);
assertScenario("BattleLogPanel should render tokens", battleLogPanelSource.includes("log.tokens.map"));
assertScenario("BattleLogPanel should not render label as the main text", !battleLogPanelSource.includes("log.label"));
assertScenario("BattleLogPanel should use plainText only for accessibility", battleLogPanelSource.includes("aria-label={log.plainText}"));
assertScenario("BattleLogPanel should not branch on BattleLogType", !battleLogPanelSource.includes("log.type"));
assertScenario("BattleLogPanel should not read BattleLogEntry internals", !battleLogPanelSource.includes("log.entry") && !battleLogPanelSource.includes("entry."));
assertScenario("BattleLogPanel should not look up combatant or move ids", !battleLogPanelSource.includes("actorId") && !battleLogPanelSource.includes("targetId") && !battleLogPanelSource.includes("moveId"));
assertScenario("BattleLogPanel should not interpret presentation cues", !battleLogPanelSource.includes("presentation"));
assertScenario("BattleLogPanel should expose an advance button callback", battleLogPanelSource.includes("canAdvance") && battleLogPanelSource.includes("onAdvance"));
assertScenario("BattleScreen should receive visible logs instead of deriving playback internally", battleScreenSource.includes("visibleLogs") && battleScreenSource.includes("canAdvanceBattle"));
assertScenario("BattleScreen should derive presentation from the explicit current log", battleScreenSource.includes("currentLog?.presentation") && !battleScreenSource.includes("visibleLogs.at(-1)?.presentation"));
assertScenario("BattleScreen should delegate presentation parsing to damage number helper", battleScreenSource.includes("getDamageNumberPresentation") && !battleScreenSource.includes("presentation.kind"));
assertScenario("BattleScreen should delegate presentation parsing to heal number helper", battleScreenSource.includes("getHealNumberPresentation"));
assertScenario("BattleScreen should delegate presentation parsing to SP recovery number helper", battleScreenSource.includes("getSpRecoveryNumberPresentation"));
assertScenario("BattleScreen should delegate camera presentation parsing to helper", battleScreenSource.includes("getBattleCameraPresentation") && battleScreenSource.includes("getBattleAdvancedActorId"));
assertScenario("BattleScreen should delegate result reaction parsing to helper", battleScreenSource.includes("getBattleResultPresentation(activeLogPresentation)"));
assertScenario("BattleScreen should not parse tokens for presentation", !battleScreenSource.includes("tokens.find") && !battleScreenSource.includes("token.type"));
assertScenario("BattleScreen should not branch on BattleLogType for damage presentation", !battleScreenSource.includes('log.type === "damage"') && !battleScreenSource.includes("log.type === 'damage'"));
assertScenario("BattleScreen should not branch on BattleLogType for heal presentation", !battleScreenSource.includes('log.type === "heal"') && !battleScreenSource.includes("log.type === 'heal'"));
assertScenario("BattleScreen should not branch on BattleLogType for SP recovery presentation", !battleScreenSource.includes('log.type === "sp-recovered"') && !battleScreenSource.includes("log.type === 'sp-recovered'"));
assertScenario("BattleScreen should not branch on BattleLogType for camera presentation", !battleScreenSource.includes('log.type === "attack-started"') && !battleScreenSource.includes('log.type === "move-used"') && !battleScreenSource.includes('log.type === "evaded"'));
assertScenario("BattleScreen should not branch on BattleLogType for result reactions", !battleScreenSource.includes('log.type === "miss"') && !battleScreenSource.includes('log.type === "evaded"') && !battleScreenSource.includes('log.type === "no-effect"'));
assertScenario("BattleScreen should target damage number by FoodInstanceId", battleScreenSource.includes("damageNumber?.targetId === combatant.instanceId"));
assertScenario("BattleScreen should target heal number by FoodInstanceId", battleScreenSource.includes("healNumber?.targetId === combatant.instanceId"));
assertScenario("BattleScreen should target SP recovery number by FoodInstanceId", battleScreenSource.includes("spRecoveryNumber?.targetId === combatant.instanceId"));
assertScenario("BattleScreen should target camera focus and actor advance by FoodInstanceId", battleScreenSource.includes("activeCameraCombatant?.instanceId === combatant.instanceId") && battleScreenSource.includes("activeAdvancedActorId === combatant.instanceId"));
assertScenario("BattleScreen should target result reactions by FoodInstanceId", battleScreenSource.includes("resultPresentation?.targetId === combatant.instanceId"));
assertScenario("BattleScreen should replay result reactions from current log key", battleScreenSource.includes("activeResultPresentationKey = currentLog?.key") && battleScreenSource.includes("${combatant.instanceId}:${activeResultPresentationKey}"));
assertScenario("BattleScreen should keep log panel and lower UI outside camera layer", battleScreenSource.indexOf("cameraLayerClassName") < battleScreenSource.indexOf("<BattleLogPanel"));
assertScenario("BattleLogPanel should not render floating number presentation", !battleLogPanelSource.includes("DamageNumber") && !battleLogPanelSource.includes("damageNumber") && !battleLogPanelSource.includes("HealNumber") && !battleLogPanelSource.includes("healNumber") && !battleLogPanelSource.includes("SpRecoveryNumber") && !battleLogPanelSource.includes("spRecoveryNumber"));
assertScenario("BattleLogPanel should not render result reactions", !battleLogPanelSource.includes("resultTextReaction") && !battleLogPanelSource.includes("getBattleResultPresentation"));
assertScenario(
  "battle result presentation helper should use presentation cues without display parsing",
  battleResultPresentationSource.includes('case "damage"') &&
    battleResultPresentationSource.includes('case "heal"') &&
    battleResultPresentationSource.includes('case "sp-recovery"') &&
    battleResultPresentationSource.includes('case "miss"') &&
    battleResultPresentationSource.includes('case "evaded"') &&
    battleResultPresentationSource.includes('case "no-effect"') &&
    !battleResultPresentationSource.includes("BattleLogType") &&
    !battleResultPresentationSource.includes("tokens") &&
    !battleResultPresentationSource.includes("plainText") &&
    !battleResultPresentationSource.includes("currentHp") &&
    !battleResultPresentationSource.includes("maxHp"),
);
assertScenario(
  "BattleScreen styles should define result reaction animations and reduced motion",
  battleScreenStylesSource.includes(".resultdamage .characterToken") &&
    battleScreenStylesSource.includes(".resultheal .characterToken") &&
    battleScreenStylesSource.includes(".resultspRecovery .characterToken") &&
    battleScreenStylesSource.includes(".resultTextReaction") &&
    battleScreenStylesSource.includes("@keyframes resultDamageShake") &&
    battleScreenStylesSource.includes("@keyframes resultHealGlow") &&
    battleScreenStylesSource.includes("@keyframes resultSpRecoveryGlow") &&
    battleScreenStylesSource.includes("@keyframes resultTextPop") &&
    battleScreenStylesSource.includes("prefers-reduced-motion") &&
    battleScreenStylesSource.includes(".resultTextReaction") &&
    battleScreenStylesSource.includes("animation: none"),
);
assertScenario("BattleOutcomePanel should receive an outcome prop", battleOutcomePanelSource.includes('BattleOutcome = "victory" | "defeat"') && battleOutcomePanelSource.includes("data-outcome={outcome}"));
assertScenario("BattleOutcomePanel should expose result action only for victory", battleOutcomePanelSource.includes('outcome === "victory" && onShowResult') && battleOutcomePanelSource.includes("onShowResult"));
assertScenario("BattleOutcomePanel should expose continue action for defeat", battleOutcomePanelSource.includes('outcome === "defeat" && onContinue') && battleOutcomePanelSource.includes("defeatPenaltyViewModel"));
assertScenario("BattleOutcomePanel should not calculate battle result", !battleOutcomePanelSource.includes("result.status") && !battleOutcomePanelSource.includes("playerCombatants") && !battleOutcomePanelSource.includes("enemyCombatants"));
assertScenario("BattleOutcomePanel should not calculate defeat penalty", !battleOutcomePanelSource.includes("* 0.2") && !battleOutcomePanelSource.includes(".fe") && !battleOutcomePanelSource.includes("calculateBattleDefeatPenalty"));
assertScenario("BattleOutcomePanel should not call BattleEngine", !battleOutcomePanelSource.includes("resolveNextBattleAction") && !battleOutcomePanelSource.includes("endBattleTurn") && !battleOutcomePanelSource.includes("runBattleTurn") && !battleOutcomePanelSource.includes("runBattleRound"));
assertScenario("BattleResultPanel should receive reward ViewModel", battleResultPanelSource.includes("rewardViewModel") && battleResultPanelSource.includes("displayValue"));
assertScenario("BattleResultPanel should not calculate rewards", !battleResultPanelSource.includes("experience *") && !battleResultPanelSource.includes("earnedFe +") && !battleResultPanelSource.includes("PlayerSaveData") && !battleResultPanelSource.includes("localStorage"));
assertScenario("BattleResultPanel should render growth results from ViewModel", battleResultPanelSource.includes("rewardViewModel.growthResults.map") && battleResultPanelSource.includes("growthResult.statIncreases") && battleResultPanelSource.includes("growthResult.learnedMoveNames"));
assertScenario("BattleResultPanel should not calculate growth", !battleResultPanelSource.includes("getLevelFromExperience") && !battleResultPanelSource.includes("calculateExperienceGain") && !battleResultPanelSource.includes("progressionStatBonuses") && !battleResultPanelSource.includes("levelRewards"));
assertScenario(
  "battle growth result ViewModel source should use reward results without growth recalculation",
  battleGrowthResultViewModelSource.includes("rewardFoodResult.appliedExperience") &&
    battleGrowthResultViewModelSource.includes("rewardFoodResult.previousLevel") &&
    battleGrowthResultViewModelSource.includes("rewardFoodResult.nextLevel") &&
    battleGrowthResultViewModelSource.includes("rewardFoodResult.newlyEarnedStatBonuses") &&
    battleGrowthResultViewModelSource.includes("rewardFoodResult.newlyLearnedMoveIds") &&
    !battleGrowthResultViewModelSource.includes("getLevelFromExperience") &&
    !battleGrowthResultViewModelSource.includes("calculateExperienceGain") &&
    !battleGrowthResultViewModelSource.includes("applyBattleRewardToFoodInstance"),
);
assertScenario("BattleScreen should render post battle panels from an explicit stage prop", battleScreenSource.includes("postBattleView") && battleScreenSource.includes("BattleResultPanel") && battleScreenSource.includes("BattleOutcomePanel"));
assertScenario("BattleScreen should pass reward ViewModel to result panel", battleScreenSource.includes("battleRewardViewModel") && battleScreenSource.includes("rewardViewModel={battleRewardViewModel}"));
assertScenario("BattleScreen should render a readable target cursor", battleScreenSource.includes("className={styles.targetCursor}") && battleScreenSource.includes("▶"));
assertScenario("BattleScreen should render readable rest remaining turns", battleScreenSource.includes("ひとやすみ あと${combatant.remainingRestTurns}ターン"));
assertScenario(
  "BattleScreen should render readable buff debuff and evasion statuses",
  battleScreenSource.includes("${label}アップ +${value} あと${remainingTurns}ターン") &&
    battleScreenSource.includes("${label}ダウン ${value} あと${remainingTurns}ターン") &&
    battleScreenSource.includes('stageLabel("攻撃", combatant.attackStage, combatant.attackStageRemainingTurns)') &&
    battleScreenSource.includes('stageLabel("防御", combatant.defenseStage, combatant.defenseStageRemainingTurns)') &&
    battleScreenSource.includes("回避アップ あと${combatant.evasionUpRemainingTurns}ターン") &&
    battleScreenSource.includes("ぼうぎょ中"),
);
assertScenario(
  "BattleScreen should render confirmed actions with readable Japanese labels",
  battleScreenSource.includes("決定した行動") &&
    battleScreenSource.includes("選びなおす") &&
    battleScreenSource.includes("通常攻撃") &&
    battleScreenSource.includes("対象：{targetNames.join") &&
    battleScreenSource.includes("技：{actionName}") &&
    battleScreenSource.includes("ぼうぎょ") &&
    battleScreenSource.includes("こうさんしますか？"),
);
assertScenario("BattleScreen should expose a battle finish notification button only from completed view", battleScreenSource.includes("onFinishBattle") && battleScreenSource.includes("receivedBattleCompletionResult") && battleScreenSource.includes('postBattleView === "completed"'));
assertScenario("BattleScreen should keep command, move, target, and confirmed panels", battleScreenSource.includes("BattleCommandPanel") && battleScreenSource.includes("BattleMovePanel") && battleScreenSource.includes("BattleTargetPanel") && battleScreenSource.includes("ConfirmedSelectionPanel"));
assertScenario("BattleScreen should keep target selection through selectable target helper", battleScreenSource.includes("getSelectableTargets") && battleScreenSource.includes("getTargetVisualState") && battleScreenSource.includes("onTargetSelect"));
assertScenario("BattleScreen should not inspect logs to decide outcome", !battleScreenSource.includes('log.type === "victory"') && !battleScreenSource.includes('log.type === "defeat"') && !battleScreenSource.includes("logs.some"));
assertScenario("BattleScreen should not own save or reward application responsibilities", !battleScreenSource.includes("PlayerSaveData") && !battleScreenSource.includes("savePlayerSaveData") && !battleScreenSource.includes("localStorage") && !battleScreenSource.includes("applyBattleReward") && !battleScreenSource.includes("calculateBattleDefeatPenalty"));
assertScenario("BattleScreen should map WASD and arrow keys to the same movement actions", battleScreenSource.includes('key === "ArrowUp"') && battleScreenSource.includes('key.toLowerCase() === "w"') && battleScreenSource.includes('key === "ArrowDown"') && battleScreenSource.includes('key.toLowerCase() === "s"') && battleScreenSource.includes('key === "ArrowLeft"') && battleScreenSource.includes('key.toLowerCase() === "a"') && battleScreenSource.includes('key === "ArrowRight"') && battleScreenSource.includes('key.toLowerCase() === "d"'));
assertScenario("BattleScreen should map Enter and Space to confirm", battleScreenSource.includes('key === "Enter"') && battleScreenSource.includes('key === " "') && battleScreenSource.includes('key === "Spacebar"') && battleScreenSource.includes('keyboardAction === "confirm"'));
assertScenario("BattleScreen should show explicit surrender confirmation choices", battleScreenSource.includes("onSurrender") && battleScreenSource.includes('uiState.command === "surrender"') && battleScreenSource.includes("confirmButtonRow") && battleScreenSource.includes("selectedConfirmIndex"));
assertScenario("BattleScreen should prevent default scrolling and stop duplicate key propagation", battleScreenSource.includes("event.preventDefault()") && battleScreenSource.includes("event.stopPropagation()") && battleScreenSource.includes("onKeyDownCapture={handleKeyDown}"));
assertScenario("BattleScreen should ignore repeated keyboard events", battleScreenSource.includes("event.repeat"));
assertScenario("BattleScreen should ignore typing targets", battleScreenSource.includes("isBattleKeyboardInputTarget") && battleScreenSource.includes('tagName === "input"') && battleScreenSource.includes('tagName === "textarea"') && battleScreenSource.includes('tagName === "select"') && battleScreenSource.includes("isContentEditable"));
assertScenario("BattleScreen keyboard confirm should prioritize post battle panels before logs and actions", battleScreenKeyboardSource.indexOf('postBattleView === "completed"') < battleScreenKeyboardSource.indexOf("if (canAdvanceBattle)") && battleScreenKeyboardSource.indexOf('postBattleView === "result"') < battleScreenKeyboardSource.indexOf("if (canAdvanceBattle)") && battleScreenKeyboardSource.indexOf('postBattleView === "outcome"') < battleScreenKeyboardSource.indexOf("if (canAdvanceBattle)"));
assertScenario("BattleScreen keyboard confirm should prioritize log/action advance before hidden selection panels", battleScreenKeyboardSource.indexOf("if (canAdvanceBattle)") < battleScreenKeyboardSource.indexOf('uiState.mode === "move"') && battleScreenKeyboardSource.indexOf("if (canAdvanceBattle)") < battleScreenKeyboardSource.indexOf('uiState.mode === "target"') && battleScreenKeyboardSource.indexOf("if (canAdvanceBattle)") < battleScreenKeyboardSource.indexOf('uiState.mode === "command"'));
assertScenario("BattleScreen keyboard movement should not operate hidden panels during log/action progress", battleScreenSource.includes('if (postBattleView !== "battle" || canAdvanceBattle) return;'));
assertScenario("BattleScreen keyboard should keep mouse callbacks available", battleScreenSource.includes("onClick={() => onCommandSelect(index)}") && battleScreenSource.includes("onClick={() => onMoveSelect(index)}") && battleScreenSource.includes("onClick={isTargetable ? onTargetSelect : undefined}"));
assertScenario("BattleLogPanel should not contain outcome logic", !battleLogPanelSource.includes("BattleOutcome") && !battleLogPanelSource.includes("victory") && !battleLogPanelSource.includes("defeat"));
assertScenario("BattleContainer should keep post battle view in React state", battleContainerSource.includes('BattlePostBattleView = "battle" | "outcome" | "result" | "completed"') && battleContainerSource.includes("setPostBattleView"));
assertScenario("BattleContainer should show outcome without running BattleEngine from BattleScreen", battleContainerSource.includes('battleAdvanceKind === "show-battle-outcome"') && battleContainerSource.includes('setPostBattleView("outcome")'));
assertScenario("BattleContainer should show result only after victory outcome", battleContainerSource.includes('battleState.result.status !== "victory"') && battleContainerSource.includes('setPostBattleView("result")'));
assertScenario("BattleContainer should create reward display from pure functions and external reward definition", battleContainerSource.includes("createBattleRewardSummary") && battleContainerSource.includes("createBattleRewardViewModel") && battleContainerSource.includes("createBattleGrowthResultViewModels") && battleContainerSource.includes("rewardDefinition") && !battleContainerSource.includes("DEV_BATTLE_REWARD_DEFINITION"));
assertScenario("BattleContainer should keep calculated reward result for display and save", battleContainerSource.includes("battleRewardResult") && battleContainerSource.includes("setBattleRewardResult(rewardResult)") && battleContainerSource.includes("applyBattleRewardResultToPlayerSaveData"));
assertScenario("BattleContainer should save battle rewards through existing save helpers", battleContainerSource.includes("applyBattleRewardResultToPlayerSaveData") && battleContainerSource.includes("savePlayerSaveData") && battleContainerSource.includes("storage"));
assertScenario("BattleContainer should guard reward saving once", battleContainerSource.includes("hasSavedBattleRewardRef") && battleContainerSource.includes('setPostBattleView("completed")'));
assertScenario("BattleContainer should save defeat penalty through existing save helpers", battleContainerSource.includes("calculateBattleDefeatPenalty") && battleContainerSource.includes("applyBattleDefeatPenaltyToPlayerSaveData") && battleContainerSource.includes("savePlayerSaveData"));
assertScenario("BattleContainer should guard defeat penalty saving once", battleContainerSource.includes("hasSavedBattleDefeatPenaltyRef") && battleContainerSource.includes("completeBattleDefeat"));
assertScenario("BattleContainer should set updatedAt at save connection points", battleContainerSource.match(/new Date\(\)\.toISOString\(\)/g)?.length === 2);
assertScenario("BattleContainer should define a typed completion result for callers", battleContainerSource.includes("BattleCompletionResult") && battleContainerSource.includes('outcome: "victory"') && battleContainerSource.includes('outcome: "defeat"') && battleContainerSource.includes('outcome: "surrendered"'));
assertScenario("BattleContainer should notify callers only from completed state", battleContainerSource.includes("finishBattle") && battleContainerSource.includes('postBattleView !== "completed"') && battleContainerSource.includes("onBattleComplete(battleCompletionResult)"));
assertScenario("BattleContainer should guard battle completion callback once", battleContainerSource.includes("hasNotifiedBattleCompleteRef") && battleContainerSource.includes("setHasReceivedBattleCompletionResult(true)"));
assertScenario("BattleContainer should pass saved save data in victory and defeat completion results", battleContainerSource.includes("savedPlayerSaveData: savedSaveData") && battleContainerSource.includes("rewardSummary: battleRewardSummary") && battleContainerSource.includes("defeatPenalty: battleDefeatPenaltyResult"));
assertScenario("BattleContainer should complete surrender without save or reward penalty", battleContainerSource.includes('battleState.result.status === "surrendered"') && battleContainerSource.includes('outcome: "surrendered"') && battleContainerSource.includes("savedPlayerSaveData: playerSaveData"));
assertScenario("BattleContainer should resolve surrender through pure battle function and dedicated log", battleContainerSource.includes("applyBattleSurrenderResult") && battleContainerSource.includes("createSurrenderedBattleLogEntry") && battleContainerSource.includes("applyBattleLogEntries"));
assertScenario("BattleContainer should not notify completion before save success", battleContainerSource.indexOf("onBattleComplete(battleCompletionResult)") > battleContainerSource.indexOf("setBattleCompletionResult({"));
assertScenario("BattleContainer should not calculate reward growth or FE arithmetic directly", !battleContainerSource.includes("experienceGain") && !battleContainerSource.includes("feGain") && !battleContainerSource.includes(".fe +") && !battleContainerSource.includes(".fe -"));
assertScenario("BattleDevClient should delegate battle operations to BattleContainer", battleDevClientSource.includes("BattleContainer") && !battleDevClientSource.includes("advanceBattleActionResolution") && !battleDevClientSource.includes("createEnemyBattleActions") && !battleDevClientSource.includes("savePlayerSaveData"));
assertScenario("BattleDevClient should keep development-only reward definition outside BattleContainer", battleDevClientSource.includes("DEV_BATTLE_REWARD_DEFINITION") && !battleContainerSource.includes("partyExperience: 120") && !battleContainerSource.includes("earnedFe: 80"));
assertScenario("Recipe Map definition should own walking map locations as data", recipeMapDefinitionSource.includes("type RecipeMapLandmarkDefinition") && recipeMapDefinitionSource.includes("RECIPE_MAP_DEFINITION") && recipeMapDefinitionSource.includes("landmarks:") && recipeMapDefinitionSource.includes('id: "food-town"') && recipeMapDefinitionSource.includes('id: "sakura-road"'));
assertScenario("App page should define Sakura Road as a three-stage dungeon", appPageSource.includes("const sakuraRoadDungeon") && appPageSource.includes("sakura_road_stage_1") && appPageSource.includes("sakura_road_stage_2") && appPageSource.includes("sakura_road_stage_3") && appPageSource.includes("isBoss: true"));
assertScenario("App page should use GameView for title, food town, map, Sakura Road, Sakura stage, dungeon, and battle", appPageSource.includes('type GameView') && appPageSource.includes('{ type: "title" }') && appPageSource.includes('{ type: "food-town" }') && appPageSource.includes('{ type: "recipe-map" }') && appPageSource.includes('{ type: "sakura-road"; returnState?: DungeonReturnState }') && appPageSource.includes('{ type: "sakura-stage"; returnState?: SakuraStageReturnState }') && appPageSource.includes('{ type: "dungeon"; dungeonId: DungeonId }') && appPageSource.includes('{ type: "battle"; battleInput: BattleInput }') && !appPageSource.includes('type: "battle-transition"'));
assertScenario("App page should start from title and use a single begin action", appPageSource.includes('useState<GameView>({ type: "title" })') && appPageSource.includes("handleBeginGame") && appPageSource.includes("はじめる"));
assertScenario("App page should load or create save data before entering saved exploration", appPageSource.includes("hasLoadablePlayerSave") && appPageSource.includes("continuePlayerSave") && appPageSource.includes("startNewPlayerSave") && appPageSource.includes("enterSavedGame(saveData)") && appPageSource.includes("restoreGameViewFromSaveData"));
assertScenario("App page should define Food Town facilities as data", appPageSource.includes("type FoodTownFacilityDefinition") && appPageSource.includes("const foodTownFacilities") && appPageSource.includes("hero_home") && appPageSource.includes("mayor_house") && appPageSource.includes("miracle_pot") && appPageSource.includes("recipe_map_exit"));
assertScenario("App page should define Food Town facility positions and interaction radii", appPageSource.includes("interactionRadius") && appPageSource.includes("position: { x:") && appPageSource.includes("onInteractFacility={handleFoodTownFacilityInteract}"));
assertScenario("App page should show party, levels, and FE in Food Town", appPageSource.includes("FoodTownView") && appPageSource.includes("partyFoods.map") && appPageSource.includes("food.level") && appPageSource.includes("activeSaveData.fe"));
assertScenario("App page should allow Food Town and recipe map round trips through world routes and facility exit", appPageSource.includes("handleOpenRecipeMap") && appPageSource.includes('setGameView({ type: "recipe-map" })') && recipeMapDefinitionSource.includes('destinationId: "food-town"') && appPageSource.includes('setGameView({ type: "food-town" })') && appPageSource.includes('facility.id === "recipe_map_exit"'));
assertScenario("Exploration screens should render inside the shared 16:9 GameViewport", gameViewportSource.includes("width: \"min(100vw, calc(100vh * 16 / 9))\"") && gameViewportSource.includes("height: \"min(100vh, calc(100vw * 9 / 16))\"") && gameViewportSource.includes("overflow-hidden bg-black") && appPageSource.includes("<GameViewport>") && appPageSource.includes("</GameViewport>"));
assertScenario("App page should keep menu state in React only", appPageSource.includes("isMenuOpen") && appPageSource.includes("currentMenuTab") && appPageSource.includes("useState<MenuTabId>") && !battleContainerSource.includes("MenuContainer") && !battleContainerSource.includes("currentMenuTab"));
assertScenario("App page should allow menu only outside battle exploration scenes", appPageSource.includes('gameView.type === "food-town"') && appPageSource.includes('gameView.type === "recipe-map"') && appPageSource.includes('gameView.type === "sakura-road"') && appPageSource.includes('gameView.type === "sakura-stage"') && appPageSource.includes('gameView.type === "battle"') && appPageSource.includes("canOpenMenu") && appPageSource.includes("<BattleContainer"));
assertScenario("App page should toggle menu with Esc and M", appPageSource.includes('key === "Escape"') && appPageSource.includes('normalizedKey === "m"') && appPageSource.includes("setIsMenuOpen(true)") && appPageSource.includes("setIsMenuOpen(false)"));
assertScenario("App page should page menu with arrow keys", appPageSource.includes('key === "ArrowLeft"') && appPageSource.includes('key === "ArrowRight"') && appPageSource.includes('key === "ArrowUp"') && appPageSource.includes('key === "ArrowDown"') && appPageSource.includes("getNextMenuTabId(current, -1)") && appPageSource.includes("getNextMenuTabId(current, 1)"));
assertScenario("App page should prevent menu keyboard repeats and typing target conflicts", appPageSource.includes("event.repeat") && appPageSource.includes("isMenuKeyboardInputTarget") && appPageSource.includes("event.preventDefault()"));
assertScenario("Menu components should render a two page cooking book with bookmarks", menuBookSource.includes("MenuPage") && menuBookSource.includes("lg:grid-cols-2") && menuBookSource.includes("bg-[#815126]") && menuBookSource.includes("MenuTabs") && menuTabsSource.includes("menuTabDefinitions"));
assertScenario("Menu tabs should include all requested pages and click selection", menuTabsSource.includes('"formation"') && menuTabsSource.includes('"foods"') && menuTabsSource.includes('"encyclopedia"') && menuTabsSource.includes('"adventure-log"') && menuTabsSource.includes('"recipe-map"') && menuTabsSource.includes('"memos"') && menuTabsSource.includes('"save"') && menuTabsSource.includes('"options"') && menuTabsSource.includes("onClick={() => onSelectTab(tab.id)}"));
assertScenario("Menu page should implement formation page and keep placeholders for other tabs", menuPageSource.includes('tab.id === "formation"') && menuPageSource.includes("FormationPage") && menuPageSource.includes("FoodSummaryCard") && menuPageSource.includes("formation.onSave") && menuPageSource.includes('tab.label') && !menuPageSource.includes("PlayerSaveData") && !menuPageSource.includes("BattleState"));
assertScenario("Menu page should implement food list and detail page", menuPageSource.includes('tab.id === "foods"') && menuPageSource.includes("FoodListPage") && menuPageSource.includes("knownMoveNames") && menuPageSource.includes("miracleCookingCount") && menuPageSource.includes("isPartyMember"));
assertScenario("Menu page should implement encyclopedia list and registered detail page", menuPageSource.includes('tab.id === "encyclopedia"') && menuPageSource.includes("EncyclopediaPage") && menuPageSource.includes("normalRecipeName") && menuPageSource.includes("No.{food.encyclopediaNo}"));
assertScenario("Menu components should not own battle save or engine responsibilities", !menuContainerSource.includes("BattleContainer") && !menuBookSource.includes("BattleState") && !menuTabsSource.includes("PlayerSaveData") && !menuPageSource.includes("savePlayerSaveData"));
assertScenario("Menu display source should not contain unicode escape text", !/\\u[0-9a-fA-F]{4}/.test(menuBookSource) && !/\\u[0-9a-fA-F]{4}/.test(menuTabsSource) && !/\\u[0-9a-fA-F]{4}/.test(menuPageSource));
assertScenario("Food display labels should provide Japanese rank and system labels outside MenuPage", foodDisplayLabelsSource.includes("getFoodRankLabel") && foodDisplayLabelsSource.includes("getFoodSystemLabel") && foodDisplayLabelsSource.includes("基本") && foodDisplayLabelsSource.includes("タマゴ") && appPageSource.includes("getFoodRankLabel(definition.rank)") && appPageSource.includes("getFoodSystemLabel(definition.system)") && !menuPageSource.includes('rank === "basic"') && !menuPageSource.includes('system === "egg"'));
assertScenario("App page should provide party formation through the menu page", appPageSource.includes("MenuFormationPageData") && appPageSource.includes("menuFormationData") && appPageSource.includes("draftPartyInstanceIds") && appPageSource.includes("handleTogglePartyFormationFood") && appPageSource.includes("handleSavePartyFormation") && appPageSource.includes("formation={menuFormationData}"));
assertScenario("App page should save party formation through save pure function and storage", appPageSource.includes("applyPartyFormationToPlayerSaveData") && appPageSource.includes("savePlayerSaveData") && appPageSource.indexOf("savePlayerSaveData({") < appPageSource.indexOf("setActiveSaveData(savedSaveData)"));
assertScenario("App page should support party formation keyboard controls without BattleEngine changes", appPageSource.includes("event.repeat") && appPageSource.includes("event.preventDefault()") && appPageSource.includes("handleMenuKeyDown") && appPageSource.includes("activeSaveData.ownedFoods[partyFormationCursorIndex]"));
assertScenario("App page should provide food list data from save data and masters", appPageSource.includes("MenuFoodListPageData") && appPageSource.includes("menuFoodListData") && appPageSource.includes("activeSaveData.ownedFoods.map") && appPageSource.includes("definition.spritePath") && appPageSource.includes("partyInstanceIds.has(food.instanceId)"));
assertScenario("App page should resolve food detail moves from MoveDefinition", appPageSource.includes("getMoveDefinition") && appPageSource.includes("food.knownMoveIds.map") && appPageSource.includes("getMoveDefinition(moveIdValue).name"));
assertScenario("App page should manage food detail state inside menu only", appPageSource.includes("selectedFoodListInstanceId") && appPageSource.includes("isFoodDetailOpen") && appPageSource.includes('currentMenuTab === "foods"') && appPageSource.includes("setIsFoodDetailOpen(false)") && !battleContainerSource.includes("selectedFoodListInstanceId") && !battleContainerSource.includes("isFoodDetailOpen"));
assertScenario("App page should build encyclopedia from foodCatalog and discoveredFoodIds", appPageSource.includes("MenuEncyclopediaPageData") && appPageSource.includes("menuEncyclopediaData") && appPageSource.includes("activeSaveData.discoveredFoodIds") && appPageSource.includes(".sort((a, b) => a.encyclopediaNo - b.encyclopediaNo)") && appPageSource.includes("totalCount: foodCatalog.length"));
assertScenario("App page should show encyclopedia detail only for discovered foods", appPageSource.includes("selectedEncyclopediaFoodId") && appPageSource.includes("isEncyclopediaDetailOpen") && appPageSource.includes("!activeSaveData.discoveredFoodIds.includes(selectedEncyclopediaFoodId)") && appPageSource.includes("normalRecipeName") && appPageSource.includes("foodDefinition.name"));
assertScenario("App page should support encyclopedia keyboard detail return without save mutation", appPageSource.includes('currentMenuTab === "encyclopedia"') && appPageSource.includes("setIsEncyclopediaDetailOpen(false)") && appPageSource.includes("handleOpenEncyclopediaDetail") && !battleContainerSource.includes("selectedEncyclopediaFoodId") && !battleContainerSource.includes("isEncyclopediaDetailOpen"));
assertScenario("Hero home should no longer own party formation UI", !appPageSource.includes("PartyFormationPanel") && !appPageSource.includes("onOpenPartyFormation") && appPageSource.includes("パーティ変更はメニューの「編成」から行えます。"));
assertScenario("App page should keep recipe map progress outside BattleState", appPageSource.includes("RecipeMapProgress") && appPageSource.includes("recipeMapProgress") && appPageSource.includes("setRecipeMapProgress") && !appPageSource.includes("BattleState &"));
assertScenario("App page should render recipe map through the 3D walking scene", appPageSource.includes("RecipeMapScene") && appPageSource.includes("openedRecipeMapLandmarkId") && appPageSource.includes("handleRecipeMapLandmarkInteract") && !appPageSource.includes("onSelectLocation={handleLocationSelect}"));
assertScenario("Recipe Map scene should use shared walking player and camera", recipeMapSceneSource.includes("<Canvas") && recipeMapSceneSource.includes("WorldWalkingPlayer") && recipeMapSceneSource.includes("WorldFollowCamera") && recipeMapSceneSource.includes("RecipeMapEnvironment"));
assertScenario("World illustration object should render fixed transparent planes without billboards", worldIllustrationObjectSource.includes("WorldIllustrationObjectProps") && worldIllustrationObjectSource.includes("useTexture") && worldIllustrationObjectSource.includes("<planeGeometry") && worldIllustrationObjectSource.includes("meshBasicMaterial") && worldIllustrationObjectSource.includes("transparent") && !worldIllustrationObjectSource.includes("Billboard"));
assertScenario("World navigation should map destination ids to world scenes", worldNavigationSource.includes("export type WorldDestinationId") && worldNavigationSource.includes('"recipe-map"') && worldNavigationSource.includes('"food-town"') && worldNavigationSource.includes('"sakura-road"') && worldNavigationSource.includes('"sakura-stage"') && worldNavigationSource.includes("getWorldSceneRoute") && worldNavigationSource.includes('{ type: "recipe-map" }') && worldNavigationSource.includes('{ type: "food-town" }') && worldNavigationSource.includes('{ type: "sakura-road" }') && worldNavigationSource.includes('{ type: "sakura-stage" }'));
assertScenario("Recipe Map definition should collect scene layout data and destination ids", recipeMapDefinitionSource.includes("export const RECIPE_MAP_DEFINITION") && recipeMapDefinitionSource.includes("playerSpawn") && recipeMapDefinitionSource.includes("roads") && recipeMapDefinitionSource.includes("landmarks") && recipeMapDefinitionSource.includes("colliders") && recipeMapDefinitionSource.includes('id: "food-town"') && recipeMapDefinitionSource.includes('id: "sakura-road"') && recipeMapDefinitionSource.includes('name: "サクラ街道"') && recipeMapDefinitionSource.includes('confirmMessage: "サクラ街道へ行きますか？"') && recipeMapDefinitionSource.includes('destinationId: "food-town"') && recipeMapDefinitionSource.includes('destinationId: "sakura-road"') && recipeMapDefinitionSource.includes("/images/world/recipe-map/food-town.png") && recipeMapDefinitionSource.includes("/images/world/recipe-map/sakura-town.png") && recipeMapDefinitionSource.includes("interactionRadius"));
assertScenario("Recipe Map scene should render definition data full-frame and remove placeholder entrance boxes", recipeMapSceneSource.includes("RECIPE_MAP_DEFINITION.landmarks.map") && recipeMapSceneSource.includes("RECIPE_MAP_DEFINITION.roads.map") && recipeMapSceneSource.includes("RECIPE_MAP_DEFINITION.playerSpawn") && recipeMapSceneSource.includes("<WorldIllustrationObject") && recipeMapSceneSource.includes("className=\"h-full w-full\"") && !recipeMapSceneSource.includes("<boxGeometry") && !recipeMapSceneSource.includes("WASD / 矢印キーで移動"));
assertScenario("Recipe Map scene should inspect landmarks without battle responsibility", recipeMapSceneSource.includes("E しらべる") && recipeMapDefinitionSource.includes("confirmMessage") && !recipeMapSceneSource.includes("BattleContainer") && !recipeMapSceneSource.includes("createBattleState"));
assertScenario("Recipe Map landmark panel should confirm with yes or no and navigate through world routes", appPageSource.includes("onConfirmLandmark") && appPageSource.includes("はい") && appPageSource.includes("いいえ") && appPageSource.includes("getWorldSceneRoute") && appPageSource.includes("setGameView(route)") && !appPageSource.includes("ダンジョンはまだ未実装です"));
assertScenario("Recipe Map landmark panel should lock movement and close with Escape", appPageSource.includes("isInteractionLocked={isMenuOpen || openedRecipeMapLandmarkId !== null}") && appPageSource.includes('gameView.type === "recipe-map" && openedRecipeMapLandmarkId !== null') && appPageSource.includes("setOpenedRecipeMapLandmarkId(null)"));
assertScenario("Dungeon definition should describe common multi-map dungeon scene data", dungeonDefinitionSource.includes("export type DungeonMapDefinition") && dungeonDefinitionSource.includes("export type DungeonDefinition") && dungeonDefinitionSource.includes("initialMapId") && dungeonDefinitionSource.includes("maps: readonly DungeonMapDefinition[]") && dungeonDefinitionSource.includes("export type DungeonExitDestination") && dungeonDefinitionSource.includes('type: "world"') && dungeonDefinitionSource.includes('type: "dungeon-map"') && dungeonDefinitionSource.includes('type: "message"'));
assertScenario("Dungeon definition should allow enemy symbols per map", dungeonDefinitionSource.includes("export type DungeonEnemySymbolDefinition") && dungeonDefinitionSource.includes("encounterId") && dungeonDefinitionSource.includes("radius") && dungeonDefinitionSource.includes("enemySymbols: readonly DungeonEnemySymbolDefinition[]"));
const dungeonEncounterDefinitions = dungeonEncountersModule.dungeonEncounterDefinitions;
const dungeonEncounterIds = dungeonEncounterDefinitions.map((definition) => definition.id);
const dungeonEncounterIdSet = new Set(dungeonEncounterIds);
const dungeonEncounterEnemyFoodIds = dungeonEncounterDefinitions.flatMap((definition) => definition.enemies.map((enemy) => enemy.foodId));
const foodIdSet = new Set(foodsModule.foodCatalog.map((food) => food.id));
const sakuraRoadReferencedEncounterIds = [...sakuraRoadDefinitionSource.matchAll(/encounterId: "([^"]+)"/g)].map((match) => match[1]);
assertScenario("Dungeon encounters should define unique non-empty Sakura Road encounter masters", dungeonEncountersSource.includes("export type DungeonEncounterDefinition") && dungeonEncountersSource.includes("DungeonEncounterEnemyDefinition") && dungeonEncountersSource.includes("rewardDefinition") && dungeonEncountersSource.includes("battleStateType") && dungeonEncounterIds.length === dungeonEncounterIdSet.size && dungeonEncounterDefinitions.every((definition) => definition.enemies.length >= 1 && definition.enemies.length <= 3));
assertScenario("Dungeon encounters should include all Sakura Road encounter ids", ["sakura-road-normal-1", "sakura-road-normal-2", "sakura-road-normal-3"].every((encounterId) => dungeonEncounterIdSet.has(encounterId)) && sakuraRoadReferencedEncounterIds.every((encounterId) => dungeonEncounterIdSet.has(encounterId)));
assertScenario("Dungeon encounters should reference known FoodIds", dungeonEncounterEnemyFoodIds.length > 0 && dungeonEncounterEnemyFoodIds.every((enemyFoodId) => foodIdSet.has(enemyFoodId)));
assertScenario("Sakura stage boss encounter should be defined as a boss premium sushi battle", dungeonEncounterIdSet.has("sakura-stage-boss-premium-sushi") && dungeonEncountersSource.includes('id: "sakura-stage-boss-premium-sushi"') && dungeonEncountersSource.includes('battleStateType: "boss"') && dungeonEncountersSource.includes('foodId("food_premium_sushi")'));
expectThrows("Dungeon encounter resolver should reject unknown encounter ids", () => dungeonEncountersModule.getDungeonEncounterDefinition("missing-encounter"));
assertScenario("Dungeon enemy symbol should be display-only and battle-free", dungeonEnemySymbolSource.includes("DungeonEnemySymbol") && dungeonEnemySymbolSource.includes("WorldIllustrationObject") && dungeonEnemySymbolSource.includes("<planeGeometry") && !dungeonEnemySymbolSource.includes("BattleContainer") && !dungeonEnemySymbolSource.includes("createBattleState"));
assertScenario("Dungeon scene should render shared dungeon walking and exits without battle responsibility", dungeonSceneSource.includes("DungeonScene") && dungeonSceneSource.includes("WorldWalkingPlayer") && dungeonSceneSource.includes("WorldFollowCamera") && dungeonSceneSource.includes("currentMap.exits") && dungeonSceneSource.includes("E しらべる") && dungeonSceneSource.includes("はい") && dungeonSceneSource.includes("いいえ") && !dungeonSceneSource.includes("BattleContainer") && !dungeonSceneSource.includes("createBattleState"));
assertScenario("Dungeon scene should move between maps and reset player position", dungeonSceneSource.includes("currentMapId") && dungeonSceneSource.includes("setCurrentMapId") && dungeonSceneSource.includes('case "dungeon-map"') && dungeonSceneSource.includes("playerPositionRef.current.set(...currentMap.playerSpawn)") && dungeonSceneSource.includes("key={currentMap.id}") && dungeonSceneSource.includes("messageText"));
assertScenario("Battle navigation should only define dungeon battle requests", battleNavigationSource.includes("export type BattleRequest") && battleNavigationSource.includes("encounterId") && battleNavigationSource.includes('returnScene: "dungeon"') && battleNavigationSource.includes("dungeonId") && battleNavigationSource.includes("mapId") && battleNavigationSource.includes("enemySymbolId") && battleNavigationSource.includes("playerPosition") && battleNavigationSource.includes("createDungeonBattleRequest") && !battleNavigationSource.includes("BattleDefinition") && !battleNavigationSource.includes("createBattleSession") && !battleNavigationSource.includes("completeBattleNavigation"));
assertScenario("Battle session should create BattleDefinition from BattleRequest and encounter data", battleSessionSource.includes("export type BattleDefinition") && battleSessionSource.includes('battleType: "dungeon"') && battleSessionSource.includes("battleStateType") && battleSessionSource.includes("enemyParty") && battleSessionSource.includes("rewardDefinition") && battleSessionSource.includes("returnContext") && battleSessionSource.includes('returnScene: "dungeon"') && battleSessionSource.includes("getDungeonEncounterDefinition") && battleSessionSource.includes("createEncounterEnemyParty") && battleSessionSource.includes("request.encounterId") && battleSessionSource.includes("request.playerPosition") && !battleSessionSource.includes("createBattleState") && !battleSessionSource.includes("BattleContainer"));
assertScenario("Battle session should preserve stage boss gate return context", battleNavigationSource.includes('"boss-gate"') && battleNavigationSource.includes("bossGateId") && battleNavigationSource.includes("defeatedBossGateIds") && battleSessionSource.includes('"boss-gate"') && battleSessionSource.includes("bossGateId") && battleSessionSource.includes("defeatedBossGateIds"));
assertScenario("Dungeon scene should detect enemy contact and notify battle requests without Battle UI", dungeonSceneSource.includes("DungeonEnemyContactWatcher") && dungeonSceneSource.includes("distance <= playerRadius + symbol.radius") && dungeonSceneSource.includes("ignoredEnemySymbolId") && dungeonSceneSource.includes("敵があらわれた！") && dungeonSceneSource.includes("戦う") && dungeonSceneSource.includes("戦わない") && dungeonSceneSource.includes("createDungeonBattleRequest") && dungeonSceneSource.includes("onBattleRequest") && !dungeonSceneSource.includes("BattleScreen") && !dungeonSceneSource.includes("BattleContainer"));
assertScenario("Sakura Road should be a three-map definition plus a thin DungeonScene wrapper", sakuraRoadDefinitionSource.includes("SAKURA_ROAD_DEFINITION") && sakuraRoadDefinitionSource.includes('initialMapId: "sakura-road-1"') && sakuraRoadDefinitionSource.includes('title: "サクラ街道 1"') && sakuraRoadDefinitionSource.includes('title: "サクラ街道 2"') && sakuraRoadDefinitionSource.includes('title: "サクラ街道 3"') && sakuraRoadDefinitionSource.includes('mapId: "sakura-road-2"') && sakuraRoadDefinitionSource.includes('mapId: "sakura-road-3"') && sakuraRoadDefinitionSource.includes("sakura-road-1-enemy-1") && sakuraRoadDefinitionSource.includes("sakura-road-2-enemy-1") && sakuraRoadDefinitionSource.includes("sakura-road-2-enemy-2") && sakuraRoadDefinitionSource.includes("sakura-road-3-enemy-1") && sakuraRoadDefinitionSource.includes("sakura-road-normal-1") && sakuraRoadDefinitionSource.includes("sakura-road-normal-2") && sakuraRoadDefinitionSource.includes("sakura-road-normal-3") && sakuraRoadDefinitionSource.includes('destinationId: "sakura-stage"') && sakuraRoadDefinitionSource.includes("サクラの町へ進みますか？") && sakuraRoadSceneSource.includes("<DungeonScene") && sakuraRoadSceneSource.includes("SAKURA_ROAD_DEFINITION") && !sakuraRoadSceneSource.includes("WorldWalkingPlayer") && !sakuraRoadSceneSource.includes("WorldFollowCamera"));
assertScenario("Sakura Road maps should share a closer camera offset", sakuraRoadDefinitionSource.includes("const SAKURA_ROAD_CAMERA") && sakuraRoadDefinitionSource.includes("position: [0, 4.4, 5.2]") && sakuraRoadDefinitionSource.includes("fov: 42") && sakuraRoadDefinitionSource.includes("followHeight: 4.4") && sakuraRoadDefinitionSource.includes("trailingZ: 5.2") && sakuraRoadDefinitionSource.includes("camera: SAKURA_ROAD_CAMERA") && !sakuraRoadDefinitionSource.includes("followHeight: 8.4") && !sakuraRoadDefinitionSource.includes("trailingZ: 9.4"));
assertScenario("App page should navigate between recipe map, food town, and Sakura Road without persistent exploration headers", appPageSource.includes('gameView.type === "sakura-road"') && appPageSource.includes("SakuraRoadScene") && appPageSource.includes("handleNavigateWorldDestination") && appPageSource.includes("setGameView(route)") && !appPageSource.includes("<h1 className=\"text-3xl font-black text-[#563018] sm:text-5xl\">サクラ街道</h1>"));
assertScenario("App page should route dungeon BattleRequest through BattleSession into BattleContainer and return to dungeon", appPageSource.includes('source: "dungeon-encounter"') && appPageSource.includes("createBattleSession(request)") && appPageSource.includes("createBattleStateFromBattleDefinition") && appPageSource.includes("enemyParty: battleDefinition.enemyParty") && appPageSource.includes("rewardDefinition: battleDefinition.rewardDefinition") && appPageSource.includes("const { battleDefinition } = gameView.battleInput") && appPageSource.includes("const { returnContext } = battleDefinition") && appPageSource.includes("playerPosition: returnContext.playerPosition") && appPageSource.includes("ignoredEnemySymbolId: returnContext.enemySymbolId") && appPageSource.includes("onBattleRequest={handleDungeonBattleRequest}") && appPageSource.includes("BattleContainer") && !appPageSource.includes("BattleNavigationPanel") && !appPageSource.includes("Battle終了（仮）") && !appPageSource.includes("completeBattleNavigation") && !appPageSource.includes("battleRequest: BattleRequest"));
assertScenario("Development world debug menu should be gated to development and opened with F2", worldDebugMenuSource.includes('process.env.NODE_ENV !== "development"') && worldDebugMenuSource.includes('event.key !== "F2"') && worldDebugMenuSource.includes("event.repeat") && worldDebugMenuSource.includes("TEST"));
assertScenario("Development world debug menu should expose direct scene and encounter shortcuts", worldDebugMenuSource.includes("フードタウン") && worldDebugMenuSource.includes("レシピマップ") && worldDebugMenuSource.includes("サクラ街道 1") && worldDebugMenuSource.includes("サクラステージ") && worldDebugMenuSource.includes("sakuraStageMaps.map") && worldDebugMenuSource.includes("sakura-road-normal-1") && worldDebugMenuSource.includes("sakura-road-normal-2") && worldDebugMenuSource.includes("sakura-road-normal-3"));
assertScenario("App page should wire debug shortcuts without creating BattleState in the debug menu", appPageSource.includes("<WorldDebugMenu") && appPageSource.includes("handleDebugGoFoodTown") && appPageSource.includes("handleDebugGoRecipeMap") && appPageSource.includes("handleDebugGoSakuraRoadMap") && appPageSource.includes("handleDebugStartEncounter") && appPageSource.includes("createDungeonBattleRequest({") && appPageSource.includes("handleDungeonBattleRequest(createDungeonBattleRequest") && !worldDebugMenuSource.includes("createBattleState") && !worldDebugMenuSource.includes("createBattleSession"));
assertScenario("App page should start real battles through BattleContainer", appPageSource.includes("BattleContainer") && appPageSource.includes("initialBattleState={gameView.battleInput.battleState}") && appPageSource.includes("onBattleComplete={handleBattleComplete}"));
assertScenario("App page should create fresh dungeon battle input with existing battle factories", appPageSource.includes("createBattleState") && appPageSource.includes("beginPlayerCommandSelection") && appPageSource.includes("createDungeonBattleState") && appPageSource.includes("getPlayerBattleParty(saveData)"));
assertScenario("App page should pass BattleContainer dependencies from outside", appPageSource.includes("rewardDefinition={gameView.battleInput.rewardDefinition}") && appPageSource.includes("foodDefinitions={foodCatalog}") && appPageSource.includes("experienceTables={experienceTables}") && appPageSource.includes("evolutionRules={sampleEvolutionRules}") && appPageSource.includes("moveDefinitions={sampleMoveDefinitions}"));
assertScenario("App page should reflect saved PlayerSaveData and persist map progress after victory", appPageSource.includes("setActiveSaveData(result.savedPlayerSaveData)") && appPageSource.includes("applyDungeonStageClearToRecipeMapProgress") && appPageSource.includes("applyRecipeMapProgressToPlayerSaveData") && appPageSource.includes("savePlayerSaveData") && appPageSource.includes('result.outcome === "victory"'));
assertScenario("App page should define Sakura Road recipe rewards as stage data", appPageSource.includes("recipeRewardIds") && appPageSource.includes('recipeId("recipe_food_chocolate")') && appPageSource.includes('recipeId("recipe_food_fried-chicken")') && appPageSource.includes('recipeId("recipe_food_toast")'));
const appVictoryBranchStartIndex = appPageSource.indexOf('if (result.outcome === "victory" && stage)');
assertScenario("App page should add recipe rewards only after victory without reapplying battle rewards", appPageSource.includes("applyRecipeRewardsToPlayerSaveData") && appPageSource.includes("recipeIds: stage.recipeRewardIds") && appPageSource.indexOf("applyRecipeRewardsToPlayerSaveData", appVictoryBranchStartIndex) > appVictoryBranchStartIndex && !appPageSource.includes("applyBattleRewardSummaryToPlayerSaveData"));
assertScenario("App page should save map progress and recipe rewards in one post battle save", appPageSource.includes("saveDataWithStageRewards") && appPageSource.includes("saveData: saveDataWithStageRewards") && appPageSource.includes("didSaveStageRewards"));
assertScenario("Food Town miracle pot should open the miracle cooking overlay by facility id", appPageSource.includes('facility.id === "miracle_pot"') && appPageSource.includes("setIsMiracleCookingOpen(true)") && appPageSource.includes("<MiracleCookingContainer") && appPageSource.includes("onCancel={handleCloseMiracleCooking}") && appPageSource.includes("onComplete={handleCompleteMiracleCooking}"));
assertScenario("Food Town miracle cooking should lock exploration and menu while the overlay is open", appPageSource.includes("!isMiracleCookingOpen") && appPageSource.includes("isInteractionLocked={isMenuOpen || isFacilityPanelOpen || isMiracleCookingOpen}") && appPageSource.includes('key === "Escape" && gameView.type === "food-town" && isMiracleCookingOpen'));
assertScenario("Food Town miracle cooking should use existing pure logic preview and execution service", miracleCookingContainerSource.includes("createMiracleCookingCandidates") && miracleCookingContainerSource.includes("createMiracleCookingPreview") && miracleCookingContainerSource.includes("executeMiracleCooking") && miracleCookingContainerSource.includes("doesMiracleCookingPreviewMatchExecution") && !miracleCookingContainerSource.includes("createMiracleCookingInheritanceResult"));
assertScenario("Food Town miracle cooking should select parent FoodInstanceIds without duplicate or over-3 selection", miracleCookingContainerSource.includes("MAX_PARENT_COUNT = 3") && miracleCookingContainerSource.includes("selectedParentIds") && miracleCookingContainerSource.includes("FoodInstanceId") && miracleCookingContainerSource.includes("current.includes(instanceId)") && miracleCookingContainerSource.includes("current.length >= MAX_PARENT_COUNT"));
assertScenario("Food Town miracle cooking should support two- and three-parent candidates without UI-side candidate branching", miracleCookingContainerSource.includes("parentInstances: selectedParents") && miracleCookingContainerSource.includes("sampleSpecialCookingRules") && miracleCookingContainerSource.includes("sampleGoldenCookingRules") && !miracleCookingContainerSource.includes('candidate.kind === "special"') && !miracleCookingContainerSource.includes('candidate.kind === "normal"'));
assertScenario("Food Town miracle cooking preview should keep stat and party calculation out of the container", miracleCookingContainerSource.includes("MiracleCookingPreviewPanel") && !miracleCookingContainerSource.includes("Math.floor") && !miracleCookingContainerSource.includes("baseStats.hp +") && !miracleCookingContainerSource.includes("nextPartySlots"));
assertScenario("Food Town miracle cooking should keep FE calculation and insufficient FE checks out of the UI", !miracleCookingContainerSource.includes("getMiracleCookingCost") && !miracleCookingContainerSource.includes(".fe -") && !miracleCookingContainerSource.includes("foodEnergy") && !miracleCookingPreviewPanelSource.includes("preview.foodEnergy"));
assertScenario("Food Town miracle cooking should prevent double execution and avoid auto-saving", miracleCookingContainerSource.includes("isExecuting") && miracleCookingContainerSource.includes("hasExecuted") && !miracleCookingContainerSource.includes("savePlayerSaveData") && !miracleCookingContainerSource.includes("cookRecipe") && !miracleCookingContainerSource.includes("cookMiracleFood"));
assertScenario("App page should not clear stages on defeat or surrender", appPageSource.includes('if (result.outcome === "victory" && stage)') && appPageSource.includes('setMapMessage(getCompletionMessage(result))') && appPageSource.includes('setGameView({ type: "dungeon", dungeonId: dungeon.id })'));
assertScenario("App page should unlock Sakura Town after final Sakura Road victory", appPageSource.includes('clearUnlockLocationIds: ["sakura_town"]') && appPageSource.includes("isFinalStage") && appPageSource.includes('setGameView(isFinalStage ? { type: "recipe-map" } : { type: "dungeon", dungeonId: dungeon.id })'));
assertScenario("App page should keep battle-dev reward constants out of real connection", !appPageSource.includes("DEV_BATTLE_REWARD_DEFINITION"));
assertScenario("App page should not own battle progression or reward save responsibility", !appPageSource.includes("advanceBattleActionResolution") && !appPageSource.includes("runBattleTurn") && !appPageSource.includes("runBattleRound") && !appPageSource.includes("applyBattleRewardSummaryToPlayerSaveData") && !appPageSource.includes("applyBattleDefeatPenaltyToPlayerSaveData"));
assertScenario("App page should render Food Town through the 3D scene component", appPageSource.includes("FoodTownScene") && foodTownSceneSource.includes("<Canvas") && foodTownSceneSource.includes("FoodTownEnvironment") && foodTownSceneSource.includes("FoodTownPlayer") && foodTownSceneSource.includes("FoodTownCamera"));
assertScenario("Shared world player should use the specified 2D character sprite as a billboard", worldWalkingPlayerSource.includes("/images/characters/foods/food_egg/idle-front.png") && worldWalkingPlayerSource.includes("<Billboard") && worldWalkingPlayerSource.includes("<planeGeometry"));
assertScenario("Shared world player movement should support WASD and arrow keys", worldWalkingPlayerSource.includes('"w"') && worldWalkingPlayerSource.includes('"a"') && worldWalkingPlayerSource.includes('"s"') && worldWalkingPlayerSource.includes('"d"') && worldWalkingPlayerSource.includes('"arrowup"') && worldWalkingPlayerSource.includes('"arrowdown"') && worldWalkingPlayerSource.includes('"arrowleft"') && worldWalkingPlayerSource.includes('"arrowright"'));
assertScenario("Shared world player movement should prevent scrolling and ignore typing targets", worldWalkingPlayerSource.includes("event.preventDefault()") && worldWalkingPlayerSource.includes("isKeyboardInputTarget") && worldWalkingPlayerSource.includes("isContentEditable"));
assertScenario("Shared world movement should normalize diagonal movement and resolve colliders", worldMovementSource.includes("normalizeWorldMovement") && worldMovementSource.includes("resolveWorldMovement") && worldMovementSource.includes("canOccupyWorldPoint") && worldMovementSource.includes("getNearestWorldInteractionTarget"));
assertScenario("Food Town facilities should be inspected by E or Enter near the closest facility", worldWalkingPlayerSource.includes('key === "e"') && worldWalkingPlayerSource.includes('key === "enter"') && worldWalkingPlayerSource.includes("getNearestWorldInteractionTarget") && foodTownSceneSource.includes("E しらべる"));
assertScenario("Food Town facility panel should open from interaction instead of facility click navigation", appPageSource.includes("openedFacilityId") && appPageSource.includes("isFacilityPanelOpen") && appPageSource.includes("handleFoodTownFacilityInteract") && !appPageSource.includes("onClick={() => facility.id"));
assertScenario("Shared world player should expose motion state for future directional sprites", worldWalkingPlayerSource.includes("type WorldPlayerMotion") && worldWalkingPlayerSource.includes('facing: "up" | "down" | "left" | "right"') && worldWalkingPlayerSource.includes("isMoving"));
assertScenario("Shared world walking animation should use delta time and only activate while moving", worldWalkingPlayerSource.includes("walkTimeRef.current += delta") && worldWalkingPlayerSource.includes("bounce") && worldWalkingPlayerSource.includes("rotation.z") && worldWalkingPlayerSource.includes("stretch"));
assertScenario("Shared world player should render a local oval shadow that changes while walking", worldWalkingPlayerSource.includes("shadowRef") && worldWalkingPlayerSource.includes("<circleGeometry") && worldWalkingPlayerSource.includes("shadowScale"));
assertScenario("Food Town facility panel should lock movement and further interactions", appPageSource.includes("isInteractionLocked={isMenuOpen || isFacilityPanelOpen || isMiracleCookingOpen}") && foodTownPlayerSource.includes("WorldWalkingPlayer") && worldWalkingPlayerSource.includes("pressedKeysRef.current.clear()") && worldWalkingPlayerSource.includes("nearestTargetId = isInteractionLocked"));
assertScenario("Food Town facility panel should close with Escape before opening the menu", appPageSource.includes('key === "Escape" && gameView.type === "food-town" && openedFacilityId !== null') && appPageSource.includes("setOpenedFacilityId(null)"));
assertScenario("Old specific illustration objects should be removed", !foodTownIllustrationObjectExists && !recipeMapLandmarkObjectExists);
assertScenario("Food Town mayor house should be defined as enlarged illustration data", foodTownEnvironmentSource.includes("FoodTownIllustrationDefinition") && foodTownEnvironmentSource.includes("FOOD_TOWN_ILLUSTRATION_DEFINITIONS") && foodTownEnvironmentSource.includes('id: "mayor-house"') && foodTownEnvironmentSource.includes("/images/world/food-town/mayor-house.png") && foodTownEnvironmentSource.includes("position: [0, 3.4, -7.15]") && foodTownEnvironmentSource.includes("rotationY: 0") && foodTownEnvironmentSource.includes("width: 9") && foodTownEnvironmentSource.includes("height: 6.8"));
assertScenario("Food Town six facilities should be defined as enlarged illustration data", foodTownEnvironmentSource.includes('id: "hero-home"') && foodTownEnvironmentSource.includes("/images/world/food-town/player-house.png") && foodTownEnvironmentSource.includes("position: [-7.85, 3, 7.6]") && foodTownEnvironmentSource.includes("width: 6") && foodTownEnvironmentSource.includes('id: "inn"') && foodTownEnvironmentSource.includes("/images/world/food-town/inn.png") && foodTownEnvironmentSource.includes("width: 6.2") && foodTownEnvironmentSource.includes('id: "bakery"') && foodTownEnvironmentSource.includes("/images/world/food-town/bakery.png") && foodTownEnvironmentSource.includes("width: 5.2") && foodTownEnvironmentSource.includes('id: "researcher"') && foodTownEnvironmentSource.includes("/images/world/food-town/researcher-house.png") && foodTownEnvironmentSource.includes('id: "miracle-pot"') && foodTownEnvironmentSource.includes("/images/world/food-town/miracle-pot.png") && foodTownEnvironmentSource.includes("width: 4.2") && foodTownEnvironmentSource.includes("height: 4.2"));
assertScenario("Food Town scenery should have a separate data-driven illustration definition", foodTownEnvironmentSource.includes("export type FoodTownSceneryDefinition") && foodTownEnvironmentSource.includes("colliderId?: string") && foodTownEnvironmentSource.includes("export const FOOD_TOWN_SCENERY_DEFINITIONS: readonly FoodTownSceneryDefinition[]") && foodTownEnvironmentSource.includes("FOOD_TOWN_SCENERY_DEFINITIONS.map"));
assertScenario("Food Town scenery should not mix unavailable scenery assets into building data", !foodTownEnvironmentSource.includes("/images/world/food-town/tree.png") && !foodTownEnvironmentSource.includes("/images/world/food-town/flower.png") && !foodTownEnvironmentSource.includes("/images/world/food-town/rock.png") && !foodTownEnvironmentSource.includes("/images/world/food-town/fence.png") && !foodTownEnvironmentSource.includes("/images/world/food-town/street-lamp.png") && !foodTownEnvironmentSource.includes("/images/world/food-town/sign.png") && !foodTownEnvironmentSource.includes("/images/world/food-town/bush.png"));
assertScenario("Food Town registered scenery texture paths should be verified from definitions", foodTownSceneryDefinitionsSource.includes("FOOD_TOWN_SCENERY_DEFINITIONS") && Array.isArray(foodTownSceneryTexturePaths));
assertScenario("Food Town environment should render illustration definitions through the common component", foodTownEnvironmentSource.includes("FOOD_TOWN_ILLUSTRATION_DEFINITIONS.map") && foodTownEnvironmentSource.includes("<WorldIllustrationObject") && !foodTownEnvironmentSource.includes("MayorHouseIllustration"));
assertScenario("Food Town mayor house should not be rendered as a box or billboard", !foodTownEnvironmentSource.includes('id: "mayor-house", position') && !foodTownEnvironmentSource.includes("<Billboard"));
assertScenario("Food Town facility placeholder geometry should be removed from the environment", !foodTownEnvironmentSource.includes("<boxGeometry") && !foodTownEnvironmentSource.includes("<coneGeometry") && !foodTownEnvironmentSource.includes("<cylinderGeometry") && !foodTownEnvironmentSource.includes("<sphereGeometry"));
assertScenario("Food Town facility colliders and interaction points should remain available", foodTownMovementSource.includes('{ id: "mayor-house", minX: -3.2, maxX: 3.2') && foodTownMovementSource.includes('{ id: "hero-home", minX: -10.35, maxX: -5.35') && foodTownMovementSource.includes('{ id: "miracle-pot", minX: -1.4, maxX: 1.4') && appPageSource.includes('id: "mayor_house"') && appPageSource.includes("interactionRadius"));
assertScenario("Food Town camera should follow the player position smoothly through the shared camera", foodTownCameraSource.includes("WorldFollowCamera") && worldFollowCameraSource.includes("camera.position.lerp") && worldFollowCameraSource.includes("camera.lookAt") && foodTownSceneSource.includes("PerspectiveCamera") === false);
assertScenario("Food Town scene should keep battle components free of town movement responsibility", !battleContainerSource.includes("FoodTownScene") && !battleScreenSource.includes("FoodTownScene") && !battleContainerSource.includes("FOOD_TOWN_COLLIDERS") && !battleScreenSource.includes("FOOD_TOWN_COLLIDERS"));
assertScenario("BattleDamageNumber should render only the numeric value", battleDamageNumberSource.includes("{value}") && !battleDamageNumberSource.includes("targetId") && !battleDamageNumberSource.includes("presentation") && !battleDamageNumberSource.includes("log."));
assertScenario("BattleHealNumber should render only the numeric value", battleHealNumberSource.includes("{value}") && !battleHealNumberSource.includes("targetId") && !battleHealNumberSource.includes("presentation") && !battleHealNumberSource.includes("log."));
assertScenario("BattleSpRecoveryNumber should render only the numeric value", battleSpRecoveryNumberSource.includes("{value}") && !battleSpRecoveryNumberSource.includes("targetId") && !battleSpRecoveryNumberSource.includes("presentation") && !battleSpRecoveryNumberSource.includes("log."));
assertScenario("damage number helper should use presentation cues only", damageNumberPresentationSource.includes("presentationCue?.kind !== \"damage\"") && !damageNumberPresentationSource.includes("BattleLogType") && !damageNumberPresentationSource.includes("tokens") && !damageNumberPresentationSource.includes("plainText"));
assertScenario("heal number helper should use presentation cues only", healNumberPresentationSource.includes("presentationCue?.kind !== \"heal\"") && !healNumberPresentationSource.includes("BattleLogType") && !healNumberPresentationSource.includes("tokens") && !healNumberPresentationSource.includes("plainText"));
assertScenario("SP recovery number helper should use presentation cues only", spRecoveryNumberPresentationSource.includes("presentationCue?.kind !== \"sp-recovery\"") && !spRecoveryNumberPresentationSource.includes("BattleLogType") && !spRecoveryNumberPresentationSource.includes("tokens") && !spRecoveryNumberPresentationSource.includes("plainText"));
assertScenario("battle camera helper should use presentation cues only", battleCameraPresentationSource.includes('case "focus-actor"') && battleCameraPresentationSource.includes('case "damage"') && battleCameraPresentationSource.includes('case "heal"') && battleCameraPresentationSource.includes('case "sp-recovery"') && !battleCameraPresentationSource.includes("BattleLogType") && !battleCameraPresentationSource.includes("tokens") && !battleCameraPresentationSource.includes("plainText"));
assertScenario("battle camera helper should not depend on state or React", !battleCameraPresentationSource.includes("BattleState") && !battleCameraPresentationSource.includes("useState") && !battleCameraPresentationSource.includes("React"));
assertScenario("BattleScreen styles should define camera focus and actor advance classes", battleScreenStylesSource.includes(".cameraLayer") && battleScreenStylesSource.includes(".cameraFocusPlayer") && battleScreenStylesSource.includes(".cameraFocusEnemy") && battleScreenStylesSource.includes(".presentationActor.player") && battleScreenStylesSource.includes(".presentationActor.enemy"));
assertScenario("BattleScreen layout should place enemies left and players right", /\.enemyParty\s*\{\s*left:/.test(battleScreenStylesSource) && /\.playerParty\s*\{\s*right:/.test(battleScreenStylesSource));
assertScenario("BattleScreen camera should move layer left for right-side player focus and right for left-side enemy focus", /\.cameraFocusPlayer\s*\{\s*transform:\s*translateX\(-10%\)\s*scale\(1\.15\);/.test(battleScreenStylesSource) && /\.cameraFocusEnemy\s*\{\s*transform:\s*translateX\(10%\)\s*scale\(1\.15\);/.test(battleScreenStylesSource));
assertScenario("BattleScreen camera should return to neutral transform", battleScreenStylesSource.includes(".cameraLayer") && battleScreenStylesSource.includes("transform: translateX(0) scale(1);"));
assertScenario("BattleScreen actor advance should move player right and enemy left", /\.presentationActor\.player\s+\.characterToken\s*\{\s*transform:\s*translateX\(1\.25rem\);/.test(battleScreenStylesSource) && /\.presentationActor\.enemy\s+\.characterToken\s*\{\s*transform:\s*translateX\(-1\.25rem\);/.test(battleScreenStylesSource));
assertScenario("BattleScreen styles should stop camera transitions for reduced motion", battleScreenStylesSource.includes("@media (prefers-reduced-motion: reduce)") && battleScreenStylesSource.includes(".cameraLayer") && battleScreenStylesSource.includes("transition: none"));
assertScenario("BattleScreen should not call BattleEngine from BattleLog UI", !battleLogPanelSource.includes("runBattleRound") && !battleLogPanelSource.includes("resolveNextBattleAction"));
assertScenario("surrender result application should not save or calculate rewards", applyBattleSurrenderResultSource.includes('status: "surrendered"') && !applyBattleSurrenderResultSource.includes("savePlayerSaveData") && !applyBattleSurrenderResultSource.includes("createBattleRewardSummary") && !applyBattleSurrenderResultSource.includes("calculateBattleDefeatPenalty"));
assertScenario("battle rest duration constant should be six turns", battleRestSource.includes("BATTLE_REST_DURATION_TURNS = 6"));
assertScenario("normal attack rest application should use the shared rest duration", applyNormalAttackResultSource.includes("BATTLE_REST_DURATION_TURNS") && !applyNormalAttackResultSource.includes("RESTING_TURNS_ON_HP_ZERO = 3") && !applyNormalAttackResultSource.includes("remainingTurns: 3"));
assertScenario("move damage rest application should use the shared rest duration", applyMoveDamageResultSource.includes("BATTLE_REST_DURATION_TURNS") && !applyMoveDamageResultSource.includes("RESTING_TURNS_ON_HP_ZERO = 3") && !applyMoveDamageResultSource.includes("remainingTurns: 3"));
assertScenario("BattleContainer should store log playback state", battleContainerSource.includes("visibleLogCount") && battleContainerSource.includes("setVisibleLogCount"));
assertScenario("BattleContainer should pass visible logs and exact current log to BattleScreen", battleContainerSource.includes("visibleLogs={visibleLogs}") && battleContainerSource.includes("currentLog={currentVisibleLog}") && battleContainerSource.includes("getCurrentVisibleBattleLog(viewModel.logs, normalizedVisibleLogCount)"));
assertScenario("BattleContainer should block round execution while battle can advance elsewhere", battleContainerSource.includes('battleAdvanceKind !== "none"'));
assertScenario("BattleContainer should not consume BattleState.logs for playback", !battleContainerSource.includes(".logs.shift(") && !battleContainerSource.includes(".logs.splice("));
assertScenario("BattleContainer should pass post battle view to BattleScreen", battleContainerSource.includes("postBattleView={postBattleView}"));
assertScenario("BattleContainer should not reset logs when showing outcome", !battleContainerSource.includes("setVisibleLogCount(0)") && !battleContainerSource.includes("setBattleState(initialBattleState)"));
assertScenario("battle advance kind should prioritize pending logs", getBattleAdvanceKind({ hasPendingLogs: true, isBattleFinished: false, hasQueuedActions: true, phase: "action-resolution" }) === "show-next-log");
assertScenario("battle advance kind should resolve next action when queue remains", getBattleAdvanceKind({ hasPendingLogs: false, isBattleFinished: false, hasQueuedActions: true, phase: "action-resolution" }) === "resolve-next-action");
assertScenario("battle advance kind should end turn when action-resolution queue is empty", getBattleAdvanceKind({ hasPendingLogs: false, isBattleFinished: false, hasQueuedActions: false, phase: "action-resolution" }) === "end-turn");
assertScenario("battle advance kind should keep showing pending logs after battle is finished", getBattleAdvanceKind({ hasPendingLogs: true, isBattleFinished: true, hasQueuedActions: true, phase: "victory" }) === "show-next-log");
assertScenario("battle advance kind should show outcome after finished logs are played", getBattleAdvanceKind({ hasPendingLogs: false, isBattleFinished: true, hasQueuedActions: true, phase: "victory" }) === "show-battle-outcome");
assertScenario("battle advance kind should not execute queued actions after battle is finished", getBattleAdvanceKind({ hasPendingLogs: false, isBattleFinished: true, hasQueuedActions: true, phase: "defeat" }) !== "resolve-next-action");
assertScenario("battle advance kind should not end turn after battle is finished", getBattleAdvanceKind({ hasPendingLogs: false, isBattleFinished: true, hasQueuedActions: false, phase: "victory" }) !== "end-turn");
assertScenario("battle advance kind should allow command selection to idle", getBattleAdvanceKind({ hasPendingLogs: false, isBattleFinished: false, hasQueuedActions: false, phase: "command-selection" }) === "none");
expectThrows("battle log ViewModel should reject unknown combatant id", () =>
  createBattleLogViewModelEntry({
    entry: createDamageBattleLogEntry("missing_combatant", 1),
    index: 0,
    combatants: logViewCombatants,
    moveDefinitions,
  }),
);
expectThrows("battle log ViewModel should reject unknown move id", () =>
  createBattleLogViewModelEntry({
    entry: createMoveUsedBattleLogEntry({
      actorId: logViewActor.instanceId,
      moveId: "missing_move",
      targetIds: [logViewTarget.instanceId],
    }),
    index: 0,
    combatants: logViewCombatants,
    moveDefinitions,
  }),
);
expectThrows("damage log should reject negative values", () =>
  createDamageBattleLogEntry(state.enemyCombatants[0].instanceId, -1),
);
expectThrows("SP recovered log should reject zero values", () =>
  createSpRecoveredBattleLogEntry(state.playerCombatants[0].instanceId, 0),
);
expectThrows("SP recovered log should reject negative values", () =>
  createSpRecoveredBattleLogEntry(state.playerCombatants[0].instanceId, -1),
);
expectThrows("evasion up started log should reject zero remaining turns", () =>
  createEvasionUpStartedBattleLogEntry(state.playerCombatants[0].instanceId, 0),
);
expectThrows("evasion up duration log should reject equal turns", () =>
  createEvasionUpDurationRefreshedBattleLogEntry({
    targetId: state.playerCombatants[0].instanceId,
    previousRemainingTurns: 3,
    nextRemainingTurns: 3,
  }),
);
expectThrows("evasion up duration log should reject non-positive previous turns", () =>
  createEvasionUpDurationRefreshedBattleLogEntry({
    targetId: state.playerCombatants[0].instanceId,
    previousRemainingTurns: 0,
    nextRemainingTurns: 3,
  }),
);
expectThrows("stat stage changed log should reject equal stages", () =>
  createStatStageChangedBattleLogEntry({
    targetId: state.playerCombatants[0].instanceId,
    stat: "attack",
    previousStage: 2,
    nextStage: 2,
    stagesApplied: 0,
  }),
);
expectThrows("stat stage duration log should reject unchanged duration", () =>
  createStatStageDurationRefreshedBattleLogEntry({
    targetId: state.playerCombatants[0].instanceId,
    stat: "attack",
    stage: 2,
    previousRemainingTurns: 3,
    nextRemainingTurns: 3,
  }),
);
expectThrows("turn start log should reject negative turn numbers", () =>
  createTurnStartBattleLogEntry(-1),
);

const sampleNormalAttackLogResult = {
  attackerId: state.playerCombatants[0].instanceId,
  defenderId: state.enemyCombatants[0].instanceId,
  hit: true,
  damage: 50,
  previousHp: 12,
  nextHp: 0,
  becomesResting: true,
};
const normalAttackBattleLogs = createNormalAttackBattleLogEntries(sampleNormalAttackLogResult);
assertScenario("normal attack logs should start with attack-started", normalAttackBattleLogs[0].type === "attack-started");
assertScenario("normal attack hit logs should include damage second", normalAttackBattleLogs[1].type === "damage");
assertScenario("normal attack damage log should use actual HP loss", normalAttackBattleLogs[1].value === 12);
assertScenario("normal attack resting logs should append rest-started third", normalAttackBattleLogs[2].type === "rest-started");
const normalAttackEvadedLogs = createNormalAttackBattleLogEntries({
  ...sampleNormalAttackLogResult,
  hit: false,
  damage: 0,
  previousHp: 12,
  nextHp: 12,
  becomesResting: false,
});
assertScenario("normal attack evasion logs should include attack-started then evaded", normalAttackEvadedLogs.map((log) => log.type).join(",") === "attack-started,evaded");
assertScenario("normal attack evasion logs should not include damage", !normalAttackEvadedLogs.some((log) => log.type === "damage"));
assertScenario("normal attack log generation should not update BattleState", state.logs.length === 0);

const singleAttributeSource = ["grass"];
const multipleAttributeSource = ["heat", "grass"];
const attributeFoodDefinitions = foodCatalog.map((foodDefinition) => {
  if (foodDefinition.id === basePlayerParty[0].foodId) {
    return {
      ...foodDefinition,
      attributes: singleAttributeSource,
    };
  }

  if (foodDefinition.id === baseEnemyParty[0].foodId) {
    return {
      ...foodDefinition,
      attributes: multipleAttributeSource,
    };
  }

  return foodDefinition;
});
const attributeFoodDefinitionsBefore = asJson(attributeFoodDefinitions);
const attributeState = createBattleState({
  ...baseInput,
  playerParty: [basePlayerParty[0]],
  enemyParty: [baseEnemyParty[0]],
  foodDefinitions: attributeFoodDefinitions,
});
assertScenario("single food attribute should be copied to combatant", attributeState.playerCombatants[0].attributes.join(",") === "grass");
assertScenario("multiple food attributes should be copied in order", attributeState.enemyCombatants[0].attributes.join(",") === "heat,grass");
assertScenario("combatant attributes should not share FoodDefinition array reference", attributeState.playerCombatants[0].attributes !== singleAttributeSource);
assertScenario("FoodDefinition attributes should not be mutated", asJson(attributeFoodDefinitions) === attributeFoodDefinitionsBefore);

const oneVsOneState = createBattleState({
  ...baseInput,
  playerParty: [basePlayerParty[0]],
  enemyParty: [baseEnemyParty[0]],
});
assertScenario("player 1 and enemy 1 should be valid", oneVsOneState.playerCombatants.length === 1 && oneVsOneState.enemyCombatants.length === 1);

const enemyFirstState = createBattleState({ ...baseInput, firstSide: "enemy" });
assertScenario("firstSide enemy should set currentSide enemy", enemyFirstState.currentSide === "enemy");
assertScenario("firstSide enemy should be stored", enemyFirstState.firstSide === "enemy");

const bossState = createBattleState({ ...baseInput, battleType: "boss" });
const normalViewModel = getBattleViewModel(state, moveDefinitions);
const bossViewModel = getBattleViewModel(bossState);
assertScenario("normal battle should allow surrender in ViewModel", normalViewModel.canSurrender === true);
assertScenario("boss battle should not allow surrender in ViewModel", bossViewModel.canSurrender === false);
assertScenario("ViewModel should expose known move display data when move definitions are provided", normalViewModel.playerCombatants[0].knownMoves.length > 0);
assertScenario(
  "ViewModel known move display data should include move name",
  normalViewModel.playerCombatants[0].knownMoves[0]?.name === moveDefinitions.find((move) => move.id === basePlayerParty[0].knownMoveIds[0])?.name,
);

const directStats = growthModule.getCurrentFoodStats(
  foodCatalog[0],
  basePlayerParty[0],
  experienceTablesById.get(foodCatalog[0].experienceTableId),
  growthCurvesById.get(foodCatalog[0].growthCurveId),
);
assertScenario("battle maxHp should use getCurrentFoodStats instead of FoodInstance.stats", state.playerCombatants[0].maxHp === directStats.hp);
assertScenario("battle attack should use getCurrentFoodStats instead of FoodInstance.stats", state.playerCombatants[0].attack === directStats.attack);
assertScenario("FoodInstance.stats test value should not be used as maxHp", state.playerCombatants[0].maxHp !== basePlayerParty[0].stats.hp);

expectThrows("blank battleId should be rejected", () => createBattleState({ ...baseInput, battleId: "   " }));
expectThrows("empty player party should be rejected", () => createBattleState({ ...baseInput, playerParty: [] }));
expectThrows("empty enemy party should be rejected", () => createBattleState({ ...baseInput, enemyParty: [] }));
expectThrows("player party with 4 combatants should be rejected", () =>
  createBattleState({
    ...baseInput,
    playerParty: [...basePlayerParty, createFoodInstance(foodCatalog[6], "battle_player_4")],
  }),
);
expectThrows("invalid FoodDefinition attribute should be rejected", () =>
  createBattleState({
    ...baseInput,
    foodDefinitions: [
      {
        ...foodCatalog[0],
        attributes: ["fire"],
      },
      ...foodCatalog.slice(1),
    ],
  }),
);
expectThrows("duplicate FoodDefinition attributes should be rejected", () =>
  createBattleState({
    ...baseInput,
    foodDefinitions: [
      {
        ...foodCatalog[0],
        attributes: ["heat", "heat"],
      },
      ...foodCatalog.slice(1),
    ],
  }),
);
expectThrows("enemy party with 4 combatants should be rejected", () =>
  createBattleState({
    ...baseInput,
    enemyParty: [...baseEnemyParty, createEnemyInput(foodCatalog[6], "battle_enemy_4")],
  }),
);
expectThrows("blank combatant id should be rejected", () =>
  createBattleState({
    ...baseInput,
    playerParty: [createFoodInstance(foodCatalog[0], " ")],
    enemyParty: [baseEnemyParty[0]],
  }),
);
expectThrows("duplicate player ids should be rejected", () =>
  createBattleState({
    ...baseInput,
    playerParty: [
      createFoodInstance(foodCatalog[0], "duplicate_id"),
      createFoodInstance(foodCatalog[1], "duplicate_id"),
    ],
    enemyParty: [baseEnemyParty[0]],
  }),
);
expectThrows("duplicate enemy ids should be rejected", () =>
  createBattleState({
    ...baseInput,
    playerParty: [basePlayerParty[0]],
    enemyParty: [
      createEnemyInput(foodCatalog[0], "duplicate_enemy_id"),
      createEnemyInput(foodCatalog[1], "duplicate_enemy_id"),
    ],
  }),
);
expectThrows("duplicate ids across sides should be rejected", () =>
  createBattleState({
    ...baseInput,
    playerParty: [createFoodInstance(foodCatalog[0], "shared_id")],
    enemyParty: [createEnemyInput(foodCatalog[1], "shared_id")],
  }),
);
expectThrows("unknown FoodId should be rejected", () =>
  createBattleState({
    ...baseInput,
    playerParty: [{ ...basePlayerParty[0], foodId: "food_missing" }],
    enemyParty: [baseEnemyParty[0]],
  }),
);
expectThrows("unknown MoveId should be rejected", () =>
  createBattleState({
    ...baseInput,
    playerParty: [{ ...basePlayerParty[0], knownMoveIds: ["move_missing"] }],
    enemyParty: [baseEnemyParty[0]],
  }),
);
expectThrows("invalid maxHp should be rejected", () =>
  createBattleState({
    ...baseInput,
    foodDefinitions: [{ ...foodCatalog[0], baseStats: { ...foodCatalog[0].baseStats, hp: 0 }, maxStats: { ...foodCatalog[0].maxStats, hp: 0 } }, ...foodCatalog.slice(1)],
    playerParty: [basePlayerParty[0]],
    enemyParty: [baseEnemyParty[0]],
  }),
);

const viewState = cloneJson(state);
viewState.playerCombatants[0] = {
  ...viewState.playerCombatants[0],
  currentHp: Math.floor(viewState.playerCombatants[0].maxHp / 2),
  currentSp: viewState.playerCombatants[0].maxSp + 10,
  rest: {
    isResting: true,
    remainingTurns: 2,
  },
  statStages: {
    attack: timedStage(2, 4),
    defense: timedStage(-1, 3),
  },
  guard: {
    isActive: true,
  },
  evasionUp: {
    isActive: true,
    remainingTurns: 3,
  },
};
viewState.enemyCombatants[0] = {
  ...viewState.enemyCombatants[0],
  maxSp: 0,
  currentSp: 0,
};
viewState.logs = [createBattleStartBattleLogEntry()];
viewState.phase = "action-resolution";
const viewStateBefore = asJson(viewState);
const viewModel = getBattleViewModel(viewState, moveDefinitions);
assertScenario("ViewModel should calculate HP ratio", viewModel.playerCombatants[0].hp.ratio > 0 && viewModel.playerCombatants[0].hp.ratio < 1);
assertScenario("ViewModel should clamp SP ratio to 1", viewModel.playerCombatants[0].sp.ratio === 1);
assertScenario("ViewModel should use 0 SP ratio when maxSp is 0", viewModel.enemyCombatants[0].sp.ratio === 0);
assertScenario("ViewModel should preserve resting state", viewModel.playerCombatants[0].isResting === true);
assertScenario("ViewModel should preserve rest turns", viewModel.playerCombatants[0].remainingRestTurns === 2);
assertScenario("ViewModel should preserve guard state", viewModel.playerCombatants[0].isGuarding === true);
assertScenario("ViewModel should preserve attack stage", viewModel.playerCombatants[0].attackStage === 2);
assertScenario("ViewModel should preserve defense stage", viewModel.playerCombatants[0].defenseStage === -1);
assertScenario("ViewModel should preserve attack stage turns", viewModel.playerCombatants[0].attackStageRemainingTurns === 4);
assertScenario("ViewModel should preserve defense stage turns", viewModel.playerCombatants[0].defenseStageRemainingTurns === 3);
assertScenario("ViewModel should preserve evasion state", viewModel.playerCombatants[0].hasEvasionUp === true);
assertScenario("ViewModel should preserve evasion turns", viewModel.playerCombatants[0].evasionUpRemainingTurns === 3);
assertScenario("ViewModel should preserve party order", viewModel.playerCombatants[1].instanceId === state.playerCombatants[1].instanceId);
assertScenario("ViewModel should expose resolving state", viewModel.isResolving === true);
assertScenario("ViewModel should expose display log labels", viewModel.logs[0].label.length > 0);
assertScenario("ViewModel should expose log tokens and plain text", viewModel.logs[0].tokens[0].type === "text" && viewModel.logs[0].plainText === viewModel.logs[0].label);
assertScenario("ViewModel should copy logs", viewModel.logs[0].entry !== viewState.logs[0] && viewModel.logs !== viewState.logs);
assertScenario("ViewModel log entries should not include UI message", !("message" in viewModel.logs[0].entry));
assertScenario("getBattleViewModel should not mutate BattleState", asJson(viewState) === viewStateBefore);

const targetViewModel = getBattleViewModel(state, moveDefinitions);
const targetViewModelBefore = asJson(targetViewModel);
const targetActor = targetViewModel.playerCombatants[0];
const attackTargets = getSelectableTargets(targetViewModel, {
  command: "attack",
  actorId: targetActor.instanceId,
});
assertScenario("attack should target active enemies only", attackTargets.targetIds.length === 3);
assertScenario("attack target order should follow enemy party order", attackTargets.targetIds[0] === targetViewModel.enemyCombatants[0].instanceId);
assertScenario("attack should require target selection", attackTargets.requiresTargetSelection === true);

const restingEnemyViewModel = cloneJson(targetViewModel);
restingEnemyViewModel.enemyCombatants[1] = {
  ...restingEnemyViewModel.enemyCombatants[1],
  isResting: true,
};
const attackTargetsWithoutResting = getSelectableTargets(restingEnemyViewModel, {
  command: "attack",
  actorId: targetActor.instanceId,
});
assertScenario("attack should exclude resting enemies", !attackTargetsWithoutResting.targetIds.includes(restingEnemyViewModel.enemyCombatants[1].instanceId));

const withMove = (target) => ({
  ...targetViewModel,
  playerCombatants: [
    {
      ...targetViewModel.playerCombatants[0],
      knownMoves: [
        {
          id: `move_validation_${target}`,
          name: `validation ${target}`,
          attribute: "none",
          role: "support",
          target,
          spCost: 0,
          accuracy: 100,
        },
      ],
    },
    ...targetViewModel.playerCombatants.slice(1),
  ],
});

const singleEnemyTargets = getSelectableTargets(withMove("singleEnemy"), {
  command: "move",
  actorId: targetActor.instanceId,
  moveId: "move_validation_singleEnemy",
});
assertScenario("singleEnemy move should target active enemies", singleEnemyTargets.targetIds.length === 3 && singleEnemyTargets.requiresTargetSelection === true);

const singleAllyTargets = getSelectableTargets(withMove("singleAlly"), {
  command: "move",
  actorId: targetActor.instanceId,
  moveId: "move_validation_singleAlly",
});
assertScenario("singleAlly move should target active allies", singleAllyTargets.targetIds.length === 3 && singleAllyTargets.requiresTargetSelection === true);

const selfTargets = getSelectableTargets(withMove("self"), {
  command: "move",
  actorId: targetActor.instanceId,
  moveId: "move_validation_self",
});
assertScenario("self move should target only the actor", selfTargets.targetIds.length === 1 && selfTargets.targetIds[0] === targetActor.instanceId);
assertScenario("self move should not require target selection", selfTargets.requiresTargetSelection === false);

const allEnemyTargets = getSelectableTargets(withMove("allEnemies"), {
  command: "move",
  actorId: targetActor.instanceId,
  moveId: "move_validation_allEnemies",
});
assertScenario("allEnemies move should target all active enemies", allEnemyTargets.targetIds.length === 3 && allEnemyTargets.requiresTargetSelection === false);

const allAllyTargets = getSelectableTargets(withMove("allAllies"), {
  command: "move",
  actorId: targetActor.instanceId,
  moveId: "move_validation_allAllies",
});
assertScenario("allAllies move should target all active allies", allAllyTargets.targetIds.length === 3 && allAllyTargets.requiresTargetSelection === false);

const allRestingEnemiesViewModel = cloneJson(targetViewModel);
allRestingEnemiesViewModel.enemyCombatants = allRestingEnemiesViewModel.enemyCombatants.map((combatant) => ({
  ...combatant,
  isResting: true,
}));
const noTargets = getSelectableTargets(allRestingEnemiesViewModel, {
  command: "attack",
  actorId: targetActor.instanceId,
});
assertScenario("zero target candidates should be represented as none without target selection", noTargets.targetIds.length === 0 && noTargets.mode === "none" && noTargets.requiresTargetSelection === false);
assertScenario("getSelectableTargets should not mutate BattleViewModel", asJson(targetViewModel) === targetViewModelBefore);
expectThrows("unknown move id should be rejected by target selection", () =>
  getSelectableTargets(targetViewModel, {
    command: "move",
    actorId: targetActor.instanceId,
    moveId: "move_missing",
  }),
);
expectThrows("unknown actor id should be rejected by target selection", () =>
  getSelectableTargets(targetViewModel, {
    command: "attack",
    actorId: "battle_actor_missing",
  }),
);

const damageMoveForCategory = moveDefinitions.find((move) => move.role === "attack");
const healMoveForCategory = moveDefinitions.find((move) => move.role === "heal");
const buffMoveForCategory = moveDefinitions.find((move) =>
  move.effects.some((effect) => effect.type === "statStage" && effect.stages > 0),
);
const debuffMoveForCategory = moveDefinitions.find((move) =>
  move.effects.some((effect) => effect.type === "statStage" && effect.stages < 0),
);
const supportMoveForCategory = moveDefinitions.find((move) =>
  move.effects.some((effect) => effect.type === "normalAttackEvasion" || effect.type === "spRecovery"),
);
if (!damageMoveForCategory || !healMoveForCategory || !buffMoveForCategory || !debuffMoveForCategory || !supportMoveForCategory) {
  errors.push("Move effect category validation requires damage, heal, buff, debuff, and support moves.");
}

const damageMoveBeforeCategory = asJson(damageMoveForCategory);
assertScenario("damage move should be categorized as damage", getMoveEffectCategory(damageMoveForCategory) === "damage");
assertScenario("heal move should be categorized as heal", getMoveEffectCategory(healMoveForCategory) === "heal");
assertScenario("buff move should be categorized as buff", getMoveEffectCategory(buffMoveForCategory) === "buff");
assertScenario("debuff move should be categorized as debuff", getMoveEffectCategory(debuffMoveForCategory) === "debuff");
assertScenario("support move should be categorized as support", getMoveEffectCategory(supportMoveForCategory) === "support");
const hybridMoveForCategory = {
  ...damageMoveForCategory,
  effects: [
    {
      type: "statStage",
      stat: "attack",
      stages: 1,
      durationTurns: 3,
    },
  ],
};
assertScenario("hybrid move should be categorized as hybrid", getMoveEffectCategory(hybridMoveForCategory) === "hybrid");
assertScenario("move categorization should not mutate MoveDefinition", asJson(damageMoveForCategory) === damageMoveBeforeCategory);
expectThrows("move categorization should reject effectless non-damage moves", () =>
  getMoveEffectCategory({
    ...supportMoveForCategory,
    role: "support",
    effects: [],
  }),
);
expectThrows("move categorization should reject invalid move definition", () =>
  getMoveEffectCategory({
    ...damageMoveForCategory,
    role: "unknown",
  }),
);
expectThrows("move categorization should reject invalid attack multiplier", () =>
  getMoveEffectCategory({
    ...damageMoveForCategory,
    damageMultiplier: -1,
  }),
);
expectThrows("move categorization should reject invalid effect type", () =>
  getMoveEffectCategory({
    ...supportMoveForCategory,
    effects: [
      {
        type: "unknownEffect",
      },
    ],
  }),
);

const commandState = beginPlayerCommandSelection(state);
assertScenario("beginPlayerCommandSelection should set phase", commandState.phase === "command-selection");
assertScenario("beginPlayerCommandSelection should set player current side", commandState.currentSide === "player");
assertScenario("beginPlayerCommandSelection should not mutate original state", state.phase === "intro");
assertScenario(
  "next selectable combatant should start at first active player",
  getNextPlayerCombatantToSelect(commandState)?.instanceId === commandState.playerCombatants[0].instanceId,
);

const firstAttackAction = {
  command: "attack",
  actorId: commandState.playerCombatants[0].instanceId,
  targetId: commandState.enemyCombatants[0].instanceId,
};
const commandStateBeforeAction = asJson(commandState);
const afterFirstAttack = selectPlayerBattleAction(commandState, firstAttackAction, moveDefinitions);
assertScenario("attack action should be selected", afterFirstAttack.selectedActions.length === 1);
assertScenario("selectPlayerBattleAction should not mutate input state", asJson(commandState) === commandStateBeforeAction);
assertScenario("selectedActions should be a new array", afterFirstAttack.selectedActions !== commandState.selectedActions);
assertScenario("other battle state fields should be preserved after action selection", afterFirstAttack.playerCombatants === commandState.playerCombatants);
assertScenario(
  "next selectable combatant should skip reserved actor",
  getNextPlayerCombatantToSelect(afterFirstAttack)?.instanceId === commandState.playerCombatants[1].instanceId,
);
assertScenario("all actions should be false while reservations are incomplete", areAllPlayerActionsSelected(afterFirstAttack) === false);

const afterSecondGuard = selectPlayerBattleAction(
  afterFirstAttack,
  {
    command: "guard",
    actorId: commandState.playerCombatants[1].instanceId,
  },
  moveDefinitions,
);
assertScenario("guard action should be selected", afterSecondGuard.selectedActions[1].command === "guard");

const learnedMoveId = commandState.playerCombatants[2].knownMoveIds[0];
const learnedMoveDefinition = moveDefinitions.find((move) => move.id === learnedMoveId);
const learnedMoveTargets =
  learnedMoveDefinition?.target === "allEnemies"
    ? commandState.enemyCombatants.map((combatant) => combatant.instanceId)
    : learnedMoveDefinition?.target === "allAllies"
      ? commandState.playerCombatants.map((combatant) => combatant.instanceId)
      : learnedMoveDefinition?.target === "self"
        ? [commandState.playerCombatants[2].instanceId]
        : learnedMoveDefinition?.target === "singleAlly"
          ? [commandState.playerCombatants[0].instanceId]
          : [commandState.enemyCombatants[0].instanceId];
const afterThirdMove = selectPlayerBattleAction(
  afterSecondGuard,
  {
    command: "move",
    actorId: commandState.playerCombatants[2].instanceId,
    moveId: learnedMoveId,
    targetIds: learnedMoveTargets,
  },
  moveDefinitions,
);
assertScenario("move action should be selected", afterThirdMove.selectedActions[2].command === "move");
assertScenario("all actions should be true after active players are reserved", areAllPlayerActionsSelected(afterThirdMove) === true);
assertScenario("next selectable combatant should be null after all active players are reserved", getNextPlayerCombatantToSelect(afterThirdMove) === null);

const normalSurrenderState = beginPlayerCommandSelection(
  createBattleState({
    ...baseInput,
    playerParty: [basePlayerParty[0]],
    enemyParty: [baseEnemyParty[0]],
  }),
);
const afterSurrender = selectPlayerBattleAction(
  normalSurrenderState,
  {
    command: "surrender",
    actorId: normalSurrenderState.playerCombatants[0].instanceId,
  },
  moveDefinitions,
);
assertScenario("normal battle surrender should be selected", afterSurrender.selectedActions[0].command === "surrender");

const restingPlayerState = {
  ...commandState,
  playerCombatants: commandState.playerCombatants.map((combatant, index) =>
    index === 0
      ? {
          ...combatant,
          rest: {
            isResting: true,
            remainingTurns: 2,
          },
        }
      : combatant,
  ),
};
assertScenario(
  "next selectable combatant should skip resting players",
  getNextPlayerCombatantToSelect(restingPlayerState)?.instanceId === commandState.playerCombatants[1].instanceId,
);
const restingSelectionComplete = selectPlayerBattleAction(
  selectPlayerBattleAction(
    restingPlayerState,
    {
      command: "guard",
      actorId: restingPlayerState.playerCombatants[1].instanceId,
    },
    moveDefinitions,
  ),
  {
    command: "guard",
    actorId: restingPlayerState.playerCombatants[2].instanceId,
  },
  moveDefinitions,
);
assertScenario("resting players should not be required for all actions", areAllPlayerActionsSelected(restingSelectionComplete) === true);

const onePlayerQueueState = selectPlayerBattleAction(
  beginPlayerCommandSelection(oneVsOneState),
  {
    command: "guard",
    actorId: oneVsOneState.playerCombatants[0].instanceId,
  },
  moveDefinitions,
);
const onePlayerQueue = createBattleActionQueue(onePlayerQueueState);
assertScenario("queue should be generated for one player combatant", onePlayerQueue.length === 1);
assertScenario("one player queue should keep actor id", onePlayerQueue[0].actorId === oneVsOneState.playerCombatants[0].instanceId);
assertScenario("one player queue should keep selected action", onePlayerQueue[0].action.command === "guard");

const twoPlayerState = beginPlayerCommandSelection(
  createBattleState({
    ...baseInput,
    playerParty: [basePlayerParty[0], basePlayerParty[1]],
    enemyParty: [baseEnemyParty[0]],
  }),
);
const twoPlayerCompleteState = selectPlayerBattleAction(
  selectPlayerBattleAction(
    twoPlayerState,
    {
      command: "attack",
      actorId: twoPlayerState.playerCombatants[0].instanceId,
      targetId: twoPlayerState.enemyCombatants[0].instanceId,
    },
    moveDefinitions,
  ),
  {
    command: "guard",
    actorId: twoPlayerState.playerCombatants[1].instanceId,
  },
  moveDefinitions,
);
const twoPlayerQueue = createBattleActionQueue(twoPlayerCompleteState);
assertScenario("queue should be generated for two player combatants", twoPlayerQueue.length === 2);
assertScenario(
  "two player queue should preserve formation order",
  twoPlayerQueue[0].actorId === twoPlayerState.playerCombatants[0].instanceId &&
    twoPlayerQueue[1].actorId === twoPlayerState.playerCombatants[1].instanceId,
);

const completeStateBeforeQueue = asJson(afterThirdMove);
const threePlayerQueue = createBattleActionQueue(afterThirdMove);
assertScenario("queue should be generated for three player combatants", threePlayerQueue.length === 3);
assertScenario(
  "queue should preserve three player formation order",
  threePlayerQueue.map((entry) => entry.actorId).join(",") ===
    commandState.playerCombatants.map((combatant) => combatant.instanceId).join(","),
);
assertScenario("queue content should match selected actions by actor", threePlayerQueue[2].action.command === "move");
assertScenario("queue should be a new array", threePlayerQueue !== afterThirdMove.selectedActions);
assertScenario("queue entries should be copied", threePlayerQueue[0] !== afterThirdMove.selectedActions[0]);
assertScenario("queue actions should be copied", threePlayerQueue[0].action !== afterThirdMove.selectedActions[0]);
assertScenario(
  "queue move targetIds should be copied",
  threePlayerQueue[2].action.command === "move" &&
    afterThirdMove.selectedActions[2].command === "move" &&
    threePlayerQueue[2].action.targetIds !== afterThirdMove.selectedActions[2].targetIds,
);
if (threePlayerQueue[2].action.command === "move" && afterThirdMove.selectedActions[2].command === "move") {
  const originalTargetIdsBeforeQueueMutation = afterThirdMove.selectedActions[2].targetIds.join(",");
  threePlayerQueue[2].action.targetIds.push("queue_mutation_target");
  assertScenario(
    "mutating queue move targetIds should not affect selected action targetIds",
    afterThirdMove.selectedActions[2].targetIds.join(",") === originalTargetIdsBeforeQueueMutation,
  );
}
assertScenario("createBattleActionQueue should not mutate BattleState", asJson(afterThirdMove) === completeStateBeforeQueue);

const onePlayerResolutionStateBefore = asJson(onePlayerQueueState);
const onePlayerResolutionState = beginBattleActionResolution(onePlayerQueueState);
assertScenario("action resolution should start for one-player completed reservations", onePlayerResolutionState.phase === "action-resolution");
assertScenario("action resolution should preserve selectedActions reference", onePlayerResolutionState.selectedActions === onePlayerQueueState.selectedActions);
assertScenario("action resolution should preserve player combatants reference", onePlayerResolutionState.playerCombatants === onePlayerQueueState.playerCombatants);
assertScenario("action resolution should preserve enemy combatants reference", onePlayerResolutionState.enemyCombatants === onePlayerQueueState.enemyCombatants);
assertScenario("action resolution should preserve logs reference", onePlayerResolutionState.logs === onePlayerQueueState.logs);
assertScenario("action resolution should preserve result reference", onePlayerResolutionState.result === onePlayerQueueState.result);
assertScenario("action resolution should preserve turnNumber", onePlayerResolutionState.turnNumber === onePlayerQueueState.turnNumber);
assertScenario("action resolution should not mutate one-player state", asJson(onePlayerQueueState) === onePlayerResolutionStateBefore);

const twoPlayerResolutionState = beginBattleActionResolution(twoPlayerCompleteState);
assertScenario("action resolution should start for two-player completed reservations", twoPlayerResolutionState.phase === "action-resolution");
const threePlayerResolutionStateBefore = asJson(afterThirdMove);
const threePlayerResolutionState = beginBattleActionResolution(afterThirdMove);
assertScenario("action resolution should start for three-player completed reservations", threePlayerResolutionState.phase === "action-resolution");
assertScenario("action resolution should change only phase value for three-player state", {
  ...threePlayerResolutionState,
  phase: afterThirdMove.phase,
} && asJson({ ...threePlayerResolutionState, phase: afterThirdMove.phase }) === asJson(afterThirdMove));
assertScenario("action resolution should not mutate three-player state", asJson(afterThirdMove) === threePlayerResolutionStateBefore);

const restingResolutionState = beginBattleActionResolution(restingSelectionComplete);
assertScenario("action resolution should not require resting player reservations", restingResolutionState.phase === "action-resolution");

expectThrows("action resolution should reject incomplete reservations", () =>
  beginBattleActionResolution(afterFirstAttack),
);
expectThrows("action resolution should reject duplicate actors through queue validation", () =>
  beginBattleActionResolution({
    ...afterFirstAttack,
    selectedActions: [...afterFirstAttack.selectedActions, firstAttackAction],
  }),
);
expectThrows("action resolution should reject missing actors", () =>
  beginBattleActionResolution({
    ...commandState,
    selectedActions: [
      {
        command: "guard",
        actorId: "missing_resolution_actor",
      },
    ],
  }),
);
expectThrows("action resolution should reject resting actor reservations", () =>
  beginBattleActionResolution({
    ...restingSelectionComplete,
    selectedActions: [
      {
        command: "guard",
        actorId: restingPlayerState.playerCombatants[0].instanceId,
      },
      ...restingSelectionComplete.selectedActions,
    ],
  }),
);
expectThrows("action resolution should reject intro phase", () =>
  beginBattleActionResolution({
    ...onePlayerQueueState,
    phase: "intro",
  }),
);
expectThrows("action resolution should reject action-resolution phase", () =>
  beginBattleActionResolution(onePlayerResolutionState),
);
expectThrows("action resolution should reject completed results", () =>
  beginBattleActionResolution({
    ...onePlayerQueueState,
    result: {
      status: "victory",
    },
  }),
);

const stateWithEnemySelectedAction = {
  ...afterThirdMove,
  selectedActions: [
    ...afterThirdMove.selectedActions,
    {
      command: "guard",
      actorId: afterThirdMove.enemyCombatants[0].instanceId,
    },
  ],
};
const stateWithEnemySelectedActionBefore = asJson(stateWithEnemySelectedAction);
expectThrows("queue creation should reject enemy selected action actors", () =>
  createBattleActionQueue(stateWithEnemySelectedAction),
);
assertScenario(
  "queue creation should not mutate state when enemy action is rejected",
  asJson(stateWithEnemySelectedAction) === stateWithEnemySelectedActionBefore,
);
expectThrows("action resolution should reject enemy actor reservations", () =>
  beginBattleActionResolution(stateWithEnemySelectedAction),
);

const restingQueue = createBattleActionQueue(restingSelectionComplete);
assertScenario("queue should skip resting player combatants", restingQueue.length === 2);
assertScenario(
  "queue should not include resting player combatant",
  !restingQueue.some((entry) => entry.actorId === restingPlayerState.playerCombatants[0].instanceId),
);

expectThrows("queue creation should reject intro phase", () =>
  createBattleActionQueue({
    ...afterThirdMove,
    phase: "intro",
  }),
);
expectThrows("queue creation should reject duplicate selected action actors", () =>
  createBattleActionQueue({
    ...afterFirstAttack,
    selectedActions: [...afterFirstAttack.selectedActions, firstAttackAction],
  }),
);
expectThrows("queue creation should reject missing selected action actors", () =>
  createBattleActionQueue({
    ...commandState,
    selectedActions: [
      {
        command: "guard",
        actorId: "missing_player",
      },
    ],
  }),
);
expectThrows("queue creation should reject incomplete player reservations", () =>
  createBattleActionQueue(afterFirstAttack),
);

const stageMultiplierForValidation = (stage) => {
  if (stage === -2) return 0.5;
  if (stage === -1) return 0.75;
  if (stage === 1) return 1.25;
  if (stage === 2) return 1.5;
  return 1;
};

const expectedNormalAttackDamage = (
  attacker,
  defender,
  damageRoll,
  damageMultiplier = 1,
  typeEffectiveness = 1,
) => {
  const attack = attacker.attack * stageMultiplierForValidation(attacker.statStages.attack.stage);
  const defense = defender.defense * stageMultiplierForValidation(defender.statStages.defense.stage);
  const baseDamage = (attack / 2 - defense / 4) * damageMultiplier * typeEffectiveness;
  const randomWidth = Math.max(0, baseDamage) / 16;
  const randomizedDamage = baseDamage + (damageRoll * 2 - 1) * randomWidth;
  const guardedDamage = defender.guard.isActive ? randomizedDamage * 0.5 : randomizedDamage;

  return Math.max(1, Math.round(guardedDamage));
};

const createNormalAttackCombatants = () => ({
  attacker: {
    ...commandState.playerCombatants[0],
    currentHp: 50,
    maxHp: 50,
    attack: 64,
    defense: 20,
    rest: {
      isResting: false,
      remainingTurns: 0,
    },
    statStages: {
      attack: timedStage(0),
      defense: timedStage(0),
    },
    guard: {
      isActive: false,
    },
    evasionUp: {
      isActive: false,
      remainingTurns: 0,
    },
  },
  defender: {
    ...commandState.enemyCombatants[0],
    currentHp: 40,
    maxHp: 40,
    attack: 30,
    defense: 32,
    rest: {
      isResting: false,
      remainingTurns: 0,
    },
    statStages: {
      attack: timedStage(0),
      defense: timedStage(0),
    },
    guard: {
      isActive: false,
    },
    evasionUp: {
      isActive: false,
      remainingTurns: 0,
    },
  },
});

assertScenario("stage multiplier -2 should be 0.5", getBattleStatStageMultiplier(-2) === 0.5);
assertScenario("stage multiplier -1 should be 0.75", getBattleStatStageMultiplier(-1) === 0.75);
assertScenario("stage multiplier 0 should be 1", getBattleStatStageMultiplier(0) === 1);
assertScenario("stage multiplier +1 should be 1.25", getBattleStatStageMultiplier(1) === 1.25);
assertScenario("stage multiplier +2 should be 1.5", getBattleStatStageMultiplier(2) === 1.5);
expectThrows("stage multiplier should reject -3", () => getBattleStatStageMultiplier(-3));
expectThrows("stage multiplier should reject +3", () => getBattleStatStageMultiplier(3));
expectThrows("stage multiplier should reject fractional stage", () => getBattleStatStageMultiplier(0.5));
expectThrows("stage multiplier should reject NaN", () => getBattleStatStageMultiplier(Number.NaN));
expectThrows("stage multiplier should reject Infinity", () => getBattleStatStageMultiplier(Number.POSITIVE_INFINITY));

assertScenario("heat should be strong against grass", getTypeEffectiveness("heat", "grass") === 2);
assertScenario("grass should be strong against cold", getTypeEffectiveness("grass", "cold") === 2);
assertScenario("cold should be strong against heat", getTypeEffectiveness("cold", "heat") === 2);
assertScenario("grass should be weak against heat", getTypeEffectiveness("grass", "heat") === 0.5);
assertScenario("cold should be weak against grass", getTypeEffectiveness("cold", "grass") === 0.5);
assertScenario("heat should be weak against cold", getTypeEffectiveness("heat", "cold") === 0.5);
assertScenario("same type should be neutral", getTypeEffectiveness("heat", "heat") === 1);
assertScenario("none attack type should be neutral", getTypeEffectiveness("none", "grass") === 1);
assertScenario("none defender type should be neutral", getTypeEffectiveness("heat", "none") === 1);
assertScenario("empty defender attributes should be neutral", getTypeEffectivenessAgainstAttributes("heat", []) === 1);
assertScenario("single defender attribute should use type chart", getTypeEffectivenessAgainstAttributes("heat", ["grass"]) === 2);
expectThrows("type effectiveness should reject invalid attack type", () => getTypeEffectiveness("fire", "grass"));
expectThrows("type effectiveness should reject invalid defender type", () => getTypeEffectiveness("heat", "water"));
expectThrows("attribute effectiveness should reject invalid defender attribute", () =>
  getTypeEffectivenessAgainstAttributes("heat", ["water"]),
);
expectThrows("attribute effectiveness should reject multiple defender attributes until specified", () =>
  getTypeEffectivenessAgainstAttributes("heat", ["grass", "cold"]),
);

const { attacker: normalAttackAttacker, defender: normalAttackDefender } = createNormalAttackCombatants();
const normalAttackAttackerBefore = asJson(normalAttackAttacker);
const normalAttackDefenderBefore = asJson(normalAttackDefender);
const normalAttackHit = calculateNormalAttack({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("normal attack should hit without evasion up", normalAttackHit.hit === true);
assertScenario("normal attack should calculate center damage", normalAttackHit.damage === 24);
assertScenario("normal attack should reduce HP", normalAttackHit.nextHp === 16);
assertScenario("normal attack should keep previous HP", normalAttackHit.previousHp === 40);
assertScenario("normal attack should not mark resting while HP remains", normalAttackHit.becomesResting === false);
assertScenario("normal attack should not mutate attacker", asJson(normalAttackAttacker) === normalAttackAttackerBefore);
assertScenario("normal attack should not mutate defender", asJson(normalAttackDefender) === normalAttackDefenderBefore);

const randomLowDamage = calculateNormalAttack({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  hitRoll: 0,
  damageRoll: 0,
}).damage;
const randomHighDamage = calculateNormalAttack({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  hitRoll: 0,
  damageRoll: 0.999,
}).damage;
assertScenario("normal attack random minimum should affect damage", randomLowDamage === 23);
assertScenario("normal attack random maximum should affect damage", randomHighDamage === 25);
assertScenario("normal attack random low/center/high should differ", randomLowDamage < normalAttackHit.damage && normalAttackHit.damage < randomHighDamage);

const exactExpectedDamage = expectedNormalAttackDamage(normalAttackAttacker, normalAttackDefender, 0.5);
assertScenario("normal attack should follow documented damage formula", normalAttackHit.damage === exactExpectedDamage);

const strongTypeNormalAttack = calculateNormalAttack({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  attackAttribute: "heat",
  defenderAttribute: "grass",
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("normal attack should apply strong type effectiveness", strongTypeNormalAttack.damage === 48);

const weakTypeNormalAttack = calculateNormalAttack({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  attackAttribute: "heat",
  defenderAttribute: "cold",
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("normal attack should apply weak type effectiveness", weakTypeNormalAttack.damage === 12);

const finishingAttack = calculateNormalAttack({
  attacker: normalAttackAttacker,
  defender: {
    ...normalAttackDefender,
    currentHp: 10,
  },
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("normal attack should not reduce HP below 0", finishingAttack.nextHp === 0);
assertScenario("normal attack should mark resting when HP reaches 0", finishingAttack.becomesResting === true);

const guardedDefender = {
  ...normalAttackDefender,
  guard: {
    isActive: true,
  },
};
const guardedAttack = calculateNormalAttack({
  attacker: normalAttackAttacker,
  defender: guardedDefender,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("guard should halve normal attack damage", guardedAttack.damage === 12);

const weakAttack = calculateNormalAttack({
  attacker: {
    ...normalAttackAttacker,
    attack: 1,
  },
  defender: {
    ...normalAttackDefender,
    defense: 100,
  },
  attackAttribute: "heat",
  defenderAttribute: "cold",
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("normal attack minimum hit damage should be 1", weakAttack.damage === 1);

for (const [stage, expectedDamage] of [
  [1, 32],
  [2, 40],
  [-1, 16],
  [-2, 8],
]) {
  const stagedAttack = calculateNormalAttack({
    attacker: {
      ...normalAttackAttacker,
      statStages: {
        ...normalAttackAttacker.statStages,
        attack: timedStage(stage),
      },
    },
    defender: normalAttackDefender,
    hitRoll: 0,
    damageRoll: 0.5,
  });
  assertScenario(`attack stage ${stage} should affect normal attack damage`, stagedAttack.damage === expectedDamage);
}

for (const [stage, expectedDamage] of [
  [1, 22],
  [2, 20],
  [-1, 26],
  [-2, 28],
]) {
  const stagedDefense = calculateNormalAttack({
    attacker: normalAttackAttacker,
    defender: {
      ...normalAttackDefender,
      statStages: {
        ...normalAttackDefender.statStages,
        defense: timedStage(stage),
      },
    },
    hitRoll: 0,
    damageRoll: 0.5,
  });
  assertScenario(`defense stage ${stage} should affect normal attack damage`, stagedDefense.damage === expectedDamage);
}

const evasionMiss = calculateNormalAttack({
  attacker: normalAttackAttacker,
  defender: {
    ...normalAttackDefender,
    evasionUp: {
      isActive: true,
      remainingTurns: 3,
    },
  },
  hitRoll: 0.49,
  damageRoll: 0.5,
});
assertScenario("evasion up should be able to avoid normal attacks", evasionMiss.hit === false);
assertScenario("missed normal attack should deal 0 damage", evasionMiss.damage === 0);
assertScenario("missed normal attack should keep HP unchanged", evasionMiss.nextHp === normalAttackDefender.currentHp);
assertScenario("missed normal attack should not mark resting", evasionMiss.becomesResting === false);

const evasionHit = calculateNormalAttack({
  attacker: normalAttackAttacker,
  defender: {
    ...normalAttackDefender,
    evasionUp: {
      isActive: true,
      remainingTurns: 3,
    },
  },
  hitRoll: 0.5,
  damageRoll: 0.5,
});
assertScenario("evasion up should hit when hitRoll is outside the evasion chance", evasionHit.hit === true);

const deterministicAttackA = calculateNormalAttack({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  hitRoll: 0.25,
  damageRoll: 0.75,
});
const deterministicAttackB = calculateNormalAttack({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  hitRoll: 0.25,
  damageRoll: 0.75,
});
assertScenario("normal attack should be deterministic for the same input", asJson(deterministicAttackA) === asJson(deterministicAttackB));

const invalidNormalAttackInputBefore = asJson(normalAttackAttacker);
expectThrows("normal attack should reject resting attacker", () =>
  calculateNormalAttack({
    attacker: {
      ...normalAttackAttacker,
      rest: {
        isResting: true,
        remainingTurns: 2,
      },
    },
    defender: normalAttackDefender,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("normal attack should reject resting defender", () =>
  calculateNormalAttack({
    attacker: normalAttackAttacker,
    defender: {
      ...normalAttackDefender,
      rest: {
        isResting: true,
        remainingTurns: 2,
      },
    },
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("normal attack should reject same side combatants", () =>
  calculateNormalAttack({
    attacker: normalAttackAttacker,
    defender: {
      ...normalAttackDefender,
      side: normalAttackAttacker.side,
    },
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("normal attack should reject same combatant id", () =>
  calculateNormalAttack({
    attacker: normalAttackAttacker,
    defender: {
      ...normalAttackDefender,
      instanceId: normalAttackAttacker.instanceId,
    },
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("normal attack should reject negative hitRoll", () =>
  calculateNormalAttack({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    hitRoll: -0.01,
    damageRoll: 0.5,
  }),
);
expectThrows("normal attack should reject hitRoll 1", () =>
  calculateNormalAttack({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    hitRoll: 1,
    damageRoll: 0.5,
  }),
);
expectThrows("normal attack should reject negative damageRoll", () =>
  calculateNormalAttack({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    hitRoll: 0,
    damageRoll: -0.01,
  }),
);
expectThrows("normal attack should reject damageRoll 1", () =>
  calculateNormalAttack({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    hitRoll: 0,
    damageRoll: 1,
  }),
);
expectThrows("normal attack should reject invalid attack attribute", () =>
  calculateNormalAttack({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    attackAttribute: "fire",
    defenderAttribute: "grass",
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("normal attack should reject invalid defender attribute", () =>
  calculateNormalAttack({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    attackAttribute: "heat",
    defenderAttribute: "water",
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("normal attack should reject invalid current HP", () =>
  calculateNormalAttack({
    attacker: normalAttackAttacker,
    defender: {
      ...normalAttackDefender,
      currentHp: normalAttackDefender.maxHp + 1,
    },
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("normal attack should reject invalid attack stat", () =>
  calculateNormalAttack({
    attacker: {
      ...normalAttackAttacker,
      attack: 0,
    },
    defender: normalAttackDefender,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("normal attack should reject invalid defense stat", () =>
  calculateNormalAttack({
    attacker: normalAttackAttacker,
    defender: {
      ...normalAttackDefender,
      defense: 0,
    },
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
assertScenario("normal attack error cases should not mutate attacker", asJson(normalAttackAttacker) === invalidNormalAttackInputBefore);

const singleEnemyDamageMove = {
  ...damageMoveForCategory,
  target: "singleEnemy",
  accuracy: 80,
  damageMultiplier: 1.5,
  effects: [],
};
const moveDamageAttackerBefore = asJson(normalAttackAttacker);
const moveDamageDefenderBefore = asJson(normalAttackDefender);
const moveDamageMoveBefore = asJson(singleEnemyDamageMove);
const moveDamageHit = calculateMoveDamage({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  move: singleEnemyDamageMove,
  hitRoll: 0.79,
  damageRoll: 0.5,
});
assertScenario("damage move should hit below accuracy threshold", moveDamageHit.hit === true);
assertScenario("damage move should include move id", moveDamageHit.moveId === singleEnemyDamageMove.id);
assertScenario("damage move should include normal type effectiveness by default", moveDamageHit.typeEffectiveness === 1);
assertScenario("damageMultiplier should affect move damage", moveDamageHit.damage === 36);
assertScenario("damage move should reduce HP", moveDamageHit.nextHp === 4);
assertScenario("damage move should keep previous HP", moveDamageHit.previousHp === normalAttackDefender.currentHp);
assertScenario("damage move should not mark resting while HP remains", moveDamageHit.becomesResting === false);
assertScenario("damage move should not mutate attacker", asJson(normalAttackAttacker) === moveDamageAttackerBefore);
assertScenario("damage move should not mutate defender", asJson(normalAttackDefender) === moveDamageDefenderBefore);
assertScenario("damage move should not mutate MoveDefinition", asJson(singleEnemyDamageMove) === moveDamageMoveBefore);

const fullAccuracyMoveDamage = calculateMoveDamage({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  move: {
    ...singleEnemyDamageMove,
    accuracy: 100,
  },
  hitRoll: 0.999,
  damageRoll: 0.5,
});
assertScenario("100 accuracy damage move should hit valid hitRoll values", fullAccuracyMoveDamage.hit === true);

const accuracyBoundaryMiss = calculateMoveDamage({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  move: singleEnemyDamageMove,
  hitRoll: 0.8,
  damageRoll: 0.5,
});
assertScenario("damage move should miss at accuracy threshold", accuracyBoundaryMiss.hit === false);
assertScenario("missed damage move should deal 0 damage", accuracyBoundaryMiss.damage === 0);
assertScenario("missed damage move should keep HP unchanged", accuracyBoundaryMiss.nextHp === normalAttackDefender.currentHp);
assertScenario("missed damage move should not mark resting", accuracyBoundaryMiss.becomesResting === false);

const moveRandomLowDamage = calculateMoveDamage({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  move: singleEnemyDamageMove,
  hitRoll: 0,
  damageRoll: 0,
}).damage;
const moveRandomHighDamage = calculateMoveDamage({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  move: singleEnemyDamageMove,
  hitRoll: 0,
  damageRoll: 0.999,
}).damage;
assertScenario("damage move random minimum should affect damage", moveRandomLowDamage === 34);
assertScenario("damage move random maximum should affect damage", moveRandomHighDamage === 38);
assertScenario("damage move random low/center/high should differ", moveRandomLowDamage < moveDamageHit.damage && moveDamageHit.damage < moveRandomHighDamage);

const expectedMoveDamage = expectedNormalAttackDamage(
  normalAttackAttacker,
  normalAttackDefender,
  0.5,
  singleEnemyDamageMove.damageMultiplier,
);
assertScenario("damage move should follow normal damage formula with multiplier", moveDamageHit.damage === expectedMoveDamage);

const strongTypeMoveDamage = calculateMoveDamage({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  move: {
    ...singleEnemyDamageMove,
    attribute: "heat",
  },
  typeEffectiveness: getTypeEffectivenessAgainstAttributes("heat", ["grass"]),
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("damage move should apply strong type effectiveness", strongTypeMoveDamage.damage === 72);
assertScenario("damage move should keep strong type effectiveness in result", strongTypeMoveDamage.typeEffectiveness === 2);

const weakTypeMoveDamage = calculateMoveDamage({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  move: {
    ...singleEnemyDamageMove,
    attribute: "heat",
  },
  typeEffectiveness: getTypeEffectivenessAgainstAttributes("heat", ["cold"]),
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("damage move should apply weak type effectiveness", weakTypeMoveDamage.damage === 18);
assertScenario("damage move should keep weak type effectiveness in result", weakTypeMoveDamage.typeEffectiveness === 0.5);

const finishingMoveDamage = calculateMoveDamage({
  attacker: normalAttackAttacker,
  defender: {
    ...normalAttackDefender,
    currentHp: 10,
  },
  move: singleEnemyDamageMove,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("damage move should not reduce HP below 0", finishingMoveDamage.nextHp === 0);
assertScenario("damage move should mark resting when HP reaches 0", finishingMoveDamage.becomesResting === true);

const moveDamageResultBeforeLog = asJson(moveDamageHit);
const moveDamageBattleLogs = createMoveDamageBattleLogEntries(moveDamageHit);
assertScenario("damage move logs should be move-used then damage", moveDamageBattleLogs.map((log) => log.type).join(",") === "move-used,damage");
assertScenario("damage move-used log should include move id", moveDamageBattleLogs[0].moveId === singleEnemyDamageMove.id);
assertScenario("damage move-used log should copy target ids", moveDamageBattleLogs[0].targetIds[0] === moveDamageHit.defenderId);
assertScenario("damage move log should use actual HP loss", moveDamageBattleLogs[1].value === moveDamageHit.previousHp - moveDamageHit.nextHp);
assertScenario("damage move log generation should not mutate result", asJson(moveDamageHit) === moveDamageResultBeforeLog);

const missedMoveDamageBattleLogs = createMoveDamageBattleLogEntries(accuracyBoundaryMiss);
assertScenario("missed damage move logs should be move-used then miss", missedMoveDamageBattleLogs.map((log) => log.type).join(",") === "move-used,miss");
assertScenario("missed damage move logs should not include damage", !missedMoveDamageBattleLogs.some((log) => log.type === "damage"));
assertScenario("missed damage move logs should not include rest-started", !missedMoveDamageBattleLogs.some((log) => log.type === "rest-started"));
assertScenario("missed damage move logs should not include effectiveness", !missedMoveDamageBattleLogs.some((log) => log.type === "super-effective" || log.type === "not-very-effective"));

const strongMoveDamageBattleLogs = createMoveDamageBattleLogEntries(strongTypeMoveDamage);
assertScenario("super-effective damage move logs should include effectiveness before damage", strongMoveDamageBattleLogs.map((log) => log.type).join(",") === "move-used,super-effective,damage,rest-started");
assertScenario("super-effective damage log should match actual HP loss", strongMoveDamageBattleLogs[2].value === strongTypeMoveDamage.previousHp - strongTypeMoveDamage.nextHp);

const weakMoveDamageBattleLogs = createMoveDamageBattleLogEntries(weakTypeMoveDamage);
assertScenario("not-very-effective damage move logs should include effectiveness before damage", weakMoveDamageBattleLogs.map((log) => log.type).join(",") === "move-used,not-very-effective,damage");

const finishingMoveDamageBattleLogs = createMoveDamageBattleLogEntries(finishingMoveDamage);
assertScenario("resting damage move logs should append rest-started", finishingMoveDamageBattleLogs.map((log) => log.type).join(",") === "move-used,damage,rest-started");
assertScenario("resting damage move log should use actual HP loss", finishingMoveDamageBattleLogs[1].value === finishingMoveDamage.previousHp - finishingMoveDamage.nextHp);
expectThrows("damage move logs should reject invalid type effectiveness", () =>
  createMoveDamageBattleLogEntries({
    ...moveDamageHit,
    typeEffectiveness: 3,
  }),
);

const guardedMoveDamage = calculateMoveDamage({
  attacker: normalAttackAttacker,
  defender: guardedDefender,
  move: singleEnemyDamageMove,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("guard should halve damage move damage", guardedMoveDamage.damage === 18);

const evasionDoesNotAffectMove = calculateMoveDamage({
  attacker: normalAttackAttacker,
  defender: {
    ...normalAttackDefender,
    evasionUp: {
      isActive: true,
      remainingTurns: 3,
    },
  },
  move: singleEnemyDamageMove,
  hitRoll: 0.79,
  damageRoll: 0.5,
});
assertScenario("normal-attack evasion should not affect move accuracy", evasionDoesNotAffectMove.hit === true);

const weakMoveDamage = calculateMoveDamage({
  attacker: {
    ...normalAttackAttacker,
    attack: 1,
  },
  defender: {
    ...normalAttackDefender,
    defense: 100,
  },
  move: {
    ...singleEnemyDamageMove,
    attribute: "heat",
  },
  typeEffectiveness: getTypeEffectivenessAgainstAttributes("heat", ["cold"]),
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("damage move minimum hit damage should be 1", weakMoveDamage.damage === 1);

for (const [stage, expectedDamage] of [
  [1, 48],
  [2, 60],
  [-1, 24],
  [-2, 12],
]) {
  const stagedMoveDamage = calculateMoveDamage({
    attacker: {
      ...normalAttackAttacker,
      statStages: {
        ...normalAttackAttacker.statStages,
        attack: timedStage(stage),
      },
    },
    defender: normalAttackDefender,
    move: singleEnemyDamageMove,
    hitRoll: 0,
    damageRoll: 0.5,
  });
  assertScenario(`attack stage ${stage} should affect damage move`, stagedMoveDamage.damage === expectedDamage);
}

for (const [stage, expectedDamage] of [
  [1, 33],
  [2, 30],
  [-1, 39],
  [-2, 42],
]) {
  const stagedMoveDamage = calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: {
      ...normalAttackDefender,
      statStages: {
        ...normalAttackDefender.statStages,
        defense: timedStage(stage),
      },
    },
    move: singleEnemyDamageMove,
    hitRoll: 0,
    damageRoll: 0.5,
  });
  assertScenario(`defense stage ${stage} should affect damage move`, stagedMoveDamage.damage === expectedDamage);
}

const deterministicMoveDamageA = calculateMoveDamage({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  move: singleEnemyDamageMove,
  hitRoll: 0.25,
  damageRoll: 0.75,
});
const deterministicMoveDamageB = calculateMoveDamage({
  attacker: normalAttackAttacker,
  defender: normalAttackDefender,
  move: singleEnemyDamageMove,
  hitRoll: 0.25,
  damageRoll: 0.75,
});
assertScenario("damage move should be deterministic for the same input", asJson(deterministicMoveDamageA) === asJson(deterministicMoveDamageB));

const invalidMoveDamageInputBefore = asJson(normalAttackAttacker);
const invalidMoveDefinitionBefore = asJson(singleEnemyDamageMove);
expectThrows("move damage should reject heal moves", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    move: healMoveForCategory,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject buff moves", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    move: buffMoveForCategory,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject debuff moves", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    move: debuffMoveForCategory,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject support moves", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    move: supportMoveForCategory,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject hybrid moves", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    move: hybridMoveForCategory,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject invalid damageMultiplier", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    move: {
      ...singleEnemyDamageMove,
      damageMultiplier: 0,
    },
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject invalid accuracy", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    move: {
      ...singleEnemyDamageMove,
      accuracy: 101,
    },
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject invalid move attribute", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    move: {
      ...singleEnemyDamageMove,
      attribute: "fire",
    },
    typeEffectiveness: 1,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject invalid type effectiveness", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    move: singleEnemyDamageMove,
    typeEffectiveness: 3,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject all-enemy target for now", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    move: {
      ...singleEnemyDamageMove,
      target: "allEnemies",
    },
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject same side combatants", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: {
      ...normalAttackDefender,
      side: normalAttackAttacker.side,
    },
    move: singleEnemyDamageMove,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject same combatant id", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: {
      ...normalAttackDefender,
      instanceId: normalAttackAttacker.instanceId,
    },
    move: singleEnemyDamageMove,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject resting attacker", () =>
  calculateMoveDamage({
    attacker: {
      ...normalAttackAttacker,
      rest: {
        isResting: true,
        remainingTurns: 2,
      },
    },
    defender: normalAttackDefender,
    move: singleEnemyDamageMove,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject resting defender", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: {
      ...normalAttackDefender,
      rest: {
        isResting: true,
        remainingTurns: 2,
      },
    },
    move: singleEnemyDamageMove,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject invalid hitRoll", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    move: singleEnemyDamageMove,
    hitRoll: 1,
    damageRoll: 0.5,
  }),
);
expectThrows("move damage should reject invalid damageRoll", () =>
  calculateMoveDamage({
    attacker: normalAttackAttacker,
    defender: normalAttackDefender,
    move: singleEnemyDamageMove,
    hitRoll: 0,
    damageRoll: -0.01,
  }),
);
assertScenario("move damage error cases should not mutate attacker", asJson(normalAttackAttacker) === invalidMoveDamageInputBefore);
assertScenario("move damage error cases should not mutate MoveDefinition", asJson(singleEnemyDamageMove) === invalidMoveDefinitionBefore);

const singleAllyHealMove = {
  ...healMoveForCategory,
  id: "move_validation_single_ally_heal",
  target: "singleAlly",
  heal: { valueType: "flat", amount: 12 },
  effects: [],
};
const selfHealMove = {
  ...healMoveForCategory,
  id: "move_validation_self_heal",
  target: "self",
  heal: { valueType: "maxHpRatio", amount: 0.25 },
  effects: [],
};
const hpRecoveryEffectHealMove = {
  ...supportMoveForCategory,
  id: "move_validation_effect_heal",
  target: "singleAlly",
  effects: [{ type: "hpRecovery", heal: { valueType: "attackRatio", amount: 0.5 } }],
};
const healActor = {
  ...normalAttackAttacker,
  currentHp: 50,
  maxHp: 60,
  attack: 30,
};
const healTarget = {
  ...commandState.playerCombatants[1],
  currentHp: 30,
  maxHp: 40,
  maxSp: 20,
  currentSp: 5,
  attack: 20,
  defense: 15,
};
const healActorBefore = asJson(healActor);
const healTargetBefore = asJson(healTarget);
const healMoveBefore = asJson(singleAllyHealMove);
const singleAllyHeal = calculateMoveHeal({
  actor: healActor,
  target: healTarget,
  move: singleAllyHealMove,
});
assertScenario("singleAlly heal should include actor id", singleAllyHeal.actorId === healActor.instanceId);
assertScenario("singleAlly heal should include target id", singleAllyHeal.targetId === healTarget.instanceId);
assertScenario("singleAlly heal should include move id", singleAllyHeal.moveId === singleAllyHealMove.id);
assertScenario("singleAlly heal should use flat heal amount", singleAllyHeal.healAmount === 12);
assertScenario("singleAlly heal should not exceed max HP", singleAllyHeal.nextHp === healTarget.maxHp);
assertScenario("singleAlly heal should report actual recovered HP", singleAllyHeal.actualRecoveredHp === 10);
assertScenario("singleAlly heal should keep previous HP", singleAllyHeal.previousHp === healTarget.currentHp);
assertScenario("move heal should not mutate actor", asJson(healActor) === healActorBefore);
assertScenario("move heal should not mutate target", asJson(healTarget) === healTargetBefore);
assertScenario("move heal should not mutate MoveDefinition", asJson(singleAllyHealMove) === healMoveBefore);

const selfHealActor = {
  ...healActor,
  currentHp: 20,
};
const selfHeal = calculateMoveHeal({
  actor: selfHealActor,
  target: selfHealActor,
  move: selfHealMove,
});
assertScenario("self heal should target actor", selfHeal.targetId === selfHealActor.instanceId);
assertScenario("self heal should use maxHpRatio amount", selfHeal.healAmount === 15);
assertScenario("self heal should increase HP", selfHeal.nextHp === 35);
assertScenario("self heal should report actual recovery", selfHeal.actualRecoveredHp === 15);

const effectHeal = calculateMoveHeal({
  actor: healActor,
  target: healTarget,
  move: hpRecoveryEffectHealMove,
});
assertScenario("hpRecovery effect heal should use actor attack ratio", effectHeal.healAmount === 15);

const fullHpHeal = calculateMoveHeal({
  actor: healActor,
  target: {
    ...healTarget,
    currentHp: healTarget.maxHp,
  },
  move: singleAllyHealMove,
});
assertScenario("full HP heal should keep HP unchanged", fullHpHeal.nextHp === healTarget.maxHp);
assertScenario("full HP heal should report 0 actual recovery", fullHpHeal.actualRecoveredHp === 0);

const moveHealResultBeforeLog = asJson(singleAllyHeal);
const moveHealBattleLogs = createMoveHealBattleLogEntries(singleAllyHeal);
assertScenario("heal move logs should be move-used then heal", moveHealBattleLogs.map((log) => log.type).join(",") === "move-used,heal");
assertScenario("heal move-used log should include move id", moveHealBattleLogs[0].moveId === singleAllyHeal.moveId);
assertScenario("heal move-used log should copy target id", moveHealBattleLogs[0].targetIds[0] === singleAllyHeal.targetId);
assertScenario("heal move log should use actual recovered HP", moveHealBattleLogs[1].value === singleAllyHeal.nextHp - singleAllyHeal.previousHp);
assertScenario("heal move log generation should not mutate result", asJson(singleAllyHeal) === moveHealResultBeforeLog);
const fullHpHealBattleLogs = createMoveHealBattleLogEntries(fullHpHeal);
assertScenario("full HP heal logs should be move-used then no-effect", fullHpHealBattleLogs.map((log) => log.type).join(",") === "move-used,no-effect");
assertScenario("full HP heal logs should not include heal 0", !fullHpHealBattleLogs.some((log) => log.type === "heal"));

const deterministicHealA = calculateMoveHeal({
  actor: healActor,
  target: healTarget,
  move: singleAllyHealMove,
});
const deterministicHealB = calculateMoveHeal({
  actor: healActor,
  target: healTarget,
  move: singleAllyHealMove,
});
assertScenario("move heal should be deterministic", asJson(deterministicHealA) === asJson(deterministicHealB));

const invalidMoveHealInputBefore = asJson(healActor);
const invalidMoveHealDefinitionBefore = asJson(singleAllyHealMove);
expectThrows("move heal should reject damage moves", () =>
  calculateMoveHeal({
    actor: healActor,
    target: healTarget,
    move: singleEnemyDamageMove,
  }),
);
expectThrows("move heal should reject buff moves", () =>
  calculateMoveHeal({
    actor: healActor,
    target: healTarget,
    move: buffMoveForCategory,
  }),
);
expectThrows("move heal should reject debuff moves", () =>
  calculateMoveHeal({
    actor: healActor,
    target: healTarget,
    move: debuffMoveForCategory,
  }),
);
expectThrows("move heal should reject support moves", () =>
  calculateMoveHeal({
    actor: healActor,
    target: healTarget,
    move: supportMoveForCategory,
  }),
);
expectThrows("move heal should reject hybrid moves", () =>
  calculateMoveHeal({
    actor: healActor,
    target: healTarget,
    move: {
      ...singleAllyHealMove,
      effects: [
        {
          type: "statStage",
          stat: "attack",
          stages: 1,
          durationTurns: 3,
        },
      ],
    },
  }),
);
expectThrows("move heal should reject all-ally target for now", () =>
  calculateMoveHeal({
    actor: healActor,
    target: healTarget,
    move: {
      ...singleAllyHealMove,
      target: "allAllies",
    },
  }),
);
expectThrows("move heal should reject enemy targets", () =>
  calculateMoveHeal({
    actor: healActor,
    target: {
      ...healTarget,
      side: "enemy",
    },
    move: singleAllyHealMove,
  }),
);
expectThrows("self heal should reject a different target", () =>
  calculateMoveHeal({
    actor: healActor,
    target: healTarget,
    move: selfHealMove,
  }),
);
expectThrows("move heal should reject resting actor", () =>
  calculateMoveHeal({
    actor: {
      ...healActor,
      rest: {
        isResting: true,
        remainingTurns: 2,
      },
    },
    target: healTarget,
    move: singleAllyHealMove,
  }),
);
expectThrows("move heal should reject resting target", () =>
  calculateMoveHeal({
    actor: healActor,
    target: {
      ...healTarget,
      rest: {
        isResting: true,
        remainingTurns: 2,
      },
    },
    move: singleAllyHealMove,
  }),
);
expectThrows("move heal should reject HP0 actor", () =>
  calculateMoveHeal({
    actor: {
      ...healActor,
      currentHp: 0,
    },
    target: healTarget,
    move: singleAllyHealMove,
  }),
);
expectThrows("move heal should reject HP0 target", () =>
  calculateMoveHeal({
    actor: healActor,
    target: {
      ...healTarget,
      currentHp: 0,
    },
    move: singleAllyHealMove,
  }),
);
expectThrows("move heal should reject invalid flat heal amount", () =>
  calculateMoveHeal({
    actor: healActor,
    target: healTarget,
    move: {
      ...singleAllyHealMove,
      heal: { valueType: "flat", amount: 0 },
    },
  }),
);
expectThrows("move heal should reject non-integer flat heal amount", () =>
  calculateMoveHeal({
    actor: healActor,
    target: healTarget,
    move: {
      ...singleAllyHealMove,
      heal: { valueType: "flat", amount: 1.5 },
    },
  }),
);
expectThrows("move heal should reject invalid ratio heal amount", () =>
  calculateMoveHeal({
    actor: healActor,
    target: healTarget,
    move: {
      ...selfHealMove,
      heal: { valueType: "maxHpRatio", amount: -0.1 },
    },
  }),
);
expectThrows("move heal should reject invalid target HP", () =>
  calculateMoveHeal({
    actor: healActor,
    target: {
      ...healTarget,
      currentHp: healTarget.maxHp + 1,
    },
    move: singleAllyHealMove,
  }),
);
expectThrows("move heal should reject empty move id", () =>
  calculateMoveHeal({
    actor: healActor,
    target: healTarget,
    move: {
      ...singleAllyHealMove,
      id: "",
    },
  }),
);
assertScenario("move heal error cases should not mutate actor", asJson(healActor) === invalidMoveHealInputBefore);
assertScenario("move heal error cases should not mutate MoveDefinition", asJson(singleAllyHealMove) === invalidMoveHealDefinitionBefore);

const spRecoverySupportMove = {
  ...supportMoveForCategory,
  id: "move_validation_sp_recovery_support",
  role: "support",
  target: "singleAlly",
  spCost: 3,
  effects: [{ type: "spRecovery", valueType: "flat", amount: 5 }],
};
const ratioSpRecoverySupportMove = {
  ...spRecoverySupportMove,
  id: "move_validation_ratio_sp_recovery_support",
  effects: [{ type: "spRecovery", valueType: "maxSpRatio", amount: 0.5 }],
};
const evasionSupportMove = {
  ...supportMoveForCategory,
  id: "move_validation_evasion_support",
  role: "support",
  target: "self",
  spCost: 4,
  effects: [{ type: "normalAttackEvasion", evasionChance: 50, durationTurns: 3 }],
};
const supportActor = {
  ...healActor,
  knownMoveIds: [spRecoverySupportMove.id, ratioSpRecoverySupportMove.id, evasionSupportMove.id],
};
const spRecoveryTarget = {
  ...healTarget,
  currentSp: 2,
  maxSp: 10,
};
const supportActorBefore = asJson(supportActor);
const spRecoveryTargetBefore = asJson(spRecoveryTarget);
const spRecoveryMoveBefore = asJson(spRecoverySupportMove);
const spRecoveryResult = calculateMoveSupport({
  actor: supportActor,
  target: spRecoveryTarget,
  move: spRecoverySupportMove,
});
assertScenario("SP recovery support should include actor id", spRecoveryResult.actorId === supportActor.instanceId);
assertScenario("SP recovery support should include target id", spRecoveryResult.targetId === spRecoveryTarget.instanceId);
assertScenario("SP recovery support should include move id", spRecoveryResult.moveId === spRecoverySupportMove.id);
assertScenario("SP recovery support should use flat amount", spRecoveryResult.recoveryAmount === 5);
assertScenario("SP recovery support should increase SP", spRecoveryResult.nextSp === 7);
assertScenario("SP recovery support should report actual recovered SP", spRecoveryResult.actualRecoveredSp === 5);
assertScenario("SP recovery support should keep previous SP", spRecoveryResult.previousSp === spRecoveryTarget.currentSp);
assertScenario("move support should not mutate actor", asJson(supportActor) === supportActorBefore);
assertScenario("move support should not mutate target", asJson(spRecoveryTarget) === spRecoveryTargetBefore);
assertScenario("move support should not mutate MoveDefinition", asJson(spRecoverySupportMove) === spRecoveryMoveBefore);

const cappedSpRecoveryResult = calculateMoveSupport({
  actor: supportActor,
  target: {
    ...spRecoveryTarget,
    currentSp: 8,
  },
  move: spRecoverySupportMove,
});
assertScenario("SP recovery support should not exceed max SP", cappedSpRecoveryResult.nextSp === spRecoveryTarget.maxSp);
assertScenario("SP recovery support should report capped actual recovered SP", cappedSpRecoveryResult.actualRecoveredSp === 2);

const fullSpRecoveryResult = calculateMoveSupport({
  actor: supportActor,
  target: {
    ...spRecoveryTarget,
    currentSp: spRecoveryTarget.maxSp,
  },
  move: spRecoverySupportMove,
});
assertScenario("full SP recovery support should keep SP unchanged", fullSpRecoveryResult.nextSp === spRecoveryTarget.maxSp);
assertScenario("full SP recovery support should report 0 actual recovered SP", fullSpRecoveryResult.actualRecoveredSp === 0);

const zeroSpRecoveryResult = calculateMoveSupport({
  actor: supportActor,
  target: {
    ...spRecoveryTarget,
    currentSp: 0,
  },
  move: spRecoverySupportMove,
});
assertScenario("SP recovery support should recover from 0 SP", zeroSpRecoveryResult.nextSp === 5);

const ratioSpRecoveryResult = calculateMoveSupport({
  actor: supportActor,
  target: {
    ...spRecoveryTarget,
    currentSp: 0,
  },
  move: ratioSpRecoverySupportMove,
});
assertScenario("maxSpRatio SP recovery support should use target max SP", ratioSpRecoveryResult.recoveryAmount === 5);

const spRecoveryResultBeforeLog = asJson(spRecoveryResult);
const spRecoveryBattleLogs = createMoveSpRecoveryBattleLogEntries(spRecoveryResult);
assertScenario("SP recovery logs should be move-used then sp-recovered", spRecoveryBattleLogs.map((log) => log.type).join(",") === "move-used,sp-recovered");
assertScenario("SP recovery log value should use actual recovered SP", spRecoveryBattleLogs[1].value === spRecoveryResult.actualRecoveredSp);
assertScenario("SP recovery logs should not mutate result", asJson(spRecoveryResult) === spRecoveryResultBeforeLog);

const cappedSpRecoveryBattleLogs = createMoveSpRecoveryBattleLogEntries(cappedSpRecoveryResult);
assertScenario("capped SP recovery log should use actual recovered SP", cappedSpRecoveryBattleLogs[1].type === "sp-recovered" && cappedSpRecoveryBattleLogs[1].value === 2);
assertScenario("capped SP recovery log should not use planned recovery amount", cappedSpRecoveryBattleLogs[1].value !== cappedSpRecoveryResult.recoveryAmount);

const fullSpRecoveryBattleLogs = createMoveSpRecoveryBattleLogEntries(fullSpRecoveryResult);
assertScenario("full SP recovery logs should be move-used then no-effect", fullSpRecoveryBattleLogs.map((log) => log.type).join(",") === "move-used,no-effect");
assertScenario("full SP recovery logs should not include sp-recovered", !fullSpRecoveryBattleLogs.some((log) => log.type === "sp-recovered"));

const evasionSupportResult = calculateMoveSupport({
  actor: supportActor,
  target: supportActor,
  move: evasionSupportMove,
});
assertScenario("evasion support should target actor for self move", evasionSupportResult.targetId === supportActor.instanceId);
assertScenario("evasion support should record inactive previous state", evasionSupportResult.previousIsActive === false);
assertScenario("evasion support should activate evasion", evasionSupportResult.nextIsActive === true);
expectThrows("SP recovery logs should reject evasion support results", () =>
  createMoveSpRecoveryBattleLogEntries(evasionSupportResult),
);
const evasionSupportResultBeforeLog = asJson(evasionSupportResult);
const evasionStartedBattleLogs = createMoveEvasionUpBattleLogEntries(evasionSupportResult);
assertScenario("evasion up logs should be move-used then evasion-up-started", evasionStartedBattleLogs.map((log) => log.type).join(",") === "move-used,evasion-up-started");
assertScenario("evasion up started log should keep target", evasionStartedBattleLogs[1].targetId === evasionSupportResult.targetId);
assertScenario("evasion up started log should keep result turns", evasionStartedBattleLogs[1].remainingTurns === evasionSupportResult.nextRemainingTurns);
assertScenario("evasion up logs should not include no-effect on start", !evasionStartedBattleLogs.some((log) => log.type === "no-effect"));
assertScenario("evasion up log generation should not mutate result", asJson(evasionSupportResult) === evasionSupportResultBeforeLog);

const evasionRefreshResult = calculateMoveSupport({
  actor: {
    ...supportActor,
    evasionUp: {
      isActive: true,
      remainingTurns: 1,
    },
  },
  target: {
    ...supportActor,
    evasionUp: {
      isActive: true,
      remainingTurns: 1,
    },
  },
  move: evasionSupportMove,
});
const evasionRefreshBattleLogs = createMoveEvasionUpBattleLogEntries(evasionRefreshResult);
assertScenario("evasion duration refresh logs should be move-used then duration refresh", evasionRefreshBattleLogs.map((log) => log.type).join(",") === "move-used,evasion-up-duration-refreshed");
assertScenario("evasion duration refresh log should preserve previous turns", evasionRefreshBattleLogs[1].previousRemainingTurns === evasionRefreshResult.previousRemainingTurns);
assertScenario("evasion duration refresh log should preserve next turns", evasionRefreshBattleLogs[1].nextRemainingTurns === evasionRefreshResult.nextRemainingTurns);

const evasionNoEffectResult = calculateMoveSupport({
  actor: {
    ...supportActor,
    evasionUp: {
      isActive: true,
      remainingTurns: 3,
    },
  },
  target: {
    ...supportActor,
    evasionUp: {
      isActive: true,
      remainingTurns: 3,
    },
  },
  move: evasionSupportMove,
});
const evasionNoEffectBattleLogs = createMoveEvasionUpBattleLogEntries(evasionNoEffectResult);
assertScenario("evasion no-effect logs should be move-used then no-effect", evasionNoEffectBattleLogs.map((log) => log.type).join(",") === "move-used,no-effect");
assertScenario("evasion no-effect logs should not include started", !evasionNoEffectBattleLogs.some((log) => log.type === "evasion-up-started"));
assertScenario("evasion no-effect logs should not include duration refresh", !evasionNoEffectBattleLogs.some((log) => log.type === "evasion-up-duration-refreshed"));
expectThrows("evasion up logs should reject SP recovery support results", () =>
  createMoveEvasionUpBattleLogEntries(spRecoveryResult),
);

const deterministicSupportA = calculateMoveSupport({
  actor: supportActor,
  target: spRecoveryTarget,
  move: spRecoverySupportMove,
});
const deterministicSupportB = calculateMoveSupport({
  actor: supportActor,
  target: spRecoveryTarget,
  move: spRecoverySupportMove,
});
assertScenario("move support should be deterministic", asJson(deterministicSupportA) === asJson(deterministicSupportB));

const invalidMoveSupportInputBefore = asJson(supportActor);
const invalidMoveSupportDefinitionBefore = asJson(spRecoverySupportMove);
expectThrows("move support should reject damage moves", () =>
  calculateMoveSupport({
    actor: supportActor,
    target: spRecoveryTarget,
    move: singleEnemyDamageMove,
  }),
);
expectThrows("move support should reject heal moves", () =>
  calculateMoveSupport({
    actor: supportActor,
    target: spRecoveryTarget,
    move: singleAllyHealMove,
  }),
);
expectThrows("move support should reject buff moves", () =>
  calculateMoveSupport({
    actor: supportActor,
    target: spRecoveryTarget,
    move: buffMoveForCategory,
  }),
);
expectThrows("move support should reject debuff moves", () =>
  calculateMoveSupport({
    actor: supportActor,
    target: spRecoveryTarget,
    move: debuffMoveForCategory,
  }),
);
expectThrows("move support should reject hybrid moves", () =>
  calculateMoveSupport({
    actor: supportActor,
    target: spRecoveryTarget,
    move: {
      ...spRecoverySupportMove,
      effects: [
        ...spRecoverySupportMove.effects,
        {
          type: "statStage",
          stat: "attack",
          stages: 1,
          durationTurns: 3,
        },
      ],
    },
  }),
);
expectThrows("move support should reject all-ally target for now", () =>
  calculateMoveSupport({
    actor: supportActor,
    target: spRecoveryTarget,
    move: {
      ...spRecoverySupportMove,
      target: "allAllies",
    },
  }),
);
expectThrows("move support should reject enemy targets", () =>
  calculateMoveSupport({
    actor: supportActor,
    target: {
      ...spRecoveryTarget,
      side: "enemy",
    },
    move: spRecoverySupportMove,
  }),
);
expectThrows("self support should reject a different target", () =>
  calculateMoveSupport({
    actor: supportActor,
    target: spRecoveryTarget,
    move: evasionSupportMove,
  }),
);
expectThrows("move support should reject resting actor", () =>
  calculateMoveSupport({
    actor: {
      ...supportActor,
      rest: {
        isResting: true,
        remainingTurns: 2,
      },
    },
    target: spRecoveryTarget,
    move: spRecoverySupportMove,
  }),
);
expectThrows("move support should reject resting target", () =>
  calculateMoveSupport({
    actor: supportActor,
    target: {
      ...spRecoveryTarget,
      rest: {
        isResting: true,
        remainingTurns: 2,
      },
    },
    move: spRecoverySupportMove,
  }),
);
expectThrows("move support should reject active evasion target", () =>
  calculateMoveSupport({
    actor: {
      ...supportActor,
      evasionUp: {
        isActive: true,
        remainingTurns: 0,
      },
    },
    target: {
      ...supportActor,
      evasionUp: {
        isActive: true,
        remainingTurns: 0,
      },
    },
    move: evasionSupportMove,
  }),
);
expectThrows("move support should reject invalid flat SP recovery amount", () =>
  calculateMoveSupport({
    actor: supportActor,
    target: spRecoveryTarget,
    move: {
      ...spRecoverySupportMove,
      effects: [{ type: "spRecovery", valueType: "flat", amount: 0 }],
    },
  }),
);
expectThrows("move support should reject invalid ratio SP recovery amount", () =>
  calculateMoveSupport({
    actor: supportActor,
    target: spRecoveryTarget,
    move: {
      ...ratioSpRecoverySupportMove,
      effects: [{ type: "spRecovery", valueType: "maxSpRatio", amount: -0.1 }],
    },
  }),
);
expectThrows("move support should reject invalid evasion chance", () =>
  calculateMoveSupport({
    actor: supportActor,
    target: supportActor,
    move: {
      ...evasionSupportMove,
      effects: [{ type: "normalAttackEvasion", evasionChance: 0, durationTurns: 3 }],
    },
  }),
);
expectThrows("move support should reject multiple support effects", () =>
  calculateMoveSupport({
    actor: supportActor,
    target: spRecoveryTarget,
    move: {
      ...spRecoverySupportMove,
      effects: [
        ...spRecoverySupportMove.effects,
        { type: "spRecovery", valueType: "flat", amount: 1 },
      ],
    },
  }),
);
assertScenario("move support error cases should not mutate actor", asJson(supportActor) === invalidMoveSupportInputBefore);
assertScenario("move support error cases should not mutate MoveDefinition", asJson(spRecoverySupportMove) === invalidMoveSupportDefinitionBefore);

const normalAttackApplyState = {
  ...commandState,
  phase: "action-resolution",
  playerCombatants: [
    normalAttackAttacker,
    commandState.playerCombatants[1],
    commandState.playerCombatants[2],
  ],
  enemyCombatants: [
    normalAttackDefender,
    commandState.enemyCombatants[1],
    commandState.enemyCombatants[2],
  ],
};
const normalAttackApplyStateBefore = asJson(normalAttackApplyState);
const normalAttackResultBeforeApply = asJson(normalAttackHit);
const appliedNormalAttackState = applyNormalAttackResult({
  state: normalAttackApplyState,
  result: normalAttackHit,
});
assertScenario("normal attack result should update defender HP", appliedNormalAttackState.enemyCombatants[0].currentHp === normalAttackHit.nextHp);
assertScenario("normal attack result should keep rest unchanged when HP remains", appliedNormalAttackState.enemyCombatants[0].rest === normalAttackDefender.rest);
assertScenario("normal attack result should create a new BattleState when HP changes", appliedNormalAttackState !== normalAttackApplyState);
assertScenario("normal attack result should create only target side array", appliedNormalAttackState.enemyCombatants !== normalAttackApplyState.enemyCombatants);
assertScenario("normal attack result should preserve unrelated side array", appliedNormalAttackState.playerCombatants === normalAttackApplyState.playerCombatants);
assertScenario("normal attack result should create only target combatant", appliedNormalAttackState.enemyCombatants[0] !== normalAttackApplyState.enemyCombatants[0]);
assertScenario("normal attack result should preserve other enemy combatants", appliedNormalAttackState.enemyCombatants[1] === normalAttackApplyState.enemyCombatants[1]);
assertScenario("normal attack result should preserve selectedActions reference", appliedNormalAttackState.selectedActions === normalAttackApplyState.selectedActions);
assertScenario("normal attack result should preserve logs reference", appliedNormalAttackState.logs === normalAttackApplyState.logs);
assertScenario("normal attack result should preserve result reference", appliedNormalAttackState.result === normalAttackApplyState.result);
assertScenario("normal attack result should not mutate BattleState", asJson(normalAttackApplyState) === normalAttackApplyStateBefore);
assertScenario("normal attack result should not mutate result object", asJson(normalAttackHit) === normalAttackResultBeforeApply);

const enemyAttacksPlayerResult = calculateNormalAttack({
  attacker: normalAttackDefender,
  defender: normalAttackAttacker,
  hitRoll: 0,
  damageRoll: 0.5,
});
const enemyAttacksPlayerState = {
  ...normalAttackApplyState,
  playerCombatants: [
    normalAttackAttacker,
    commandState.playerCombatants[1],
    commandState.playerCombatants[2],
  ],
  enemyCombatants: [
    normalAttackDefender,
    commandState.enemyCombatants[1],
    commandState.enemyCombatants[2],
  ],
};
const appliedEnemyAttackState = applyNormalAttackResult({
  state: enemyAttacksPlayerState,
  result: enemyAttacksPlayerResult,
});
assertScenario("enemy normal attack result should update player HP", appliedEnemyAttackState.playerCombatants[0].currentHp === enemyAttacksPlayerResult.nextHp);
assertScenario("enemy normal attack result should create only player side array", appliedEnemyAttackState.playerCombatants !== enemyAttacksPlayerState.playerCombatants);
assertScenario("enemy normal attack result should preserve enemy side array", appliedEnemyAttackState.enemyCombatants === enemyAttacksPlayerState.enemyCombatants);

const normalAttackRestingState = {
  ...normalAttackApplyState,
  enemyCombatants: [
    {
      ...normalAttackDefender,
      currentHp: 10,
    },
    normalAttackApplyState.enemyCombatants[1],
    normalAttackApplyState.enemyCombatants[2],
  ],
};
const appliedRestingState = applyNormalAttackResult({
  state: normalAttackRestingState,
  result: finishingAttack,
});
assertScenario("normal attack result should set HP to 0 when resting starts", appliedRestingState.enemyCombatants[0].currentHp === 0);
assertScenario("normal attack result should set resting true on HP 0", appliedRestingState.enemyCombatants[0].rest.isResting === true);
assertScenario(
  "normal attack result should set resting turns to configured duration",
  appliedRestingState.enemyCombatants[0].rest.remainingTurns === BATTLE_REST_DURATION_TURNS,
);

const missStateBefore = asJson(normalAttackApplyState);
const missedApplyState = applyNormalAttackResult({
  state: normalAttackApplyState,
  result: evasionMiss,
});
assertScenario("missed normal attack result should return the same state reference", missedApplyState === normalAttackApplyState);
assertScenario("missed normal attack result should not change state value", asJson(normalAttackApplyState) === missStateBefore);

expectThrows("normal attack result should reject duplicate application", () =>
  applyNormalAttackResult({
    state: appliedNormalAttackState,
    result: normalAttackHit,
  }),
);
expectThrows("normal attack result should reject stale previousHp", () =>
  applyNormalAttackResult({
    state: normalAttackApplyState,
    result: {
      ...normalAttackHit,
      previousHp: normalAttackHit.previousHp - 1,
    },
  }),
);
expectThrows("normal attack result should reject missing attacker", () =>
  applyNormalAttackResult({
    state: normalAttackApplyState,
    result: {
      ...normalAttackHit,
      attackerId: "missing_attacker",
    },
  }),
);
expectThrows("normal attack result should reject missing defender", () =>
  applyNormalAttackResult({
    state: normalAttackApplyState,
    result: {
      ...normalAttackHit,
      defenderId: "missing_defender",
    },
  }),
);
expectThrows("normal attack result should reject same combatant id", () =>
  applyNormalAttackResult({
    state: normalAttackApplyState,
    result: {
      ...normalAttackHit,
      defenderId: normalAttackHit.attackerId,
      previousHp: normalAttackAttacker.currentHp,
      nextHp: Math.max(0, normalAttackAttacker.currentHp - normalAttackHit.damage),
    },
  }),
);
expectThrows("normal attack result should reject same side combatants", () =>
  applyNormalAttackResult({
    state: normalAttackApplyState,
    result: {
      ...normalAttackHit,
      defenderId: normalAttackApplyState.playerCombatants[1].instanceId,
      previousHp: normalAttackApplyState.playerCombatants[1].currentHp,
      nextHp: Math.max(0, normalAttackApplyState.playerCombatants[1].currentHp - normalAttackHit.damage),
    },
  }),
);
expectThrows("normal attack result should reject resting attacker", () =>
  applyNormalAttackResult({
    state: {
      ...normalAttackApplyState,
      playerCombatants: [
        {
          ...normalAttackApplyState.playerCombatants[0],
          rest: {
            isResting: true,
            remainingTurns: 2,
          },
        },
        ...normalAttackApplyState.playerCombatants.slice(1),
      ],
    },
    result: normalAttackHit,
  }),
);
expectThrows("normal attack result should reject resting defender", () =>
  applyNormalAttackResult({
    state: {
      ...normalAttackApplyState,
      enemyCombatants: [
        {
          ...normalAttackApplyState.enemyCombatants[0],
          rest: {
            isResting: true,
            remainingTurns: 2,
          },
        },
        ...normalAttackApplyState.enemyCombatants.slice(1),
      ],
    },
    result: normalAttackHit,
  }),
);
expectThrows("normal attack result should reject invalid nextHp above maxHp", () =>
  applyNormalAttackResult({
    state: normalAttackApplyState,
    result: {
      ...normalAttackHit,
      damage: 0,
      nextHp: normalAttackDefender.maxHp + 1,
    },
  }),
);
expectThrows("normal attack result should reject negative damage", () =>
  applyNormalAttackResult({
    state: normalAttackApplyState,
    result: {
      ...normalAttackHit,
      damage: -1,
    },
  }),
);
expectThrows("normal attack result should reject miss with damage", () =>
  applyNormalAttackResult({
    state: normalAttackApplyState,
    result: {
      ...evasionMiss,
      damage: 1,
    },
  }),
);
expectThrows("normal attack result should reject miss with changed HP", () =>
  applyNormalAttackResult({
    state: normalAttackApplyState,
    result: {
      ...evasionMiss,
      nextHp: evasionMiss.previousHp - 1,
    },
  }),
);
expectThrows("normal attack result should reject resting mismatch when nextHp is 0", () =>
  applyNormalAttackResult({
    state: normalAttackRestingState,
    result: {
      ...finishingAttack,
      becomesResting: false,
    },
  }),
);
expectThrows("normal attack result should reject resting mismatch when nextHp remains", () =>
  applyNormalAttackResult({
    state: normalAttackApplyState,
    result: {
      ...normalAttackHit,
      becomesResting: true,
    },
  }),
);
expectThrows("normal attack result should reject non-action-resolution phase", () =>
  applyNormalAttackResult({
    state: {
      ...normalAttackApplyState,
      phase: "command-selection",
    },
    result: normalAttackHit,
  }),
);
assertScenario("normal attack result error cases should not mutate state", asJson(normalAttackApplyState) === normalAttackApplyStateBefore);

const healApplyActor = {
  ...healActor,
  knownMoveIds: [singleAllyHealMove.id, selfHealMove.id],
};
const healApplyState = {
  ...commandState,
  phase: "action-resolution",
  playerCombatants: [
    healApplyActor,
    healTarget,
    commandState.playerCombatants[2],
  ],
};
const healApplyStateBefore = asJson(healApplyState);
const singleAllyHealBeforeApply = asJson(singleAllyHeal);
const appliedSingleAllyHealState = applyMoveHealResult({
  state: healApplyState,
  result: singleAllyHeal,
});
assertScenario("move heal result should update target HP", appliedSingleAllyHealState.playerCombatants[1].currentHp === singleAllyHeal.nextHp);
assertScenario("move heal result should preserve actor HP", appliedSingleAllyHealState.playerCombatants[0].currentHp === healApplyActor.currentHp);
assertScenario("move heal result should preserve actor SP", appliedSingleAllyHealState.playerCombatants[0].currentSp === healApplyActor.currentSp);
assertScenario("move heal result should preserve target SP", appliedSingleAllyHealState.playerCombatants[1].currentSp === healTarget.currentSp);
assertScenario("move heal result should preserve target rest", appliedSingleAllyHealState.playerCombatants[1].rest === healTarget.rest);
assertScenario("move heal result should create a new BattleState when HP changes", appliedSingleAllyHealState !== healApplyState);
assertScenario("move heal result should create only target side array", appliedSingleAllyHealState.playerCombatants !== healApplyState.playerCombatants);
assertScenario("move heal result should preserve enemy side array", appliedSingleAllyHealState.enemyCombatants === healApplyState.enemyCombatants);
assertScenario("move heal result should preserve actor reference for ally target", appliedSingleAllyHealState.playerCombatants[0] === healApplyState.playerCombatants[0]);
assertScenario("move heal result should create only target combatant", appliedSingleAllyHealState.playerCombatants[1] !== healApplyState.playerCombatants[1]);
assertScenario("move heal result should preserve unrelated player combatants", appliedSingleAllyHealState.playerCombatants[2] === healApplyState.playerCombatants[2]);
assertScenario("move heal result should preserve selectedActions reference", appliedSingleAllyHealState.selectedActions === healApplyState.selectedActions);
assertScenario("move heal result should preserve logs reference", appliedSingleAllyHealState.logs === healApplyState.logs);
assertScenario("move heal result should preserve result reference", appliedSingleAllyHealState.result === healApplyState.result);
assertScenario("move heal result should preserve phase", appliedSingleAllyHealState.phase === healApplyState.phase);
assertScenario("move heal result should not mutate BattleState", asJson(healApplyState) === healApplyStateBefore);
assertScenario("move heal result should not mutate result object", asJson(singleAllyHeal) === singleAllyHealBeforeApply);

const selfHealApplyState = {
  ...commandState,
  phase: "action-resolution",
  playerCombatants: [
    {
      ...selfHealActor,
      knownMoveIds: [selfHealMove.id],
    },
    commandState.playerCombatants[1],
    commandState.playerCombatants[2],
  ],
};
const appliedSelfHealState = applyMoveHealResult({
  state: selfHealApplyState,
  result: selfHeal,
});
assertScenario("self move heal result should update actor HP", appliedSelfHealState.playerCombatants[0].currentHp === selfHeal.nextHp);
assertScenario("self move heal result should create actor object", appliedSelfHealState.playerCombatants[0] !== selfHealApplyState.playerCombatants[0]);
assertScenario("self move heal result should preserve other combatants", appliedSelfHealState.playerCombatants[1] === selfHealApplyState.playerCombatants[1]);

const fullHpHealApplyState = {
  ...healApplyState,
  playerCombatants: [
    healApplyActor,
    {
      ...healTarget,
      currentHp: healTarget.maxHp,
    },
    commandState.playerCombatants[2],
  ],
};
const fullHpHealApplyStateBefore = asJson(fullHpHealApplyState);
const appliedFullHpHealState = applyMoveHealResult({
  state: fullHpHealApplyState,
  result: fullHpHeal,
});
assertScenario("full HP move heal result should return the same state reference", appliedFullHpHealState === fullHpHealApplyState);
assertScenario("full HP move heal result should not change state value", asJson(fullHpHealApplyState) === fullHpHealApplyStateBefore);

expectThrows("move heal result should reject duplicate application", () =>
  applyMoveHealResult({
    state: appliedSingleAllyHealState,
    result: singleAllyHeal,
  }),
);
expectThrows("move heal result should reject stale previousHp", () =>
  applyMoveHealResult({
    state: healApplyState,
    result: {
      ...singleAllyHeal,
      previousHp: singleAllyHeal.previousHp - 1,
    },
  }),
);
expectThrows("move heal result should reject missing actor", () =>
  applyMoveHealResult({
    state: healApplyState,
    result: {
      ...singleAllyHeal,
      actorId: "missing_heal_actor",
    },
  }),
);
expectThrows("move heal result should reject missing target", () =>
  applyMoveHealResult({
    state: healApplyState,
    result: {
      ...singleAllyHeal,
      targetId: "missing_heal_target",
    },
  }),
);
expectThrows("move heal result should reject empty move id", () =>
  applyMoveHealResult({
    state: healApplyState,
    result: {
      ...singleAllyHeal,
      moveId: "",
    },
  }),
);
expectThrows("move heal result should reject non-action-resolution phase", () =>
  applyMoveHealResult({
    state: {
      ...healApplyState,
      phase: "command-selection",
    },
    result: singleAllyHeal,
  }),
);
expectThrows("move heal result should reject opposing side targets", () =>
  applyMoveHealResult({
    state: {
      ...healApplyState,
      playerCombatants: [healApplyActor, healTarget, commandState.playerCombatants[2]],
      enemyCombatants: [
        {
          ...normalAttackDefender,
          currentHp: healTarget.currentHp,
        },
        commandState.enemyCombatants[1],
        commandState.enemyCombatants[2],
      ],
    },
    result: {
      ...singleAllyHeal,
      targetId: normalAttackDefender.instanceId,
    },
  }),
);
expectThrows("move heal result should reject unlearned move id", () =>
  applyMoveHealResult({
    state: {
      ...healApplyState,
      playerCombatants: [
        {
          ...healApplyActor,
          knownMoveIds: [],
        },
        healTarget,
        commandState.playerCombatants[2],
      ],
    },
    result: singleAllyHeal,
  }),
);
expectThrows("move heal result should reject invalid target HP", () =>
  applyMoveHealResult({
    state: {
      ...healApplyState,
      playerCombatants: [
        healApplyActor,
        {
          ...healTarget,
          currentHp: healTarget.maxHp + 1,
        },
        commandState.playerCombatants[2],
      ],
    },
    result: {
      ...singleAllyHeal,
      previousHp: healTarget.maxHp + 1,
      nextHp: healTarget.maxHp + 1,
      actualRecoveredHp: 0,
    },
  }),
);
expectThrows("move heal result should reject negative healAmount", () =>
  applyMoveHealResult({
    state: healApplyState,
    result: {
      ...singleAllyHeal,
      healAmount: -1,
    },
  }),
);
expectThrows("move heal result should reject decreased HP", () =>
  applyMoveHealResult({
    state: healApplyState,
    result: {
      ...singleAllyHeal,
      nextHp: singleAllyHeal.previousHp - 1,
      actualRecoveredHp: 0,
    },
  }),
);
expectThrows("move heal result should reject HP above max", () =>
  applyMoveHealResult({
    state: healApplyState,
    result: {
      ...singleAllyHeal,
      nextHp: healTarget.maxHp + 1,
      actualRecoveredHp: healTarget.maxHp + 1 - healTarget.currentHp,
    },
  }),
);
expectThrows("move heal result should reject incorrect actualRecoveredHp", () =>
  applyMoveHealResult({
    state: healApplyState,
    result: {
      ...singleAllyHeal,
      actualRecoveredHp: singleAllyHeal.actualRecoveredHp + 1,
    },
  }),
);
expectThrows("move heal result should reject inconsistent nextHp", () =>
  applyMoveHealResult({
    state: healApplyState,
    result: {
      ...singleAllyHeal,
      healAmount: 1,
    },
  }),
);
expectThrows("move heal result should reject resting actor", () =>
  applyMoveHealResult({
    state: {
      ...healApplyState,
      playerCombatants: [
        {
          ...healApplyActor,
          rest: {
            isResting: true,
            remainingTurns: 2,
          },
        },
        healTarget,
        commandState.playerCombatants[2],
      ],
    },
    result: singleAllyHeal,
  }),
);
expectThrows("move heal result should reject resting target", () =>
  applyMoveHealResult({
    state: {
      ...healApplyState,
      playerCombatants: [
        healApplyActor,
        {
          ...healTarget,
          rest: {
            isResting: true,
            remainingTurns: 2,
          },
        },
        commandState.playerCombatants[2],
      ],
    },
    result: singleAllyHeal,
  }),
);
assertScenario("move heal result error cases should not mutate state", asJson(healApplyState) === healApplyStateBefore);

const supportApplyActor = {
  ...supportActor,
  currentSp: 12,
  maxSp: 20,
  knownMoveIds: [spRecoverySupportMove.id, evasionSupportMove.id],
};
const supportApplyTarget = {
  ...spRecoveryTarget,
  currentSp: 2,
  maxSp: 10,
};
const supportApplyState = {
  ...commandState,
  phase: "action-resolution",
  playerCombatants: [
    supportApplyActor,
    supportApplyTarget,
    commandState.playerCombatants[2],
  ],
};
const supportApplyStateBefore = asJson(supportApplyState);
const spRecoveryResultBeforeApply = asJson(spRecoveryResult);
const appliedSpRecoveryState = applyMoveSupportResult({
  state: supportApplyState,
  result: spRecoveryResult,
});
assertScenario("move support result should update target SP", appliedSpRecoveryState.playerCombatants[1].currentSp === spRecoveryResult.nextSp);
assertScenario("move support result should preserve target HP", appliedSpRecoveryState.playerCombatants[1].currentHp === supportApplyTarget.currentHp);
assertScenario("move support result should preserve actor HP", appliedSpRecoveryState.playerCombatants[0].currentHp === supportApplyActor.currentHp);
assertScenario("move support result should preserve actor SP for ally target", appliedSpRecoveryState.playerCombatants[0].currentSp === supportApplyActor.currentSp);
assertScenario("move support result should preserve target evasion", appliedSpRecoveryState.playerCombatants[1].evasionUp === supportApplyTarget.evasionUp);
assertScenario("move support result should create a new BattleState when SP changes", appliedSpRecoveryState !== supportApplyState);
assertScenario("move support result should create only target side array", appliedSpRecoveryState.playerCombatants !== supportApplyState.playerCombatants);
assertScenario("move support result should preserve enemy side array", appliedSpRecoveryState.enemyCombatants === supportApplyState.enemyCombatants);
assertScenario("move support result should preserve actor reference for ally target", appliedSpRecoveryState.playerCombatants[0] === supportApplyState.playerCombatants[0]);
assertScenario("move support result should create only target combatant", appliedSpRecoveryState.playerCombatants[1] !== supportApplyState.playerCombatants[1]);
assertScenario("move support result should preserve selectedActions reference", appliedSpRecoveryState.selectedActions === supportApplyState.selectedActions);
assertScenario("move support result should preserve logs reference", appliedSpRecoveryState.logs === supportApplyState.logs);
assertScenario("move support result should preserve result reference", appliedSpRecoveryState.result === supportApplyState.result);
assertScenario("move support result should preserve phase", appliedSpRecoveryState.phase === supportApplyState.phase);
assertScenario("move support result should not mutate BattleState", asJson(supportApplyState) === supportApplyStateBefore);
assertScenario("move support result should not mutate result object", asJson(spRecoveryResult) === spRecoveryResultBeforeApply);

const fullSpSupportApplyState = {
  ...supportApplyState,
  playerCombatants: [
    supportApplyActor,
    {
      ...supportApplyTarget,
      currentSp: supportApplyTarget.maxSp,
    },
    supportApplyState.playerCombatants[2],
  ],
};
const appliedFullSpSupportState = applyMoveSupportResult({
  state: fullSpSupportApplyState,
  result: fullSpRecoveryResult,
});
assertScenario("full SP support result should return same state reference", appliedFullSpSupportState === fullSpSupportApplyState);
assertScenario("full SP support result should keep SP at max", appliedFullSpSupportState.playerCombatants[1]?.currentSp === supportApplyTarget.maxSp);

const evasionSupportApplyState = {
  ...supportApplyState,
  playerCombatants: [
    supportApplyActor,
    supportApplyState.playerCombatants[1],
    supportApplyState.playerCombatants[2],
  ],
};
const appliedEvasionSupportState = applyMoveSupportResult({
  state: evasionSupportApplyState,
  result: evasionSupportResult,
});
assertScenario("move support result should activate evasion", appliedEvasionSupportState.playerCombatants[0].evasionUp.isActive === true);
assertScenario("move support result should set evasion remaining turns", appliedEvasionSupportState.playerCombatants[0].evasionUp.remainingTurns === evasionSupportResult.nextRemainingTurns);
assertScenario("move support result should preserve HP for evasion", appliedEvasionSupportState.playerCombatants[0].currentHp === supportApplyActor.currentHp);
assertScenario("move support result should preserve SP for evasion", appliedEvasionSupportState.playerCombatants[0].currentSp === supportApplyActor.currentSp);
assertScenario("move support result should preserve other player combatants for evasion", appliedEvasionSupportState.playerCombatants[1] === evasionSupportApplyState.playerCombatants[1]);
expectThrows("move support result should reject duplicate SP recovery application", () =>
  applyMoveSupportResult({
    state: appliedSpRecoveryState,
    result: spRecoveryResult,
  }),
);
expectThrows("move support result should reject duplicate evasion application", () =>
  applyMoveSupportResult({
    state: appliedEvasionSupportState,
    result: evasionSupportResult,
  }),
);
expectThrows("move support result should reject missing actor", () =>
  applyMoveSupportResult({
    state: supportApplyState,
    result: {
      ...spRecoveryResult,
      actorId: "missing_support_actor",
    },
  }),
);
expectThrows("move support result should reject missing target", () =>
  applyMoveSupportResult({
    state: supportApplyState,
    result: {
      ...spRecoveryResult,
      targetId: "missing_support_target",
    },
  }),
);
expectThrows("move support result should reject empty moveId", () =>
  applyMoveSupportResult({
    state: supportApplyState,
    result: {
      ...spRecoveryResult,
      moveId: "",
    },
  }),
);
expectThrows("move support result should reject unknown move", () =>
  applyMoveSupportResult({
    state: {
      ...supportApplyState,
      playerCombatants: [
        {
          ...supportApplyActor,
          knownMoveIds: [],
        },
        supportApplyTarget,
        supportApplyState.playerCombatants[2],
      ],
    },
    result: spRecoveryResult,
  }),
);
expectThrows("move support result should reject enemy target", () =>
  applyMoveSupportResult({
    state: supportApplyState,
    result: {
      ...spRecoveryResult,
      targetId: supportApplyState.enemyCombatants[0].instanceId,
      previousSp: supportApplyState.enemyCombatants[0].currentSp,
    },
  }),
);
expectThrows("move support result should reject non-action-resolution phase", () =>
  applyMoveSupportResult({
    state: {
      ...supportApplyState,
      phase: "command-selection",
    },
    result: spRecoveryResult,
  }),
);
expectThrows("move support result should reject inconsistent nextSp", () =>
  applyMoveSupportResult({
    state: supportApplyState,
    result: {
      ...spRecoveryResult,
      recoveryAmount: 1,
    },
  }),
);
expectThrows("move support result should reject active evasion result state", () =>
  applyMoveSupportResult({
    state: evasionSupportApplyState,
    result: {
      ...evasionSupportResult,
      previousIsActive: true,
    },
  }),
);
assertScenario("move support result error cases should not mutate state", asJson(supportApplyState) === supportApplyStateBefore);

const statStageMove = (id, role, target, stat, stages, durationTurns = 3) => ({
  ...buffMoveForCategory,
  id,
  role,
  target,
  spCost: 3,
  effects: [
    {
      type: "statStage",
      stat,
      stages,
      durationTurns,
    },
  ],
});
const attackUpOneMove = statStageMove("move_validation_attack_up_1", "buff", "self", "attack", 1);
const attackUpTwoMove = statStageMove("move_validation_attack_up_2", "buff", "singleAlly", "attack", 2, 4);
const defenseUpOneMove = statStageMove("move_validation_defense_up_1", "buff", "singleAlly", "defense", 1, 5);
const defenseDownOneMove = statStageMove("move_validation_defense_down_1", "debuff", "singleEnemy", "defense", -1, 6);
const attackDownTwoMove = statStageMove("move_validation_attack_down_2", "debuff", "singleEnemy", "attack", -2);
const statStageActor = {
  ...healApplyActor,
  currentSp: 12,
  maxSp: 20,
  knownMoveIds: [
    attackUpOneMove.id,
    attackUpTwoMove.id,
    defenseUpOneMove.id,
    defenseDownOneMove.id,
    attackDownTwoMove.id,
  ],
};
const statStageAllyTarget = {
  ...healTarget,
  statStages: {
    attack: timedStage(1, 2),
    defense: timedStage(0),
  },
};
const statStageEnemyTarget = {
  ...normalAttackDefender,
  statStages: {
    attack: timedStage(-1, 2),
    defense: timedStage(0),
  },
};
const statStageState = {
  ...healApplyState,
  playerCombatants: [statStageActor, statStageAllyTarget, healApplyState.playerCombatants[2]],
  enemyCombatants: [statStageEnemyTarget, healApplyState.enemyCombatants[1], healApplyState.enemyCombatants[2]],
};
const attackUpOneResult = calculateMoveStatStage({
  actor: statStageActor,
  target: statStageActor,
  move: attackUpOneMove,
});
assertScenario("stat stage move should calculate attack +1", attackUpOneResult.nextStage === 1 && attackUpOneResult.stagesApplied === 1);
const attackUpTwoFromZeroResult = calculateMoveStatStage({
  actor: statStageActor,
  target: {
    ...statStageAllyTarget,
    statStages: {
      ...statStageAllyTarget.statStages,
      attack: timedStage(0),
    },
  },
  move: attackUpTwoMove,
});
assertScenario(
  "stat stage move should calculate attack +2 from zero",
  attackUpTwoFromZeroResult.nextStage === 2 &&
    attackUpTwoFromZeroResult.stagesApplied === 2 &&
    attackUpTwoFromZeroResult.nextRemainingTurns === 4,
);
const attackUpTwoResult = calculateMoveStatStage({
  actor: statStageActor,
  target: statStageAllyTarget,
  move: attackUpTwoMove,
});
assertScenario("stat stage move should clamp upper stage to +2", attackUpTwoResult.nextStage === 2 && attackUpTwoResult.stagesApplied === 1);
const attackUpAtCapResult = calculateMoveStatStage({
  actor: statStageActor,
  target: {
    ...statStageActor,
    statStages: {
      ...statStageActor.statStages,
      attack: timedStage(2, 1),
    },
  },
  move: attackUpOneMove,
});
assertScenario(
  "stat stage move should keep upper cap at +2 and refresh turns",
  attackUpAtCapResult.nextStage === 2 &&
    attackUpAtCapResult.stagesApplied === 0 &&
    attackUpAtCapResult.previousRemainingTurns === 1 &&
    attackUpAtCapResult.nextRemainingTurns === 3,
);
const defenseUpOneResult = calculateMoveStatStage({
  actor: statStageActor,
  target: statStageAllyTarget,
  move: defenseUpOneMove,
});
assertScenario("stat stage move should calculate defense +1", defenseUpOneResult.stat === "defense" && defenseUpOneResult.nextStage === 1);
const defenseDownOneResult = calculateMoveStatStage({
  actor: statStageActor,
  target: statStageEnemyTarget,
  move: defenseDownOneMove,
});
assertScenario("stat stage move should calculate defense -1", defenseDownOneResult.nextStage === -1 && defenseDownOneResult.stagesApplied === -1);
const attackDownTwoResult = calculateMoveStatStage({
  actor: statStageActor,
  target: statStageEnemyTarget,
  move: attackDownTwoMove,
});
assertScenario("stat stage move should clamp lower stage to -2", attackDownTwoResult.nextStage === -2 && attackDownTwoResult.stagesApplied === -1);
const attackDownTwoFromZeroResult = calculateMoveStatStage({
  actor: statStageActor,
  target: {
    ...statStageEnemyTarget,
    statStages: {
      ...statStageEnemyTarget.statStages,
      attack: timedStage(0),
    },
  },
  move: attackDownTwoMove,
});
assertScenario(
  "stat stage move should calculate attack -2 from zero",
  attackDownTwoFromZeroResult.nextStage === -2 && attackDownTwoFromZeroResult.stagesApplied === -2,
);
const defenseDownAtCapResult = calculateMoveStatStage({
  actor: statStageActor,
  target: {
    ...statStageEnemyTarget,
    statStages: {
      ...statStageEnemyTarget.statStages,
      defense: timedStage(-2, 1),
    },
  },
  move: defenseDownOneMove,
});
assertScenario(
  "stat stage move should keep lower cap at -2 and refresh turns",
  defenseDownAtCapResult.nextStage === -2 &&
    defenseDownAtCapResult.stagesApplied === 0 &&
    defenseDownAtCapResult.previousRemainingTurns === 1 &&
    defenseDownAtCapResult.nextRemainingTurns === 6,
);

const attackUpOneResultBeforeLog = asJson(attackUpOneResult);
const attackUpBattleLogs = createMoveStatStageBattleLogEntries(attackUpOneResult);
assertScenario("attack up logs should start with move-used", attackUpBattleLogs[0].type === "move-used");
assertScenario("attack up logs should then include stat-stage-changed", attackUpBattleLogs[1].type === "stat-stage-changed");
assertScenario("attack up logs should not include duration refresh", !attackUpBattleLogs.some((entry) => entry.type === "stat-stage-duration-refreshed"));
assertScenario("attack up logs should preserve stat", attackUpBattleLogs[1].stat === "attack");
assertScenario("attack up logs should preserve previous stage", attackUpBattleLogs[1].previousStage === attackUpOneResult.previousStage);
assertScenario("attack up logs should preserve next stage", attackUpBattleLogs[1].nextStage === attackUpOneResult.nextStage);
assertScenario("attack up stat-stage-changed should only log changed stages", attackUpBattleLogs[1].previousStage !== attackUpBattleLogs[1].nextStage);
assertScenario("attack up logs should preserve applied stage amount", attackUpBattleLogs[1].stagesApplied === attackUpOneResult.stagesApplied);
assertScenario("attack up log generation should not mutate result", asJson(attackUpOneResult) === attackUpOneResultBeforeLog);

const defenseUpBattleLogs = createMoveStatStageBattleLogEntries(defenseUpOneResult);
assertScenario("defense up logs should preserve defense stat", defenseUpBattleLogs[1].type === "stat-stage-changed" && defenseUpBattleLogs[1].stat === "defense");

const attackDownBattleLogs = createMoveStatStageBattleLogEntries(attackDownTwoFromZeroResult);
assertScenario("attack down logs should preserve previous and next stages", attackDownBattleLogs[1].type === "stat-stage-changed" && attackDownBattleLogs[1].previousStage === 0 && attackDownBattleLogs[1].nextStage === -2);

const defenseDownBattleLogs = createMoveStatStageBattleLogEntries(defenseDownOneResult);
assertScenario("defense down logs should preserve previous and next stages", defenseDownBattleLogs[1].type === "stat-stage-changed" && defenseDownBattleLogs[1].previousStage === 0 && defenseDownBattleLogs[1].nextStage === -1);

const noEffectStatStageResult = {
  ...attackUpAtCapResult,
  previousRemainingTurns: 3,
  nextRemainingTurns: 3,
};
const noEffectStatStageLogs = createMoveStatStageBattleLogEntries(noEffectStatStageResult);
assertScenario("stat stage no-effect logs should start with move-used", noEffectStatStageLogs[0].type === "move-used");
assertScenario("stat stage no-effect logs should not include stat-stage-changed", noEffectStatStageLogs.every((entry) => entry.type !== "stat-stage-changed"));
assertScenario("stat stage no-effect logs should not include duration refresh", noEffectStatStageLogs.every((entry) => entry.type !== "stat-stage-duration-refreshed"));
assertScenario("stat stage no-effect logs should include no-effect", noEffectStatStageLogs[1].type === "no-effect");

const durationRefreshStatStageLogs = createMoveStatStageBattleLogEntries(attackUpAtCapResult);
assertScenario("duration refresh stat stage logs should start with move-used", durationRefreshStatStageLogs[0].type === "move-used");
assertScenario("duration refresh stat stage logs should not be no-effect", durationRefreshStatStageLogs.every((entry) => entry.type !== "no-effect"));
assertScenario("duration refresh stat stage logs should not include stat-stage-changed", durationRefreshStatStageLogs.every((entry) => entry.type !== "stat-stage-changed"));
assertScenario("duration refresh stat stage logs should use duration refresh type", durationRefreshStatStageLogs[1].type === "stat-stage-duration-refreshed");
assertScenario("duration refresh stat stage logs should preserve stage", durationRefreshStatStageLogs[1].stage === attackUpAtCapResult.previousStage && durationRefreshStatStageLogs[1].stage === attackUpAtCapResult.nextStage);
assertScenario("duration refresh stat stage logs should preserve previous turns", durationRefreshStatStageLogs[1].previousRemainingTurns === attackUpAtCapResult.previousRemainingTurns);
assertScenario("duration refresh stat stage logs should preserve next turns", durationRefreshStatStageLogs[1].nextRemainingTurns === attackUpAtCapResult.nextRemainingTurns);
assertScenario("duration refresh stat stage logs should not include display message", !("message" in durationRefreshStatStageLogs[1]) && !("id" in durationRefreshStatStageLogs[1]));

const statStageStateBefore = asJson(statStageState);
const attackUpOneResultBeforeApply = asJson(attackUpOneResult);
const appliedSelfStatStageState = applyMoveStatStageResult({
  state: statStageState,
  result: attackUpOneResult,
});
assertScenario("stat stage result should update attack stage", appliedSelfStatStageState.playerCombatants[0].statStages.attack.stage === 1);
assertScenario("stat stage result should set attack remaining turns", appliedSelfStatStageState.playerCombatants[0].statStages.attack.remainingTurns === 3);
assertScenario("stat stage result should preserve HP", appliedSelfStatStageState.playerCombatants[0].currentHp === statStageActor.currentHp);
assertScenario("stat stage result should preserve SP", appliedSelfStatStageState.playerCombatants[0].currentSp === statStageActor.currentSp);
assertScenario("stat stage result should create target side array", appliedSelfStatStageState.playerCombatants !== statStageState.playerCombatants);
assertScenario("stat stage result should preserve enemy side array", appliedSelfStatStageState.enemyCombatants === statStageState.enemyCombatants);
assertScenario("stat stage result should create target combatant", appliedSelfStatStageState.playerCombatants[0] !== statStageState.playerCombatants[0]);
assertScenario("stat stage result should preserve other combatants", appliedSelfStatStageState.playerCombatants[1] === statStageState.playerCombatants[1]);
assertScenario("stat stage result should preserve logs reference", appliedSelfStatStageState.logs === statStageState.logs);
assertScenario("stat stage result should preserve selectedActions reference", appliedSelfStatStageState.selectedActions === statStageState.selectedActions);
assertScenario("stat stage result should not mutate state", asJson(statStageState) === statStageStateBefore);
assertScenario("stat stage result should not mutate result", asJson(attackUpOneResult) === attackUpOneResultBeforeApply);

const appliedEnemyStatStageState = applyMoveStatStageResult({
  state: statStageState,
  result: defenseDownOneResult,
});
assertScenario("stat stage result should update enemy target", appliedEnemyStatStageState.enemyCombatants[0].statStages.defense.stage === -1);
assertScenario("stat stage result should set enemy target remaining turns", appliedEnemyStatStageState.enemyCombatants[0].statStages.defense.remainingTurns === 6);
assertScenario("stat stage result should preserve player side for enemy target", appliedEnemyStatStageState.playerCombatants === statStageState.playerCombatants);

const statStageAtCapState = {
  ...statStageState,
  playerCombatants: [
    {
      ...statStageActor,
      statStages: {
        ...statStageActor.statStages,
        attack: timedStage(2, 3),
      },
    },
    statStageAllyTarget,
    statStageState.playerCombatants[2],
  ],
};
const cappedStatStageState = applyMoveStatStageResult({
  state: statStageAtCapState,
  result: {
    ...attackUpOneResult,
    targetId: statStageActor.instanceId,
    previousStage: 2,
    nextStage: 2,
    stagesApplied: 0,
    previousRemainingTurns: 3,
    nextRemainingTurns: 3,
  },
});
assertScenario("capped stat stage result should return same state reference", cappedStatStageState === statStageAtCapState);

const cappedRefreshStatStageState = applyMoveStatStageResult({
  state: {
    ...statStageAtCapState,
    playerCombatants: [
      {
        ...statStageAtCapState.playerCombatants[0],
        statStages: {
          ...statStageAtCapState.playerCombatants[0].statStages,
          attack: timedStage(2, 1),
        },
      },
      statStageAtCapState.playerCombatants[1],
      statStageAtCapState.playerCombatants[2],
    ],
  },
  result: attackUpAtCapResult,
});
assertScenario("capped stat stage result should refresh remaining turns", cappedRefreshStatStageState.playerCombatants[0].statStages.attack.remainingTurns === 3);

expectThrows("stat stage calculation should reject damage moves", () =>
  calculateMoveStatStage({
    actor: statStageActor,
    target: statStageEnemyTarget,
    move: singleEnemyDamageMove,
  }),
);
expectThrows("stat stage calculation should reject moves without statStage effect", () =>
  calculateMoveStatStage({
    actor: statStageActor,
    target: statStageAllyTarget,
    move: {
      ...buffMoveForCategory,
      effects: [],
    },
  }),
);
expectThrows("stat stage calculation should reject ally target for debuff", () =>
  calculateMoveStatStage({
    actor: statStageActor,
    target: statStageAllyTarget,
    move: defenseDownOneMove,
  }),
);
expectThrows("stat stage calculation should reject enemy target for buff", () =>
  calculateMoveStatStage({
    actor: statStageActor,
    target: statStageEnemyTarget,
    move: attackUpTwoMove,
  }),
);
expectThrows("stat stage calculation should reject self move with another target", () =>
  calculateMoveStatStage({
    actor: statStageActor,
    target: statStageAllyTarget,
    move: attackUpOneMove,
  }),
);
expectThrows("stat stage calculation should reject resting target", () =>
  calculateMoveStatStage({
    actor: statStageActor,
    target: {
      ...statStageAllyTarget,
      rest: {
        isResting: true,
        remainingTurns: 2,
      },
    },
    move: attackUpTwoMove,
  }),
);
expectThrows("stat stage result should reject stale previousStage", () =>
  applyMoveStatStageResult({
    state: statStageState,
    result: {
      ...attackUpOneResult,
      previousStage: 1,
    },
  }),
);
expectThrows("stat stage result should reject missing actor", () =>
  applyMoveStatStageResult({
    state: statStageState,
    result: {
      ...attackUpOneResult,
      actorId: "missing_stat_actor",
    },
  }),
);
expectThrows("stat stage result should reject missing target", () =>
  applyMoveStatStageResult({
    state: statStageState,
    result: {
      ...attackUpOneResult,
      targetId: "missing_stat_target",
    },
  }),
);
expectThrows("stat stage result should reject empty moveId", () =>
  applyMoveStatStageResult({
    state: statStageState,
    result: {
      ...attackUpOneResult,
      moveId: "",
    },
  }),
);
expectThrows("stat stage result should reject unlearned move", () =>
  applyMoveStatStageResult({
    state: {
      ...statStageState,
      playerCombatants: [
        {
          ...statStageActor,
          knownMoveIds: [],
        },
        statStageAllyTarget,
        statStageState.playerCombatants[2],
      ],
    },
    result: attackUpOneResult,
  }),
);
expectThrows("stat stage result should reject non-action-resolution phase", () =>
  applyMoveStatStageResult({
    state: {
      ...statStageState,
      phase: "command-selection",
    },
    result: attackUpOneResult,
  }),
);
assertScenario("stat stage error cases should not mutate state", asJson(statStageState) === statStageStateBefore);

const moveDamageApplyState = {
  ...normalAttackApplyState,
  playerCombatants: [
    {
      ...normalAttackAttacker,
      knownMoveIds: [singleEnemyDamageMove.id],
    },
    normalAttackApplyState.playerCombatants[1],
    normalAttackApplyState.playerCombatants[2],
  ],
  enemyCombatants: [
    normalAttackDefender,
    normalAttackApplyState.enemyCombatants[1],
    normalAttackApplyState.enemyCombatants[2],
  ],
};
const moveDamageApplyStateBefore = asJson(moveDamageApplyState);
const moveDamageResultBeforeApply = asJson(moveDamageHit);
const appliedMoveDamageState = applyMoveDamageResult({
  state: moveDamageApplyState,
  result: moveDamageHit,
});
assertScenario("move damage result should update defender HP", appliedMoveDamageState.enemyCombatants[0].currentHp === moveDamageHit.nextHp);
assertScenario("move damage result should keep rest unchanged when HP remains", appliedMoveDamageState.enemyCombatants[0].rest === normalAttackDefender.rest);
assertScenario("move damage result should create a new BattleState when HP changes", appliedMoveDamageState !== moveDamageApplyState);
assertScenario("move damage result should create only target side array", appliedMoveDamageState.enemyCombatants !== moveDamageApplyState.enemyCombatants);
assertScenario("move damage result should preserve unrelated side array", appliedMoveDamageState.playerCombatants === moveDamageApplyState.playerCombatants);
assertScenario("move damage result should create only target combatant", appliedMoveDamageState.enemyCombatants[0] !== moveDamageApplyState.enemyCombatants[0]);
assertScenario("move damage result should preserve other enemy combatants", appliedMoveDamageState.enemyCombatants[1] === moveDamageApplyState.enemyCombatants[1]);
assertScenario("move damage result should preserve attacker reference", appliedMoveDamageState.playerCombatants[0] === moveDamageApplyState.playerCombatants[0]);
assertScenario("move damage result should not change attacker SP", appliedMoveDamageState.playerCombatants[0].currentSp === moveDamageApplyState.playerCombatants[0].currentSp);
assertScenario("move damage result should preserve selectedActions reference", appliedMoveDamageState.selectedActions === moveDamageApplyState.selectedActions);
assertScenario("move damage result should preserve logs reference", appliedMoveDamageState.logs === moveDamageApplyState.logs);
assertScenario("move damage result should preserve result reference", appliedMoveDamageState.result === moveDamageApplyState.result);
assertScenario("move damage result should preserve phase", appliedMoveDamageState.phase === moveDamageApplyState.phase);
assertScenario("move damage result should not mutate BattleState", asJson(moveDamageApplyState) === moveDamageApplyStateBefore);
assertScenario("move damage result should not mutate result object", asJson(moveDamageHit) === moveDamageResultBeforeApply);

const enemyMoveDamageResult = calculateMoveDamage({
  attacker: {
    ...normalAttackDefender,
    knownMoveIds: [singleEnemyDamageMove.id],
  },
  defender: normalAttackAttacker,
  move: singleEnemyDamageMove,
  hitRoll: 0,
  damageRoll: 0.5,
});
const enemyMoveDamageState = {
  ...normalAttackApplyState,
  playerCombatants: [
    normalAttackAttacker,
    normalAttackApplyState.playerCombatants[1],
    normalAttackApplyState.playerCombatants[2],
  ],
  enemyCombatants: [
    {
      ...normalAttackDefender,
      knownMoveIds: [singleEnemyDamageMove.id],
    },
    normalAttackApplyState.enemyCombatants[1],
    normalAttackApplyState.enemyCombatants[2],
  ],
};
const appliedEnemyMoveDamageState = applyMoveDamageResult({
  state: enemyMoveDamageState,
  result: enemyMoveDamageResult,
});
assertScenario("enemy move damage result should update player HP", appliedEnemyMoveDamageState.playerCombatants[0].currentHp === enemyMoveDamageResult.nextHp);
assertScenario("enemy move damage result should create only player side array", appliedEnemyMoveDamageState.playerCombatants !== enemyMoveDamageState.playerCombatants);
assertScenario("enemy move damage result should preserve enemy side array", appliedEnemyMoveDamageState.enemyCombatants === enemyMoveDamageState.enemyCombatants);
assertScenario("enemy move damage result should not change enemy SP", appliedEnemyMoveDamageState.enemyCombatants[0].currentSp === enemyMoveDamageState.enemyCombatants[0].currentSp);

const moveDamageRestingState = {
  ...moveDamageApplyState,
  enemyCombatants: [
    {
      ...normalAttackDefender,
      currentHp: 10,
    },
    moveDamageApplyState.enemyCombatants[1],
    moveDamageApplyState.enemyCombatants[2],
  ],
};
const appliedMoveRestingState = applyMoveDamageResult({
  state: moveDamageRestingState,
  result: finishingMoveDamage,
});
assertScenario("move damage result should set HP to 0 when resting starts", appliedMoveRestingState.enemyCombatants[0].currentHp === 0);
assertScenario("move damage result should set resting true on HP 0", appliedMoveRestingState.enemyCombatants[0].rest.isResting === true);
assertScenario(
  "move damage result should set resting turns to configured duration",
  appliedMoveRestingState.enemyCombatants[0].rest.remainingTurns === BATTLE_REST_DURATION_TURNS,
);

const moveMissStateBefore = asJson(moveDamageApplyState);
const missedMoveApplyState = applyMoveDamageResult({
  state: moveDamageApplyState,
  result: accuracyBoundaryMiss,
});
assertScenario("missed move damage result should return the same state reference", missedMoveApplyState === moveDamageApplyState);
assertScenario("missed move damage result should not change state value", asJson(moveDamageApplyState) === moveMissStateBefore);
assertScenario("missed move damage result should not change SP", missedMoveApplyState.playerCombatants[0].currentSp === moveDamageApplyState.playerCombatants[0].currentSp);

expectThrows("move damage result should reject duplicate application", () =>
  applyMoveDamageResult({
    state: appliedMoveDamageState,
    result: moveDamageHit,
  }),
);
expectThrows("move damage result should reject stale previousHp", () =>
  applyMoveDamageResult({
    state: moveDamageApplyState,
    result: {
      ...moveDamageHit,
      previousHp: moveDamageHit.previousHp - 1,
    },
  }),
);
expectThrows("move damage result should reject missing attacker", () =>
  applyMoveDamageResult({
    state: moveDamageApplyState,
    result: {
      ...moveDamageHit,
      attackerId: "missing_move_attacker",
    },
  }),
);
expectThrows("move damage result should reject missing defender", () =>
  applyMoveDamageResult({
    state: moveDamageApplyState,
    result: {
      ...moveDamageHit,
      defenderId: "missing_move_defender",
    },
  }),
);
expectThrows("move damage result should reject same combatant id", () =>
  applyMoveDamageResult({
    state: moveDamageApplyState,
    result: {
      ...moveDamageHit,
      defenderId: moveDamageHit.attackerId,
      previousHp: moveDamageApplyState.playerCombatants[0].currentHp,
      nextHp: Math.max(0, moveDamageApplyState.playerCombatants[0].currentHp - moveDamageHit.damage),
    },
  }),
);
expectThrows("move damage result should reject same side combatants", () =>
  applyMoveDamageResult({
    state: moveDamageApplyState,
    result: {
      ...moveDamageHit,
      defenderId: moveDamageApplyState.playerCombatants[1].instanceId,
      previousHp: moveDamageApplyState.playerCombatants[1].currentHp,
      nextHp: Math.max(0, moveDamageApplyState.playerCombatants[1].currentHp - moveDamageHit.damage),
    },
  }),
);
expectThrows("move damage result should reject resting attacker", () =>
  applyMoveDamageResult({
    state: {
      ...moveDamageApplyState,
      playerCombatants: [
        {
          ...moveDamageApplyState.playerCombatants[0],
          rest: {
            isResting: true,
            remainingTurns: 2,
          },
        },
        ...moveDamageApplyState.playerCombatants.slice(1),
      ],
    },
    result: moveDamageHit,
  }),
);
expectThrows("move damage result should reject resting defender", () =>
  applyMoveDamageResult({
    state: {
      ...moveDamageApplyState,
      enemyCombatants: [
        {
          ...moveDamageApplyState.enemyCombatants[0],
          rest: {
            isResting: true,
            remainingTurns: 2,
          },
        },
        ...moveDamageApplyState.enemyCombatants.slice(1),
      ],
    },
    result: moveDamageHit,
  }),
);
expectThrows("move damage result should reject unlearned move id", () =>
  applyMoveDamageResult({
    state: {
      ...moveDamageApplyState,
      playerCombatants: [
        {
          ...moveDamageApplyState.playerCombatants[0],
          knownMoveIds: [],
        },
        ...moveDamageApplyState.playerCombatants.slice(1),
      ],
    },
    result: moveDamageHit,
  }),
);
expectThrows("move damage result should reject empty move id", () =>
  applyMoveDamageResult({
    state: moveDamageApplyState,
    result: {
      ...moveDamageHit,
      moveId: "   ",
    },
  }),
);
expectThrows("move damage result should reject invalid nextHp above maxHp", () =>
  applyMoveDamageResult({
    state: moveDamageApplyState,
    result: {
      ...moveDamageHit,
      damage: 0,
      nextHp: normalAttackDefender.maxHp + 1,
    },
  }),
);
expectThrows("move damage result should reject negative damage", () =>
  applyMoveDamageResult({
    state: moveDamageApplyState,
    result: {
      ...moveDamageHit,
      damage: -1,
    },
  }),
);
expectThrows("move damage result should reject miss with damage", () =>
  applyMoveDamageResult({
    state: moveDamageApplyState,
    result: {
      ...accuracyBoundaryMiss,
      damage: 1,
    },
  }),
);
expectThrows("move damage result should reject miss with changed HP", () =>
  applyMoveDamageResult({
    state: moveDamageApplyState,
    result: {
      ...accuracyBoundaryMiss,
      nextHp: accuracyBoundaryMiss.previousHp - 1,
    },
  }),
);
expectThrows("move damage result should reject resting mismatch when nextHp is 0", () =>
  applyMoveDamageResult({
    state: moveDamageRestingState,
    result: {
      ...finishingMoveDamage,
      becomesResting: false,
    },
  }),
);
expectThrows("move damage result should reject resting mismatch when nextHp remains", () =>
  applyMoveDamageResult({
    state: moveDamageApplyState,
    result: {
      ...moveDamageHit,
      becomesResting: true,
    },
  }),
);
expectThrows("move damage result should reject non-action-resolution phase", () =>
  applyMoveDamageResult({
    state: {
      ...moveDamageApplyState,
      phase: "command-selection",
    },
    result: moveDamageHit,
  }),
);
assertScenario("move damage result error cases should not mutate state", asJson(moveDamageApplyState) === moveDamageApplyStateBefore);

const guardApplyStateBefore = asJson(normalAttackApplyState);
const guardedState = applyGuardAction({
  state: normalAttackApplyState,
  actorId: normalAttackAttacker.instanceId,
});
assertScenario("guard action should activate guard for player actor", guardedState.playerCombatants[0].guard.isActive === true);
assertScenario("guard action should create a new BattleState", guardedState !== normalAttackApplyState);
assertScenario("guard action should create player side array", guardedState.playerCombatants !== normalAttackApplyState.playerCombatants);
assertScenario("guard action should preserve enemy side array", guardedState.enemyCombatants === normalAttackApplyState.enemyCombatants);
assertScenario("guard action should create only guarded actor", guardedState.playerCombatants[0] !== normalAttackApplyState.playerCombatants[0]);
assertScenario("guard action should preserve other player combatants", guardedState.playerCombatants[1] === normalAttackApplyState.playerCombatants[1]);
assertScenario("guard action should preserve currentHp", guardedState.playerCombatants[0].currentHp === normalAttackApplyState.playerCombatants[0].currentHp);
assertScenario("guard action should preserve currentSp", guardedState.playerCombatants[0].currentSp === normalAttackApplyState.playerCombatants[0].currentSp);
assertScenario("guard action should preserve rest state", guardedState.playerCombatants[0].rest === normalAttackApplyState.playerCombatants[0].rest);
assertScenario("guard action should preserve selectedActions reference", guardedState.selectedActions === normalAttackApplyState.selectedActions);
assertScenario("guard action should preserve logs reference", guardedState.logs === normalAttackApplyState.logs);
assertScenario("guard action should preserve result reference", guardedState.result === normalAttackApplyState.result);
assertScenario("guard action should not mutate BattleState", asJson(normalAttackApplyState) === guardApplyStateBefore);
expectThrows("guard action should reject missing actor", () =>
  applyGuardAction({
    state: normalAttackApplyState,
    actorId: "missing_guard_actor",
  }),
);
expectThrows("guard action should reject empty actor id", () =>
  applyGuardAction({
    state: normalAttackApplyState,
    actorId: "   ",
  }),
);
expectThrows("guard action should reject enemy actor for now", () =>
  applyGuardAction({
    state: normalAttackApplyState,
    actorId: normalAttackDefender.instanceId,
  }),
);
expectThrows("guard action should reject resting actor", () =>
  applyGuardAction({
    state: {
      ...normalAttackApplyState,
      playerCombatants: [
        {
          ...normalAttackApplyState.playerCombatants[0],
          rest: {
            isResting: true,
            remainingTurns: 2,
          },
        },
        ...normalAttackApplyState.playerCombatants.slice(1),
      ],
    },
    actorId: normalAttackAttacker.instanceId,
  }),
);
expectThrows("guard action should reject actor with no HP", () =>
  applyGuardAction({
    state: {
      ...normalAttackApplyState,
      playerCombatants: [
        {
          ...normalAttackApplyState.playerCombatants[0],
          currentHp: 0,
        },
        ...normalAttackApplyState.playerCombatants.slice(1),
      ],
    },
    actorId: normalAttackAttacker.instanceId,
  }),
);
expectThrows("guard action should reject already guarding actor", () =>
  applyGuardAction({
    state: guardedState,
    actorId: normalAttackAttacker.instanceId,
  }),
);
expectThrows("guard action should reject non-action-resolution phase", () =>
  applyGuardAction({
    state: {
      ...normalAttackApplyState,
      phase: "command-selection",
    },
    actorId: normalAttackAttacker.instanceId,
  }),
);
assertScenario("guard action error cases should not mutate state", asJson(normalAttackApplyState) === guardApplyStateBefore);

const paidMoveDefinition = moveDefinitions.find((move) => move.spCost > 0);
const freeMoveDefinition = moveDefinitions.find((move) => move.spCost === 0);
if (!paidMoveDefinition || !freeMoveDefinition) {
  errors.push("Move SP cost validation requires both paid and free moves.");
}

const moveSpActor = {
  ...normalAttackAttacker,
  currentSp: (paidMoveDefinition?.spCost ?? 1) + 5,
  maxSp: (paidMoveDefinition?.spCost ?? 1) + 10,
  knownMoveIds: [paidMoveDefinition?.id, freeMoveDefinition?.id].filter(Boolean),
};
const moveSpState = {
  ...normalAttackApplyState,
  playerCombatants: [
    moveSpActor,
    normalAttackApplyState.playerCombatants[1],
    normalAttackApplyState.playerCombatants[2],
  ],
};
const moveDefinitionsBeforeSpCost = asJson(moveDefinitions);
const moveSpStateBefore = asJson(moveSpState);
const spentMoveSpState = applyMoveSpCost({
  state: moveSpState,
  actorId: moveSpActor.instanceId,
  moveId: paidMoveDefinition.id,
  moveDefinitions,
});
assertScenario("move SP cost should decrease currentSp", spentMoveSpState.playerCombatants[0].currentSp === moveSpActor.currentSp - paidMoveDefinition.spCost);
assertScenario("move SP cost should preserve HP", spentMoveSpState.playerCombatants[0].currentHp === moveSpActor.currentHp);
assertScenario("move SP cost should create a new BattleState", spentMoveSpState !== moveSpState);
assertScenario("move SP cost should create player side array", spentMoveSpState.playerCombatants !== moveSpState.playerCombatants);
assertScenario("move SP cost should preserve enemy side array", spentMoveSpState.enemyCombatants === moveSpState.enemyCombatants);
assertScenario("move SP cost should create only actor", spentMoveSpState.playerCombatants[0] !== moveSpState.playerCombatants[0]);
assertScenario("move SP cost should preserve other player combatants", spentMoveSpState.playerCombatants[1] === moveSpState.playerCombatants[1]);
assertScenario("move SP cost should preserve selectedActions reference", spentMoveSpState.selectedActions === moveSpState.selectedActions);
assertScenario("move SP cost should preserve logs reference", spentMoveSpState.logs === moveSpState.logs);
assertScenario("move SP cost should preserve result reference", spentMoveSpState.result === moveSpState.result);
assertScenario("move SP cost should preserve phase", spentMoveSpState.phase === moveSpState.phase);
assertScenario("move SP cost should preserve turnNumber", spentMoveSpState.turnNumber === moveSpState.turnNumber);
assertScenario("move SP cost should not mutate BattleState", asJson(moveSpState) === moveSpStateBefore);
assertScenario("move SP cost should not mutate moveDefinitions", asJson(moveDefinitions) === moveDefinitionsBeforeSpCost);

const exactSpState = {
  ...moveSpState,
  playerCombatants: [
    {
      ...moveSpActor,
      currentSp: paidMoveDefinition.spCost,
      maxSp: paidMoveDefinition.spCost,
    },
    moveSpState.playerCombatants[1],
    moveSpState.playerCombatants[2],
  ],
};
const exactSpSpentState = applyMoveSpCost({
  state: exactSpState,
  actorId: moveSpActor.instanceId,
  moveId: paidMoveDefinition.id,
  moveDefinitions,
});
assertScenario("move SP cost should allow spending exact remaining SP", exactSpSpentState.playerCombatants[0].currentSp === 0);

const freeMoveStateBefore = asJson(moveSpState);
const freeMoveSpentState = applyMoveSpCost({
  state: moveSpState,
  actorId: moveSpActor.instanceId,
  moveId: freeMoveDefinition.id,
  moveDefinitions,
});
assertScenario("zero-cost move should return the same state reference", freeMoveSpentState === moveSpState);
assertScenario("zero-cost move should not change state", asJson(moveSpState) === freeMoveStateBefore);

expectThrows("move SP cost should reject missing actor", () =>
  applyMoveSpCost({
    state: moveSpState,
    actorId: "missing_move_actor",
    moveId: paidMoveDefinition.id,
    moveDefinitions,
  }),
);
expectThrows("move SP cost should reject empty actor id", () =>
  applyMoveSpCost({
    state: moveSpState,
    actorId: "   ",
    moveId: paidMoveDefinition.id,
    moveDefinitions,
  }),
);
expectThrows("move SP cost should reject empty move id", () =>
  applyMoveSpCost({
    state: moveSpState,
    actorId: moveSpActor.instanceId,
    moveId: "   ",
    moveDefinitions,
  }),
);
const enemyMoveSpActor = {
  ...normalAttackDefender,
  currentSp: paidMoveDefinition.spCost + 3,
  maxSp: paidMoveDefinition.spCost + 5,
  knownMoveIds: [paidMoveDefinition.id],
};
const enemyMoveSpState = {
  ...moveSpState,
  enemyCombatants: [
    enemyMoveSpActor,
    ...moveSpState.enemyCombatants.slice(1),
  ],
};
const enemyMoveSpStateBefore = asJson(enemyMoveSpState);
const enemySpentMoveSpState = applyMoveSpCost({
  state: enemyMoveSpState,
  actorId: enemyMoveSpActor.instanceId,
  moveId: paidMoveDefinition.id,
  moveDefinitions,
});
assertScenario("move SP cost should support enemy actors for enemy AI", enemySpentMoveSpState.enemyCombatants[0].currentSp === enemyMoveSpActor.currentSp - paidMoveDefinition.spCost);
assertScenario("enemy move SP cost should create enemy side array", enemySpentMoveSpState.enemyCombatants !== enemyMoveSpState.enemyCombatants);
assertScenario("enemy move SP cost should preserve player side array", enemySpentMoveSpState.playerCombatants === enemyMoveSpState.playerCombatants);
assertScenario("enemy move SP cost should create only enemy actor", enemySpentMoveSpState.enemyCombatants[0] !== enemyMoveSpState.enemyCombatants[0]);
assertScenario("enemy move SP cost should preserve other enemy combatants", enemySpentMoveSpState.enemyCombatants[1] === enemyMoveSpState.enemyCombatants[1]);
assertScenario("enemy move SP cost should not mutate BattleState", asJson(enemyMoveSpState) === enemyMoveSpStateBefore);
expectThrows("move SP cost should reject resting actor", () =>
  applyMoveSpCost({
    state: {
      ...moveSpState,
      playerCombatants: [
        {
          ...moveSpActor,
          rest: {
            isResting: true,
            remainingTurns: 2,
          },
        },
        ...moveSpState.playerCombatants.slice(1),
      ],
    },
    actorId: moveSpActor.instanceId,
    moveId: paidMoveDefinition.id,
    moveDefinitions,
  }),
);
expectThrows("move SP cost should reject actor with no HP", () =>
  applyMoveSpCost({
    state: {
      ...moveSpState,
      playerCombatants: [
        {
          ...moveSpActor,
          currentHp: 0,
        },
        ...moveSpState.playerCombatants.slice(1),
      ],
    },
    actorId: moveSpActor.instanceId,
    moveId: paidMoveDefinition.id,
    moveDefinitions,
  }),
);
expectThrows("move SP cost should reject missing move definition", () =>
  applyMoveSpCost({
    state: moveSpState,
    actorId: moveSpActor.instanceId,
    moveId: "missing_move_definition",
    moveDefinitions,
  }),
);
expectThrows("move SP cost should reject unlearned move", () =>
  applyMoveSpCost({
    state: {
      ...moveSpState,
      playerCombatants: [
        {
          ...moveSpActor,
          knownMoveIds: [freeMoveDefinition.id],
        },
        ...moveSpState.playerCombatants.slice(1),
      ],
    },
    actorId: moveSpActor.instanceId,
    moveId: paidMoveDefinition.id,
    moveDefinitions,
  }),
);
expectThrows("move SP cost should reject insufficient SP", () =>
  applyMoveSpCost({
    state: {
      ...moveSpState,
      playerCombatants: [
        {
          ...moveSpActor,
          currentSp: paidMoveDefinition.spCost - 1,
        },
        ...moveSpState.playerCombatants.slice(1),
      ],
    },
    actorId: moveSpActor.instanceId,
    moveId: paidMoveDefinition.id,
    moveDefinitions,
  }),
);
expectThrows("move SP cost should reject invalid spCost", () =>
  applyMoveSpCost({
    state: moveSpState,
    actorId: moveSpActor.instanceId,
    moveId: paidMoveDefinition.id,
    moveDefinitions: moveDefinitions.map((move) =>
      move.id === paidMoveDefinition.id
        ? {
            ...move,
            spCost: -1,
          }
        : move,
    ),
  }),
);
expectThrows("move SP cost should reject invalid currentSp", () =>
  applyMoveSpCost({
    state: {
      ...moveSpState,
      playerCombatants: [
        {
          ...moveSpActor,
          currentSp: -1,
        },
        ...moveSpState.playerCombatants.slice(1),
      ],
    },
    actorId: moveSpActor.instanceId,
    moveId: paidMoveDefinition.id,
    moveDefinitions,
  }),
);
expectThrows("move SP cost should reject currentSp above maxSp", () =>
  applyMoveSpCost({
    state: {
      ...moveSpState,
      playerCombatants: [
        {
          ...moveSpActor,
          currentSp: moveSpActor.maxSp + 1,
        },
        ...moveSpState.playerCombatants.slice(1),
      ],
    },
    actorId: moveSpActor.instanceId,
    moveId: paidMoveDefinition.id,
    moveDefinitions,
  }),
);
expectThrows("move SP cost should reject non-action-resolution phase", () =>
  applyMoveSpCost({
    state: {
      ...moveSpState,
      phase: "command-selection",
    },
    actorId: moveSpActor.instanceId,
    moveId: paidMoveDefinition.id,
    moveDefinitions,
  }),
);
assertScenario("move SP cost error cases should not mutate state", asJson(moveSpState) === moveSpStateBefore);
assertScenario("move SP cost error cases should not mutate moveDefinitions", asJson(moveDefinitions) === moveDefinitionsBeforeSpCost);

const normalAttackQueue = [
  {
    actorId: normalAttackAttacker.instanceId,
    action: {
      command: "attack",
      actorId: normalAttackAttacker.instanceId,
      targetId: normalAttackDefender.instanceId,
    },
  },
];
const normalAttackQueueStateBefore = asJson(normalAttackApplyState);
const normalAttackQueueBefore = asJson(normalAttackQueue);
const normalAttackQueueEntryBefore = asJson(normalAttackQueue[0]);
const resolvedNormalAttack = resolveNextBattleAction({
  state: normalAttackApplyState,
  queue: normalAttackQueue,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("resolving next action should update HP through normal attack application", resolvedNormalAttack.state.enemyCombatants[0].currentHp === normalAttackHit.nextHp);
assertScenario("resolving next action should remove exactly one queue entry", resolvedNormalAttack.remainingQueue.length === 0);
assertScenario("resolving next action should expose resolved action", resolvedNormalAttack.resolvedAction.action.command === "attack");
assertScenario("resolving next action should create a new BattleState when attack changes HP", resolvedNormalAttack.state !== normalAttackApplyState);
assertScenario("resolving normal attack should append attack-started first", resolvedNormalAttack.state.logs[0].type === "attack-started");
assertScenario("resolving normal attack should append damage second", resolvedNormalAttack.state.logs[1].type === "damage");
assertScenario("resolving normal attack damage log should match applied HP loss", resolvedNormalAttack.state.logs[1].value === normalAttackHit.previousHp - normalAttackHit.nextHp);
assertScenario("resolving non-rest normal attack should not append rest-started", !resolvedNormalAttack.state.logs.some((log) => log.type === "rest-started"));
assertScenario("resolving next action should return a new remaining queue array", resolvedNormalAttack.remainingQueue !== normalAttackQueue);
assertScenario("resolving next action should copy resolved action entry", resolvedNormalAttack.resolvedAction !== normalAttackQueue[0]);
assertScenario("resolving next action should copy resolved action object", resolvedNormalAttack.resolvedAction.action !== normalAttackQueue[0].action);
assertScenario("resolving next action should not mutate BattleState", asJson(normalAttackApplyState) === normalAttackQueueStateBefore);
assertScenario("resolving next action should not mutate input queue", asJson(normalAttackQueue) === normalAttackQueueBefore);
assertScenario("resolving next action should not mutate queue entry", asJson(normalAttackQueue[0]) === normalAttackQueueEntryBefore);

const normalAttackExistingLogState = {
  ...normalAttackApplyState,
  logs: [battleStartLog],
};
const resolvedNormalAttackWithExistingLog = resolveNextBattleAction({
  state: normalAttackExistingLogState,
  queue: normalAttackQueue,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("resolving normal attack should append after existing logs", resolvedNormalAttackWithExistingLog.state.logs.map((log) => log.type).join(",") === "battle-start,attack-started,damage");
assertScenario("resolving normal attack should not mutate existing logs", normalAttackExistingLogState.logs.length === 1 && normalAttackExistingLogState.logs[0].type === "battle-start");

const evasionResolveState = {
  ...normalAttackApplyState,
  enemyCombatants: [
    {
      ...normalAttackApplyState.enemyCombatants[0],
      evasionUp: {
        isActive: true,
        remainingTurns: 3,
      },
    },
    ...normalAttackApplyState.enemyCombatants.slice(1),
  ],
};
const evasionResolveStateBefore = asJson(evasionResolveState);
const resolvedEvadedNormalAttack = resolveNextBattleAction({
  state: evasionResolveState,
  queue: normalAttackQueue,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("resolving evaded normal attack should keep HP unchanged", resolvedEvadedNormalAttack.state.enemyCombatants[0].currentHp === evasionResolveState.enemyCombatants[0].currentHp);
assertScenario("resolving evaded normal attack should append attack-started and evaded", resolvedEvadedNormalAttack.state.logs.map((log) => log.type).join(",") === "attack-started,evaded");
assertScenario("resolving evaded normal attack should not append damage", !resolvedEvadedNormalAttack.state.logs.some((log) => log.type === "damage"));
assertScenario("resolving evaded normal attack should not append rest-started", !resolvedEvadedNormalAttack.state.logs.some((log) => log.type === "rest-started"));
assertScenario("resolving evaded normal attack should not mutate state", asJson(evasionResolveState) === evasionResolveStateBefore);

const restingResolveQueue = [
  {
    actorId: normalAttackRestingState.playerCombatants[0].instanceId,
    action: {
      command: "attack",
      actorId: normalAttackRestingState.playerCombatants[0].instanceId,
      targetId: normalAttackRestingState.enemyCombatants[0].instanceId,
    },
  },
];
const resolvedRestingNormalAttack = resolveNextBattleAction({
  state: normalAttackRestingState,
  queue: restingResolveQueue,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("resolving resting normal attack should set target resting", resolvedRestingNormalAttack.state.enemyCombatants[0].rest.isResting === true);
assertScenario("resolving resting normal attack should log attack damage rest in order", resolvedRestingNormalAttack.state.logs.map((log) => log.type).join(",") === "attack-started,damage,rest-started");
assertScenario("resolving resting normal attack damage should match HP loss", resolvedRestingNormalAttack.state.logs[1].value === finishingAttack.previousHp - finishingAttack.nextHp);

const guardQueue = [
  {
    actorId: normalAttackAttacker.instanceId,
    action: {
      command: "guard",
      actorId: normalAttackAttacker.instanceId,
    },
  },
];
const guardQueueBefore = asJson(guardQueue);
const resolvedGuardAction = resolveNextBattleAction({
  state: normalAttackApplyState,
  queue: guardQueue,
  hitRoll: 1,
  damageRoll: -1,
});
assertScenario("resolving next guard should activate guard", resolvedGuardAction.state.playerCombatants[0].guard.isActive === true);
assertScenario("resolving next guard should remove exactly one queue entry", resolvedGuardAction.remainingQueue.length === 0);
assertScenario("resolving next guard should expose guard action", resolvedGuardAction.resolvedAction.action.command === "guard");
assertScenario("resolving next guard should not change HP", resolvedGuardAction.state.playerCombatants[0].currentHp === normalAttackApplyState.playerCombatants[0].currentHp);
assertScenario("resolving next guard should not change SP", resolvedGuardAction.state.playerCombatants[0].currentSp === normalAttackApplyState.playerCombatants[0].currentSp);
assertScenario("resolving next guard should append guard-started only", resolvedGuardAction.state.logs.map((log) => log.type).join(",") === "guard-started");
assertScenario("resolving next guard should not append move-used", !resolvedGuardAction.state.logs.some((log) => log.type === "move-used"));
assertScenario("resolving next guard should not append unrelated logs", !resolvedGuardAction.state.logs.some((log) => log.type === "sp-recovered" || log.type === "damage" || log.type === "heal"));
assertScenario("resolving next guard log should keep actorId", resolvedGuardAction.state.logs[0].actorId === normalAttackAttacker.instanceId);
assertScenario("resolving next guard should preserve phase", resolvedGuardAction.state.phase === normalAttackApplyState.phase);
assertScenario("resolving next guard should return a new remaining queue array", resolvedGuardAction.remainingQueue !== guardQueue);
assertScenario("resolving next guard should copy resolved action entry", resolvedGuardAction.resolvedAction !== guardQueue[0]);
assertScenario("resolving next guard should copy resolved action object", resolvedGuardAction.resolvedAction.action !== guardQueue[0].action);
assertScenario("resolving next guard should not validate or use rolls", resolvedGuardAction.state.playerCombatants[0].guard.isActive === true);
assertScenario("resolving next guard should not mutate queue", asJson(guardQueue) === guardQueueBefore);

const guardExistingLogState = {
  ...normalAttackApplyState,
  logs: [battleStartLog],
};
const guardExistingLogStateBefore = asJson(guardExistingLogState);
const resolvedGuardActionWithExistingLog = resolveNextBattleAction({
  state: guardExistingLogState,
  queue: guardQueue,
});
assertScenario("resolving next guard should append after existing logs", resolvedGuardActionWithExistingLog.state.logs.map((log) => log.type).join(",") === "battle-start,guard-started");
assertScenario("resolving next guard should not mutate existing logs", asJson(guardExistingLogState) === guardExistingLogStateBefore);

const resolveDamageMoveDefinition = {
  ...singleEnemyDamageMove,
  id: "move_validation_resolve_damage",
  spCost: 4,
};
const resolveMoveActor = {
  ...moveDamageApplyState.playerCombatants[0],
  currentSp: 12,
  maxSp: 20,
  knownMoveIds: [resolveDamageMoveDefinition.id],
};
const resolveMoveState = {
  ...moveDamageApplyState,
  playerCombatants: [
    resolveMoveActor,
    moveDamageApplyState.playerCombatants[1],
    moveDamageApplyState.playerCombatants[2],
  ],
};
const resolveMoveQueue = [
  {
    actorId: resolveMoveActor.instanceId,
    action: {
      command: "move",
      actorId: resolveMoveActor.instanceId,
      moveId: resolveDamageMoveDefinition.id,
      targetIds: [moveDamageApplyState.enemyCombatants[0].instanceId],
    },
  },
];
const resolveMoveDefinitions = [...moveDefinitions, resolveDamageMoveDefinition];
const resolveMoveStateBefore = asJson(resolveMoveState);
const resolveMoveQueueBefore = asJson(resolveMoveQueue);
const resolveMoveDefinitionsBefore = asJson(resolveMoveDefinitions);
const resolvedDamageMove = resolveNextBattleAction({
  state: resolveMoveState,
  queue: resolveMoveQueue,
  moveDefinitions: resolveMoveDefinitions,
  hitRoll: 0.79,
  damageRoll: 0.5,
});
assertScenario(
  "resolving next damage move should spend SP",
  resolvedDamageMove.state.playerCombatants[0].currentSp === resolveMoveActor.currentSp - resolveDamageMoveDefinition.spCost,
);
assertScenario(
  "resolving next damage move should reduce target HP",
  resolvedDamageMove.state.enemyCombatants[0].currentHp === moveDamageHit.nextHp,
);
assertScenario(
  "resolving next damage move should preserve actor HP",
  resolvedDamageMove.state.playerCombatants[0].currentHp === resolveMoveActor.currentHp,
);
assertScenario(
  "resolving next damage move should preserve defender SP",
  resolvedDamageMove.state.enemyCombatants[0].currentSp === resolveMoveState.enemyCombatants[0].currentSp,
);
assertScenario("resolving next damage move should append move-used then damage", resolvedDamageMove.state.logs.map((log) => log.type).join(",") === "move-used,damage");
assertScenario("resolving next damage move log should use actual HP loss", resolvedDamageMove.state.logs[1].value === moveDamageHit.previousHp - moveDamageHit.nextHp);
assertScenario("resolving next damage move should remove exactly one queue entry", resolvedDamageMove.remainingQueue.length === 0);
assertScenario("resolving next damage move should expose move action", resolvedDamageMove.resolvedAction.action.command === "move");
assertScenario("resolving next damage move should return a new BattleState", resolvedDamageMove.state !== resolveMoveState);
assertScenario("resolving next damage move should return a new remaining queue array", resolvedDamageMove.remainingQueue !== resolveMoveQueue);
assertScenario("resolving next damage move should copy resolved action entry", resolvedDamageMove.resolvedAction !== resolveMoveQueue[0]);
assertScenario("resolving next damage move should copy resolved action object", resolvedDamageMove.resolvedAction.action !== resolveMoveQueue[0].action);
assertScenario("resolving next damage move should copy targetIds", resolvedDamageMove.resolvedAction.action.targetIds !== resolveMoveQueue[0].action.targetIds);
assertScenario("resolving next damage move should not mutate BattleState", asJson(resolveMoveState) === resolveMoveStateBefore);
assertScenario("resolving next damage move should not mutate queue", asJson(resolveMoveQueue) === resolveMoveQueueBefore);
assertScenario("resolving next damage move should not mutate MoveDefinitions", asJson(resolveMoveDefinitions) === resolveMoveDefinitionsBefore);

const resolvedDamageMoveWithExistingLogs = resolveNextBattleAction({
  state: {
    ...resolveMoveState,
    logs: [battleStartLog],
  },
  queue: resolveMoveQueue,
  moveDefinitions: resolveMoveDefinitions,
  hitRoll: 0.79,
  damageRoll: 0.5,
});
assertScenario("resolving next damage move should append logs after existing logs", resolvedDamageMoveWithExistingLogs.state.logs.map((log) => log.type).join(",") === "battle-start,move-used,damage");

const resolveTypeDamageMoveDefinition = {
  ...resolveDamageMoveDefinition,
  id: "move_validation_resolve_heat_damage",
  attribute: "heat",
};
const resolveTypeMoveActor = {
  ...resolveMoveActor,
  knownMoveIds: [resolveTypeDamageMoveDefinition.id],
};
const createResolveTypeMoveState = (attributes) => ({
  ...resolveMoveState,
  playerCombatants: [
    resolveTypeMoveActor,
    resolveMoveState.playerCombatants[1],
    resolveMoveState.playerCombatants[2],
  ],
  enemyCombatants: [
    {
      ...resolveMoveState.enemyCombatants[0],
      currentHp: 100,
      maxHp: 100,
      attributes,
    },
    resolveMoveState.enemyCombatants[1],
    resolveMoveState.enemyCombatants[2],
  ],
});
const resolveStrongTypeMove = resolveNextBattleAction({
  state: createResolveTypeMoveState(["grass"]),
  queue: [
    {
      actorId: resolveTypeMoveActor.instanceId,
      action: {
        command: "move",
        actorId: resolveTypeMoveActor.instanceId,
        moveId: resolveTypeDamageMoveDefinition.id,
        targetIds: [resolveMoveState.enemyCombatants[0].instanceId],
      },
    },
  ],
  moveDefinitions: [...moveDefinitions, resolveTypeDamageMoveDefinition],
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("resolving damage move should use defender attributes for advantage", resolveStrongTypeMove.state.enemyCombatants[0].currentHp === 28);
assertScenario("resolving strong damage move should log effectiveness before damage", resolveStrongTypeMove.state.logs.map((log) => log.type).join(",") === "move-used,super-effective,damage");
assertScenario("resolving strong damage move log should use actual HP loss", resolveStrongTypeMove.state.logs[2].value === 72);

const resolveWeakTypeMove = resolveNextBattleAction({
  state: createResolveTypeMoveState(["cold"]),
  queue: [
    {
      actorId: resolveTypeMoveActor.instanceId,
      action: {
        command: "move",
        actorId: resolveTypeMoveActor.instanceId,
        moveId: resolveTypeDamageMoveDefinition.id,
        targetIds: [resolveMoveState.enemyCombatants[0].instanceId],
      },
    },
  ],
  moveDefinitions: [...moveDefinitions, resolveTypeDamageMoveDefinition],
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("resolving damage move should use defender attributes for disadvantage", resolveWeakTypeMove.state.enemyCombatants[0].currentHp === 82);
assertScenario("resolving weak damage move should log effectiveness before damage", resolveWeakTypeMove.state.logs.map((log) => log.type).join(",") === "move-used,not-very-effective,damage");

const resolveNoneTargetTypeMove = resolveNextBattleAction({
  state: createResolveTypeMoveState([]),
  queue: [
    {
      actorId: resolveTypeMoveActor.instanceId,
      action: {
        command: "move",
        actorId: resolveTypeMoveActor.instanceId,
        moveId: resolveTypeDamageMoveDefinition.id,
        targetIds: [resolveMoveState.enemyCombatants[0].instanceId],
      },
    },
  ],
  moveDefinitions: [...moveDefinitions, resolveTypeDamageMoveDefinition],
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("resolving damage move should treat no defender attributes as neutral", resolveNoneTargetTypeMove.state.enemyCombatants[0].currentHp === 64);
assertScenario("resolving neutral damage move should not log effectiveness", resolveNoneTargetTypeMove.state.logs.map((log) => log.type).join(",") === "move-used,damage");

const resolveMissMoveDefinition = {
  ...resolveDamageMoveDefinition,
  id: "move_validation_resolve_miss_damage",
  accuracy: 50,
};
const resolveMissMoveActor = {
  ...resolveMoveActor,
  knownMoveIds: [resolveMissMoveDefinition.id],
};
const resolveMissMoveState = {
  ...resolveMoveState,
  playerCombatants: [
    resolveMissMoveActor,
    resolveMoveState.playerCombatants[1],
    resolveMoveState.playerCombatants[2],
  ],
};
const resolveMissMove = resolveNextBattleAction({
  state: resolveMissMoveState,
  queue: [
    {
      actorId: resolveMissMoveActor.instanceId,
      action: {
        command: "move",
        actorId: resolveMissMoveActor.instanceId,
        moveId: resolveMissMoveDefinition.id,
        targetIds: [resolveMoveState.enemyCombatants[0].instanceId],
      },
    },
  ],
  moveDefinitions: [...moveDefinitions, resolveMissMoveDefinition],
  hitRoll: 0.5,
  damageRoll: 0.5,
});
assertScenario("resolving missed damage move should keep target HP unchanged", resolveMissMove.state.enemyCombatants[0].currentHp === resolveMissMoveState.enemyCombatants[0].currentHp);
assertScenario("resolving missed damage move should still spend SP", resolveMissMove.state.playerCombatants[0].currentSp === resolveMissMoveActor.currentSp - resolveMissMoveDefinition.spCost);
assertScenario("resolving missed damage move should append move-used then miss", resolveMissMove.state.logs.map((log) => log.type).join(",") === "move-used,miss");
assertScenario("resolving missed damage move should not append damage", !resolveMissMove.state.logs.some((log) => log.type === "damage"));

const resolveRestingMoveState = {
  ...resolveMoveState,
  enemyCombatants: [
    {
      ...resolveMoveState.enemyCombatants[0],
      currentHp: 10,
    },
    ...resolveMoveState.enemyCombatants.slice(1),
  ],
};
const resolveRestingMove = resolveNextBattleAction({
  state: resolveRestingMoveState,
  queue: resolveMoveQueue,
  moveDefinitions: resolveMoveDefinitions,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("resolving resting damage move should set rest state", resolveRestingMove.state.enemyCombatants[0].rest.isResting === true);
assertScenario("resolving resting damage move should log move damage rest in order", resolveRestingMove.state.logs.map((log) => log.type).join(",") === "move-used,damage,rest-started");
assertScenario("resolving resting damage move should use actual HP loss", resolveRestingMove.state.logs[1].value === resolveRestingMoveState.enemyCombatants[0].currentHp - resolveRestingMove.state.enemyCombatants[0].currentHp);

expectThrows("resolving damage move should reject multiple defender attributes until specified", () =>
  resolveNextBattleAction({
    state: createResolveTypeMoveState(["grass", "cold"]),
    queue: [
      {
        actorId: resolveTypeMoveActor.instanceId,
        action: {
          command: "move",
          actorId: resolveTypeMoveActor.instanceId,
          moveId: resolveTypeDamageMoveDefinition.id,
          targetIds: [resolveMoveState.enemyCombatants[0].instanceId],
        },
      },
    ],
    moveDefinitions: [...moveDefinitions, resolveTypeDamageMoveDefinition],
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);

const resolveHealMoveDefinition = {
  ...singleAllyHealMove,
  id: "move_validation_resolve_heal",
  spCost: 3,
};
const resolveHealActor = {
  ...healApplyActor,
  currentSp: 10,
  maxSp: 20,
  knownMoveIds: [resolveHealMoveDefinition.id],
};
const resolveHealTarget = {
  ...healTarget,
  currentHp: 30,
  maxHp: 40,
};
const resolveHealState = {
  ...healApplyState,
  playerCombatants: [
    resolveHealActor,
    resolveHealTarget,
    healApplyState.playerCombatants[2],
  ],
};
const resolveHealQueue = [
  {
    actorId: resolveHealActor.instanceId,
    action: {
      command: "move",
      actorId: resolveHealActor.instanceId,
      moveId: resolveHealMoveDefinition.id,
      targetIds: [resolveHealTarget.instanceId],
    },
  },
];
const resolveHealDefinitions = [...moveDefinitions, resolveHealMoveDefinition];
const resolveHealStateBefore = asJson(resolveHealState);
const resolveHealQueueBefore = asJson(resolveHealQueue);
const resolveHealDefinitionsBefore = asJson(resolveHealDefinitions);
const resolvedHealMove = resolveNextBattleAction({
  state: resolveHealState,
  queue: resolveHealQueue,
  moveDefinitions: resolveHealDefinitions,
  hitRoll: 1,
  damageRoll: -1,
});
assertScenario(
  "resolving next heal move should spend SP",
  resolvedHealMove.state.playerCombatants[0].currentSp === resolveHealActor.currentSp - resolveHealMoveDefinition.spCost,
);
assertScenario(
  "resolving next heal move should recover target HP",
  resolvedHealMove.state.playerCombatants[1].currentHp === resolveHealTarget.maxHp,
);
assertScenario(
  "resolving next heal move should not exceed max HP",
  resolvedHealMove.state.playerCombatants[1].currentHp <= resolveHealTarget.maxHp,
);
assertScenario("resolving next heal move should append move-used then heal", resolvedHealMove.state.logs.map((log) => log.type).join(",") === "move-used,heal");
assertScenario("resolving next heal move log should use actual recovered HP", resolvedHealMove.state.logs[1].value === resolvedHealMove.state.playerCombatants[1].currentHp - resolveHealTarget.currentHp);
assertScenario("resolving next heal move should remove exactly one queue entry", resolvedHealMove.remainingQueue.length === 0);
assertScenario("resolving next heal move should expose move action", resolvedHealMove.resolvedAction.action.command === "move");
assertScenario("resolving next heal move should return a new remaining queue array", resolvedHealMove.remainingQueue !== resolveHealQueue);
assertScenario("resolving next heal move should copy resolved action entry", resolvedHealMove.resolvedAction !== resolveHealQueue[0]);
assertScenario("resolving next heal move should copy resolved action object", resolvedHealMove.resolvedAction.action !== resolveHealQueue[0].action);
assertScenario("resolving next heal move should copy targetIds", resolvedHealMove.resolvedAction.action.targetIds !== resolveHealQueue[0].action.targetIds);
assertScenario("resolving next heal move should ignore invalid rolls", resolvedHealMove.state.playerCombatants[1].currentHp === resolveHealTarget.maxHp);
assertScenario("resolving next heal move should not mutate BattleState", asJson(resolveHealState) === resolveHealStateBefore);
assertScenario("resolving next heal move should not mutate queue", asJson(resolveHealQueue) === resolveHealQueueBefore);
assertScenario("resolving next heal move should not mutate MoveDefinitions", asJson(resolveHealDefinitions) === resolveHealDefinitionsBefore);

const resolvedHealMoveWithExistingLogs = resolveNextBattleAction({
  state: {
    ...resolveHealState,
    logs: [battleStartLog],
  },
  queue: resolveHealQueue,
  moveDefinitions: resolveHealDefinitions,
});
assertScenario("resolving next heal move should append logs after existing logs", resolvedHealMoveWithExistingLogs.state.logs.map((log) => log.type).join(",") === "battle-start,move-used,heal");

const resolveSelfHealMoveDefinition = {
  ...selfHealMove,
  id: "move_validation_resolve_self_heal",
  spCost: 5,
};
const resolveSelfHealActor = {
  ...selfHealActor,
  currentSp: 5,
  maxSp: 20,
  knownMoveIds: [resolveSelfHealMoveDefinition.id],
};
const resolveSelfHealState = {
  ...healApplyState,
  playerCombatants: [
    resolveSelfHealActor,
    healApplyState.playerCombatants[1],
    healApplyState.playerCombatants[2],
  ],
};
const resolvedSelfHealMove = resolveNextBattleAction({
  state: resolveSelfHealState,
  queue: [
    {
      actorId: resolveSelfHealActor.instanceId,
      action: {
        command: "move",
        actorId: resolveSelfHealActor.instanceId,
        moveId: resolveSelfHealMoveDefinition.id,
        targetIds: [resolveSelfHealActor.instanceId],
      },
    },
  ],
  moveDefinitions: [...moveDefinitions, resolveSelfHealMoveDefinition],
});
assertScenario("resolving next self heal should use actor as target", resolvedSelfHealMove.state.playerCombatants[0].currentHp === selfHeal.nextHp);
assertScenario("resolving next self heal should spend exact SP to 0", resolvedSelfHealMove.state.playerCombatants[0].currentSp === 0);

const resolveFullHpHealActor = {
  ...resolveHealActor,
  currentSp: 10,
  knownMoveIds: [resolveHealMoveDefinition.id],
};
const resolveFullHpHealTarget = {
  ...resolveHealTarget,
  currentHp: resolveHealTarget.maxHp,
};
const resolveFullHpHealState = {
  ...resolveHealState,
  playerCombatants: [
    resolveFullHpHealActor,
    resolveFullHpHealTarget,
    resolveHealState.playerCombatants[2],
  ],
};
const resolvedFullHpHealMove = resolveNextBattleAction({
  state: resolveFullHpHealState,
  queue: [
    {
      actorId: resolveFullHpHealActor.instanceId,
      action: {
        command: "move",
        actorId: resolveFullHpHealActor.instanceId,
        moveId: resolveHealMoveDefinition.id,
        targetIds: [resolveFullHpHealTarget.instanceId],
      },
    },
  ],
  moveDefinitions: resolveHealDefinitions,
});
assertScenario("full HP resolved heal should spend SP", resolvedFullHpHealMove.state.playerCombatants[0].currentSp === resolveFullHpHealActor.currentSp - resolveHealMoveDefinition.spCost);
assertScenario("full HP resolved heal should keep HP unchanged", resolvedFullHpHealMove.state.playerCombatants[1].currentHp === resolveFullHpHealTarget.currentHp);
assertScenario("full HP resolved heal should still remove queue entry", resolvedFullHpHealMove.remainingQueue.length === 0);
assertScenario("full HP resolved heal should append move-used then no-effect", resolvedFullHpHealMove.state.logs.map((log) => log.type).join(",") === "move-used,no-effect");
assertScenario("full HP resolved heal should not append heal 0", !resolvedFullHpHealMove.state.logs.some((log) => log.type === "heal"));

const freeHealMoveDefinition = {
  ...resolveHealMoveDefinition,
  id: "move_validation_resolve_free_heal",
  spCost: 0,
};
const resolveFreeHealActor = {
  ...resolveHealActor,
  currentSp: 0,
  knownMoveIds: [freeHealMoveDefinition.id],
};
const resolveFreeHealState = {
  ...resolveHealState,
  playerCombatants: [
    resolveFreeHealActor,
    resolveHealTarget,
    resolveHealState.playerCombatants[2],
  ],
};
const resolvedFreeHealMove = resolveNextBattleAction({
  state: resolveFreeHealState,
  queue: [
    {
      actorId: resolveFreeHealActor.instanceId,
      action: {
        command: "move",
        actorId: resolveFreeHealActor.instanceId,
        moveId: freeHealMoveDefinition.id,
        targetIds: [resolveHealTarget.instanceId],
      },
    },
  ],
  moveDefinitions: [...moveDefinitions, freeHealMoveDefinition],
});
assertScenario("free resolved heal should keep SP unchanged", resolvedFreeHealMove.state.playerCombatants[0].currentSp === 0);
assertScenario("free resolved heal should recover HP", resolvedFreeHealMove.state.playerCombatants[1].currentHp === resolveHealTarget.maxHp);

const resolveBuffMoveDefinition = {
  ...attackUpTwoMove,
  id: "move_validation_resolve_buff",
  spCost: 4,
};
const resolveDebuffMoveDefinition = {
  ...defenseDownOneMove,
  id: "move_validation_resolve_debuff",
  spCost: 5,
};
const resolveStatActor = {
  ...statStageActor,
  currentSp: 12,
  maxSp: 20,
  knownMoveIds: [resolveBuffMoveDefinition.id, resolveDebuffMoveDefinition.id],
};
const resolveStatAllyTarget = {
  ...statStageAllyTarget,
  statStages: {
    attack: timedStage(0),
    defense: timedStage(0),
  },
};
const resolveStatEnemyTarget = {
  ...statStageEnemyTarget,
  statStages: {
    attack: timedStage(0),
    defense: timedStage(0),
  },
};
const resolveStatStageState = {
  ...statStageState,
  playerCombatants: [
    resolveStatActor,
    resolveStatAllyTarget,
    statStageState.playerCombatants[2],
  ],
  enemyCombatants: [
    resolveStatEnemyTarget,
    statStageState.enemyCombatants[1],
    statStageState.enemyCombatants[2],
  ],
};
const resolveStatDefinitions = [...moveDefinitions, resolveBuffMoveDefinition, resolveDebuffMoveDefinition];
const resolveStatStageStateBefore = asJson(resolveStatStageState);
const resolveStatDefinitionsBefore = asJson(resolveStatDefinitions);
const resolveBuffQueue = [
  {
    actorId: resolveStatActor.instanceId,
    action: {
      command: "move",
      actorId: resolveStatActor.instanceId,
      moveId: resolveBuffMoveDefinition.id,
      targetIds: [resolveStatAllyTarget.instanceId],
    },
  },
];
const resolveBuffQueueBefore = asJson(resolveBuffQueue);
const resolvedBuffMove = resolveNextBattleAction({
  state: resolveStatStageState,
  queue: resolveBuffQueue,
  moveDefinitions: resolveStatDefinitions,
  hitRoll: 1,
  damageRoll: -1,
});
assertScenario("resolving next buff move should spend SP", resolvedBuffMove.state.playerCombatants[0].currentSp === resolveStatActor.currentSp - resolveBuffMoveDefinition.spCost);
assertScenario("resolving next buff move should increase ally attack stage", resolvedBuffMove.state.playerCombatants[1].statStages.attack.stage === 2);
assertScenario("resolving next buff move should set ally attack turns", resolvedBuffMove.state.playerCombatants[1].statStages.attack.remainingTurns === 4);
assertScenario("resolving next buff move should not change HP", resolvedBuffMove.state.playerCombatants[1].currentHp === resolveStatAllyTarget.currentHp);
assertScenario("resolving next buff move should remove exactly one queue entry", resolvedBuffMove.remainingQueue.length === 0);
assertScenario("resolving next buff move should copy targetIds", resolvedBuffMove.resolvedAction.action.targetIds !== resolveBuffQueue[0].action.targetIds);
assertScenario("resolving next buff move should append move-used log", resolvedBuffMove.state.logs.at(-2)?.type === "move-used");
assertScenario("resolving next buff move should append stat-stage-changed log", resolvedBuffMove.state.logs.at(-1)?.type === "stat-stage-changed");
assertScenario("resolving next buff move should log attack stat", resolvedBuffMove.state.logs.at(-1)?.stat === "attack");
assertScenario("resolving next buff move should log actual previous stage", resolvedBuffMove.state.logs.at(-1)?.previousStage === resolveStatAllyTarget.statStages.attack.stage);
assertScenario("resolving next buff move should log actual next stage", resolvedBuffMove.state.logs.at(-1)?.nextStage === resolvedBuffMove.state.playerCombatants[1].statStages.attack.stage);
assertScenario("resolving next buff move should not mutate BattleState", asJson(resolveStatStageState) === resolveStatStageStateBefore);
assertScenario("resolving next buff move should not mutate queue", asJson(resolveBuffQueue) === resolveBuffQueueBefore);
assertScenario("resolving next buff move should not mutate MoveDefinitions", asJson(resolveStatDefinitions) === resolveStatDefinitionsBefore);

const resolveBuffNoEffectState = {
  ...resolveStatStageState,
  playerCombatants: [
    resolveStatActor,
    {
      ...resolveStatAllyTarget,
      statStages: {
        ...resolveStatAllyTarget.statStages,
        attack: timedStage(2, 4),
      },
    },
    resolveStatStageState.playerCombatants[2],
  ],
};
const resolvedBuffNoEffectMove = resolveNextBattleAction({
  state: resolveBuffNoEffectState,
  queue: resolveBuffQueue,
  moveDefinitions: resolveStatDefinitions,
});
assertScenario("resolving capped buff should still spend SP", resolvedBuffNoEffectMove.state.playerCombatants[0].currentSp === resolveStatActor.currentSp - resolveBuffMoveDefinition.spCost);
assertScenario("resolving capped buff should keep attack stage at cap", resolvedBuffNoEffectMove.state.playerCombatants[1].statStages.attack.stage === 2);
assertScenario("resolving capped buff should append move-used log", resolvedBuffNoEffectMove.state.logs.at(-2)?.type === "move-used");
assertScenario("resolving capped buff should append no-effect log", resolvedBuffNoEffectMove.state.logs.at(-1)?.type === "no-effect");
assertScenario("resolving capped buff should not append stat-stage-changed", resolvedBuffNoEffectMove.state.logs.slice(-2).every((entry) => entry.type !== "stat-stage-changed"));
assertScenario("resolving capped buff should not append duration refresh when turns are unchanged", resolvedBuffNoEffectMove.state.logs.slice(-2).every((entry) => entry.type !== "stat-stage-duration-refreshed"));

const resolveBuffDurationRefreshState = {
  ...resolveStatStageState,
  playerCombatants: [
    resolveStatActor,
    {
      ...resolveStatAllyTarget,
      statStages: {
        ...resolveStatAllyTarget.statStages,
        attack: timedStage(2, 1),
      },
    },
    resolveStatStageState.playerCombatants[2],
  ],
};
const resolvedBuffDurationRefreshMove = resolveNextBattleAction({
  state: resolveBuffDurationRefreshState,
  queue: resolveBuffQueue,
  moveDefinitions: resolveStatDefinitions,
});
assertScenario("resolving capped buff duration refresh should update turns", resolvedBuffDurationRefreshMove.state.playerCombatants[1].statStages.attack.remainingTurns === 4);
assertScenario("resolving capped buff duration refresh should append move-used log", resolvedBuffDurationRefreshMove.state.logs.at(-2)?.type === "move-used");
assertScenario("resolving capped buff duration refresh should append duration refresh log", resolvedBuffDurationRefreshMove.state.logs.at(-1)?.type === "stat-stage-duration-refreshed");
assertScenario("resolving capped buff duration refresh should not append stat-stage-changed", resolvedBuffDurationRefreshMove.state.logs.slice(-2).every((entry) => entry.type !== "stat-stage-changed"));
assertScenario("resolving capped buff duration refresh log should match BattleState turns", resolvedBuffDurationRefreshMove.state.logs.at(-1)?.previousRemainingTurns === 1 && resolvedBuffDurationRefreshMove.state.logs.at(-1)?.nextRemainingTurns === resolvedBuffDurationRefreshMove.state.playerCombatants[1].statStages.attack.remainingTurns);
assertScenario("resolving capped buff duration refresh log should preserve stage", resolvedBuffDurationRefreshMove.state.logs.at(-1)?.stage === 2);

const resolveDebuffQueue = [
  {
    actorId: resolveStatActor.instanceId,
    action: {
      command: "move",
      actorId: resolveStatActor.instanceId,
      moveId: resolveDebuffMoveDefinition.id,
      targetIds: [resolveStatEnemyTarget.instanceId],
    },
  },
];
const resolveDebuffQueueBefore = asJson(resolveDebuffQueue);
const resolvedDebuffMove = resolveNextBattleAction({
  state: resolveStatStageState,
  queue: resolveDebuffQueue,
  moveDefinitions: resolveStatDefinitions,
});
assertScenario("resolving next debuff move should spend SP", resolvedDebuffMove.state.playerCombatants[0].currentSp === resolveStatActor.currentSp - resolveDebuffMoveDefinition.spCost);
assertScenario("resolving next debuff move should decrease enemy defense stage", resolvedDebuffMove.state.enemyCombatants[0].statStages.defense.stage === -1);
assertScenario("resolving next debuff move should set enemy defense turns", resolvedDebuffMove.state.enemyCombatants[0].statStages.defense.remainingTurns === 6);
assertScenario("resolving next debuff move should preserve player target side references except actor", resolvedDebuffMove.state.enemyCombatants !== resolveStatStageState.enemyCombatants);
assertScenario("resolving next debuff move should append move-used log", resolvedDebuffMove.state.logs.at(-2)?.type === "move-used");
assertScenario("resolving next debuff move should append stat-stage-changed log", resolvedDebuffMove.state.logs.at(-1)?.type === "stat-stage-changed");
assertScenario("resolving next debuff move should log defense stat", resolvedDebuffMove.state.logs.at(-1)?.stat === "defense");
assertScenario("resolving next debuff move should log actual previous stage", resolvedDebuffMove.state.logs.at(-1)?.previousStage === resolveStatEnemyTarget.statStages.defense.stage);
assertScenario("resolving next debuff move should log actual next stage", resolvedDebuffMove.state.logs.at(-1)?.nextStage === resolvedDebuffMove.state.enemyCombatants[0].statStages.defense.stage);
assertScenario("resolving next debuff move should not mutate queue", asJson(resolveDebuffQueue) === resolveDebuffQueueBefore);

const resolveDebuffNoEffectState = {
  ...resolveStatStageState,
  enemyCombatants: [
    {
      ...resolveStatEnemyTarget,
      statStages: {
        ...resolveStatEnemyTarget.statStages,
        defense: timedStage(-2, 6),
      },
    },
    resolveStatStageState.enemyCombatants[1],
    resolveStatStageState.enemyCombatants[2],
  ],
};
const resolvedDebuffNoEffectMove = resolveNextBattleAction({
  state: resolveDebuffNoEffectState,
  queue: resolveDebuffQueue,
  moveDefinitions: resolveStatDefinitions,
});
assertScenario("resolving capped debuff should still spend SP", resolvedDebuffNoEffectMove.state.playerCombatants[0].currentSp === resolveStatActor.currentSp - resolveDebuffMoveDefinition.spCost);
assertScenario("resolving capped debuff should keep defense stage at cap", resolvedDebuffNoEffectMove.state.enemyCombatants[0].statStages.defense.stage === -2);
assertScenario("resolving capped debuff should append move-used log", resolvedDebuffNoEffectMove.state.logs.at(-2)?.type === "move-used");
assertScenario("resolving capped debuff should append no-effect log", resolvedDebuffNoEffectMove.state.logs.at(-1)?.type === "no-effect");
assertScenario("resolving capped debuff should not append stat-stage-changed", resolvedDebuffNoEffectMove.state.logs.slice(-2).every((entry) => entry.type !== "stat-stage-changed"));
assertScenario("resolving capped debuff should not append duration refresh when turns are unchanged", resolvedDebuffNoEffectMove.state.logs.slice(-2).every((entry) => entry.type !== "stat-stage-duration-refreshed"));

const resolveDebuffDurationRefreshState = {
  ...resolveStatStageState,
  enemyCombatants: [
    {
      ...resolveStatEnemyTarget,
      statStages: {
        ...resolveStatEnemyTarget.statStages,
        defense: timedStage(-2, 1),
      },
    },
    resolveStatStageState.enemyCombatants[1],
    resolveStatStageState.enemyCombatants[2],
  ],
};
const resolvedDebuffDurationRefreshMove = resolveNextBattleAction({
  state: resolveDebuffDurationRefreshState,
  queue: resolveDebuffQueue,
  moveDefinitions: resolveStatDefinitions,
});
assertScenario("resolving capped debuff duration refresh should update turns", resolvedDebuffDurationRefreshMove.state.enemyCombatants[0].statStages.defense.remainingTurns === 6);
assertScenario("resolving capped debuff duration refresh should append move-used log", resolvedDebuffDurationRefreshMove.state.logs.at(-2)?.type === "move-used");
assertScenario("resolving capped debuff duration refresh should append duration refresh log", resolvedDebuffDurationRefreshMove.state.logs.at(-1)?.type === "stat-stage-duration-refreshed");
assertScenario("resolving capped debuff duration refresh should not append stat-stage-changed", resolvedDebuffDurationRefreshMove.state.logs.slice(-2).every((entry) => entry.type !== "stat-stage-changed"));
assertScenario("resolving capped debuff duration refresh log should match BattleState turns", resolvedDebuffDurationRefreshMove.state.logs.at(-1)?.previousRemainingTurns === 1 && resolvedDebuffDurationRefreshMove.state.logs.at(-1)?.nextRemainingTurns === resolvedDebuffDurationRefreshMove.state.enemyCombatants[0].statStages.defense.remainingTurns);
assertScenario("resolving capped debuff duration refresh log should preserve stage", resolvedDebuffDurationRefreshMove.state.logs.at(-1)?.stage === -2);

const resolveSpRecoveryMoveDefinition = {
  ...spRecoverySupportMove,
  id: "move_validation_resolve_sp_recovery",
  spCost: 3,
};
const resolveEvasionMoveDefinition = {
  ...evasionSupportMove,
  id: "move_validation_resolve_evasion",
  spCost: 4,
};
const resolveSelfSpRecoveryMoveDefinition = {
  ...spRecoverySupportMove,
  id: "move_validation_resolve_self_sp_recovery",
  target: "self",
  spCost: 3,
};
const resolveSupportActor = {
  ...supportApplyActor,
  currentSp: 12,
  maxSp: 20,
  knownMoveIds: [
    resolveSpRecoveryMoveDefinition.id,
    resolveEvasionMoveDefinition.id,
    resolveSelfSpRecoveryMoveDefinition.id,
  ],
};
const resolveSupportTarget = {
  ...supportApplyTarget,
  currentSp: 2,
  maxSp: 10,
};
const resolveSupportState = {
  ...supportApplyState,
  playerCombatants: [
    resolveSupportActor,
    resolveSupportTarget,
    supportApplyState.playerCombatants[2],
  ],
};
const resolveSupportDefinitions = [
  ...moveDefinitions,
  resolveSpRecoveryMoveDefinition,
  resolveEvasionMoveDefinition,
  resolveSelfSpRecoveryMoveDefinition,
];
const resolveSupportQueue = [
  {
    actorId: resolveSupportActor.instanceId,
    action: {
      command: "move",
      actorId: resolveSupportActor.instanceId,
      moveId: resolveSpRecoveryMoveDefinition.id,
      targetIds: [resolveSupportTarget.instanceId],
    },
  },
];
const resolveSupportStateBefore = asJson(resolveSupportState);
const resolveSupportQueueBefore = asJson(resolveSupportQueue);
const resolveSupportDefinitionsBefore = asJson(resolveSupportDefinitions);
const resolvedSupportMove = resolveNextBattleAction({
  state: resolveSupportState,
  queue: resolveSupportQueue,
  moveDefinitions: resolveSupportDefinitions,
  hitRoll: 1,
  damageRoll: -1,
});
assertScenario("resolving next support move should spend SP", resolvedSupportMove.state.playerCombatants[0].currentSp === resolveSupportActor.currentSp - resolveSpRecoveryMoveDefinition.spCost);
assertScenario("resolving next support move should recover target SP", resolvedSupportMove.state.playerCombatants[1].currentSp === 7);
assertScenario("resolving next support move should not exceed max SP", resolvedSupportMove.state.playerCombatants[1].currentSp <= resolveSupportTarget.maxSp);
assertScenario("resolving next support move should preserve target HP", resolvedSupportMove.state.playerCombatants[1].currentHp === resolveSupportTarget.currentHp);
assertScenario("resolving next support move should remove exactly one queue entry", resolvedSupportMove.remainingQueue.length === 0);
assertScenario("resolving next support move should expose move action", resolvedSupportMove.resolvedAction.action.command === "move");
assertScenario("resolving next support move should return a new remaining queue array", resolvedSupportMove.remainingQueue !== resolveSupportQueue);
assertScenario("resolving next support move should copy resolved action entry", resolvedSupportMove.resolvedAction !== resolveSupportQueue[0]);
assertScenario("resolving next support move should copy resolved action object", resolvedSupportMove.resolvedAction.action !== resolveSupportQueue[0].action);
assertScenario("resolving next support move should copy targetIds", resolvedSupportMove.resolvedAction.action.targetIds !== resolveSupportQueue[0].action.targetIds);
assertScenario("resolving next support move should ignore invalid rolls", resolvedSupportMove.state.playerCombatants[1].currentSp === 7);
assertScenario("resolving next support move should append move-used then sp-recovered", resolvedSupportMove.state.logs.map((log) => log.type).join(",") === "move-used,sp-recovered");
assertScenario("resolving next support move SP log should match actual target SP increase", resolvedSupportMove.state.logs[1].value === resolvedSupportMove.state.playerCombatants[1].currentSp - resolveSupportTarget.currentSp);
assertScenario("resolving next support move should not append no-effect", !resolvedSupportMove.state.logs.some((log) => log.type === "no-effect"));
assertScenario("resolving next support move should not mutate BattleState", asJson(resolveSupportState) === resolveSupportStateBefore);
assertScenario("resolving next support move should not mutate queue", asJson(resolveSupportQueue) === resolveSupportQueueBefore);
assertScenario("resolving next support move should not mutate MoveDefinitions", asJson(resolveSupportDefinitions) === resolveSupportDefinitionsBefore);

const resolvedEvasionSupportMove = resolveNextBattleAction({
  state: resolveSupportState,
  queue: [
    {
      actorId: resolveSupportActor.instanceId,
      action: {
        command: "move",
        actorId: resolveSupportActor.instanceId,
        moveId: resolveEvasionMoveDefinition.id,
        targetIds: [resolveSupportActor.instanceId],
      },
    },
  ],
  moveDefinitions: resolveSupportDefinitions,
});
assertScenario("resolving next evasion support should spend SP", resolvedEvasionSupportMove.state.playerCombatants[0].currentSp === resolveSupportActor.currentSp - resolveEvasionMoveDefinition.spCost);
assertScenario("resolving next evasion support should activate evasion", resolvedEvasionSupportMove.state.playerCombatants[0].evasionUp.isActive === true);
assertScenario("resolving next evasion support should preserve HP", resolvedEvasionSupportMove.state.playerCombatants[0].currentHp === resolveSupportActor.currentHp);
assertScenario("resolving next evasion support should append move-used then evasion-up-started", resolvedEvasionSupportMove.state.logs.map((log) => log.type).join(",") === "move-used,evasion-up-started");
assertScenario("resolving next evasion support log should match BattleState turns", resolvedEvasionSupportMove.state.logs[1].remainingTurns === resolvedEvasionSupportMove.state.playerCombatants[0].evasionUp.remainingTurns);
assertScenario("resolving next evasion support should not append SP recovery logs", !resolvedEvasionSupportMove.state.logs.some((log) => log.type === "sp-recovered"));

const resolveEvasionQueue = [
  {
    actorId: resolveSupportActor.instanceId,
    action: {
      command: "move",
      actorId: resolveSupportActor.instanceId,
      moveId: resolveEvasionMoveDefinition.id,
      targetIds: [resolveSupportActor.instanceId],
    },
  },
];
const resolvedEvasionRefreshSupportMove = resolveNextBattleAction({
  state: {
    ...resolveSupportState,
    playerCombatants: [
      {
        ...resolveSupportActor,
        evasionUp: {
          isActive: true,
          remainingTurns: 1,
        },
      },
      resolveSupportState.playerCombatants[1],
      resolveSupportState.playerCombatants[2],
    ],
  },
  queue: resolveEvasionQueue,
  moveDefinitions: resolveSupportDefinitions,
});
assertScenario("resolving evasion refresh should update turns", resolvedEvasionRefreshSupportMove.state.playerCombatants[0].evasionUp.remainingTurns === 3);
assertScenario("resolving evasion refresh should append move-used then duration refresh", resolvedEvasionRefreshSupportMove.state.logs.map((log) => log.type).join(",") === "move-used,evasion-up-duration-refreshed");
assertScenario("resolving evasion refresh log should preserve previous turns", resolvedEvasionRefreshSupportMove.state.logs[1].previousRemainingTurns === 1);
assertScenario("resolving evasion refresh log should match BattleState turns", resolvedEvasionRefreshSupportMove.state.logs[1].nextRemainingTurns === resolvedEvasionRefreshSupportMove.state.playerCombatants[0].evasionUp.remainingTurns);

const resolvedEvasionNoEffectSupportMove = resolveNextBattleAction({
  state: {
    ...resolveSupportState,
    playerCombatants: [
      {
        ...resolveSupportActor,
        evasionUp: {
          isActive: true,
          remainingTurns: 3,
        },
      },
      resolveSupportState.playerCombatants[1],
      resolveSupportState.playerCombatants[2],
    ],
  },
  queue: resolveEvasionQueue,
  moveDefinitions: resolveSupportDefinitions,
});
assertScenario("resolving evasion no-effect should keep turns", resolvedEvasionNoEffectSupportMove.state.playerCombatants[0].evasionUp.remainingTurns === 3);
assertScenario("resolving evasion no-effect should append move-used then no-effect", resolvedEvasionNoEffectSupportMove.state.logs.map((log) => log.type).join(",") === "move-used,no-effect");
assertScenario("resolving evasion no-effect should not append evasion logs", !resolvedEvasionNoEffectSupportMove.state.logs.some((log) => log.type === "evasion-up-started" || log.type === "evasion-up-duration-refreshed"));

const resolveFullSpSupportState = {
  ...resolveSupportState,
  playerCombatants: [
    resolveSupportActor,
    {
      ...resolveSupportTarget,
      currentSp: resolveSupportTarget.maxSp,
    },
    resolveSupportState.playerCombatants[2],
  ],
};
const resolvedFullSpSupportMove = resolveNextBattleAction({
  state: resolveFullSpSupportState,
  queue: resolveSupportQueue,
  moveDefinitions: resolveSupportDefinitions,
});
assertScenario("full SP resolved support should spend SP", resolvedFullSpSupportMove.state.playerCombatants[0].currentSp === resolveSupportActor.currentSp - resolveSpRecoveryMoveDefinition.spCost);
assertScenario("full SP resolved support should keep target SP unchanged", resolvedFullSpSupportMove.state.playerCombatants[1].currentSp === resolveSupportTarget.maxSp);
assertScenario("full SP resolved support should still remove queue entry", resolvedFullSpSupportMove.remainingQueue.length === 0);
assertScenario("full SP resolved support should append move-used then no-effect", resolvedFullSpSupportMove.state.logs.map((log) => log.type).join(",") === "move-used,no-effect");
assertScenario("full SP resolved support should not append sp-recovered", !resolvedFullSpSupportMove.state.logs.some((log) => log.type === "sp-recovered"));

const resolvedSelfSpSupportMove = resolveNextBattleAction({
  state: {
    ...resolveSupportState,
    playerCombatants: [
      {
        ...resolveSupportActor,
        currentSp: 5,
      },
      resolveSupportState.playerCombatants[1],
      resolveSupportState.playerCombatants[2],
    ],
  },
  queue: [
    {
      actorId: resolveSupportActor.instanceId,
      action: {
        command: "move",
        actorId: resolveSupportActor.instanceId,
        moveId: resolveSelfSpRecoveryMoveDefinition.id,
        targetIds: [resolveSupportActor.instanceId],
      },
    },
  ],
  moveDefinitions: resolveSupportDefinitions,
});
assertScenario("self SP support should spend before recovery", resolvedSelfSpSupportMove.state.playerCombatants[0].currentSp === 7);
assertScenario("self SP support should append move-used then sp-recovered", resolvedSelfSpSupportMove.state.logs.map((log) => log.type).join(",") === "move-used,sp-recovered");
assertScenario("self SP support log should use support effect increase only", resolvedSelfSpSupportMove.state.logs[1].value === 5);
assertScenario("self SP support log should not use final-minus-initial SP", resolvedSelfSpSupportMove.state.logs[1].value !== resolvedSelfSpSupportMove.state.playerCombatants[0].currentSp - 5);

expectThrows("resolveNextBattleAction should reject support move with insufficient SP", () =>
  resolveNextBattleAction({
    state: {
      ...resolveSupportState,
      playerCombatants: [
        {
          ...resolveSupportActor,
          currentSp: resolveSpRecoveryMoveDefinition.spCost - 1,
        },
        resolveSupportTarget,
        resolveSupportState.playerCombatants[2],
      ],
    },
    queue: resolveSupportQueue,
    moveDefinitions: resolveSupportDefinitions,
  }),
);
expectThrows("resolveNextBattleAction should reject self support targeting another combatant", () =>
  resolveNextBattleAction({
    state: resolveSupportState,
    queue: [
      {
        actorId: resolveSupportActor.instanceId,
        action: {
          command: "move",
          actorId: resolveSupportActor.instanceId,
          moveId: resolveEvasionMoveDefinition.id,
          targetIds: [resolveSupportTarget.instanceId],
        },
      },
    ],
    moveDefinitions: resolveSupportDefinitions,
  }),
);
expectThrows("resolveNextBattleAction should reject support targeting enemies", () =>
  resolveNextBattleAction({
    state: resolveSupportState,
    queue: [
      {
        actorId: resolveSupportActor.instanceId,
        action: {
          command: "move",
          actorId: resolveSupportActor.instanceId,
          moveId: resolveSpRecoveryMoveDefinition.id,
          targetIds: [resolveSupportState.enemyCombatants[0].instanceId],
        },
      },
    ],
    moveDefinitions: resolveSupportDefinitions,
  }),
);
expectThrows("resolveNextBattleAction should reject resting support targets", () =>
  resolveNextBattleAction({
    state: {
      ...resolveSupportState,
      playerCombatants: [
        resolveSupportActor,
        {
          ...resolveSupportTarget,
          currentHp: 0,
          rest: {
            isResting: true,
            remainingTurns: 2,
          },
        },
        resolveSupportState.playerCombatants[2],
      ],
    },
    queue: resolveSupportQueue,
    moveDefinitions: resolveSupportDefinitions,
  }),
);
expectThrows("resolveNextBattleAction should reject all-ally support moves for now", () =>
  resolveNextBattleAction({
    state: resolveSupportState,
    queue: [
      {
        actorId: resolveSupportActor.instanceId,
        action: {
          command: "move",
          actorId: resolveSupportActor.instanceId,
          moveId: "move_validation_all_ally_support",
          targetIds: [resolveSupportTarget.instanceId],
        },
      },
    ],
    moveDefinitions: [
      ...moveDefinitions,
      {
        ...resolveSpRecoveryMoveDefinition,
        id: "move_validation_all_ally_support",
        target: "allAllies",
      },
    ],
  }),
);

expectThrows("resolveNextBattleAction should reject buff move with insufficient SP", () =>
  resolveNextBattleAction({
    state: {
      ...resolveStatStageState,
      playerCombatants: [
        {
          ...resolveStatActor,
          currentSp: resolveBuffMoveDefinition.spCost - 1,
        },
        resolveStatAllyTarget,
        resolveStatStageState.playerCombatants[2],
      ],
    },
    queue: resolveBuffQueue,
    moveDefinitions: resolveStatDefinitions,
  }),
);
expectThrows("resolveNextBattleAction should reject missing stat stage actor", () =>
  resolveNextBattleAction({
    state: resolveStatStageState,
    queue: [
      {
        actorId: "missing_stat_actor",
        action: {
          command: "move",
          actorId: "missing_stat_actor",
          moveId: resolveBuffMoveDefinition.id,
          targetIds: [resolveStatAllyTarget.instanceId],
        },
      },
    ],
    moveDefinitions: resolveStatDefinitions,
  }),
);
expectThrows("resolveNextBattleAction should reject missing stat stage target", () =>
  resolveNextBattleAction({
    state: resolveStatStageState,
    queue: [
      {
        actorId: resolveStatActor.instanceId,
        action: {
          command: "move",
          actorId: resolveStatActor.instanceId,
          moveId: resolveBuffMoveDefinition.id,
          targetIds: ["missing_stat_target"],
        },
      },
    ],
    moveDefinitions: resolveStatDefinitions,
  }),
);
expectThrows("resolveNextBattleAction should reject empty stat stage moveId", () =>
  resolveNextBattleAction({
    state: resolveStatStageState,
    queue: [
      {
        actorId: resolveStatActor.instanceId,
        action: {
          command: "move",
          actorId: resolveStatActor.instanceId,
          moveId: "",
          targetIds: [resolveStatAllyTarget.instanceId],
        },
      },
    ],
    moveDefinitions: resolveStatDefinitions,
  }),
);

const asRestingCombatant = (combatant, remainingTurns = 2) => ({
  ...combatant,
  currentHp: 0,
  rest: {
    isResting: true,
    remainingTurns,
  },
});
const asActiveCombatant = (combatant) => ({
  ...combatant,
  currentHp: Math.max(1, combatant.currentHp),
  rest: {
    isResting: false,
    remainingTurns: 0,
  },
});

const enemyAiDamageMove = {
  ...resolveDamageMoveDefinition,
  id: "move_validation_enemy_ai_damage",
  spCost: 4,
};
const enemyAiActorWithDamage = {
  ...resolveMoveState.enemyCombatants[0],
  currentHp: 50,
  currentSp: 10,
  maxSp: 20,
  rest: {
    isResting: false,
    remainingTurns: 0,
  },
  knownMoveIds: [enemyAiDamageMove.id],
};
const enemyAiState = {
  ...resolveMoveState,
  playerCombatants: resolveMoveState.playerCombatants.map(asActiveCombatant),
  enemyCombatants: [
    enemyAiActorWithDamage,
    asActiveCombatant(resolveMoveState.enemyCombatants[1]),
    asActiveCombatant(resolveMoveState.enemyCombatants[2]),
  ],
};
const enemyAiDefinitions = [...moveDefinitions, enemyAiDamageMove, resolveHealMoveDefinition];
const enemyAiStateBefore = asJson(enemyAiState);
const enemyAiDefinitionsBefore = asJson(enemyAiDefinitions);
const enemyAiMoveRolls = [0.5, 0, 0];
const enemyAiTargetRolls = [0.99, 0, 0.5];
const enemyAiMoveRollsBefore = asJson(enemyAiMoveRolls);
const enemyAiTargetRollsBefore = asJson(enemyAiTargetRolls);
const enemyDamageActions = createEnemyBattleActions({
  state: enemyAiState,
  moveDefinitions: enemyAiDefinitions,
  moveRolls: enemyAiMoveRolls,
  targetRolls: enemyAiTargetRolls,
});
assertScenario("enemy AI should create one action per actionable enemy", enemyDamageActions.length === 3);
assertScenario("enemy AI should choose usable damage moves", enemyDamageActions[0].command === "move");
assertScenario("enemy AI should use known damage move id", enemyDamageActions[0].moveId === enemyAiDamageMove.id);
assertScenario("enemy AI should choose an actionable player target by roll", enemyDamageActions[0].targetIds[0] === enemyAiState.playerCombatants[2].instanceId);
assertScenario("enemy AI should not mutate BattleState", asJson(enemyAiState) === enemyAiStateBefore);
assertScenario("enemy AI should not mutate MoveDefinitions", asJson(enemyAiDefinitions) === enemyAiDefinitionsBefore);
assertScenario("enemy AI should not mutate move rolls", asJson(enemyAiMoveRolls) === enemyAiMoveRollsBefore);
assertScenario("enemy AI should not mutate target rolls", asJson(enemyAiTargetRolls) === enemyAiTargetRollsBefore);

const enemyAiNoDamageState = {
  ...enemyAiState,
  enemyCombatants: [
    {
      ...enemyAiActorWithDamage,
      knownMoveIds: [resolveHealMoveDefinition.id],
    },
  ],
};
const enemyNoDamageActions = createEnemyBattleActions({
  state: enemyAiNoDamageState,
  moveDefinitions: enemyAiDefinitions,
  moveRolls: [],
  targetRolls: [0],
});
assertScenario("enemy AI should fall back to normal attack when no damage move exists", enemyNoDamageActions[0].command === "attack");
assertScenario("enemy AI fallback attack should target an actionable player", enemyNoDamageActions[0].targetId === enemyAiNoDamageState.playerCombatants[0].instanceId);

const enemyAiInsufficientSpState = {
  ...enemyAiState,
  enemyCombatants: [
    {
      ...enemyAiActorWithDamage,
      currentSp: enemyAiDamageMove.spCost - 1,
    },
  ],
};
const enemyInsufficientSpActions = createEnemyBattleActions({
  state: enemyAiInsufficientSpState,
  moveDefinitions: enemyAiDefinitions,
  moveRolls: [],
  targetRolls: [0.5],
});
assertScenario("enemy AI should fall back to normal attack when damage move SP is insufficient", enemyInsufficientSpActions[0].command === "attack");

const enemyAiSkipState = {
  ...enemyAiState,
  enemyCombatants: [
    {
      ...enemyAiActorWithDamage,
      currentHp: 0,
    },
    {
      ...enemyAiState.enemyCombatants[1],
      currentHp: 0,
      rest: {
        isResting: true,
        remainingTurns: 2,
      },
    },
    {
      ...enemyAiState.enemyCombatants[2],
      knownMoveIds: [enemyAiDamageMove.id],
    },
  ],
};
const enemySkipActions = createEnemyBattleActions({
  state: enemyAiSkipState,
  moveDefinitions: enemyAiDefinitions,
  moveRolls: [0],
  targetRolls: [0],
});
assertScenario("enemy AI should skip unable and resting enemies", enemySkipActions.length === 1 && enemySkipActions[0].actorId === enemyAiSkipState.enemyCombatants[2].instanceId);

const enemyAiRestingTargetState = {
  ...enemyAiState,
  playerCombatants: [
    {
      ...enemyAiState.playerCombatants[0],
      currentHp: 0,
      rest: {
        isResting: true,
        remainingTurns: 2,
      },
    },
    enemyAiState.playerCombatants[1],
    enemyAiState.playerCombatants[2],
  ],
  enemyCombatants: [enemyAiActorWithDamage],
};
const enemyRestingTargetActions = createEnemyBattleActions({
  state: enemyAiRestingTargetState,
  moveDefinitions: enemyAiDefinitions,
  moveRolls: [0],
  targetRolls: [0],
});
assertScenario("enemy AI should skip resting player targets", enemyRestingTargetActions[0].targetIds[0] === enemyAiRestingTargetState.playerCombatants[1].instanceId);

const enemyDeterministicActionsA = createEnemyBattleActions({
  state: enemyAiState,
  moveDefinitions: enemyAiDefinitions,
  moveRolls: [0.1, 0.2, 0.3],
  targetRolls: [0.1, 0.2, 0.3],
});
const enemyDeterministicActionsB = createEnemyBattleActions({
  state: enemyAiState,
  moveDefinitions: enemyAiDefinitions,
  moveRolls: [0.1, 0.2, 0.3],
  targetRolls: [0.1, 0.2, 0.3],
});
assertScenario("enemy AI should be deterministic for the same inputs", asJson(enemyDeterministicActionsA) === asJson(enemyDeterministicActionsB));

expectThrows("enemy AI should reject missing target roll", () =>
  createEnemyBattleActions({
    state: enemyAiNoDamageState,
    moveDefinitions: enemyAiDefinitions,
    moveRolls: [],
    targetRolls: [],
  }),
);
expectThrows("enemy AI should reject missing move roll when damage move is usable", () =>
  createEnemyBattleActions({
    state: {
      ...enemyAiState,
      enemyCombatants: [enemyAiActorWithDamage],
    },
    moveDefinitions: enemyAiDefinitions,
    moveRolls: [],
    targetRolls: [0],
  }),
);
expectThrows("enemy AI should reject unknown known move ids", () =>
  createEnemyBattleActions({
    state: {
      ...enemyAiState,
      enemyCombatants: [
        {
          ...enemyAiActorWithDamage,
          knownMoveIds: ["missing_enemy_ai_move"],
        },
      ],
    },
    moveDefinitions: enemyAiDefinitions,
    moveRolls: [],
    targetRolls: [0],
  }),
);

const resultEvaluationState = {
  ...normalAttackApplyState,
  phase: "action-resolution",
  result: {
    status: "ongoing",
  },
  playerCombatants: normalAttackApplyState.playerCombatants.map(asActiveCombatant),
  enemyCombatants: normalAttackApplyState.enemyCombatants.map(asActiveCombatant),
};
const resultEvaluationStateBefore = asJson(resultEvaluationState);
const ongoingResult = evaluateBattleResult(resultEvaluationState);
const ongoingAppliedState = evaluateAndApplyBattleResult(resultEvaluationState);
assertScenario("battle result should stay ongoing with active combatants on both sides", ongoingResult.status === "ongoing");
assertScenario("battle result application should return same state for ongoing", ongoingAppliedState === resultEvaluationState);
assertScenario("battle result ongoing should preserve phase", ongoingAppliedState.phase === resultEvaluationState.phase);
assertScenario("battle result evaluation should not mutate state", asJson(resultEvaluationState) === resultEvaluationStateBefore);

const victoryOneEnemyState = {
  ...resultEvaluationState,
  playerCombatants: [resultEvaluationState.playerCombatants[0]],
  enemyCombatants: [asRestingCombatant(resultEvaluationState.enemyCombatants[0])],
};
const victoryOneEnemyStateBefore = asJson(victoryOneEnemyState);
const victoryOneEnemyResult = evaluateBattleResult(victoryOneEnemyState);
const appliedVictoryOneEnemyState = applyBattleResult({
  state: victoryOneEnemyState,
  result: victoryOneEnemyResult,
});
assertScenario("battle result should detect victory with one resting enemy", victoryOneEnemyResult.status === "victory");
assertScenario("battle result should set victory phase", appliedVictoryOneEnemyState.phase === "victory");
assertScenario("battle result should set victory result", appliedVictoryOneEnemyState.result.status === "victory");
assertScenario("battle result victory should preserve player combatants reference", appliedVictoryOneEnemyState.playerCombatants === victoryOneEnemyState.playerCombatants);
assertScenario("battle result victory should preserve enemy combatants reference", appliedVictoryOneEnemyState.enemyCombatants === victoryOneEnemyState.enemyCombatants);
assertScenario("battle result victory should preserve selectedActions reference", appliedVictoryOneEnemyState.selectedActions === victoryOneEnemyState.selectedActions);
assertScenario("battle result victory should preserve logs reference", appliedVictoryOneEnemyState.logs === victoryOneEnemyState.logs);
assertScenario("battle result victory should not mutate state", asJson(victoryOneEnemyState) === victoryOneEnemyStateBefore);

const victoryThreeEnemyState = {
  ...resultEvaluationState,
  enemyCombatants: resultEvaluationState.enemyCombatants.map((combatant) => asRestingCombatant(combatant)),
};
const appliedVictoryThreeEnemyState = evaluateAndApplyBattleResult(victoryThreeEnemyState);
assertScenario("battle result should detect victory with three resting enemies", appliedVictoryThreeEnemyState.result.status === "victory");
assertScenario("battle result should preserve active player side on victory", victoryThreeEnemyState.playerCombatants.some((combatant) => !combatant.rest.isResting));

const defeatOnePlayerState = {
  ...resultEvaluationState,
  playerCombatants: [asRestingCombatant(resultEvaluationState.playerCombatants[0])],
  enemyCombatants: [resultEvaluationState.enemyCombatants[0]],
};
const defeatOnePlayerResult = evaluateBattleResult(defeatOnePlayerState);
const appliedDefeatOnePlayerState = applyBattleResult({
  state: defeatOnePlayerState,
  result: defeatOnePlayerResult,
});
assertScenario("battle result should detect defeat with one resting player", defeatOnePlayerResult.status === "defeat");
assertScenario("battle result should set defeat phase", appliedDefeatOnePlayerState.phase === "defeat");
assertScenario("battle result should set defeat result", appliedDefeatOnePlayerState.result.status === "defeat");
assertScenario("battle result defeat should preserve player combatants reference", appliedDefeatOnePlayerState.playerCombatants === defeatOnePlayerState.playerCombatants);
assertScenario("battle result defeat should preserve enemy combatants reference", appliedDefeatOnePlayerState.enemyCombatants === defeatOnePlayerState.enemyCombatants);

const defeatThreePlayerState = {
  ...resultEvaluationState,
  playerCombatants: resultEvaluationState.playerCombatants.map((combatant) => asRestingCombatant(combatant)),
};
const appliedDefeatThreePlayerState = evaluateAndApplyBattleResult(defeatThreePlayerState);
assertScenario("battle result should detect defeat with three resting players", appliedDefeatThreePlayerState.result.status === "defeat");
assertScenario("battle result should preserve active enemy side on defeat", defeatThreePlayerState.enemyCombatants.some((combatant) => !combatant.rest.isResting));

const partialEnemyRestState = {
  ...resultEvaluationState,
  enemyCombatants: [
    asRestingCombatant(resultEvaluationState.enemyCombatants[0]),
    resultEvaluationState.enemyCombatants[1],
    resultEvaluationState.enemyCombatants[2],
  ],
};
assertScenario("battle result should continue with only some enemies resting", evaluateBattleResult(partialEnemyRestState).status === "ongoing");
const partialPlayerRestState = {
  ...resultEvaluationState,
  playerCombatants: [
    asRestingCombatant(resultEvaluationState.playerCombatants[0]),
    resultEvaluationState.playerCombatants[1],
    resultEvaluationState.playerCombatants[2],
  ],
};
assertScenario("battle result should continue with only some players resting", evaluateBattleResult(partialPlayerRestState).status === "ongoing");

const alreadyVictoryState = {
  ...resultEvaluationState,
  phase: "victory",
  result: {
    status: "victory",
  },
};
assertScenario("battle result should preserve existing victory", evaluateBattleResult(alreadyVictoryState).status === "victory");
assertScenario("battle result apply should not overwrite existing victory", applyBattleResult({
  state: alreadyVictoryState,
  result: {
    status: "defeat",
  },
}) === alreadyVictoryState);
const alreadyDefeatState = {
  ...resultEvaluationState,
  phase: "defeat",
  result: {
    status: "defeat",
  },
};
assertScenario("battle result should preserve existing defeat", evaluateBattleResult(alreadyDefeatState).status === "defeat");
const alreadySurrenderedState = {
  ...resultEvaluationState,
  phase: "surrendered",
  result: {
    status: "surrendered",
  },
};
assertScenario("battle result should preserve existing surrendered", evaluateBattleResult(alreadySurrenderedState).status === "surrendered");
assertScenario("battle result apply should not update surrendered result", applyBattleResult({
  state: resultEvaluationState,
  result: {
    status: "surrendered",
  },
}) === resultEvaluationState);

expectThrows("battle result should reject both sides fully resting", () =>
  evaluateBattleResult({
    ...resultEvaluationState,
    playerCombatants: resultEvaluationState.playerCombatants.map((combatant) => asRestingCombatant(combatant)),
    enemyCombatants: resultEvaluationState.enemyCombatants.map((combatant) => asRestingCombatant(combatant)),
  }),
);
expectThrows("battle result should reject HP0 without rest", () =>
  evaluateBattleResult({
    ...resultEvaluationState,
    playerCombatants: [
      {
        ...resultEvaluationState.playerCombatants[0],
        currentHp: 0,
        rest: {
          isResting: false,
          remainingTurns: 0,
        },
      },
    ],
  }),
);
expectThrows("battle result should reject HP with rest", () =>
  evaluateBattleResult({
    ...resultEvaluationState,
    playerCombatants: [
      {
        ...resultEvaluationState.playerCombatants[0],
        currentHp: 1,
        rest: {
          isResting: true,
          remainingTurns: 2,
        },
      },
    ],
  }),
);
expectThrows("battle result should reject non-resting remaining turns", () =>
  evaluateBattleResult({
    ...resultEvaluationState,
    playerCombatants: [
      {
        ...resultEvaluationState.playerCombatants[0],
        rest: {
          isResting: false,
          remainingTurns: 1,
        },
      },
    ],
  }),
);
expectThrows("battle result should reject resting zero remaining turns", () =>
  evaluateBattleResult({
    ...resultEvaluationState,
    playerCombatants: [
      {
        ...resultEvaluationState.playerCombatants[0],
        currentHp: 0,
        rest: {
          isResting: true,
          remainingTurns: 0,
        },
      },
    ],
  }),
);
expectThrows("battle result should reject invalid phase", () =>
  evaluateBattleResult({
    ...resultEvaluationState,
    phase: "command-selection",
  }),
);
expectThrows("battle result should reject empty player party", () =>
  evaluateBattleResult({
    ...resultEvaluationState,
    playerCombatants: [],
  }),
);
expectThrows("battle result should reject empty enemy party", () =>
  evaluateBattleResult({
    ...resultEvaluationState,
    enemyCombatants: [],
  }),
);
assertScenario("battle result error cases should not mutate state", asJson(resultEvaluationState) === resultEvaluationStateBefore);

const restingOddMaxHpCombatant = {
  ...normalAttackApplyState.playerCombatants[2],
  maxHp: 101,
  currentHp: 0,
  guard: {
    isActive: true,
  },
  rest: {
    isResting: true,
    remainingTurns: 1,
  },
  statStages: {
    attack: timedStage(1, 3),
    defense: timedStage(-1, 2),
  },
  evasionUp: {
    isActive: true,
    remainingTurns: 2,
  },
};
const restingEvenMaxHpCombatant = {
  ...normalAttackApplyState.enemyCombatants[1],
  maxHp: 100,
  currentHp: 0,
  rest: {
    isResting: true,
    remainingTurns: 1,
  },
};
const endTurnState = {
  ...normalAttackApplyState,
  turnNumber: 7,
  selectedActions: [
    {
      command: "guard",
      actorId: normalAttackApplyState.playerCombatants[0].instanceId,
    },
  ],
  playerCombatants: [
    {
      ...normalAttackApplyState.playerCombatants[0],
      guard: {
        isActive: true,
      },
    },
	    {
	      ...normalAttackApplyState.playerCombatants[1],
	      currentHp: 0,
	      rest: {
	        isResting: true,
	        remainingTurns: BATTLE_REST_DURATION_TURNS,
	      },
	    },
    restingOddMaxHpCombatant,
  ],
  enemyCombatants: [
    {
      ...normalAttackApplyState.enemyCombatants[0],
      currentHp: 0,
      rest: {
        isResting: true,
        remainingTurns: 2,
      },
    },
    restingEvenMaxHpCombatant,
    normalAttackApplyState.enemyCombatants[2],
  ],
};
const endTurnStateBefore = asJson(endTurnState);
const endTurnSelectedActionsBefore = asJson(endTurnState.selectedActions);
const endedTurnState = endBattleTurn({ state: endTurnState });
assertScenario("endBattleTurn should move phase to command-selection", endedTurnState.phase === "command-selection");
assertScenario("endBattleTurn should increment turnNumber", endedTurnState.turnNumber === endTurnState.turnNumber + 1);
assertScenario("endBattleTurn should clear selectedActions", endedTurnState.selectedActions.length === 0);
assertScenario("endBattleTurn should return a new selectedActions array", endedTurnState.selectedActions !== endTurnState.selectedActions);
assertScenario("endBattleTurn should clear player guard", endedTurnState.playerCombatants[0].guard.isActive === false);
assertScenario(
  "endBattleTurn should decrement rest duration without recovery",
  endedTurnState.playerCombatants[1].rest.remainingTurns === BATTLE_REST_DURATION_TURNS - 1,
);
assertScenario("endBattleTurn should keep rest active while turns remain", endedTurnState.playerCombatants[1].rest.isResting === true);
assertScenario("endBattleTurn should decrement rest 2 to 1", endedTurnState.enemyCombatants[0].rest.remainingTurns === 1);
assertScenario("endBattleTurn should recover odd maxHp with floor", endedTurnState.playerCombatants[2].currentHp === 50);
assertScenario("endBattleTurn should recover even maxHp by half", endedTurnState.enemyCombatants[1].currentHp === 50);
assertScenario("endBattleTurn should end rest at zero turns", endedTurnState.playerCombatants[2].rest.isResting === false && endedTurnState.playerCombatants[2].rest.remainingTurns === 0);
assertScenario("endBattleTurn should end enemy rest at zero turns", endedTurnState.enemyCombatants[1].rest.isResting === false && endedTurnState.enemyCombatants[1].rest.remainingTurns === 0);
assertScenario("endBattleTurn should not change SP", endedTurnState.playerCombatants[2].currentSp === endTurnState.playerCombatants[2].currentSp);
assertScenario("endBattleTurn should decrement attack stage turns", endedTurnState.playerCombatants[2].statStages.attack.stage === 1 && endedTurnState.playerCombatants[2].statStages.attack.remainingTurns === 2);
assertScenario("endBattleTurn should decrement defense stage turns", endedTurnState.playerCombatants[2].statStages.defense.stage === -1 && endedTurnState.playerCombatants[2].statStages.defense.remainingTurns === 1);
assertScenario("endBattleTurn should decrement evasionUp turns", endedTurnState.playerCombatants[2].evasionUp.isActive === true && endedTurnState.playerCombatants[2].evasionUp.remainingTurns === 1);
assertScenario("endBattleTurn should preserve currentSide", endedTurnState.currentSide === endTurnState.currentSide);
assertScenario("endBattleTurn should preserve logs reference", endedTurnState.logs === endTurnState.logs);
assertScenario("endBattleTurn should preserve result reference", endedTurnState.result === endTurnState.result);
assertScenario("endBattleTurn should create player array", endedTurnState.playerCombatants !== endTurnState.playerCombatants);
assertScenario("endBattleTurn should create enemy array", endedTurnState.enemyCombatants !== endTurnState.enemyCombatants);
assertScenario("endBattleTurn should create changed guard combatant", endedTurnState.playerCombatants[0] !== endTurnState.playerCombatants[0]);
assertScenario("endBattleTurn should create changed resting combatant", endedTurnState.playerCombatants[1] !== endTurnState.playerCombatants[1]);
assertScenario("endBattleTurn should preserve unchanged combatant reference", endedTurnState.enemyCombatants[2] === endTurnState.enemyCombatants[2]);
assertScenario("endBattleTurn should not mutate BattleState", asJson(endTurnState) === endTurnStateBefore);
assertScenario("endBattleTurn should not mutate selectedActions", asJson(endTurnState.selectedActions) === endTurnSelectedActionsBefore);

let restCountdownState = {
  ...normalAttackApplyState,
  playerCombatants: [
    {
      ...normalAttackApplyState.playerCombatants[0],
      maxHp: 101,
      currentHp: 0,
      rest: {
        isResting: true,
        remainingTurns: BATTLE_REST_DURATION_TURNS,
      },
    },
    normalAttackApplyState.playerCombatants[1],
    normalAttackApplyState.playerCombatants[2],
  ],
};
const initialRestCountdownState = restCountdownState;
const restCountdownInputBefore = asJson(initialRestCountdownState);
for (let remainingTurns = BATTLE_REST_DURATION_TURNS; remainingTurns > 1; remainingTurns -= 1) {
  const nextCountdownState = endBattleTurn({
    state: {
      ...restCountdownState,
      phase: "action-resolution",
    },
  });
  assertScenario(
    `endBattleTurn should decrement rest ${remainingTurns} to ${remainingTurns - 1}`,
    nextCountdownState.playerCombatants[0].rest.remainingTurns === remainingTurns - 1,
  );
  assertScenario(
    `endBattleTurn should not recover at rest ${remainingTurns - 1}`,
    nextCountdownState.playerCombatants[0].rest.isResting === true &&
      nextCountdownState.playerCombatants[0].currentHp === 0,
  );
  restCountdownState = nextCountdownState;
}
const recoveredAfterCountdownState = endBattleTurn({
  state: {
    ...restCountdownState,
    phase: "action-resolution",
  },
});
assertScenario(
  "endBattleTurn should recover only when rest reaches zero",
  recoveredAfterCountdownState.playerCombatants[0].rest.isResting === false &&
    recoveredAfterCountdownState.playerCombatants[0].rest.remainingTurns === 0,
);
assertScenario(
  "endBattleTurn should preserve existing recovery HP floor rule after six-turn rest",
  recoveredAfterCountdownState.playerCombatants[0].currentHp === 50,
);
assertScenario("rest countdown validation should not mutate initial state", asJson(initialRestCountdownState) === restCountdownInputBefore);

const restRecoveryLogInputBefore = asJson(endTurnState);
const restRecoveryLogOutputBefore = asJson(endedTurnState);
const restRecoveryLogs = createRestRecoveredBattleLogEntries(endTurnState, endedTurnState);
assertScenario("rest recovery logs should generate one entry per recovered combatant", restRecoveryLogs.length === 2);
assertScenario("rest recovery logs should use rest-recovered type", restRecoveryLogs.every((log) => log.type === "rest-recovered"));
assertScenario("rest recovery logs should preserve player then enemy order", restRecoveryLogs.map((log) => log.targetId).join(",") === `${endTurnState.playerCombatants[2].instanceId},${endTurnState.enemyCombatants[1].instanceId}`);
assertScenario("rest recovery logs should use recovered HP from next state", restRecoveryLogs[0].recoveredHp === endedTurnState.playerCombatants[2].currentHp && restRecoveryLogs[1].recoveredHp === endedTurnState.enemyCombatants[1].currentHp);
assertScenario("rest recovery logs should not include heal or rest-started", restRecoveryLogs.every((log) => log.type !== "heal" && log.type !== "rest-started"));
assertScenario("rest recovery logs should not duplicate target ids", new Set(restRecoveryLogs.map((log) => log.targetId)).size === restRecoveryLogs.length);
assertScenario("rest recovery log creation should not mutate previous state", asJson(endTurnState) === restRecoveryLogInputBefore);
assertScenario("rest recovery log creation should not mutate next state", asJson(endedTurnState) === restRecoveryLogOutputBefore);

const countdownOnlyTurnState = {
  ...endTurnState,
  playerCombatants: [
    endTurnState.playerCombatants[0],
    endTurnState.playerCombatants[1],
    {
      ...endTurnState.playerCombatants[2],
      rest: {
        isResting: false,
        remainingTurns: 0,
      },
      currentHp: 10,
    },
  ],
  enemyCombatants: [
    endTurnState.enemyCombatants[0],
    {
      ...endTurnState.enemyCombatants[1],
      rest: {
        isResting: false,
        remainingTurns: 0,
      },
      currentHp: 10,
    },
    endTurnState.enemyCombatants[2],
  ],
};
const countdownOnlyEndedState = endBattleTurn({ state: countdownOnlyTurnState });
assertScenario("rest recovery logs should not generate for remaining turn countdown only", createRestRecoveredBattleLogEntries(countdownOnlyTurnState, countdownOnlyEndedState).length === 0);

const turnEndStateWithExistingLogs = {
  ...endTurnState,
  logs: [createBattleStartBattleLogEntry()],
};
const turnEndStateWithExistingLogsBefore = asJson(turnEndStateWithExistingLogs);
const endedTurnStateWithExistingLogs = endBattleTurn({ state: turnEndStateWithExistingLogs });
const appliedRestRecoveryLogs = applyBattleLogEntries(
  endedTurnStateWithExistingLogs,
  createRestRecoveredBattleLogEntries(turnEndStateWithExistingLogs, endedTurnStateWithExistingLogs),
);
assertScenario("rest recovery logs should append after existing logs", appliedRestRecoveryLogs.logs.map((log) => log.type).join(",") === "battle-start,rest-recovered,rest-recovered");
assertScenario("rest recovery log application should preserve existing input logs", asJson(turnEndStateWithExistingLogs) === turnEndStateWithExistingLogsBefore);
expectThrows("rest recovery logs should reject changed player combatant count", () =>
  createRestRecoveredBattleLogEntries(endTurnState, {
    ...endedTurnState,
    playerCombatants: endedTurnState.playerCombatants.slice(1),
  }),
);
expectThrows("rest recovery logs should reject changed combatant order", () =>
  createRestRecoveredBattleLogEntries(endTurnState, {
    ...endedTurnState,
    playerCombatants: [
      endedTurnState.playerCombatants[1],
      endedTurnState.playerCombatants[0],
      endedTurnState.playerCombatants[2],
    ],
  }),
);

const expiringTimedEffectsState = {
  ...endTurnState,
  playerCombatants: [
    {
      ...endTurnState.playerCombatants[0],
      guard: {
        isActive: false,
      },
      statStages: {
        attack: timedStage(1, 1),
        defense: timedStage(-1, 1),
      },
      evasionUp: {
        isActive: true,
        remainingTurns: 1,
      },
    },
    endTurnState.playerCombatants[1],
    endTurnState.playerCombatants[2],
  ],
};
const expiredTimedEffectsState = endBattleTurn({ state: expiringTimedEffectsState });
assertScenario("endBattleTurn should clear expired attack stage", expiredTimedEffectsState.playerCombatants[0].statStages.attack.stage === 0 && expiredTimedEffectsState.playerCombatants[0].statStages.attack.remainingTurns === 0);
assertScenario("endBattleTurn should clear expired defense stage", expiredTimedEffectsState.playerCombatants[0].statStages.defense.stage === 0 && expiredTimedEffectsState.playerCombatants[0].statStages.defense.remainingTurns === 0);
assertScenario("endBattleTurn should clear expired evasionUp", expiredTimedEffectsState.playerCombatants[0].evasionUp.isActive === false && expiredTimedEffectsState.playerCombatants[0].evasionUp.remainingTurns === 0);
assertScenario("endBattleTurn should not generate stat expired logs directly", expiredTimedEffectsState.logs === expiringTimedEffectsState.logs);

const expiredStatStageLogs = createExpiredStatStageBattleLogEntries(expiringTimedEffectsState, expiredTimedEffectsState);
assertScenario("stat stage expired logs should generate attack and defense entries", expiredStatStageLogs.map((log) => `${log.type}:${log.stat}`).join(",") === "stat-stage-expired:attack,stat-stage-expired:defense");
assertScenario("stat stage expired attack log should keep previous stage", expiredStatStageLogs[0].previousStage === 1);
assertScenario("stat stage expired defense log should keep previous stage", expiredStatStageLogs[1].previousStage === -1);
assertScenario("stat stage expired logs should use correct target id", expiredStatStageLogs.every((log) => log.targetId === expiringTimedEffectsState.playerCombatants[0].instanceId));
assertScenario("stat stage expired logs should match reset BattleState", expiredTimedEffectsState.playerCombatants[0].statStages.attack.stage === 0 && expiredTimedEffectsState.playerCombatants[0].statStages.defense.stage === 0);
assertScenario("stat stage expired logs should not generate for countdown only", createExpiredStatStageBattleLogEntries(endTurnState, endedTurnState).length === 0);

const expiredEvasionUpLogs = createExpiredEvasionUpBattleLogEntries(expiringTimedEffectsState, expiredTimedEffectsState);
assertScenario("evasionUp expired logs should generate one entry", expiredEvasionUpLogs.length === 1);
assertScenario("evasionUp expired logs should use evasion-up-expired type", expiredEvasionUpLogs[0].type === "evasion-up-expired");
assertScenario("evasionUp expired logs should use correct target id", expiredEvasionUpLogs[0].targetId === expiringTimedEffectsState.playerCombatants[0].instanceId);
assertScenario("evasionUp expired logs should match reset BattleState", expiredTimedEffectsState.playerCombatants[0].evasionUp.isActive === false && expiredTimedEffectsState.playerCombatants[0].evasionUp.remainingTurns === 0);
assertScenario("evasionUp expired logs should not include started, refreshed, or evaded", expiredEvasionUpLogs.every((log) => log.type !== "evasion-up-started" && log.type !== "evasion-up-duration-refreshed" && log.type !== "evaded"));
assertScenario("evasionUp expired logs should not generate for countdown only", createExpiredEvasionUpBattleLogEntries(endTurnState, endedTurnState).length === 0);
assertScenario("evasionUp expired logs should not generate for inactive effects", createExpiredEvasionUpBattleLogEntries(countdownOnlyTurnState, countdownOnlyEndedState).length === 0);

const expiredEvasionUpLogEntry = createEvasionUpExpiredBattleLogEntry(expiringTimedEffectsState.playerCombatants[0].instanceId);
assertScenario("single evasionUp expired entry should only contain target id", asJson(Object.keys(expiredEvasionUpLogEntry).sort()) === asJson(["targetId", "type"]));

const attackDownExpiredState = {
  ...endTurnState,
  playerCombatants: [
    {
      ...endTurnState.playerCombatants[0],
      guard: {
        isActive: false,
      },
      statStages: {
        attack: timedStage(-2, 1),
        defense: timedStage(0),
      },
    },
    endTurnState.playerCombatants[1],
    endTurnState.playerCombatants[2],
  ],
};
const attackDownExpiredNextState = endBattleTurn({ state: attackDownExpiredState });
const attackDownExpiredLogs = createExpiredStatStageBattleLogEntries(attackDownExpiredState, attackDownExpiredNextState);
assertScenario("stat stage expired logs should support attack down expiration", attackDownExpiredLogs.length === 1 && attackDownExpiredLogs[0].previousStage === -2 && attackDownExpiredLogs[0].stat === "attack");

const multiExpiredState = {
  ...endTurnState,
  playerCombatants: [
    {
      ...endTurnState.playerCombatants[0],
      guard: {
        isActive: false,
      },
      statStages: {
        attack: timedStage(1, 1),
        defense: timedStage(-1, 1),
      },
    },
    {
      ...endTurnState.playerCombatants[1],
      statStages: {
        attack: timedStage(0),
        defense: timedStage(2, 1),
      },
    },
    endTurnState.playerCombatants[2],
  ],
  enemyCombatants: [
    endTurnState.enemyCombatants[0],
    endTurnState.enemyCombatants[1],
    {
      ...endTurnState.enemyCombatants[2],
      statStages: {
        attack: timedStage(-2, 1),
        defense: timedStage(0),
      },
    },
  ],
};
const multiExpiredNextState = endBattleTurn({ state: multiExpiredState });
const multiExpiredLogs = createExpiredStatStageBattleLogEntries(multiExpiredState, multiExpiredNextState);
assertScenario("stat stage expired logs should match actual expired effect count", multiExpiredLogs.length === 4);
assertScenario("stat stage expired logs should preserve player then enemy order", multiExpiredLogs.map((log) => `${log.targetId}:${log.stat}`).join(",") === `${multiExpiredState.playerCombatants[0].instanceId}:attack,${multiExpiredState.playerCombatants[0].instanceId}:defense,${multiExpiredState.playerCombatants[1].instanceId}:defense,${multiExpiredState.enemyCombatants[2].instanceId}:attack`);
assertScenario("stat stage expired logs should avoid duplicate same stat entries", new Set(multiExpiredLogs.map((log) => `${log.targetId}:${log.stat}`)).size === multiExpiredLogs.length);

const multiEvasionExpiredState = {
  ...endTurnState,
  playerCombatants: [
    {
      ...endTurnState.playerCombatants[0],
      guard: {
        isActive: false,
      },
      evasionUp: {
        isActive: true,
        remainingTurns: 1,
      },
    },
    {
      ...endTurnState.playerCombatants[1],
      evasionUp: {
        isActive: true,
        remainingTurns: 2,
      },
    },
    {
      ...endTurnState.playerCombatants[2],
      evasionUp: {
        isActive: true,
        remainingTurns: 1,
      },
    },
  ],
  enemyCombatants: [
    endTurnState.enemyCombatants[0],
    endTurnState.enemyCombatants[1],
    {
      ...endTurnState.enemyCombatants[2],
      evasionUp: {
        isActive: true,
        remainingTurns: 1,
      },
    },
  ],
};
const multiEvasionExpiredNextState = endBattleTurn({ state: multiEvasionExpiredState });
const multiEvasionExpiredLogs = createExpiredEvasionUpBattleLogEntries(multiEvasionExpiredState, multiEvasionExpiredNextState);
assertScenario("evasionUp expired logs should match actual expired combatant count", multiEvasionExpiredLogs.length === 3);
assertScenario("evasionUp expired logs should preserve player then enemy order", multiEvasionExpiredLogs.map((log) => log.targetId).join(",") === `${multiEvasionExpiredState.playerCombatants[0].instanceId},${multiEvasionExpiredState.playerCombatants[2].instanceId},${multiEvasionExpiredState.enemyCombatants[2].instanceId}`);
assertScenario("evasionUp expired logs should avoid duplicate target ids", new Set(multiEvasionExpiredLogs.map((log) => log.targetId)).size === multiEvasionExpiredLogs.length);
expectThrows("evasionUp expired logs should reject changed combatant count", () =>
  createExpiredEvasionUpBattleLogEntries(expiringTimedEffectsState, {
    ...expiredTimedEffectsState,
    playerCombatants: expiredTimedEffectsState.playerCombatants.slice(1),
  }),
);
expectThrows("evasionUp expired logs should reject changed combatant order", () =>
  createExpiredEvasionUpBattleLogEntries(expiringTimedEffectsState, {
    ...expiredTimedEffectsState,
    playerCombatants: [
      expiredTimedEffectsState.playerCombatants[1],
      expiredTimedEffectsState.playerCombatants[0],
      expiredTimedEffectsState.playerCombatants[2],
    ],
  }),
);

const expiredStatLogEntry = createStatStageExpiredBattleLogEntry({
  targetId: expiringTimedEffectsState.playerCombatants[0].instanceId,
  stat: "attack",
  previousStage: 1,
});
assertScenario("single stat stage expired entry should not contain UI fields", !("message" in expiredStatLogEntry) && !("id" in expiredStatLogEntry));
expectThrows("single stat stage expired entry should reject zero previousStage", () =>
  createStatStageExpiredBattleLogEntry({
    targetId: expiringTimedEffectsState.playerCombatants[0].instanceId,
    stat: "attack",
    previousStage: 0,
  }),
);
expectThrows("stat stage expired logs should reject changed combatant count", () =>
  createExpiredStatStageBattleLogEntries(expiringTimedEffectsState, {
    ...expiredTimedEffectsState,
    playerCombatants: expiredTimedEffectsState.playerCombatants.slice(1),
  }),
);
expectThrows("stat stage expired logs should reject changed combatant order", () =>
  createExpiredStatStageBattleLogEntries(expiringTimedEffectsState, {
    ...expiredTimedEffectsState,
    playerCombatants: [
      expiredTimedEffectsState.playerCombatants[1],
      expiredTimedEffectsState.playerCombatants[0],
      expiredTimedEffectsState.playerCombatants[2],
    ],
  }),
);

expectThrows("endBattleTurn should reject non-action-resolution phase", () =>
  endBattleTurn({
    state: {
      ...endTurnState,
      phase: "command-selection",
    },
  }),
);
expectThrows("endBattleTurn should reject negative remainingTurns", () =>
  endBattleTurn({
    state: {
      ...endTurnState,
      playerCombatants: [
        {
          ...endTurnState.playerCombatants[0],
          rest: {
            isResting: true,
            remainingTurns: -1,
          },
        },
        endTurnState.playerCombatants[1],
        endTurnState.playerCombatants[2],
      ],
    },
  }),
);
expectThrows("endBattleTurn should reject non-resting remainingTurns", () =>
  endBattleTurn({
    state: {
      ...endTurnState,
      playerCombatants: [
        {
          ...endTurnState.playerCombatants[0],
          rest: {
            isResting: false,
            remainingTurns: 1,
          },
        },
        endTurnState.playerCombatants[1],
        endTurnState.playerCombatants[2],
      ],
    },
  }),
);
expectThrows("endBattleTurn should reject resting zero remainingTurns", () =>
  endBattleTurn({
    state: {
      ...endTurnState,
      playerCombatants: [
        {
          ...endTurnState.playerCombatants[0],
          currentHp: 0,
          rest: {
            isResting: true,
            remainingTurns: 0,
          },
        },
        endTurnState.playerCombatants[1],
        endTurnState.playerCombatants[2],
      ],
    },
  }),
);
expectThrows("endBattleTurn should reject currentHp over maxHp", () =>
  endBattleTurn({
    state: {
      ...endTurnState,
      playerCombatants: [
        {
          ...endTurnState.playerCombatants[0],
          currentHp: endTurnState.playerCombatants[0].maxHp + 1,
        },
        endTurnState.playerCombatants[1],
        endTurnState.playerCombatants[2],
      ],
    },
  }),
);
assertScenario("endBattleTurn error cases should not mutate state", asJson(endTurnState) === endTurnStateBefore);

const runSingleGuardQueue = [
  {
    actorId: normalAttackApplyState.playerCombatants[0].instanceId,
    action: {
      command: "guard",
      actorId: normalAttackApplyState.playerCombatants[0].instanceId,
    },
  },
];
const runSingleGuardRandom = {
  hitRolls: [],
  damageRolls: [],
};
const runSingleGuardStateBefore = asJson(normalAttackApplyState);
const runSingleGuardQueueBefore = asJson(runSingleGuardQueue);
const runSingleGuardRandomBefore = asJson(runSingleGuardRandom);
const runSingleGuardResult = runBattleTurn({
  state: normalAttackApplyState,
  queue: runSingleGuardQueue,
  random: runSingleGuardRandom,
});
assertScenario("runBattleTurn should resolve one queue entry", runSingleGuardResult.resolvedActions.length === 1);
assertScenario("runBattleTurn should empty queue after normal completion", runSingleGuardResult.remainingQueue.length === 0);
assertScenario("runBattleTurn should end turn after ongoing queue completion", runSingleGuardResult.state.phase === "command-selection");
assertScenario("runBattleTurn should increment turn after ongoing queue completion", runSingleGuardResult.state.turnNumber === normalAttackApplyState.turnNumber + 1);
assertScenario("runBattleTurn should clear selected actions through endBattleTurn", runSingleGuardResult.state.selectedActions.length === 0);
assertScenario("runBattleTurn should not mutate BattleState", asJson(normalAttackApplyState) === runSingleGuardStateBefore);
assertScenario("runBattleTurn should not mutate queue", asJson(runSingleGuardQueue) === runSingleGuardQueueBefore);
assertScenario("runBattleTurn should not mutate random arrays", asJson(runSingleGuardRandom) === runSingleGuardRandomBefore);
assertScenario("runBattleTurn should copy resolved action", runSingleGuardResult.resolvedActions[0] !== runSingleGuardQueue[0]);
assertScenario("runBattleTurn should copy resolved action object", runSingleGuardResult.resolvedActions[0].action !== runSingleGuardQueue[0].action);

const runRestRecoveryState = {
  ...endTurnState,
  logs: [createBattleStartBattleLogEntry()],
  playerCombatants: [
    {
      ...endTurnState.playerCombatants[0],
      guard: {
        isActive: false,
      },
    },
    endTurnState.playerCombatants[1],
    {
      ...endTurnState.playerCombatants[2],
      statStages: {
        attack: timedStage(1, 1),
        defense: timedStage(-1, 1),
      },
      evasionUp: {
        isActive: true,
        remainingTurns: 1,
      },
    },
  ],
};
const runRestRecoveryQueue = [
  {
    actorId: runRestRecoveryState.playerCombatants[0].instanceId,
    action: {
      command: "guard",
      actorId: runRestRecoveryState.playerCombatants[0].instanceId,
    },
  },
];
const runRestRecoveryStateBefore = asJson(runRestRecoveryState);
const runRestRecoveryQueueBefore = asJson(runRestRecoveryQueue);
const runRestRecoveryResult = runBattleTurn({
  state: runRestRecoveryState,
  queue: runRestRecoveryQueue,
  random: {
    hitRolls: [],
    damageRolls: [],
  },
});
assertScenario("runBattleTurn should append turn-end event logs after existing logs", runRestRecoveryResult.state.logs.map((log) => log.type).join(",") === "battle-start,guard-started,stat-stage-expired,stat-stage-expired,evasion-up-expired,rest-recovered,rest-recovered");
assertScenario("runBattleTurn should append stat expired logs before rest recovery logs", runRestRecoveryResult.state.logs[2].stat === "attack" && runRestRecoveryResult.state.logs[3].stat === "defense");
assertScenario("runBattleTurn should append evasion expired logs before rest recovery logs", runRestRecoveryResult.state.logs[4].type === "evasion-up-expired");
assertScenario("runBattleTurn rest recovery log should match recovered player HP", runRestRecoveryResult.state.logs[5].recoveredHp === runRestRecoveryResult.state.playerCombatants[2].currentHp);
assertScenario("runBattleTurn rest recovery log should match recovered enemy HP", runRestRecoveryResult.state.logs[6].recoveredHp === runRestRecoveryResult.state.enemyCombatants[1].currentHp);
assertScenario("runBattleTurn rest recovery should not mutate state", asJson(runRestRecoveryState) === runRestRecoveryStateBefore);
assertScenario("runBattleTurn rest recovery should not mutate queue", asJson(runRestRecoveryQueue) === runRestRecoveryQueueBefore);

const runHealOnlyResult = runBattleTurn({
  state: resolveHealState,
  queue: resolveHealQueue,
  moveDefinitions: resolveHealDefinitions,
  random: {
    hitRolls: [],
    damageRolls: [],
  },
});
assertScenario("runBattleTurn should resolve heal without random rolls", runHealOnlyResult.resolvedActions.length === 1);
assertScenario("runBattleTurn should recover HP without random rolls", runHealOnlyResult.state.playerCombatants[1].currentHp === resolveHealTarget.maxHp);
const runBuffOnlyResult = runBattleTurn({
  state: resolveStatStageState,
  queue: resolveBuffQueue,
  moveDefinitions: resolveStatDefinitions,
  random: {
    hitRolls: [],
    damageRolls: [],
  },
});
assertScenario("runBattleTurn should resolve buff without random rolls", runBuffOnlyResult.state.playerCombatants[1].statStages.attack.stage === 2);
const runDebuffOnlyResult = runBattleTurn({
  state: resolveStatStageState,
  queue: resolveDebuffQueue,
  moveDefinitions: resolveStatDefinitions,
  random: {
    hitRolls: [],
    damageRolls: [],
  },
});
assertScenario("runBattleTurn should resolve debuff without random rolls", runDebuffOnlyResult.state.enemyCombatants[0].statStages.defense.stage === -1);

const runThreeQueueState = {
  ...normalAttackApplyState,
  turnNumber: 4,
};
const runThreeQueue = [
  {
    actorId: runThreeQueueState.playerCombatants[0].instanceId,
    action: {
      command: "attack",
      actorId: runThreeQueueState.playerCombatants[0].instanceId,
      targetId: runThreeQueueState.enemyCombatants[0].instanceId,
    },
  },
  {
    actorId: runThreeQueueState.playerCombatants[1].instanceId,
    action: {
      command: "guard",
      actorId: runThreeQueueState.playerCombatants[1].instanceId,
    },
  },
  {
    actorId: runThreeQueueState.playerCombatants[2].instanceId,
    action: {
      command: "guard",
      actorId: runThreeQueueState.playerCombatants[2].instanceId,
    },
  },
];
const runThreeQueueBefore = asJson(runThreeQueue);
const runThreeResult = runBattleTurn({
  state: runThreeQueueState,
  queue: runThreeQueue,
  random: {
    hitRolls: [0],
    damageRolls: [0.5],
  },
});
assertScenario("runBattleTurn should resolve three queue entries", runThreeResult.resolvedActions.length === 3);
assertScenario("runBattleTurn should preserve resolved action order", runThreeResult.resolvedActions.map((entry) => entry.actorId).join(",") === runThreeQueue.map((entry) => entry.actorId).join(","));
assertScenario("runBattleTurn should leave no remaining queue on full resolution", runThreeResult.remainingQueue.length === 0);
assertScenario("runBattleTurn should apply attack damage", runThreeResult.state.enemyCombatants[0].currentHp < runThreeQueueState.enemyCombatants[0].currentHp);
assertScenario("runBattleTurn should clear guards during end turn", runThreeResult.state.playerCombatants[1].guard.isActive === false && runThreeResult.state.playerCombatants[2].guard.isActive === false);
assertScenario("runBattleTurn should advance to next command selection", runThreeResult.state.phase === "command-selection");
assertScenario("runBattleTurn should not mutate three-entry queue", asJson(runThreeQueue) === runThreeQueueBefore);

const runMixedRandomState = {
  ...normalAttackApplyState,
  playerCombatants: [
    {
      ...normalAttackApplyState.playerCombatants[0],
      currentSp: 12,
      maxSp: 20,
      knownMoveIds: [resolveBuffMoveDefinition.id],
    },
    {
      ...normalAttackApplyState.playerCombatants[1],
      currentHp: 20,
      maxHp: 40,
      currentSp: 10,
      maxSp: 20,
      knownMoveIds: [resolveHealMoveDefinition.id],
    },
    normalAttackApplyState.playerCombatants[2],
  ],
};
const runMixedRandomQueue = [
  {
    actorId: runMixedRandomState.playerCombatants[0].instanceId,
    action: {
      command: "guard",
      actorId: runMixedRandomState.playerCombatants[0].instanceId,
    },
  },
  {
    actorId: runMixedRandomState.playerCombatants[1].instanceId,
    action: {
      command: "move",
      actorId: runMixedRandomState.playerCombatants[1].instanceId,
      moveId: resolveHealMoveDefinition.id,
      targetIds: [runMixedRandomState.playerCombatants[1].instanceId],
    },
  },
  {
    actorId: runMixedRandomState.playerCombatants[2].instanceId,
    action: {
      command: "attack",
      actorId: runMixedRandomState.playerCombatants[2].instanceId,
      targetId: runMixedRandomState.enemyCombatants[0].instanceId,
    },
  },
  {
    actorId: runMixedRandomState.playerCombatants[0].instanceId,
    action: {
      command: "move",
      actorId: runMixedRandomState.playerCombatants[0].instanceId,
      moveId: resolveBuffMoveDefinition.id,
      targetIds: [runMixedRandomState.playerCombatants[1].instanceId],
    },
  },
];
const runMixedRandomBefore = asJson(runMixedRandomQueue);
const runMixedRandomResult = runBattleTurn({
  state: runMixedRandomState,
  queue: runMixedRandomQueue,
  moveDefinitions: [...moveDefinitions, resolveHealMoveDefinition, resolveBuffMoveDefinition],
  random: {
    hitRolls: [0],
    damageRolls: [0.5],
  },
});
assertScenario("runBattleTurn should resolve mixed queue with one random pair", runMixedRandomResult.resolvedActions.length === 4);
assertScenario("runBattleTurn should not shift random cursor across non-random actions", runMixedRandomResult.state.enemyCombatants[0].currentHp < runMixedRandomState.enemyCombatants[0].currentHp);
assertScenario("runBattleTurn should resolve mixed heal", runMixedRandomResult.state.playerCombatants[1].currentHp > runMixedRandomState.playerCombatants[1].currentHp);
assertScenario("runBattleTurn should resolve mixed buff", runMixedRandomResult.state.playerCombatants[1].statStages.attack.stage === 2);
assertScenario("runBattleTurn should not mutate mixed queue", asJson(runMixedRandomQueue) === runMixedRandomBefore);

const runTwoRandomActionsQueue = [
  {
    actorId: resolveMoveActor.instanceId,
    action: {
      command: "attack",
      actorId: resolveMoveActor.instanceId,
      targetId: resolveMoveState.enemyCombatants[0].instanceId,
    },
  },
  {
    actorId: resolveMoveActor.instanceId,
    action: {
      command: "move",
      actorId: resolveMoveActor.instanceId,
      moveId: resolveDamageMoveDefinition.id,
      targetIds: [resolveMoveState.enemyCombatants[0].instanceId],
    },
  },
];
const runTwoRandomActionsResult = runBattleTurn({
  state: resolveMoveState,
  queue: runTwoRandomActionsQueue,
  moveDefinitions: resolveMoveDefinitions,
  random: {
    hitRolls: [0, 0.79],
    damageRolls: [0.5, 0.5],
  },
});
assertScenario("runBattleTurn should resolve attack and damage move with two random pairs", runTwoRandomActionsResult.resolvedActions.length === 2);
assertScenario("runBattleTurn should apply both random actions in order", runTwoRandomActionsResult.state.enemyCombatants[0].currentHp < resolvedDamageMove.state.enemyCombatants[0].currentHp);

const runVictoryState = {
  ...normalAttackApplyState,
  playerCombatants: [normalAttackApplyState.playerCombatants[0]],
  enemyCombatants: [
    {
      ...normalAttackApplyState.enemyCombatants[0],
      currentHp: 1,
    },
  ],
};
const runVictoryQueue = [
  {
    actorId: runVictoryState.playerCombatants[0].instanceId,
    action: {
      command: "attack",
      actorId: runVictoryState.playerCombatants[0].instanceId,
      targetId: runVictoryState.enemyCombatants[0].instanceId,
    },
  },
  {
    actorId: runVictoryState.playerCombatants[0].instanceId,
    action: {
      command: "guard",
      actorId: runVictoryState.playerCombatants[0].instanceId,
    },
  },
];
const runVictoryStateBefore = asJson(runVictoryState);
const runVictoryQueueBefore = asJson(runVictoryQueue);
const runVictoryResult = runBattleTurn({
  state: runVictoryState,
  queue: runVictoryQueue,
  random: {
    hitRolls: [0],
    damageRolls: [0.5],
  },
});
assertScenario("runBattleTurn should stop when victory is reached", runVictoryResult.state.result.status === "victory");
assertScenario("runBattleTurn should set victory phase through evaluator", runVictoryResult.state.phase === "victory");
assertScenario("runBattleTurn should not call endBattleTurn after victory", runVictoryResult.state.turnNumber === runVictoryState.turnNumber);
assertScenario("runBattleTurn should resolve only actions before victory", runVictoryResult.resolvedActions.length === 1);
assertScenario("runBattleTurn should leave remaining queue after victory", runVictoryResult.remainingQueue.length === 1);
assertScenario("runBattleTurn should preserve remaining queue value after victory", asJson(runVictoryResult.remainingQueue[0]) === asJson(runVictoryQueue[1]));
assertScenario("runBattleTurn should not mutate victory state", asJson(runVictoryState) === runVictoryStateBefore);
assertScenario("runBattleTurn should not mutate victory queue", asJson(runVictoryQueue) === runVictoryQueueBefore);
assertScenario("runBattleTurn should not append rest recovery logs when battle ends before turn end", !runVictoryResult.state.logs.some((log) => log.type === "rest-recovered"));
const runVictoryLogTypes = runVictoryResult.state.logs.map((log) => log.type);
assertScenario("runBattleTurn should append victory log", runVictoryLogTypes.at(-1) === "victory");
assertScenario("runBattleTurn should not append defeat log on victory", !runVictoryLogTypes.includes("defeat"));
assertScenario("runBattleTurn should append victory after rest-started", runVictoryLogTypes.lastIndexOf("rest-started") === runVictoryLogTypes.length - 2);
assertScenario("runBattleTurn should not append turn-end event logs after victory", !runVictoryLogTypes.includes("stat-stage-expired") && !runVictoryLogTypes.includes("evasion-up-expired"));

const runDefeatState = {
  ...normalAttackApplyState,
  playerCombatants: [
    {
      ...normalAttackApplyState.playerCombatants[0],
      currentHp: 1,
    },
  ],
  enemyCombatants: [normalAttackApplyState.enemyCombatants[0]],
};
const runDefeatQueue = [
  {
    actorId: runDefeatState.enemyCombatants[0].instanceId,
    action: {
      command: "attack",
      actorId: runDefeatState.enemyCombatants[0].instanceId,
      targetId: runDefeatState.playerCombatants[0].instanceId,
    },
  },
  {
    actorId: runDefeatState.enemyCombatants[0].instanceId,
    action: {
      command: "guard",
      actorId: runDefeatState.enemyCombatants[0].instanceId,
    },
  },
];
const runDefeatStateBefore = asJson(runDefeatState);
const runDefeatQueueBefore = asJson(runDefeatQueue);
const runDefeatResult = runBattleTurn({
  state: runDefeatState,
  queue: runDefeatQueue,
  random: {
    hitRolls: [0],
    damageRolls: [0.5],
  },
});
const runDefeatLogTypes = runDefeatResult.state.logs.map((log) => log.type);
assertScenario("runBattleTurn should stop when defeat is reached", runDefeatResult.state.result.status === "defeat");
assertScenario("runBattleTurn should set defeat phase through evaluator", runDefeatResult.state.phase === "defeat");
assertScenario("runBattleTurn should append defeat log", runDefeatLogTypes.at(-1) === "defeat");
assertScenario("runBattleTurn should not append victory log on defeat", !runDefeatLogTypes.includes("victory"));
assertScenario("runBattleTurn should append defeat after last action log", runDefeatLogTypes.lastIndexOf("rest-started") === runDefeatLogTypes.length - 2);
assertScenario("runBattleTurn should not call endBattleTurn after defeat", runDefeatResult.state.turnNumber === runDefeatState.turnNumber);
assertScenario("runBattleTurn should leave remaining queue after defeat", runDefeatResult.remainingQueue.length === 1);
assertScenario("runBattleTurn should not append turn-end event logs after defeat", !runDefeatLogTypes.includes("stat-stage-expired") && !runDefeatLogTypes.includes("evasion-up-expired") && !runDefeatLogTypes.includes("rest-recovered"));
assertScenario("runBattleTurn should not mutate defeat state", asJson(runDefeatState) === runDefeatStateBefore);
assertScenario("runBattleTurn should not mutate defeat queue", asJson(runDefeatQueue) === runDefeatQueueBefore);

const runRandomShortageStateBefore = asJson(runThreeQueueState);
const runRandomShortageQueueBefore = asJson(runThreeQueue);
expectThrows("runBattleTurn should reject missing random rolls", () =>
  runBattleTurn({
    state: resolveMoveState,
    queue: runTwoRandomActionsQueue,
    random: {
      hitRolls: [0],
      damageRolls: [0.5],
    },
    moveDefinitions: resolveMoveDefinitions,
  }),
);
expectThrows("runBattleTurn should reject missing first random roll", () =>
  runBattleTurn({
    state: normalAttackApplyState,
    queue: [
      {
        actorId: normalAttackApplyState.playerCombatants[0].instanceId,
        action: {
          command: "attack",
          actorId: normalAttackApplyState.playerCombatants[0].instanceId,
          targetId: normalAttackApplyState.enemyCombatants[0].instanceId,
        },
      },
    ],
    random: {
      hitRolls: [],
      damageRolls: [],
    },
  }),
);
expectThrows("runBattleTurn should reject empty queue", () =>
  runBattleTurn({
    state: normalAttackApplyState,
    queue: [],
    random: {
      hitRolls: [],
      damageRolls: [],
    },
  }),
);
expectThrows("runBattleTurn should reject invalid phase through resolver", () =>
  runBattleTurn({
    state: {
      ...normalAttackApplyState,
      phase: "command-selection",
    },
    queue: runSingleGuardQueue,
    random: runSingleGuardRandom,
  }),
);
assertScenario("runBattleTurn error cases should not mutate state", asJson(runThreeQueueState) === runRandomShortageStateBefore);
assertScenario("runBattleTurn error cases should not mutate queue", asJson(runThreeQueue) === runRandomShortageQueueBefore);

const roundEnemyDamageMove = {
  ...enemyAiDamageMove,
  id: "move_validation_round_enemy_damage",
  spCost: 4,
};
const roundPlayer = {
  ...onePlayerQueueState.playerCombatants[0],
  currentHp: 100,
  maxHp: 100,
};
const roundEnemy = {
  ...onePlayerQueueState.enemyCombatants[0],
  currentHp: 100,
  maxHp: 100,
  currentSp: 10,
  maxSp: 20,
  knownMoveIds: [roundEnemyDamageMove.id],
};
const roundCommandState = {
  ...onePlayerQueueState,
  turnNumber: 8,
  playerCombatants: [roundPlayer],
  enemyCombatants: [roundEnemy],
};
const roundState = beginBattleActionResolution(roundCommandState);
const roundDefinitions = [...moveDefinitions, roundEnemyDamageMove];
const roundRandom = {
  hitRolls: [0],
  damageRolls: [0.5],
  moveRolls: [0],
  targetRolls: [0],
};
const roundStateBefore = asJson(roundState);
const roundCommandStateBefore = asJson(roundCommandState);
const roundDefinitionsBefore = asJson(roundDefinitions);
const roundRandomBefore = asJson(roundRandom);
const roundEnemyActions = createEnemyBattleActions({
  state: roundState,
  moveDefinitions: roundDefinitions,
  moveRolls: roundRandom.moveRolls,
  targetRolls: roundRandom.targetRolls,
});
const roundManualQueue = createRoundActionQueue({
  state: roundState,
  playerQueue: createBattleActionQueue(roundState),
  enemyActions: roundEnemyActions,
});
const roundManualState = runBattleTurn({
  state: roundState,
  queue: roundManualQueue,
  moveDefinitions: roundDefinitions,
  random: {
    hitRolls: roundRandom.hitRolls,
    damageRolls: roundRandom.damageRolls,
  },
}).state;
const roundResultState = runBattleRound({
  state: roundState,
  moveDefinitions: roundDefinitions,
  random: roundRandom,
});
assertScenario("runBattleRound should match explicit enemy AI, queue creation, and turn execution", asJson(roundResultState) === asJson(roundManualState));
assertScenario("runBattleRound should resolve enemy AI damage move", roundResultState.enemyCombatants[0].currentSp === roundEnemy.currentSp - roundEnemyDamageMove.spCost);
assertScenario("runBattleRound should apply enemy damage to player", roundResultState.playerCombatants[0].currentHp < roundPlayer.currentHp);
assertScenario("runBattleRound should finish an ongoing turn through endBattleTurn", roundResultState.phase === "command-selection");
assertScenario("runBattleRound should increment turn on normal completion", roundResultState.turnNumber === roundState.turnNumber + 1);
assertScenario("runBattleRound should clear selectedActions through delegated turn end", roundResultState.selectedActions.length === 0);
assertScenario("battle-dev style connection should begin from command-selection through pure transition", roundCommandState.phase === "command-selection" && roundState.phase === "action-resolution");
assertScenario("battle-dev style connection should not mutate command-selection state", asJson(roundCommandState) === roundCommandStateBefore);
assertScenario("runBattleRound should not mutate BattleState", asJson(roundState) === roundStateBefore);
assertScenario("runBattleRound should not mutate moveDefinitions", asJson(roundDefinitions) === roundDefinitionsBefore);
assertScenario("runBattleRound should not mutate random arrays", asJson(roundRandom) === roundRandomBefore);

const twoSideRoundState = {
  ...twoPlayerCompleteState,
  phase: "action-resolution",
  enemyCombatants: [
    asActiveCombatant(twoPlayerCompleteState.enemyCombatants[0]),
    asActiveCombatant(enemyAiState.enemyCombatants[1]),
  ],
};
const twoSidePlayerQueue = createBattleActionQueue(twoSideRoundState);
const twoSideEnemyActions = [
  {
    command: "attack",
    actorId: twoSideRoundState.enemyCombatants[0].instanceId,
    targetId: twoSideRoundState.playerCombatants[0].instanceId,
  },
  {
    command: "attack",
    actorId: twoSideRoundState.enemyCombatants[1].instanceId,
    targetId: twoSideRoundState.playerCombatants[1].instanceId,
  },
];
const twoSidePlayerQueueBefore = asJson(twoSidePlayerQueue);
const twoSideEnemyActionsBefore = asJson(twoSideEnemyActions);
const playerFirstRoundQueue = createRoundActionQueue({
  state: {
    ...twoSideRoundState,
    firstSide: "player",
  },
  playerQueue: twoSidePlayerQueue,
  enemyActions: twoSideEnemyActions,
});
assertScenario(
  "round queue should put player formation first when firstSide is player",
  playerFirstRoundQueue.map((entry) => entry.actorId).join(",") ===
    [
      twoSideRoundState.playerCombatants[0].instanceId,
      twoSideRoundState.playerCombatants[1].instanceId,
      twoSideRoundState.enemyCombatants[0].instanceId,
      twoSideRoundState.enemyCombatants[1].instanceId,
    ].join(","),
);
const enemyFirstRoundQueue = createRoundActionQueue({
  state: {
    ...twoSideRoundState,
    firstSide: "enemy",
  },
  playerQueue: twoSidePlayerQueue,
  enemyActions: twoSideEnemyActions,
});
assertScenario(
  "round queue should put enemy formation first when firstSide is enemy",
  enemyFirstRoundQueue.map((entry) => entry.actorId).join(",") ===
    [
      twoSideRoundState.enemyCombatants[0].instanceId,
      twoSideRoundState.enemyCombatants[1].instanceId,
      twoSideRoundState.playerCombatants[0].instanceId,
      twoSideRoundState.playerCombatants[1].instanceId,
    ].join(","),
);
assertScenario("round queue should not mutate player queue", asJson(twoSidePlayerQueue) === twoSidePlayerQueueBefore);
assertScenario("round queue should not mutate enemy actions", asJson(twoSideEnemyActions) === twoSideEnemyActionsBefore);
assertScenario("round queue should copy queue entries", playerFirstRoundQueue[0] !== twoSidePlayerQueue[0]);
assertScenario("round queue should copy queue actions", playerFirstRoundQueue[0].action !== twoSidePlayerQueue[0].action);

const enemyQueueWithMoveAction = createEnemyBattleActionQueue({
  state: {
    ...roundState,
    enemyCombatants: [roundEnemy],
  },
  enemyActions: roundEnemyActions,
});
assertScenario("enemy action queue should preserve enemy move action", enemyQueueWithMoveAction[0].action.command === "move");
if (enemyQueueWithMoveAction[0].action.command === "move" && roundEnemyActions[0].command === "move") {
  const originalEnemyActionTargets = roundEnemyActions[0].targetIds.join(",");
  enemyQueueWithMoveAction[0].action.targetIds.push("enemy_queue_mutation_target");
  assertScenario(
    "mutating enemy queue targetIds should not affect enemy actions",
    roundEnemyActions[0].targetIds.join(",") === originalEnemyActionTargets,
  );
}

const restingEnemyRoundQueue = createEnemyBattleActionQueue({
  state: {
    ...twoSideRoundState,
    enemyCombatants: [
      asRestingCombatant(twoSideRoundState.enemyCombatants[0]),
      twoSideRoundState.enemyCombatants[1],
    ],
  },
  enemyActions: [twoSideEnemyActions[1]],
});
assertScenario("enemy action queue should skip resting enemies", restingEnemyRoundQueue.length === 1 && restingEnemyRoundQueue[0].actorId === twoSideRoundState.enemyCombatants[1].instanceId);

expectThrows("round queue should reject invalid firstSide", () =>
  mergeBattleActionQueues({
    firstSide: "invalid",
    playerQueue: twoSidePlayerQueue,
    enemyQueue: restingEnemyRoundQueue,
  }),
);
expectThrows("enemy action queue should reject missing active enemy action", () =>
  createEnemyBattleActionQueue({
    state: twoSideRoundState,
    enemyActions: [twoSideEnemyActions[0]],
  }),
);
expectThrows("enemy action queue should reject duplicate enemy actor actions", () =>
  createEnemyBattleActionQueue({
    state: twoSideRoundState,
    enemyActions: [twoSideEnemyActions[0], twoSideEnemyActions[0], twoSideEnemyActions[1]],
  }),
);
expectThrows("enemy action queue should reject missing enemy actors", () =>
  createEnemyBattleActionQueue({
    state: twoSideRoundState,
    enemyActions: [
      {
        command: "attack",
        actorId: "missing_enemy_round_actor",
        targetId: twoSideRoundState.playerCombatants[0].instanceId,
      },
      twoSideEnemyActions[0],
      twoSideEnemyActions[1],
    ],
  }),
);
expectThrows("round queue merge should reject actorId mismatch", () =>
  mergeBattleActionQueues({
    firstSide: "player",
    playerQueue: [
      {
        actorId: "mismatched_queue_actor",
        action: twoSidePlayerQueue[0].action,
      },
    ],
    enemyQueue: restingEnemyRoundQueue,
  }),
);

const roundResultStateAgain = runBattleRound({
  state: roundState,
  moveDefinitions: roundDefinitions,
  random: roundRandom,
});
assertScenario("runBattleRound should be deterministic for the same inputs", asJson(roundResultStateAgain) === asJson(roundResultState));

const roundVictoryState = {
  ...roundState,
  turnNumber: 11,
  selectedActions: [
    {
      command: "attack",
      actorId: roundPlayer.instanceId,
      targetId: roundEnemy.instanceId,
    },
  ],
  enemyCombatants: [
    {
      ...roundEnemy,
      currentHp: 1,
      knownMoveIds: [],
    },
  ],
};
const roundVictoryStateBefore = asJson(roundVictoryState);
const roundVictoryRandom = {
  hitRolls: [0],
  damageRolls: [0.5],
  moveRolls: [],
  targetRolls: [0],
};
const roundVictoryRandomBefore = asJson(roundVictoryRandom);
const roundVictoryResult = runBattleRound({
  state: roundVictoryState,
  moveDefinitions: roundDefinitions,
  random: roundVictoryRandom,
});
assertScenario("runBattleRound should stop on victory", roundVictoryResult.result.status === "victory");
assertScenario("runBattleRound should set victory phase through delegated result evaluation", roundVictoryResult.phase === "victory");
assertScenario("runBattleRound should not end turn after victory", roundVictoryResult.turnNumber === roundVictoryState.turnNumber);
assertScenario("runBattleRound player-first victory should prevent enemy follow-up", roundVictoryResult.playerCombatants[0].currentHp === roundVictoryState.playerCombatants[0].currentHp);
assertScenario("runBattleRound victory should not mutate state", asJson(roundVictoryState) === roundVictoryStateBefore);
assertScenario("runBattleRound victory should not mutate random arrays", asJson(roundVictoryRandom) === roundVictoryRandomBefore);

const roundEnemyFirstVictoryState = {
  ...roundVictoryState,
  firstSide: "enemy",
  playerCombatants: [
    {
      ...roundVictoryState.playerCombatants[0],
      currentHp: 1,
    },
  ],
};
const roundEnemyFirstVictoryResult = runBattleRound({
  state: roundEnemyFirstVictoryState,
  moveDefinitions: roundDefinitions,
  random: roundVictoryRandom,
});
assertScenario("runBattleRound should let enemy firstSide act before players", roundEnemyFirstVictoryResult.result.status === "defeat");
assertScenario("runBattleRound enemy-first defeat should prevent player follow-up", roundEnemyFirstVictoryResult.enemyCombatants[0].currentHp === roundEnemyFirstVictoryState.enemyCombatants[0].currentHp);
assertScenario("runBattleRound enemy-first victory path should not end turn", roundEnemyFirstVictoryResult.turnNumber === roundEnemyFirstVictoryState.turnNumber);

expectThrows("runBattleRound should propagate missing enemy target rolls", () =>
  runBattleRound({
    state: roundState,
    moveDefinitions: roundDefinitions,
    random: {
      hitRolls: [0],
      damageRolls: [0.5],
      moveRolls: [0],
      targetRolls: [],
    },
  }),
);

const twoEntryQueue = [
  normalAttackQueue[0],
  {
    actorId: normalAttackAttacker.instanceId,
    action: {
      command: "attack",
      actorId: normalAttackAttacker.instanceId,
      targetId: normalAttackDefender.instanceId,
    },
  },
];
const twoEntryQueueBefore = asJson(twoEntryQueue);
const twoEntryResolveResult = resolveNextBattleAction({
  state: normalAttackApplyState,
  queue: twoEntryQueue,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("resolving next action should leave later queue entries", twoEntryResolveResult.remainingQueue.length === 1);
assertScenario("resolving next action should preserve second queued action value", asJson(twoEntryResolveResult.remainingQueue[0]) === asJson(twoEntryQueue[1]));
assertScenario("resolving next action should copy remaining queue entry", twoEntryResolveResult.remainingQueue[0] !== twoEntryQueue[1]);
assertScenario("resolving next action should not mutate two-entry queue", asJson(twoEntryQueue) === twoEntryQueueBefore);

const oneActionAdvanceStateBefore = asJson(normalAttackApplyState);
const oneActionAdvanceQueueBefore = asJson(twoEntryQueue);
const oneActionAdvanceResult = advanceBattleActionResolution({
  state: normalAttackApplyState,
  queue: twoEntryQueue,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("advanceBattleActionResolution should resolve only one queue entry", oneActionAdvanceResult.remainingQueue.length === 1);
assertScenario("advanceBattleActionResolution should preserve the next queued action", asJson(oneActionAdvanceResult.remainingQueue[0]) === asJson(twoEntryQueue[1]));
assertScenario("advanceBattleActionResolution should apply only the first action damage", oneActionAdvanceResult.state.enemyCombatants[0].currentHp < normalAttackApplyState.enemyCombatants[0].currentHp);
assertScenario("advanceBattleActionResolution should not end the turn after one action", oneActionAdvanceResult.state.phase === "action-resolution");
assertScenario("advanceBattleActionResolution should not clear selected actions", oneActionAdvanceResult.state.selectedActions.length === normalAttackApplyState.selectedActions.length);
assertScenario("advanceBattleActionResolution should append only first action logs", oneActionAdvanceResult.state.logs.slice(normalAttackApplyState.logs.length).map((log) => log.type).join(",") === "attack-started,damage");
const oneActionAdvanceViewLogs = oneActionAdvanceResult.state.logs.map((entry, index) =>
  createBattleLogViewModelEntry({
    entry,
    index,
    combatants: [...oneActionAdvanceResult.state.playerCombatants, ...oneActionAdvanceResult.state.enemyCombatants],
    moveDefinitions,
  }),
);
const visibleBeforeNewActionLogs = getVisibleBattleLogs(
  oneActionAdvanceViewLogs,
  normalAttackApplyState.logs.length,
  3,
);
assertScenario(
  "advanceBattleActionResolution should leave new logs unplayed by count convention",
  visibleBeforeNewActionLogs.every((log) => Number(log.key.split(":")[0]) < normalAttackApplyState.logs.length),
);
assertScenario("advanceBattleActionResolution should not mutate BattleState", asJson(normalAttackApplyState) === oneActionAdvanceStateBefore);
assertScenario("advanceBattleActionResolution should not mutate queue", asJson(twoEntryQueue) === oneActionAdvanceQueueBefore);

const restingQueuedActorState = {
  ...normalAttackApplyState,
  playerCombatants: normalAttackApplyState.playerCombatants.map((combatant, index) =>
    index === 0
      ? {
          ...combatant,
          currentHp: 0,
          rest: {
            isResting: true,
            remainingTurns: BATTLE_REST_DURATION_TURNS,
          },
        }
      : combatant,
  ),
};
const restingQueuedMoveActor = restingQueuedActorState.playerCombatants[0];
const nextExecutableActor = restingQueuedActorState.playerCombatants[1];
const restingQueuedMove = moveDefinitions.find(
  (move) => move.id === restingQueuedMoveActor.knownMoveIds[0] && move.spCost > 0,
) ?? moveDefinitions.find((move) => move.spCost > 0 && move.target === "singleEnemy");
const restingQueuedStateWithMove = {
  ...restingQueuedActorState,
  playerCombatants: restingQueuedActorState.playerCombatants.map((combatant, index) =>
    index === 0
      ? {
          ...combatant,
          knownMoveIds: combatant.knownMoveIds.includes(restingQueuedMove.id)
            ? combatant.knownMoveIds
            : [...combatant.knownMoveIds, restingQueuedMove.id],
          currentSp: restingQueuedMove.spCost,
        }
      : combatant,
  ),
};
const restingQueuedActionQueue = [
  {
    actorId: restingQueuedStateWithMove.playerCombatants[0].instanceId,
    action: {
      command: "move",
      actorId: restingQueuedStateWithMove.playerCombatants[0].instanceId,
      moveId: restingQueuedMove.id,
      targetIds: [restingQueuedStateWithMove.enemyCombatants[0].instanceId],
    },
  },
  {
    actorId: nextExecutableActor.instanceId,
    action: {
      command: "guard",
      actorId: nextExecutableActor.instanceId,
    },
  },
];
const restingQueuedStateBefore = asJson(restingQueuedStateWithMove);
const restingQueuedQueueBefore = asJson(restingQueuedActionQueue);
assertScenario(
  "queued action executability should detect resting actors",
  canResolveQueuedBattleAction({
    state: restingQueuedStateWithMove,
    action: restingQueuedActionQueue[0].action,
  }) === false,
);
expectThrows("applyMoveSpCost should still reject resting actors", () =>
  applyMoveSpCost({
    state: restingQueuedStateWithMove,
    actorId: restingQueuedStateWithMove.playerCombatants[0].instanceId,
    moveId: restingQueuedMove.id,
    moveDefinitions,
  }),
);
const skippedRestingQueuedAction = advanceBattleActionResolution({
  state: restingQueuedStateWithMove,
  queue: restingQueuedActionQueue,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("resting queued action should consume only one queue entry", skippedRestingQueuedAction.remainingQueue.length === 1);
assertScenario(
  "resting queued action should preserve following queue order",
  asJson(skippedRestingQueuedAction.remainingQueue[0]) === asJson(restingQueuedActionQueue[1]),
);
assertScenario("resting queued action should not change BattleState reference", skippedRestingQueuedAction.state === restingQueuedStateWithMove);
assertScenario("resting queued action should not spend SP", skippedRestingQueuedAction.state.playerCombatants[0].currentSp === restingQueuedStateWithMove.playerCombatants[0].currentSp);
assertScenario("resting queued action should not append action logs", skippedRestingQueuedAction.state.logs.length === restingQueuedStateWithMove.logs.length);
assertScenario("resting queued action should not evaluate battle result", skippedRestingQueuedAction.state.result.status === restingQueuedStateWithMove.result.status);
assertScenario("resting queued action should copy resolved skipped action", skippedRestingQueuedAction.resolvedAction !== restingQueuedActionQueue[0]);
assertScenario("resting queued action should not mutate input BattleState", asJson(restingQueuedStateWithMove) === restingQueuedStateBefore);
assertScenario("resting queued action should not mutate input queue", asJson(restingQueuedActionQueue) === restingQueuedQueueBefore);
const afterSkippedNextAction = advanceBattleActionResolution({
  state: skippedRestingQueuedAction.state,
  queue: skippedRestingQueuedAction.remainingQueue,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("next executable queued action should resolve after resting skip", afterSkippedNextAction.remainingQueue.length === 0);
assertScenario("next executable queued action should append its own logs later", afterSkippedNextAction.state.logs.length > skippedRestingQueuedAction.state.logs.length);

const restingQueuedTargetMoveActor = normalAttackApplyState.playerCombatants[0];
const restingQueuedTargetNextActor = normalAttackApplyState.playerCombatants[1];
const restingQueuedTargetMove =
  moveDefinitions.find((move) => move.spCost > 0 && move.target === "singleEnemy") ?? restingQueuedMove;
const restingQueuedTargetState = {
  ...normalAttackApplyState,
  playerCombatants: normalAttackApplyState.playerCombatants.map((combatant, index) =>
    index === 0
      ? {
          ...combatant,
          knownMoveIds: combatant.knownMoveIds.includes(restingQueuedTargetMove.id)
            ? combatant.knownMoveIds
            : [...combatant.knownMoveIds, restingQueuedTargetMove.id],
          currentSp: restingQueuedTargetMove.spCost,
        }
      : combatant,
  ),
  enemyCombatants: normalAttackApplyState.enemyCombatants.map((combatant, index) =>
    index === 0
      ? {
          ...combatant,
          currentHp: 0,
          rest: {
            isResting: true,
            remainingTurns: BATTLE_REST_DURATION_TURNS,
          },
        }
      : combatant,
  ),
};
const restingQueuedTargetActionQueue = [
  {
    actorId: restingQueuedTargetState.playerCombatants[0].instanceId,
    action: {
      command: "move",
      actorId: restingQueuedTargetState.playerCombatants[0].instanceId,
      moveId: restingQueuedTargetMove.id,
      targetIds: [restingQueuedTargetState.enemyCombatants[0].instanceId],
    },
  },
  {
    actorId: restingQueuedTargetNextActor.instanceId,
    action: {
      command: "guard",
      actorId: restingQueuedTargetNextActor.instanceId,
    },
  },
];
const restingQueuedTargetAttackAction = {
  command: "attack",
  actorId: restingQueuedTargetMoveActor.instanceId,
  targetId: restingQueuedTargetState.enemyCombatants[0].instanceId,
};
const restingQueuedTargetStateBefore = asJson(restingQueuedTargetState);
const restingQueuedTargetQueueBefore = asJson(restingQueuedTargetActionQueue);
assertScenario(
  "queued action executability should detect resting attack targets",
  canResolveQueuedBattleAction({
    state: restingQueuedTargetState,
    action: restingQueuedTargetAttackAction,
  }) === false,
);
assertScenario(
  "queued action executability should detect resting move targets",
  canResolveQueuedBattleAction({
    state: restingQueuedTargetState,
    action: restingQueuedTargetActionQueue[0].action,
  }) === false,
);
const skippedRestingTargetQueuedAction = advanceBattleActionResolution({
  state: restingQueuedTargetState,
  queue: restingQueuedTargetActionQueue,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("resting queued target action should consume only one queue entry", skippedRestingTargetQueuedAction.remainingQueue.length === 1);
assertScenario(
  "resting queued target action should preserve following queue order",
  asJson(skippedRestingTargetQueuedAction.remainingQueue[0]) === asJson(restingQueuedTargetActionQueue[1]),
);
assertScenario("resting queued target action should not change BattleState reference", skippedRestingTargetQueuedAction.state === restingQueuedTargetState);
assertScenario("resting queued target action should not spend SP", skippedRestingTargetQueuedAction.state.playerCombatants[0].currentSp === restingQueuedTargetState.playerCombatants[0].currentSp);
assertScenario("resting queued target action should not change target HP", skippedRestingTargetQueuedAction.state.enemyCombatants[0].currentHp === restingQueuedTargetState.enemyCombatants[0].currentHp);
assertScenario("resting queued target action should not append action logs", skippedRestingTargetQueuedAction.state.logs.length === restingQueuedTargetState.logs.length);
assertScenario("resting queued target action should not evaluate battle result", skippedRestingTargetQueuedAction.state.result.status === restingQueuedTargetState.result.status);
assertScenario("resting queued target action should not mutate input BattleState", asJson(restingQueuedTargetState) === restingQueuedTargetStateBefore);
assertScenario("resting queued target action should not mutate input queue", asJson(restingQueuedTargetActionQueue) === restingQueuedTargetQueueBefore);
const afterSkippedRestingTargetNextAction = advanceBattleActionResolution({
  state: skippedRestingTargetQueuedAction.state,
  queue: skippedRestingTargetQueuedAction.remainingQueue,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("next queued action should resolve after resting target skip", afterSkippedRestingTargetNextAction.remainingQueue.length === 0);
assertScenario("next queued action should append logs after resting target skip", afterSkippedRestingTargetNextAction.state.logs.length > skippedRestingTargetQueuedAction.state.logs.length);
const turnEndAfterOneAction = endBattleActionResolutionTurn({
  state: {
    ...oneActionAdvanceResult.state,
    selectedActions: [
      {
        command: "attack",
        actorId: oneActionAdvanceResult.state.playerCombatants[0].instanceId,
        targetId: oneActionAdvanceResult.state.enemyCombatants[0].instanceId,
      },
    ],
  },
});
assertScenario("endBattleActionResolutionTurn should move back to command-selection", turnEndAfterOneAction.phase === "command-selection");
assertScenario("endBattleActionResolutionTurn should increment turn number", turnEndAfterOneAction.turnNumber === oneActionAdvanceResult.state.turnNumber + 1);
assertScenario("endBattleActionResolutionTurn should clear selected actions", turnEndAfterOneAction.selectedActions.length === 0);
const oneActionVictoryState = {
  ...normalAttackApplyState,
  enemyCombatants: [
    {
      ...normalAttackApplyState.enemyCombatants[0],
      currentHp: 1,
    },
  ],
};
const oneActionVictoryQueue = [
  {
    actorId: oneActionVictoryState.playerCombatants[0].instanceId,
    action: {
      command: "attack",
      actorId: oneActionVictoryState.playerCombatants[0].instanceId,
      targetId: oneActionVictoryState.enemyCombatants[0].instanceId,
    },
  },
  twoEntryQueue[1],
];
const oneActionVictoryResult = advanceBattleActionResolution({
  state: oneActionVictoryState,
  queue: oneActionVictoryQueue,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("advanceBattleActionResolution should apply battle result after one action", oneActionVictoryResult.state.result.status === "victory");
assertScenario("advanceBattleActionResolution should append victory log after action logs", oneActionVictoryResult.state.logs.at(-1)?.type === "victory");
assertScenario("advanceBattleActionResolution should leave later queue entries after victory", oneActionVictoryResult.remainingQueue.length === 1);
assertScenario("advanceBattleActionResolution should not end turn after victory", oneActionVictoryResult.state.turnNumber === oneActionVictoryState.turnNumber);

expectThrows("resolveNextBattleAction should reject empty queue", () =>
  resolveNextBattleAction({
    state: normalAttackApplyState,
    queue: [],
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("resolveNextBattleAction should reject missing actor", () =>
  resolveNextBattleAction({
    state: normalAttackApplyState,
    queue: [
      {
        actorId: "missing_actor",
        action: {
          command: "attack",
          actorId: "missing_actor",
          targetId: normalAttackDefender.instanceId,
        },
      },
    ],
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("resolveNextBattleAction should reject missing target", () =>
  resolveNextBattleAction({
    state: normalAttackApplyState,
    queue: [
      {
        actorId: normalAttackAttacker.instanceId,
        action: {
          command: "attack",
          actorId: normalAttackAttacker.instanceId,
          targetId: "missing_target",
        },
      },
    ],
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("resolveNextBattleAction should reject non-action-resolution phase", () =>
  resolveNextBattleAction({
    state: {
      ...normalAttackApplyState,
      phase: "command-selection",
    },
    queue: normalAttackQueue,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("resolveNextBattleAction should reject already guarding actor", () =>
  resolveNextBattleAction({
    state: guardedState,
    queue: guardQueue,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("resolveNextBattleAction should reject guard action with target fields", () =>
  resolveNextBattleAction({
    state: normalAttackApplyState,
    queue: [
      {
        actorId: normalAttackAttacker.instanceId,
        action: {
          command: "guard",
          actorId: normalAttackAttacker.instanceId,
          targetId: normalAttackDefender.instanceId,
        },
      },
    ],
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("resolveNextBattleAction should reject move actions without move definitions", () =>
  resolveNextBattleAction({
    state: resolveMoveState,
    queue: resolveMoveQueue,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("resolveNextBattleAction should reject damage move with insufficient SP", () =>
  resolveNextBattleAction({
    state: {
      ...resolveMoveState,
      playerCombatants: [
        {
          ...resolveMoveActor,
          currentSp: resolveDamageMoveDefinition.spCost - 1,
        },
        resolveMoveState.playerCombatants[1],
        resolveMoveState.playerCombatants[2],
      ],
    },
    queue: resolveMoveQueue,
    moveDefinitions: resolveMoveDefinitions,
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("resolveNextBattleAction should reject heal move with insufficient SP", () =>
  resolveNextBattleAction({
    state: {
      ...resolveHealState,
      playerCombatants: [
        {
          ...resolveHealActor,
          currentSp: resolveHealMoveDefinition.spCost - 1,
        },
        resolveHealTarget,
        resolveHealState.playerCombatants[2],
      ],
    },
    queue: resolveHealQueue,
    moveDefinitions: resolveHealDefinitions,
  }),
);
expectThrows("resolveNextBattleAction should reject self heal targeting another combatant", () =>
  resolveNextBattleAction({
    state: resolveSelfHealState,
    queue: [
      {
        actorId: resolveSelfHealActor.instanceId,
        action: {
          command: "move",
          actorId: resolveSelfHealActor.instanceId,
          moveId: resolveSelfHealMoveDefinition.id,
          targetIds: [healTarget.instanceId],
        },
      },
    ],
    moveDefinitions: [...moveDefinitions, resolveSelfHealMoveDefinition],
  }),
);
expectThrows("resolveNextBattleAction should reject heal targeting enemies", () =>
  resolveNextBattleAction({
    state: resolveHealState,
    queue: [
      {
        actorId: resolveHealActor.instanceId,
        action: {
          command: "move",
          actorId: resolveHealActor.instanceId,
          moveId: resolveHealMoveDefinition.id,
          targetIds: [normalAttackDefender.instanceId],
        },
      },
    ],
    moveDefinitions: resolveHealDefinitions,
  }),
);
expectThrows("resolveNextBattleAction should reject resting heal targets", () =>
  resolveNextBattleAction({
    state: {
      ...resolveHealState,
      playerCombatants: [
        resolveHealActor,
        {
          ...resolveHealTarget,
          rest: {
            isResting: true,
            remainingTurns: 2,
          },
        },
        resolveHealState.playerCombatants[2],
      ],
    },
    queue: resolveHealQueue,
    moveDefinitions: resolveHealDefinitions,
  }),
);
expectThrows("resolveNextBattleAction should reject all-ally heal moves for now", () =>
  resolveNextBattleAction({
    state: resolveHealState,
    queue: [
      {
        actorId: resolveHealActor.instanceId,
        action: {
          command: "move",
          actorId: resolveHealActor.instanceId,
          moveId: "move_validation_resolve_all_heal",
          targetIds: [resolveHealTarget.instanceId],
        },
      },
    ],
    moveDefinitions: [
      ...moveDefinitions,
      {
        ...resolveHealMoveDefinition,
        id: "move_validation_resolve_all_heal",
        target: "allAllies",
      },
    ],
  }),
);
expectThrows("resolveNextBattleAction should reject move actions with multiple targets for now", () =>
  resolveNextBattleAction({
    state: resolveHealState,
    queue: [
      {
        actorId: resolveHealActor.instanceId,
        action: {
          command: "move",
          actorId: resolveHealActor.instanceId,
          moveId: resolveHealMoveDefinition.id,
          targetIds: [resolveHealTarget.instanceId, resolveHealState.playerCombatants[2].instanceId],
        },
      },
    ],
    moveDefinitions: resolveHealDefinitions,
  }),
);
const expectUnsupportedResolvedMoveCategory = (label, move) => {
  expectThrows(`resolveNextBattleAction should reject ${label} moves`, () =>
    resolveNextBattleAction({
      state: {
        ...resolveMoveState,
        playerCombatants: [
          {
            ...resolveMoveActor,
            currentSp: Math.max(resolveMoveActor.currentSp, move.spCost + 1),
            maxSp: Math.max(resolveMoveActor.maxSp, move.spCost + 1),
            knownMoveIds: [move.id],
          },
          resolveMoveState.playerCombatants[1],
          resolveMoveState.playerCombatants[2],
        ],
      },
      queue: [
        {
          actorId: resolveMoveActor.instanceId,
          action: {
            command: "move",
            actorId: resolveMoveActor.instanceId,
            moveId: move.id,
            targetIds: [resolveMoveState.enemyCombatants[0].instanceId],
          },
        },
      ],
      moveDefinitions: [...moveDefinitions, move],
      hitRoll: 0,
      damageRoll: 0.5,
    }),
  );
};
expectUnsupportedResolvedMoveCategory("hybrid", {
  ...hybridMoveForCategory,
  id: "move_validation_resolve_hybrid",
});
const surrenderQueue = [
  {
    actorId: normalAttackAttacker.instanceId,
    action: {
      command: "surrender",
      actorId: normalAttackAttacker.instanceId,
    },
  },
  {
    actorId: normalAttackApplyState.enemyCombatants[0].instanceId,
    action: {
      command: "attack",
      actorId: normalAttackApplyState.enemyCombatants[0].instanceId,
      targetId: normalAttackAttacker.instanceId,
    },
  },
];
const surrenderStateBefore = asJson(normalAttackApplyState);
const surrenderQueueBefore = asJson(surrenderQueue);
const resolvedSurrenderAction = resolveNextBattleAction({
  state: normalAttackApplyState,
  queue: surrenderQueue,
  hitRoll: 0,
  damageRoll: 0.5,
});
assertScenario("resolveNextBattleAction should resolve surrender actions in normal battles", resolvedSurrenderAction.state.result.status === "surrendered" && resolvedSurrenderAction.state.phase === "surrendered");
assertScenario("surrender action should append exactly one dedicated log", resolvedSurrenderAction.state.logs.length === normalAttackApplyState.logs.length + 1 && resolvedSurrenderAction.state.logs.at(-1)?.type === "surrendered");
assertScenario("surrender action should not consume following queue actions", resolvedSurrenderAction.remainingQueue.length === 1 && resolvedSurrenderAction.remainingQueue[0].actorId === surrenderQueue[1].actorId);
assertScenario("surrender action should not change HP or SP", resolvedSurrenderAction.state.playerCombatants[0].currentHp === normalAttackApplyState.playerCombatants[0].currentHp && resolvedSurrenderAction.state.playerCombatants[0].currentSp === normalAttackApplyState.playerCombatants[0].currentSp);
assertScenario("surrender action should not mutate state or queue", asJson(normalAttackApplyState) === surrenderStateBefore && asJson(surrenderQueue) === surrenderQueueBefore);
expectThrows("resolveNextBattleAction should reject mismatched queue entry actors", () =>
  resolveNextBattleAction({
    state: normalAttackApplyState,
    queue: [
      {
        actorId: normalAttackAttacker.instanceId,
        action: {
          command: "attack",
          actorId: normalAttackApplyState.playerCombatants[1].instanceId,
          targetId: normalAttackDefender.instanceId,
        },
      },
    ],
    hitRoll: 0,
    damageRoll: 0.5,
  }),
);
expectThrows("resolveNextBattleAction should reject invalid hitRoll", () =>
  resolveNextBattleAction({
    state: normalAttackApplyState,
    queue: normalAttackQueue,
    hitRoll: 1,
    damageRoll: 0.5,
  }),
);
expectThrows("resolveNextBattleAction should reject invalid damageRoll", () =>
  resolveNextBattleAction({
    state: normalAttackApplyState,
    queue: normalAttackQueue,
    hitRoll: 0,
    damageRoll: -0.1,
  }),
);
assertScenario("resolveNextBattleAction error cases should not mutate BattleState", asJson(normalAttackApplyState) === normalAttackQueueStateBefore);
assertScenario("resolveNextBattleAction error cases should not mutate queue", asJson(normalAttackQueue) === normalAttackQueueBefore);

const removedLastAction = removeLastPlayerBattleAction(afterThirdMove);
assertScenario("removeLastPlayerBattleAction should remove one player action", removedLastAction.selectedActions.length === 2);
assertScenario(
  "removed action should make third player selectable again",
  getNextPlayerCombatantToSelect(removedLastAction)?.instanceId === commandState.playerCombatants[2].instanceId,
);
assertScenario("removeLastPlayerBattleAction should not mutate input state", afterThirdMove.selectedActions.length === 3);
assertScenario("removeLastPlayerBattleAction should return original state when no player action exists", removeLastPlayerBattleAction(commandState) === commandState);

const viewModelWithReservations = getBattleViewModel(afterFirstAttack, moveDefinitions);
assertScenario(
  "ViewModel should expose reserved action labels",
  typeof viewModelWithReservations.playerCombatants[0].reservedActionLabel === "string" &&
    viewModelWithReservations.playerCombatants[0].reservedActionLabel.length > 0,
);
assertScenario(
  "ViewModel should expose current command actor",
  viewModelWithReservations.playerCombatants[1].isCurrentCommandActor === true,
);
assertScenario(
  "ViewModel should expose player action reservation list",
  viewModelWithReservations.playerActionReservations[0]?.actorId === afterFirstAttack.selectedActions[0]?.actorId &&
    viewModelWithReservations.playerActionReservations[0]?.label.length > 0,
);

expectThrows("player action selection should reject intro phase", () =>
  selectPlayerBattleAction(state, firstAttackAction, moveDefinitions),
);
expectThrows("enemy actor should be rejected", () =>
  selectPlayerBattleAction(
    commandState,
    {
      command: "attack",
      actorId: commandState.enemyCombatants[0].instanceId,
      targetId: commandState.enemyCombatants[1].instanceId,
    },
    moveDefinitions,
  ),
);
expectThrows("unknown actor should be rejected", () =>
  selectPlayerBattleAction(
    commandState,
    {
      command: "guard",
      actorId: "missing_player",
    },
    moveDefinitions,
  ),
);
expectThrows("resting actor should be rejected", () =>
  selectPlayerBattleAction(
    restingPlayerState,
    {
      command: "guard",
      actorId: restingPlayerState.playerCombatants[0].instanceId,
    },
    moveDefinitions,
  ),
);
expectThrows("selection order violation should be rejected", () =>
  selectPlayerBattleAction(
    commandState,
    {
      command: "guard",
      actorId: commandState.playerCombatants[1].instanceId,
    },
    moveDefinitions,
  ),
);
expectThrows("invalid attack target should be rejected", () =>
  selectPlayerBattleAction(
    commandState,
    {
      command: "attack",
      actorId: commandState.playerCombatants[0].instanceId,
      targetId: commandState.playerCombatants[1].instanceId,
    },
    moveDefinitions,
  ),
);
const restingTargetState = {
  ...commandState,
  enemyCombatants: commandState.enemyCombatants.map((combatant, index) =>
    index === 0
      ? {
          ...combatant,
          rest: {
            isResting: true,
            remainingTurns: 2,
          },
        }
      : combatant,
  ),
};
expectThrows("resting attack target should be rejected", () =>
  selectPlayerBattleAction(
    restingTargetState,
    {
      command: "attack",
      actorId: restingTargetState.playerCombatants[0].instanceId,
      targetId: restingTargetState.enemyCombatants[0].instanceId,
    },
    moveDefinitions,
  ),
);
expectThrows("unknown move should be rejected", () =>
  selectPlayerBattleAction(
    commandState,
    {
      command: "move",
      actorId: commandState.playerCombatants[0].instanceId,
      moveId: "move_missing",
      targetIds: [commandState.enemyCombatants[0].instanceId],
    },
    moveDefinitions,
  ),
);
const unlearnedMove = moveDefinitions.find((move) => !commandState.playerCombatants[0].knownMoveIds.includes(move.id));
expectThrows("unlearned move should be rejected", () =>
  selectPlayerBattleAction(
    commandState,
    {
      command: "move",
      actorId: commandState.playerCombatants[0].instanceId,
      moveId: unlearnedMove.id,
      targetIds: [commandState.enemyCombatants[0].instanceId],
    },
    moveDefinitions,
  ),
);
expectThrows("target count mismatch should be rejected", () =>
  selectPlayerBattleAction(
    commandState,
    {
      command: "move",
      actorId: commandState.playerCombatants[0].instanceId,
      moveId: commandState.playerCombatants[0].knownMoveIds[0],
      targetIds: [commandState.enemyCombatants[0].instanceId, commandState.enemyCombatants[1].instanceId],
    },
    moveDefinitions,
  ),
);
const costlyMove = moveDefinitions.find((move) => move.spCost > 0 && move.target === "singleEnemy");
const lowSpMoveState = {
  ...commandState,
  playerCombatants: [
    {
      ...commandState.playerCombatants[0],
      currentSp: 0,
      knownMoveIds: [...commandState.playerCombatants[0].knownMoveIds, costlyMove.id],
    },
    ...commandState.playerCombatants.slice(1),
  ],
};
expectThrows("not enough SP should be rejected", () =>
  selectPlayerBattleAction(
    lowSpMoveState,
    {
      command: "move",
      actorId: lowSpMoveState.playerCombatants[0].instanceId,
      moveId: costlyMove.id,
      targetIds: [lowSpMoveState.enemyCombatants[0].instanceId],
    },
    moveDefinitions,
  ),
);
expectThrows("boss battle surrender should be rejected", () =>
  selectPlayerBattleAction(
    beginPlayerCommandSelection(bossState),
    {
      command: "surrender",
      actorId: bossState.playerCombatants[0].instanceId,
    },
    moveDefinitions,
  ),
);
expectThrows("boss battle surrender should be rejected by result application", () =>
  applyBattleSurrenderResult({
    state: beginPlayerCommandSelection(bossState),
    actorId: bossState.playerCombatants[0].instanceId,
  }),
);
expectThrows("boss battle surrender should be rejected by action resolution", () =>
  resolveNextBattleAction({
    state: {
      ...beginPlayerCommandSelection(bossState),
      phase: "action-resolution",
    },
    queue: [
      {
        actorId: bossState.playerCombatants[0].instanceId,
        action: {
          command: "surrender",
          actorId: bossState.playerCombatants[0].instanceId,
        },
      },
    ],
  }),
);
expectThrows("duplicate actor reservation should be rejected", () =>
  selectPlayerBattleAction(afterFirstAttack, firstAttackAction, moveDefinitions),
);

const {
  FOOD_TOWN_COLLIDERS,
  FOOD_TOWN_OUTER_RADIUS,
  canOccupyFoodTownPoint,
  getNearestFoodTownInteractionTarget,
  normalizeFoodTownMovement,
  resolveFoodTownMovement,
} = foodTownMovementModule;
const normalizedDiagonalTownMove = normalizeFoodTownMovement({ x: 1, z: 1 });
assertScenario(
  "Food Town diagonal movement should be normalized",
  Math.abs(Math.hypot(normalizedDiagonalTownMove.x, normalizedDiagonalTownMove.z) - 1) < 0.000001,
);
assertScenario(
  "Food Town zero movement should stay zero",
  asJson(normalizeFoodTownMovement({ x: 0, z: 0 })) === asJson({ x: 0, z: 0 }),
);
assertScenario(
  "Food Town outer boundary should reject outside points",
  canOccupyFoodTownPoint({ x: FOOD_TOWN_OUTER_RADIUS + 1, z: 0 }) === false,
);
assertScenario(
  "Food Town building colliders should reject occupied points",
  canOccupyFoodTownPoint({ x: 0, z: 0 }, FOOD_TOWN_COLLIDERS) === false,
);
const blockedByPotMovement = resolveFoodTownMovement({
  current: { x: 0, z: 2.2 },
  next: { x: 0, z: 0 },
});
assertScenario(
  "Food Town movement should not pass through the cooking pot collider",
  asJson(blockedByPotMovement) === asJson({ x: 0, z: 2.2 }),
);
const blockedByOuterBoundaryMovement = resolveFoodTownMovement({
  current: { x: FOOD_TOWN_OUTER_RADIUS - 1, z: 0 },
  next: { x: FOOD_TOWN_OUTER_RADIUS + 2, z: 0 },
});
assertScenario(
  "Food Town movement should not pass through the town outer boundary",
  asJson(blockedByOuterBoundaryMovement) === asJson({ x: FOOD_TOWN_OUTER_RADIUS - 1, z: 0 }),
);
const nearbyFoodTownFacilities = [
  { id: "far", position: { x: 5, z: 0 }, interactionRadius: 6 },
  { id: "near", position: { x: 1, z: 0 }, interactionRadius: 2 },
  { id: "outside", position: { x: 10, z: 0 }, interactionRadius: 1 },
];
assertScenario(
  "Food Town interaction should choose only the nearest reachable facility",
  getNearestFoodTownInteractionTarget({ x: 0, z: 0 }, nearbyFoodTownFacilities)?.id === "near",
);
assertScenario(
  "Food Town interaction should return null away from every facility",
  getNearestFoodTownInteractionTarget({ x: 20, z: 0 }, nearbyFoodTownFacilities) === null,
);

console.log("Battle foundation validation report");
console.log("");
console.log(`Food definitions: ${foodCatalog.length}`);
console.log(`Move definitions: ${moveDefinitions.length}`);
console.log(`Experience tables: ${experienceTables.length}`);
console.log(`Growth curves: ${growthCurves.length}`);
console.log(`Battle validation issues: ${errors.length}`);

if (errors.length > 0) {
  console.log("");
  for (const error of errors) console.log(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log("");
  console.log("Battle foundation validation passed.");
}
