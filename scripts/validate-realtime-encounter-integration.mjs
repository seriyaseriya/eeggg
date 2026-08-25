import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { installRealtimeTsLoader, repoRoot } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);

const { createDungeonBattleRequest, createStageBattleRequest } = require("../features/battle/logic/battleNavigation.ts");
const { createBattleSession } = require("../features/battle/logic/battleSession.ts");
const { createBattleState } = require("../features/battle/logic/createBattleState.ts");
const { beginPlayerCommandSelection } = require("../features/battle/logic/battleActionSelection.ts");
const { createBattleRewardSummary } = require("../features/battle/logic/createBattleRewardSummary.ts");
const {
  applyBattleRewardResultToPlayerSaveData,
  createBattleRewardResultFromSummary,
} = require("../features/save/logic/applyBattleRewardSummaryToSave.ts");
const {
  calculateBattleDefeatPenalty,
} = require("../features/battle/logic/calculateBattleDefeatPenalty.ts");
const {
  applyBattleDefeatPenaltyToPlayerSaveData,
} = require("../features/save/logic/applyBattleDefeatPenaltyToSave.ts");
const { createInitialPlayerSaveData } = require("../features/save/logic/createInitialPlayerSaveData.ts");
const { savePlayerSaveData } = require("../features/save/storage/playerSaveStorage.ts");
const { deserializePlayerSaveData, serializePlayerSaveData } = require("../features/save/logic/playerSaveSerialization.ts");
const { foodCatalog } = require("../features/food/data/foods.ts");
const { experienceTables } = require("../features/food/data/experienceTables.ts");
const { growthCurves } = require("../features/food/data/growthCurves.ts");
const { sampleEvolutionRules } = require("../features/cooking/data/recipes.ts");
const { sampleMoveDefinitions } = require("../features/battle/data/moves.ts");
const { saveId, foodInstanceId, skillId } = require("../features/game/types/ids.ts");
const {
  createRealtimeProductionBattleInputFromBattleDefinition,
  createRealtimeProductionCombatants,
} = require("../features/battle-realtime/logic/realtimeProductionAdapter.ts");
const {
  createExplorationBattleRequest,
  createExplorationBattleStartDefinition,
} = require("../features/exploration/logic/explorationBattleGateway.ts");

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const createMemoryStorage = () => {
  const data = new Map();
  return {
    get writeCount() {
      return [...data.keys()].filter((key) => key === "tamago-player-save").length === 0 ? 0 : this._writeCount;
    },
    _writeCount: 0,
    getItem(key) {
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      this._writeCount += 1;
      data.set(key, value);
    },
    removeItem(key) {
      data.delete(key);
    },
  };
};

const createSaveData = () => createInitialPlayerSaveData({
  saveId: saveId("save_realtime_encounter_validation"),
  heroName: "タマゴゥ！",
  heroInstanceId: foodInstanceId("validation-hero"),
  createdAt: "2026-08-22T00:00:00.000Z",
});

const createNormalDungeonRequest = () => createDungeonBattleRequest({
  dungeonId: "sakura-road",
  encounterId: "sakura-road-normal-1",
  enemySymbolId: "validator-normal",
  mapId: "sakura-road-1",
  playerPosition: [1, 0, 2],
  encounterRandomRolls: [0, 0],
});

const normalSession = createBattleSession(createNormalDungeonRequest());
check(normalSession.battleEngine === "realtime", "Normal dungeon encounter should use realtime battle engine.");
check(normalSession.returnContext.returnScene === "dungeon", "Normal dungeon encounter should keep dungeon return context.");

const bossSession = createBattleSession(createDungeonBattleRequest({
  dungeonId: "sakura-road",
  encounterId: "sakura-road-midboss-conveyor-sushi",
  enemySymbolId: "validator-boss",
  mapId: "sakura-road-3",
  playerPosition: [0, 0, 0],
}));
check(bossSession.battleEngine === "realtime", "Boss encounter should use realtime after boss migration.");
check(bossSession.battleContract.kind === "dungeon-first-victory-recipe", "Boss encounter should keep first-victory recipe contract.");

const stageEnemySession = createBattleSession(createStageBattleRequest({
  battleSource: "enemy-symbol",
  encounterId: "sakura-shopping-white-rice",
  enemySymbolId: "validator-stage-enemy",
  mapId: "sakura-shopping",
  playerPosition: [0, 0, 0],
  stageId: "sakura-stage",
  defeatedEnemySymbolIds: [],
  defeatedBossGateIds: [],
  openedChestIds: [],
  sparringVictoryIds: [],
}));
check(stageEnemySession.battleEngine === "realtime", "Normal stage enemy-symbol encounter should use realtime.");

const sparringSession = createBattleSession(createStageBattleRequest({
  battleSource: "sparring",
  encounterId: "sakura-town-prince-ra-first-battle",
  enemySymbolId: "validator-sparring",
  mapId: "sakura-town",
  playerPosition: [0, 0, 0],
  stageId: "sakura-stage",
  defeatedEnemySymbolIds: [],
  defeatedBossGateIds: [],
  openedChestIds: [],
  sparringVictoryIds: [],
}));
check(sparringSession.battleEngine === "realtime", "Sparring / NPC battle should use realtime after formal NPC loadout migration.");

const rareExplorationRequest = createExplorationBattleRequest("area1-rare-battle");
const strongExplorationRequest = createExplorationBattleRequest("area1-strong-battle");
check(rareExplorationRequest !== null, "Rare exploration battle request should exist.");
check(strongExplorationRequest !== null, "Strong exploration battle request should exist.");
const rareExplorationDefinition = rareExplorationRequest ? createExplorationBattleStartDefinition(rareExplorationRequest, {
  experienceTables,
  foodDefinitions: foodCatalog,
  idPrefix: "validator-rare-exploration",
  randomSource: () => 0,
}) : null;
const strongExplorationDefinition = strongExplorationRequest ? createExplorationBattleStartDefinition(strongExplorationRequest, {
  experienceTables,
  foodDefinitions: foodCatalog,
  idPrefix: "validator-strong-exploration",
  randomSource: () => 0,
}) : null;
check(rareExplorationDefinition?.battleStateType === "normal", "Rare exploration battle should route through realtime-capable normal battle state.");
check(strongExplorationDefinition?.battleStateType === "normal", "Strong exploration battle should route through realtime-capable normal battle state.");
check(strongExplorationDefinition?.enemyParty.every((enemy) => enemy.equippedSkillIds && enemy.equippedSkillIds.length > 0), "Strong exploration enemies should keep formal realtime loadouts.");

const forcedLegacy = createBattleSession(createDungeonBattleRequest({
  battleEngine: "legacy",
  dungeonId: "sakura-road",
  encounterId: "sakura-road-normal-1",
  enemySymbolId: "validator-forced-legacy",
  mapId: "sakura-road-1",
  playerPosition: [0, 0, 0],
}));
check(forcedLegacy.battleEngine === "legacy", "Explicit battleEngine discriminator should override default routing.");

const saveData = createSaveData();
const realtimeInput = createRealtimeProductionBattleInputFromBattleDefinition({
  battleDefinition: normalSession,
  battleId: "validator-realtime-battle",
  saveData,
});
check(realtimeInput.playerParty.length === 1 && realtimeInput.enemyParty.length === normalSession.enemyParty.length, "Realtime adapter should receive production party and encounter enemies.");
const realtimeCombatants = createRealtimeProductionCombatants(realtimeInput);
check(realtimeCombatants.some((combatant) => combatant.side === "player"), "Realtime combatants should include player side.");
check(realtimeCombatants.some((combatant) => combatant.side === "enemy"), "Realtime combatants should include enemy side.");
check(realtimeCombatants.every((combatant) => combatant.currentSp === combatant.maxSp), "Realtime encounter should start SP at max.");
check(realtimeCombatants.filter((combatant) => combatant.side === "enemy").every((combatant) => combatant.equippedSkillIds.length > 0), "Migrated realtime enemies should carry explicit formal skill loadouts.");

const legacySkillSession = {
  ...normalSession,
  enemyParty: normalSession.enemyParty.map((enemy) => ({
    ...enemy,
    equippedSkillIds: [skillId("move_common_bread_01")],
  })),
};
const legacySkillCombatants = createRealtimeProductionCombatants(createRealtimeProductionBattleInputFromBattleDefinition({
  battleDefinition: legacySkillSession,
  battleId: "validator-legacy-skill-filter",
  saveData,
}));
check(legacySkillCombatants.filter((combatant) => combatant.side === "enemy").every((combatant) => combatant.equippedSkillIds.length === 0), "Realtime adapter should reject legacy compatibility skill ids instead of fallback.");

const legacyBattleState = beginPlayerCommandSelection(createBattleState({
  battleId: "validator-legacy-boss",
  battleType: bossSession.battleStateType,
  firstSide: "player",
  playerParty: saveData.partyInstanceIds.map((instanceId) => {
    const food = saveData.ownedFoods.find((candidate) => candidate.instanceId === instanceId);
    if (!food) throw new Error("Party food missing.");
    return food;
  }),
  enemyParty: bossSession.enemyParty,
  foodDefinitions: foodCatalog,
  moveDefinitions: sampleMoveDefinitions,
  experienceTables,
  growthCurves,
}));
check(legacyBattleState.phase === "command-selection", "Legacy battle path should still create a playable command-selection state.");

const victorySummary = createBattleRewardSummary({
  battleResult: { status: "victory" },
  rewardDefinition: normalSession.rewardDefinition,
});
check(victorySummary !== null, "Victory should produce a reward summary.");
const defeatSummary = createBattleRewardSummary({
  battleResult: { status: "defeat" },
  rewardDefinition: normalSession.rewardDefinition,
});
const surrenderSummary = createBattleRewardSummary({
  battleResult: { status: "surrendered" },
  rewardDefinition: normalSession.rewardDefinition,
});
check(defeatSummary === null && surrenderSummary === null, "Defeat and surrender should not produce normal battle rewards.");

if (victorySummary) {
  const storage = createMemoryStorage();
  const rewardResult = createBattleRewardResultFromSummary({
    saveData,
    partyInstanceIds: saveData.partyInstanceIds,
    rewardSummary: victorySummary,
    foodDefinitions: foodCatalog,
    experienceTables,
    evolutionRules: sampleEvolutionRules,
  });
  const rewardedSave = applyBattleRewardResultToPlayerSaveData({
    saveData,
    rewardSummary: victorySummary,
    rewardResult,
  });
  const saved = savePlayerSaveData({
    saveData: rewardedSave,
    updatedAt: "2026-08-22T00:01:00.000Z",
    storage,
  });
  check(storage._writeCount === 1, "Victory reward save should be written exactly once.");
  check(saved.fe === saveData.fe + victorySummary.earnedFe, "Victory should apply existing FE reward formula.");
  check(saved.ownedFoods[0].experience > saveData.ownedFoods[0].experience, "Victory should apply existing EXP reward formula.");
  check(deserializePlayerSaveData(serializePlayerSaveData(saved)).fe === saved.fe, "Rewarded save should survive serialize / deserialize.");
}

const defeatStorage = createMemoryStorage();
const defeatPenalty = calculateBattleDefeatPenalty(saveData.fe);
const defeatedSave = applyBattleDefeatPenaltyToPlayerSaveData({ saveData, penaltyResult: defeatPenalty });
savePlayerSaveData({
  saveData: defeatedSave,
  updatedAt: "2026-08-22T00:02:00.000Z",
  storage: defeatStorage,
});
check(defeatStorage._writeCount === 1, "Defeat penalty save should be written exactly once.");
check(defeatedSave.fe === defeatPenalty.nextFe, "Defeat should reuse existing penalty behavior.");

const appSource = fs.readFileSync(path.join(repoRoot, "app", "page.tsx"), "utf8");
const sessionSource = fs.readFileSync(path.join(repoRoot, "features", "battle", "logic", "battleSession.ts"), "utf8");
const containerSource = fs.readFileSync(path.join(repoRoot, "features", "battle-realtime", "components", "RealtimeEncounterBattleContainer.tsx"), "utf8");
const screenSource = fs.readFileSync(path.join(repoRoot, "features", "battle-realtime", "components", "RealtimeProductionBattleScreen.tsx"), "utf8");

check(appSource.includes("RealtimeEncounterBattleContainer"), "App should render realtime encounter container for realtime battle inputs.");
check(appSource.indexOf('battleInput.battleEngine === "realtime"') < appSource.indexOf("<RealtimeEncounterBattleContainer"), "Realtime battleEngine should route to the shared production realtime container.");
check(appSource.indexOf("<RealtimeEncounterBattleContainer") < appSource.indexOf("<BattleContainer"), "Realtime presentation route should be checked before legacy BattleContainer.");
check(appSource.includes('battleEngine: "realtime"') && appSource.includes('battleEngine: "legacy"'), "App battle input should preserve typed engine discriminator.");
check(appSource.includes('source: "exploration"') && appSource.includes('battleDefinition.battleStateType === "normal"'), "Exploration normal/rare/strong realtime-capable battles should use realtime production route.");
check(sessionSource.includes("resolveBattleEngine") && sessionSource.includes('battleSource === "boss-gate"'), "BattleSession should route migrated encounter categories to realtime by explicit policy.");
check(containerSource.includes("<RealtimeProductionBattleScreen") && !containerSource.includes("<BattleContainer"), "Realtime encounter container should use the shared RealtimeProductionBattleScreen, not legacy BattleContainer.");
check(containerSource.includes("createBattleRewardSummary") && containerSource.includes("applyBattleRewardResultToPlayerSaveData"), "Realtime encounter container should reuse existing reward formula and save application.");
check(containerSource.includes("hasSavedRewardRef") && containerSource.includes("hasSavedDefeatRef"), "Realtime encounter container should guard post-battle save paths against duplicate application.");
check(screenSource.includes("resultCompletionTimerRef") && screenSource.includes("latestBattleCompleteRef"), "Realtime production screen should keep result-return timer independent from parent callback rerenders.");
check(!screenSource.includes("Returning after result presentation."), "Production result presentation should not show temporary return debug text.");
check(!screenSource.includes("Battle Complete") && !containerSource.includes("Battle Complete"), "Production realtime result UI should not show debug Battle Complete fallback text.");

if (errors.length > 0) {
  console.error("Realtime encounter integration validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime encounter integration validation passed.");
console.log(JSON.stringify({
  normalDungeonEngine: normalSession.battleEngine,
  rareExplorationState: rareExplorationDefinition?.battleStateType,
  strongExplorationState: strongExplorationDefinition?.battleStateType,
  normalStageEngine: stageEnemySession.battleEngine,
  bossEngine: bossSession.battleEngine,
  sparringEngine: sparringSession.battleEngine,
  enemySkillFallback: false,
}, null, 2));
