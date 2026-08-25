import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { installRealtimeTsLoader, repoRoot } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);

const { createDungeonBattleRequest, createStageBattleRequest } = require("../features/battle/logic/battleNavigation.ts");
const { createBattleSession } = require("../features/battle/logic/battleSession.ts");
const { createExplorationBattleRequest, createExplorationBattleStartDefinition } = require("../features/exploration/logic/explorationBattleGateway.ts");
const { experienceTables } = require("../features/food/data/experienceTables.ts");
const { foodCatalog } = require("../features/food/data/foods.ts");

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const dungeonNormal = createBattleSession(createDungeonBattleRequest({
  dungeonId: "sakura-road",
  encounterId: "sakura-road-normal-1",
  enemySymbolId: "validator-normal",
  mapId: "sakura-road-1",
  playerPosition: [0, 0, 0],
}));
check(dungeonNormal.battleEngine === "realtime", "Dungeon normal encounter should be realtime.");

const stageEnemy = createBattleSession(createStageBattleRequest({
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
check(stageEnemy.battleEngine === "realtime", "Stage enemy-symbol encounter should be realtime.");

const sparring = createBattleSession(createStageBattleRequest({
  battleSource: "sparring",
  encounterId: "sakura-town-prince-ra-first-battle",
  enemySymbolId: "sakura-town-prince-ra",
  mapId: "sakura-town",
  playerPosition: [0, 0, 0],
  stageId: "sakura-stage",
  defeatedEnemySymbolIds: [],
  defeatedBossGateIds: [],
  openedChestIds: [],
  sparringVictoryIds: [],
}));
check(sparring.battleEngine === "realtime", "NPC / sparring battle should be realtime.");
check(sparring.rewardDefinition.partyExperience === 0 && sparring.rewardDefinition.earnedFe === 0, "Prince Ra reward should remain unchanged.");

const boss = createBattleSession(createDungeonBattleRequest({
  dungeonId: "sakura-road",
  encounterId: "sakura-road-midboss-conveyor-sushi",
  enemySymbolId: "validator-boss",
  mapId: "sakura-road-3",
  playerPosition: [0, 0, 0],
}));
check(boss.battleEngine === "realtime", "Boss should be realtime after explicit migration.");
check(boss.battleContract.kind === "dungeon-first-victory-recipe", "Dungeon boss should keep first-victory recipe contract.");

const bossGate = createBattleSession(createStageBattleRequest({
  battleSource: "boss-gate",
  bossGateId: "sakura-town-premium-sushi-boss-gate",
  encounterId: "sakura-stage-boss-premium-sushi",
  enemySymbolId: "sakura-town-premium-sushi-boss-gate",
  mapId: "sakura-town",
  playerPosition: [0, 0, 0],
  stageId: "sakura-stage",
  defeatedEnemySymbolIds: [],
  defeatedBossGateIds: [],
  openedChestIds: [],
  sparringVictoryIds: [],
}));
check(bossGate.battleEngine === "realtime", "Boss-gate / Premium Sushi boss should use realtime.");
check(bossGate.battleContract.kind === "stage-boss-gate", "Boss-gate should expose a typed stage boss-gate contract.");
check(bossGate.enemyParty[0]?.foodId === "food_premium_sushi", "Premium Sushi boss food should remain food_premium_sushi.");

for (const eventId of ["area1-tutorial-battle", "area1-normal-battle", "area1-rare-battle", "area1-strong-battle"]) {
  const request = createExplorationBattleRequest(eventId);
  check(request !== null, `${eventId} should create an exploration battle request.`);
  if (!request) continue;
  const definition = createExplorationBattleStartDefinition(request, {
    experienceTables,
    foodDefinitions: foodCatalog,
    idPrefix: `validator-${eventId}`,
    randomSource: () => 0,
  });
  check(definition.battleStateType === "normal", `${eventId} should remain a normal battle state for realtime migration.`);
  const expectedSkillCount = eventId === "area1-tutorial-battle" ? 0 : eventId === "area1-normal-battle" ? 1 : 2;
  check(definition.enemyParty.every((enemy) => enemy.equippedSkillIds && enemy.equippedSkillIds.length === expectedSkillCount), `${eventId} enemies should receive the Chapter 1 formal loadout count.`);
}

const appSource = fs.readFileSync(path.join(repoRoot, "app", "page.tsx"), "utf8");
const sessionSource = fs.readFileSync(path.join(repoRoot, "features", "battle", "logic", "battleSession.ts"), "utf8");

check(appSource.includes('source: "exploration",') && appSource.includes('battleEngine: "realtime"'), "Exploration battle branch should support realtime.");
check(appSource.includes('source: "dungeon-stage"') && appSource.includes('battleEngine: "realtime"'), "Dungeon-stage normal branch should support realtime.");
check(appSource.includes('battleType: stage.isBoss ? "boss" : "normal"'), "Dungeon-stage boss should use realtime with boss battle type.");
check(sessionSource.includes('request.battleSource === "enemy-symbol" || request.battleSource === "sparring" || request.battleSource === "boss-gate"'), "BattleSession should migrate stage enemy-symbol, sparring, and boss-gate through explicit policy.");

if (errors.length > 0) {
  console.error("Realtime special battle validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime special battle validation passed.");
console.log(JSON.stringify({
  realtime: ["normal encounter", "boss", "stage enemy-symbol", "sparring", "boss-gate", "premium sushi boss", "exploration", "dungeon-stage"],
  legacy: [],
}, null, 2));
