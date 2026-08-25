import { createRequire } from "node:module";
import { installRealtimeTsLoader } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);

const { getAllRealtimeSkillDefinitions, getRealtimeSkillDefinition } = require("../features/battle-realtime/data/realtimeMoves.ts");
const { getEnemyFormalSkillLoadout } = require("../features/battle/data/enemyFormalSkillLoadouts.ts");
const { dungeonEncounterDefinitions } = require("../features/dungeon/data/dungeonEncounters.ts");
const { createBattleSession } = require("../features/battle/logic/battleSession.ts");
const { createDungeonBattleRequest } = require("../features/battle/logic/battleNavigation.ts");

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const formalSkillIds = new Set(
  getAllRealtimeSkillDefinitions()
    .filter((skill) => skill.source === "common" || skill.source === "unique")
    .map((skill) => skill.id),
);
check(formalSkillIds.size === 366, "Formal skill set should contain 366 skills.");

const validateLoadout = ({ foodId, label, skillIds }) => {
  check(skillIds.length <= 4, `${label} should equip at most 4 skills.`);
  check(new Set(skillIds).size === skillIds.length, `${label} should not contain duplicate SkillIds.`);
  for (const skillId of skillIds) {
    const skill = getRealtimeSkillDefinition(skillId);
    check(formalSkillIds.has(skillId), `${label} should only contain Formal SkillIds: ${skillId}.`);
    check(skill?.skillKind === "move" || skill?.skillKind === "benefit", `${label} should allow Active or Passive Formal SkillIds: ${skillId}.`);
    check(!String(skillId).startsWith("move_common_"), `${label} should not contain legacy MoveIds: ${skillId}.`);
    if (skill?.source === "unique") {
      check(skill.foodId === foodId, `${label} unique SkillId should match enemy FoodId: ${skillId} -> ${skill.foodId}, expected ${foodId}.`);
    }
  }
};

for (const role of ["normal", "strong", "npc", "boss"]) {
  for (const foodId of ["food_white_rice", "food_fish", "food_udon", "food_vegetables", "food_egg", "food_ramen", "food_premium_sushi", "food_toast", "food_conveyor_belt_sushi"]) {
    validateLoadout({
      foodId,
      label: `${role}:${foodId}`,
      skillIds: getEnemyFormalSkillLoadout({ battleRole: role, foodId }),
    });
  }
}

for (const encounter of dungeonEncounterDefinitions) {
  for (const [index, enemy] of encounter.enemies.entries()) {
    validateLoadout({
      foodId: enemy.foodId,
      label: `${encounter.id}.enemies[${index}]`,
      skillIds: enemy.equippedSkillIds ?? [],
    });
  }
  for (const [partyIndex, party] of (encounter.enemyPartyCandidates ?? []).entries()) {
    for (const [enemyIndex, enemy] of party.entries()) {
      validateLoadout({
        foodId: enemy.foodId,
        label: `${encounter.id}.enemyPartyCandidates[${partyIndex}][${enemyIndex}]`,
        skillIds: enemy.equippedSkillIds ?? [],
      });
    }
  }
  const rareParty = encounter.rareEnemyPartyCandidate?.enemies ?? [];
  for (const [enemyIndex, enemy] of rareParty.entries()) {
    validateLoadout({
      foodId: enemy.foodId,
      label: `${encounter.id}.rareEnemyPartyCandidate[${enemyIndex}]`,
      skillIds: enemy.equippedSkillIds ?? [],
    });
  }
}

const normalSession = createBattleSession(createDungeonBattleRequest({
  dungeonId: "sakura-road",
  encounterId: "sakura-road-normal-1",
  enemySymbolId: "validator-loadout",
  mapId: "sakura-road-1",
  playerPosition: [0, 0, 0],
  encounterRandomRolls: [0, 0],
}));
check(normalSession.enemyParty.every((enemy) => enemy.equippedSkillIds && enemy.equippedSkillIds.length > 0), "Migrated normal encounters should receive explicit loadouts at session creation.");

const princeRa = createBattleSession(createDungeonBattleRequest({
  dungeonId: "sakura-road",
  encounterId: "sakura-town-prince-ra-first-battle",
  enemySymbolId: "validator-prince-ra",
  mapId: "sakura-town",
  playerPosition: [0, 0, 0],
}));
check(princeRa.enemyParty.length === 1, "Prince Ra battle should keep one enemy.");
check(princeRa.enemyParty[0]?.foodId === "food_ramen", "Prince Ra should remain food_ramen.");
check(princeRa.enemyParty[0]?.experience === 86, "Prince Ra should use Lv4 ramen experience.");
validateLoadout({
  foodId: "food_ramen",
  label: "Prince Ra",
  skillIds: princeRa.enemyParty[0]?.equippedSkillIds ?? [],
});

if (errors.length > 0) {
  console.error("Enemy realtime loadout validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Enemy realtime loadout validation passed.");
console.log(JSON.stringify({
  formalSkills: formalSkillIds.size,
  roles: 4,
  checkedEncounters: dungeonEncounterDefinitions.length,
}, null, 2));
