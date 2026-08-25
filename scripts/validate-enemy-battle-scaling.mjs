import { createRequire } from "node:module";
import { installRealtimeTsLoader } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);

const { foodCatalog } = require("../features/food/data/foods.ts");
const { foodId, foodInstanceId } = require("../features/game/types/ids.ts");
const { dungeonEncounterDefinitions } = require("../features/dungeon/data/dungeonEncounters.ts");
const { RANDOM_EXPLORATION_EVENT_DEFINITIONS } = require("../features/exploration/data/explorationEventDefinitions.ts");
const { createRealtimeProductionCombatants } = require("../features/battle-realtime/logic/realtimeProductionAdapter.ts");

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const zeroStats = () => ({ hp: 0, attack: 0, defense: 0, sp: 0 });

const validateScaling = (scaling, label) => {
  for (const key of ["maxHpMultiplier", "attackMultiplier", "defenseMultiplier", "maxSpMultiplier"]) {
    const value = scaling?.[key];
    if (value === undefined) continue;
    check(Number.isFinite(value) && value > 0, `${label}.${key} must be finite and > 0.`);
  }
};

for (const encounter of dungeonEncounterDefinitions) {
  for (const enemy of encounter.enemies) validateScaling(enemy.battleScaling, `${encounter.id}:${String(enemy.foodId)}`);
  for (const party of encounter.enemyPartyCandidates ?? []) {
    for (const enemy of party) validateScaling(enemy.battleScaling, `${encounter.id}:candidate:${String(enemy.foodId)}`);
  }
  for (const enemy of encounter.rareEnemyPartyCandidate?.enemies ?? []) validateScaling(enemy.battleScaling, `${encounter.id}:rare:${String(enemy.foodId)}`);
}

for (const event of RANDOM_EXPLORATION_EVENT_DEFINITIONS) {
  if (event.type !== "battle" && event.type !== "rare-battle" && event.type !== "strong-battle") continue;
  for (const enemy of event.battle.enemyCandidates ?? []) validateScaling(enemy.battleScaling, `${event.id}:${enemy.foodId}`);
  for (const party of event.battle.enemyPartyCandidates ?? []) {
    for (const enemy of party) validateScaling(enemy.battleScaling, `${event.id}:candidate:${enemy.foodId}`);
  }
}

const scaledEncounterIds = dungeonEncounterDefinitions
  .filter((encounter) => encounter.enemies.some((enemy) => enemy.battleScaling))
  .map((encounter) => encounter.id)
  .sort();
check(
  scaledEncounterIds.join(",") === [
    "sakura-town-premium-egg-sushi-battle",
    "sakura-town-premium-salmon-roe-sushi-battle",
    "sakura-town-premium-tuna-sushi-battle",
    "sakura-town-prince-ra-first-battle",
  ].join(","),
  `Unexpected scaled Chapter 1 encounters: ${scaledEncounterIds.join(",")}.`,
);

const scaledExplorationEvents = RANDOM_EXPLORATION_EVENT_DEFINITIONS
  .filter((event) => (event.type === "battle" || event.type === "rare-battle" || event.type === "strong-battle") && [
    ...(event.battle.enemyCandidates ?? []),
    ...(event.battle.enemyPartyCandidates ?? []).flat(),
  ].some((enemy) => enemy.battleScaling))
  .map((event) => event.id);
check(scaledExplorationEvents.length === 0, `Exploration battles should not need Phase 27 scaling: ${scaledExplorationEvents.join(",")}.`);

const foodEgg = foodCatalog.find((food) => food.id === foodId("food_egg"));
const foodRamen = foodCatalog.find((food) => food.id === foodId("food_ramen"));
const foodPremiumSushi = foodCatalog.find((food) => food.id === foodId("food_premium_sushi"));
check(foodEgg !== undefined, "food_egg should exist.");
check(foodRamen?.maxStats.hp === 99, "Encounter scaling must not change food_ramen maxStats.");
check(foodPremiumSushi?.maxStats.hp === 232, "Encounter scaling must not change food_premium_sushi maxStats.");

const createFoodInstance = (instanceIdValue) => ({
  instanceId: foodInstanceId(instanceIdValue),
  foodId: foodId("food_egg"),
  level: 1,
  experience: 0,
  stats: foodEgg.baseStats,
  progressionStatBonuses: zeroStats(),
  inheritedStatBonuses: zeroStats(),
  foodSystemStatBonuses: zeroStats(),
  knownMoveIds: [],
  knownBenefitIds: [],
  equippedSkillIds: [],
  modifierIds: [],
  miracleCookingCount: 0,
  parentInstanceIds: [],
  createdAt: "2026-08-22T00:00:00.000Z",
});

const combatants = createRealtimeProductionCombatants({
  battleId: "validate-enemy-battle-scaling",
  battleType: "normal",
  playerParty: [createFoodInstance("scaling_player")],
  enemyParty: [{
    instanceId: foodInstanceId("scaling_enemy"),
    foodId: foodId("food_egg"),
    experience: 0,
    inheritedStatBonuses: zeroStats(),
    knownMoveIds: [],
    equippedSkillIds: [],
    battleScaling: {
      maxHpMultiplier: 2,
      attackMultiplier: 1.5,
      defenseMultiplier: 2,
      maxSpMultiplier: 1.25,
    },
  }],
});

const player = combatants.find((combatant) => combatant.side === "player");
const enemy = combatants.find((combatant) => combatant.side === "enemy");
check(player.maxHp === foodEgg.baseStats.hp, "Player max HP should not receive enemy battle scaling.");
check(player.attack === foodEgg.baseStats.attack, "Player attack should not receive enemy battle scaling.");
check(enemy.maxHp === Math.round(foodEgg.baseStats.hp * 2), "Enemy max HP should receive explicit battle scaling.");
check(enemy.currentHp === enemy.maxHp, "Enemy current HP should start at scaled max HP.");
check(enemy.attack === Math.round(foodEgg.baseStats.attack * 1.5), "Enemy attack should receive explicit battle scaling.");
check(enemy.defense === Math.round(foodEgg.baseStats.defense * 2), "Enemy defense should receive explicit battle scaling.");
check(enemy.maxSp === Math.round(foodEgg.baseStats.sp * 1.25), "Enemy max SP should receive explicit battle scaling.");
check(enemy.currentSp === enemy.maxSp, "Enemy current SP should start at scaled max SP.");

try {
  createRealtimeProductionCombatants({
    battleId: "validate-invalid-enemy-battle-scaling",
    battleType: "normal",
    playerParty: [createFoodInstance("invalid_scaling_player")],
    enemyParty: [{
      instanceId: foodInstanceId("invalid_scaling_enemy"),
      foodId: foodId("food_egg"),
      experience: 0,
      inheritedStatBonuses: zeroStats(),
      knownMoveIds: [],
      equippedSkillIds: [],
      battleScaling: { maxHpMultiplier: 0 },
    }],
  });
  check(false, "Invalid zero multiplier should throw.");
} catch (error) {
  check(error instanceof RangeError, "Invalid multiplier should throw RangeError.");
}

if (errors.length > 0) {
  console.error("Enemy battle scaling validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Enemy battle scaling validation passed.");
console.log(JSON.stringify({
  scaledEncounterIds,
  scaledExplorationEvents,
  playerScalingApplied: false,
  foodMaxStatsUnchanged: true,
}, null, 2));
