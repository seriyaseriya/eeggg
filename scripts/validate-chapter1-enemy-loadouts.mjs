import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { installRealtimeTsLoader, repoRoot } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);

const {
  getAllRealtimeSkillDefinitions,
  getRealtimeSkillDefinition,
} = require("../features/battle-realtime/data/realtimeMoves.ts");
const {
  chapter1ExplicitEnemyFormalSkillLoadouts,
  getEnemyFormalSkillLoadout,
} = require("../features/battle/data/enemyFormalSkillLoadouts.ts");
const { createBattleSession } = require("../features/battle/logic/battleSession.ts");
const {
  createDungeonBattleRequest,
  createStageBattleRequest,
} = require("../features/battle/logic/battleNavigation.ts");
const { createExplorationBattleRequest, createExplorationBattleStartDefinition } = require("../features/exploration/logic/explorationBattleGateway.ts");
const { experienceTables } = require("../features/food/data/experienceTables.ts");
const { foodCatalog } = require("../features/food/data/foods.ts");

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const formalSkills = getAllRealtimeSkillDefinitions().filter((skill) => skill.source === "common" || skill.source === "unique");
const formalSkillIds = new Set(formalSkills.map((skill) => skill.id));
check(formalSkillIds.size === 366, "Formal skill resolver should expose exactly 366 formal skills.");

const validateLoadout = ({ label, foodId, expectedLength, skillIds }) => {
  check(skillIds.length >= 0 && skillIds.length <= 4, `${label} should equip 0 to 4 skills.`);
  check(new Set(skillIds).size === skillIds.length, `${label} should not duplicate SkillIds.`);
  if (expectedLength !== undefined) check(skillIds.length === expectedLength, `${label} should equip ${expectedLength} skills, got ${skillIds.length}.`);

  for (const skillId of skillIds) {
    const skill = getRealtimeSkillDefinition(skillId);
    check(formalSkillIds.has(skillId), `${label} should use only formal Common/Unique SkillIds: ${skillId}.`);
    check(!String(skillId).startsWith("move_common_"), `${label} should not use legacy turn MoveId: ${skillId}.`);
    if (skill?.source === "unique") {
      check(skill.foodId === foodId, `${label} unique skill must belong to ${foodId}: ${skillId} belongs to ${skill.foodId}.`);
    }
  }
};

const expectedExplicitCounts = new Map([
  ["area1-tutorial-battle:food_fish", 0],
  ["area1-tutorial-battle:food_udon", 0],
  ["area1-tutorial-battle:food_vegetables", 0],
  ["area1-normal-battle:food_white_rice", 1],
  ["area1-normal-battle:food_fish", 1],
  ["area1-normal-battle:food_udon", 1],
  ["area1-normal-battle:food_vegetables", 1],
  ["area1-rare-battle:food_white_rice", 2],
  ["area1-rare-battle:food_fish", 2],
  ["area1-rare-battle:food_udon", 2],
  ["area1-rare-battle:food_vegetables", 2],
  ["area1-strong-battle:food_chikuzenni", 2],
  ["area1-strong-battle:food_fish", 2],
  ["sakura-road-normal-1:food_white_rice", 1],
  ["sakura-road-normal-1:food_fish", 1],
  ["sakura-road-normal-1:food_udon", 1],
  ["sakura-road-normal-1:food_vegetables", 1],
  ["sakura-road-normal-2:food_white_rice", 1],
  ["sakura-road-normal-2:food_fish", 1],
  ["sakura-road-normal-2:food_udon", 1],
  ["sakura-road-normal-2:food_vegetables", 1],
  ["sakura-road-normal-2:food_chikuzenni", 2],
  ["sakura-town-prince-ra-first-battle:food_ramen", 2],
  ["sakura-town-premium-tuna-sushi-battle:food_conveyor_belt_sushi", 2],
  ["sakura-town-premium-egg-sushi-battle:food_egg_sushi", 2],
  ["sakura-town-premium-salmon-roe-sushi-battle:food_salmon_roe_sushi", 2],
  ["sakura-road-midboss-conveyor-sushi:food_conveyor_belt_sushi", 3],
  ["sakura-stage-boss-premium-sushi:food_premium_sushi", 4],
]);

for (const [key, expectedLength] of expectedExplicitCounts) {
  const [battleId, foodId] = key.split(":");
  check(Object.prototype.hasOwnProperty.call(chapter1ExplicitEnemyFormalSkillLoadouts, key), `Explicit Chapter 1 loadout missing: ${key}.`);
  const first = getEnemyFormalSkillLoadout({ battleId, battleRole: "normal", foodId });
  const second = getEnemyFormalSkillLoadout({ battleId, battleRole: "boss", foodId });
  check(first.join(",") === second.join(","), `${key} should be battleId deterministic regardless of fallback role.`);
  validateLoadout({ label: key, foodId, expectedLength, skillIds: first });
}

const dungeonCases = [
  {
    label: "sakura-road-normal-1",
    request: createDungeonBattleRequest({
      dungeonId: "sakura-road",
      encounterId: "sakura-road-normal-1",
      enemySymbolId: "validator-road-1",
      mapId: "sakura-road-1",
      playerPosition: [0, 0, 0],
      encounterRandomRolls: [0.01, 0.01],
    }),
    expectedLengths: [1],
  },
  {
    label: "sakura-road-normal-2-rare",
    request: createDungeonBattleRequest({
      dungeonId: "sakura-road",
      encounterId: "sakura-road-normal-2",
      enemySymbolId: "validator-road-2",
      mapId: "sakura-road-2",
      playerPosition: [0, 0, 0],
      encounterRandomRolls: [0.01, 0.01],
    }),
    expectedLengths: [2],
  },
  {
    label: "prince-ra",
    request: createStageBattleRequest({
      battleSource: "sparring",
      encounterId: "sakura-town-prince-ra-first-battle",
      enemySymbolId: "validator-prince-ra",
      mapId: "sakura-residential-area",
      playerPosition: [0, 0, 0],
      stageId: "sakura-town",
      defeatedEnemySymbolIds: [],
      defeatedBossGateIds: [],
      openedChestIds: [],
      sparringVictoryIds: [],
    }),
    expectedLengths: [2],
  },
  {
    label: "premium-sushi-boss",
    request: createStageBattleRequest({
      battleSource: "boss-gate",
      bossGateId: "sakura-town-premium-sushi-boss-gate",
      encounterId: "sakura-stage-boss-premium-sushi",
      enemySymbolId: "validator-premium-sushi",
      mapId: "sakura-castle",
      playerPosition: [0, 0, 0],
      stageClearDefinitionId: "sakura-stage-main-clear",
      stageId: "sakura-town",
      defeatedEnemySymbolIds: [],
      defeatedBossGateIds: [],
      openedChestIds: [],
      sparringVictoryIds: [],
    }),
    expectedLengths: [4],
  },
];

for (const testCase of dungeonCases) {
  const session = createBattleSession(testCase.request);
  check(session.battleEngine === "realtime", `${testCase.label} should use realtime engine.`);
  check(session.enemyParty.length === testCase.expectedLengths.length, `${testCase.label} enemy count should remain stable.`);
  session.enemyParty.forEach((enemy, index) => {
    validateLoadout({
      label: `${testCase.label}[${index}]`,
      foodId: enemy.foodId,
      expectedLength: testCase.expectedLengths[index],
      skillIds: enemy.equippedSkillIds ?? [],
    });
  });
  if (testCase.label === "prince-ra") {
    check(session.enemyParty[0]?.foodId === "food_ramen", "Prince Ra should remain food_ramen.");
    check(session.enemyParty[0]?.experience === 86, "Prince Ra should keep Lv4-ish experience 86.");
    check(session.rewardDefinition.partyExperience === 0 && session.rewardDefinition.earnedFe === 0, "Prince Ra reward should remain 0 EXP / 0 FE.");
  }
}

for (const eventId of ["area1-tutorial-battle", "area1-normal-battle", "area1-rare-battle", "area1-strong-battle"]) {
  const request = createExplorationBattleRequest(eventId);
  check(Boolean(request), `${eventId} should create an exploration battle request.`);
  if (!request) continue;
  const startDefinition = createExplorationBattleStartDefinition(request, {
    experienceTables,
    foodDefinitions: foodCatalog,
    idPrefix: `validator-${eventId}`,
    randomSource: () => 0,
  });
  const expectedLength = eventId === "area1-tutorial-battle" ? 0 : eventId === "area1-normal-battle" ? 1 : 2;
  for (const enemy of startDefinition.enemyParty) {
    validateLoadout({
      label: `${eventId}:${enemy.foodId}`,
      foodId: enemy.foodId,
      expectedLength,
      skillIds: enemy.equippedSkillIds ?? [],
    });
  }
}

const productionAdapterSource = readFileSync(resolve(repoRoot, "features/battle-realtime/logic/realtimeProductionAdapter.ts"), "utf8");
check(!productionAdapterSource.includes("fallback") && !productionAdapterSource.includes("getDefaultFormalSkill"), "Production adapter should not contain fallback skill equipment.");

if (errors.length > 0) {
  console.error("Chapter 1 enemy loadout validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Chapter 1 enemy loadout validation passed.");
console.log(JSON.stringify({
  formalSkills: formalSkillIds.size,
  explicitLoadouts: Object.keys(chapter1ExplicitEnemyFormalSkillLoadouts).length,
  checkedExplicit: expectedExplicitCounts.size,
}, null, 2));
