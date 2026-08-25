import { createRequire } from "node:module";
import { installRealtimeTsLoader } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);

const { createDungeonBattleRequest, createStageBattleRequest } = require("../features/battle/logic/battleNavigation.ts");
const { createBattleSession } = require("../features/battle/logic/battleSession.ts");
const { createBattleRewardSummary } = require("../features/battle/logic/createBattleRewardSummary.ts");
const {
  applyBattleRewardResultToPlayerSaveData,
  createBattleRewardResultFromSummary,
} = require("../features/save/logic/applyBattleRewardSummaryToSave.ts");
const { applyRecipeRewardsToPlayerSaveData } = require("../features/save/logic/applyRecipeRewardsToSave.ts");
const { createInitialPlayerSaveData } = require("../features/save/logic/createInitialPlayerSaveData.ts");
const { savePlayerSaveData } = require("../features/save/storage/playerSaveStorage.ts");
const { createStageClearResult } = require("../features/stage-clear/logic/createStageClearResult.ts");
const { getSakuraStageClearDefinitionById } = require("../features/sakura-stage/logic/sakuraStageClearDefinition.ts");
const {
  SAKURA_TOWN_CHICKEN_RECIPE_ID,
  SAKURA_TOWN_PHASE3_FLAG_IDS,
  SAKURA_TOWN_PRINCE_RA_FIRST_BATTLE_ENCOUNTER_ID,
  SAKURA_TOWN_PRINCE_RA_NPC_ID,
  SAKURA_TOWN_PREMIUM_SUSHI_BOSS_ENCOUNTER_ID,
  SAKURA_TOWN_PREMIUM_SUSHI_BOSS_GATE_ID,
  applySakuraTownPremiumSushiBossVictoryFlags,
} = require("../features/sakura-stage/logic/sakuraTownStoryProgress.ts");
const { foodCatalog } = require("../features/food/data/foods.ts");
const { experienceTables } = require("../features/food/data/experienceTables.ts");
const { sampleEvolutionRules, sampleRecipeDefinitions } = require("../features/cooking/data/recipes.ts");
const { saveId, foodInstanceId } = require("../features/game/types/ids.ts");
const { getRealtimeSkillDefinition } = require("../features/battle-realtime/data/realtimeMoves.ts");

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const createMemoryStorage = () => ({
  _writeCount: 0,
  data: new Map(),
  getItem(key) {
    return this.data.get(key) ?? null;
  },
  setItem(key, value) {
    this._writeCount += 1;
    this.data.set(key, value);
  },
  removeItem(key) {
    this.data.delete(key);
  },
});

const createSaveData = () => createInitialPlayerSaveData({
  saveId: saveId("save_realtime_boss_validation"),
  heroName: "タマゴゥ！",
  heroInstanceId: foodInstanceId("validation-hero"),
  createdAt: "2026-08-22T00:00:00.000Z",
});

const assertFormalLoadout = (session, label) => {
  for (const enemy of session.enemyParty) {
    check(Array.isArray(enemy.equippedSkillIds), `${label} enemy should define equippedSkillIds.`);
    check((enemy.equippedSkillIds ?? []).length <= 4, `${label} enemy loadout should stay within 4 slots.`);
    check(new Set(enemy.equippedSkillIds ?? []).size === (enemy.equippedSkillIds ?? []).length, `${label} enemy loadout should not duplicate skills.`);
    for (const skillId of enemy.equippedSkillIds ?? []) {
      const skill = getRealtimeSkillDefinition(skillId);
      check(Boolean(skill), `${label} loadout should reference known formal skill: ${String(skillId)}.`);
      check(skill?.source === "common" || skill?.source === "unique", `${label} loadout should use formal common/unique skill: ${String(skillId)}.`);
      check(!String(skillId).startsWith("move_common_"), `${label} loadout must not use legacy MoveId: ${String(skillId)}.`);
      if (skill?.source === "unique") {
        check(skill.foodId === enemy.foodId, `${label} unique skill ${String(skillId)} should match enemy FoodId ${String(enemy.foodId)}.`);
      }
    }
  }
};

const dungeonBoss = createBattleSession(createDungeonBattleRequest({
  dungeonId: "sakura-road",
  encounterId: "sakura-road-midboss-conveyor-sushi",
  enemySymbolId: "validator-dungeon-boss",
  mapId: "sakura-road-3",
  playerPosition: [0, 0, 0],
}));
check(dungeonBoss.battleEngine === "realtime", "Dungeon boss should use realtime.");
check(dungeonBoss.battleStateType === "boss", "Dungeon boss should keep boss battle type.");
check(dungeonBoss.battleContract.kind === "dungeon-first-victory-recipe", "Dungeon boss should keep first-victory recipe battle contract.");
check(dungeonBoss.battleContract.specialReward === "first-victory-recipe", "Dungeon boss should keep first-victory recipe special reward outside BattleScreen.");
check(dungeonBoss.firstVictoryRecipeId === "recipe_food_vinegared-rice", "Dungeon boss first victory recipe should remain unchanged.");
assertFormalLoadout(dungeonBoss, "Dungeon boss");

const bossGate = createBattleSession(createStageBattleRequest({
  battleSource: "boss-gate",
  bossGateId: SAKURA_TOWN_PREMIUM_SUSHI_BOSS_GATE_ID,
  encounterId: SAKURA_TOWN_PREMIUM_SUSHI_BOSS_ENCOUNTER_ID,
  enemySymbolId: SAKURA_TOWN_PREMIUM_SUSHI_BOSS_GATE_ID,
  mapId: "sakura-castle",
  playerPosition: [0, 0, 0],
  stageClearDefinitionId: "sakura-stage-clear",
  stageId: "sakura-stage",
  defeatedEnemySymbolIds: [],
  defeatedBossGateIds: [],
  openedChestIds: [],
  sparringVictoryIds: [],
}));
check(bossGate.battleEngine === "realtime", "Boss-gate should use realtime.");
check(bossGate.battleContract.kind === "stage-boss-gate", "Boss-gate should expose a typed boss-gate battle contract.");
check(bossGate.battleContract.specialReward === "stage-completion", "Boss-gate should keep stage-completion special reward contract.");
check(bossGate.battleContract.victoryProgression === "mark-boss-gate-defeated", "Boss-gate should mark gate defeated only through victory contract.");
check(bossGate.enemyParty.length === 1 && bossGate.enemyParty[0].foodId === "food_premium_sushi", "Premium Sushi boss should remain one food_premium_sushi enemy.");
assertFormalLoadout(bossGate, "Premium Sushi boss");

const stageClearDefinition = getSakuraStageClearDefinitionById("sakura-stage-clear");
const saveData = createSaveData();
const victoryResult = { outcome: "victory", savedPlayerSaveData: saveData };
const defeatResult = { outcome: "defeat", savedPlayerSaveData: saveData };
const surrenderResult = { outcome: "surrendered", savedPlayerSaveData: saveData };
check(createStageClearResult({ battleCompletionResult: victoryResult, battleDefinition: bossGate, stageClearDefinition }) !== null, "Boss-gate victory should create stage clear result.");
check(createStageClearResult({ battleCompletionResult: defeatResult, battleDefinition: bossGate, stageClearDefinition }) === null, "Boss-gate defeat should not create stage clear result.");
check(createStageClearResult({ battleCompletionResult: surrenderResult, battleDefinition: bossGate, stageClearDefinition }) === null, "Boss-gate surrender should not create stage clear result.");

const storage = createMemoryStorage();
const normalRewardSummary = createBattleRewardSummary({
  battleResult: { status: "victory" },
  rewardDefinition: bossGate.rewardDefinition,
});
check(normalRewardSummary?.earnedFe === 150 && normalRewardSummary.partyExperience === 240, "Premium Sushi normal battle reward should remain unchanged.");
const normalRewardResult = createBattleRewardResultFromSummary({
  saveData,
  partyInstanceIds: saveData.partyInstanceIds,
  rewardSummary: normalRewardSummary,
  foodDefinitions: foodCatalog,
  experienceTables,
  evolutionRules: sampleEvolutionRules,
});
const afterNormalReward = applyBattleRewardResultToPlayerSaveData({
  saveData,
  rewardSummary: normalRewardSummary,
  rewardResult: normalRewardResult,
});
const savedAfterNormalReward = savePlayerSaveData({
  saveData: afterNormalReward,
  updatedAt: "2026-08-22T00:01:00.000Z",
  storage,
});
check(storage._writeCount === 1, "Premium Sushi normal reward should save exactly once.");

const afterSpecialFlags = applySakuraTownPremiumSushiBossVictoryFlags({ saveData: savedAfterNormalReward });
const afterSpecialRecipe = applyRecipeRewardsToPlayerSaveData({
  saveData: afterSpecialFlags,
  recipeDefinitions: sampleRecipeDefinitions,
  recipeIds: [SAKURA_TOWN_CHICKEN_RECIPE_ID],
});
const savedAfterSpecial = savePlayerSaveData({
  saveData: afterSpecialRecipe,
  updatedAt: "2026-08-22T00:02:00.000Z",
  storage,
});
check(storage._writeCount === 2, "Premium Sushi special reward / story save should occur exactly once after normal reward.");
check(savedAfterSpecial.storyProgress.flags[SAKURA_TOWN_PHASE3_FLAG_IDS.premiumSushiDefeated] === true, "Premium Sushi victory should set defeated flag.");
check(savedAfterSpecial.storyProgress.flags[SAKURA_TOWN_PHASE3_FLAG_IDS.mozzarellaIntroductionLetter] === true, "Premium Sushi victory should grant mozzarella introduction letter flag.");
check(savedAfterSpecial.storyProgress.flags[SAKURA_TOWN_PHASE3_FLAG_IDS.chickenRecipe] === true, "Premium Sushi victory should grant chicken recipe flag.");
check(savedAfterSpecial.storyProgress.flags[SAKURA_TOWN_PHASE3_FLAG_IDS.portUnlocked] === true, "Premium Sushi victory should unlock port flag.");
check(savedAfterSpecial.recipeMapProgress.unlockedLocationIds.includes("port"), "Premium Sushi victory should unlock port location.");
const duplicateSpecial = applyRecipeRewardsToPlayerSaveData({
  saveData: applySakuraTownPremiumSushiBossVictoryFlags({ saveData: savedAfterSpecial }),
  recipeDefinitions: sampleRecipeDefinitions,
  recipeIds: [SAKURA_TOWN_CHICKEN_RECIPE_ID],
});
check(duplicateSpecial.fe === savedAfterSpecial.fe, "Premium Sushi special victory should not re-grant FE on repeated application.");

const princeRa = createBattleSession(createStageBattleRequest({
  battleSource: "sparring",
  encounterId: SAKURA_TOWN_PRINCE_RA_FIRST_BATTLE_ENCOUNTER_ID,
  enemySymbolId: SAKURA_TOWN_PRINCE_RA_NPC_ID,
  mapId: "sakura-residential-area",
  playerPosition: [0, 0, 0],
  stageId: "sakura-stage",
  defeatedEnemySymbolIds: [],
  defeatedBossGateIds: [],
  openedChestIds: [],
  sparringVictoryIds: [],
}));
check(princeRa.battleEngine === "realtime", "Prince Ra should remain realtime.");
check(princeRa.enemyParty.length === 1, "Prince Ra should remain one enemy.");
check(princeRa.enemyParty[0].foodId === "food_ramen", "Prince Ra should remain food_ramen.");
check(princeRa.enemyParty[0].experience === 86, "Prince Ra should remain Lv4-equivalent ramen experience.");
check(princeRa.rewardDefinition.earnedFe === 0 && princeRa.rewardDefinition.partyExperience === 0, "Prince Ra should remain 0 FE / 0 EXP.");

const forcedLegacyBoss = createBattleSession(createDungeonBattleRequest({
  battleEngine: "legacy",
  dungeonId: "sakura-road",
  encounterId: "sakura-road-midboss-conveyor-sushi",
  enemySymbolId: "validator-forced-legacy-boss",
  mapId: "sakura-road-3",
  playerPosition: [0, 0, 0],
}));
check(forcedLegacyBoss.battleEngine === "legacy", "Explicit battleEngine legacy override should keep legacy coexistence available.");

if (errors.length > 0) {
  console.error("Realtime boss integration validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime boss integration validation passed.");
console.log(JSON.stringify({
  realtimeBosses: [dungeonBoss.encounterId, bossGate.encounterId],
  premiumSushiNormalReward: normalRewardSummary,
  premiumSushiSpecialFlags: [
    SAKURA_TOWN_PHASE3_FLAG_IDS.premiumSushiDefeated,
    SAKURA_TOWN_PHASE3_FLAG_IDS.mozzarellaIntroductionLetter,
    SAKURA_TOWN_PHASE3_FLAG_IDS.chickenRecipe,
    SAKURA_TOWN_PHASE3_FLAG_IDS.portUnlocked,
  ],
  princeRaRegression: {
    foodId: princeRa.enemyParty[0].foodId,
    experience: princeRa.enemyParty[0].experience,
    reward: princeRa.rewardDefinition,
  },
}, null, 2));
