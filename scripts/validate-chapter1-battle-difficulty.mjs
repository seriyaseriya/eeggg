import { createRequire } from "node:module";
import { installRealtimeTsLoader } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);

const { getAllRealtimeSkillDefinitions } = require("../features/battle-realtime/data/realtimeMoves.ts");
const { advanceRealtimeBattle } = require("../features/battle-realtime/logic/advanceRealtimeBattle.ts");
const { applyBattleStartBenefits } = require("../features/battle-realtime/logic/realtimeBenefits.ts");
const { prepareRealtimeBattle, startRealtimeBattle } = require("../features/battle-realtime/logic/realtimeBattleState.ts");
const { createRealtimeProductionCombatants } = require("../features/battle-realtime/logic/realtimeProductionAdapter.ts");
const {
  createDungeonBattleRequest,
  createStageBattleRequest,
} = require("../features/battle/logic/battleNavigation.ts");
const { createBattleSession } = require("../features/battle/logic/battleSession.ts");
const { createExplorationBattleRequest, createExplorationBattleStartDefinition } = require("../features/exploration/logic/explorationBattleGateway.ts");
const { experienceTables } = require("../features/food/data/experienceTables.ts");
const { foodCatalog } = require("../features/food/data/foods.ts");
const { foodId, foodInstanceId, skillId } = require("../features/game/types/ids.ts");

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const skillDefinitions = getAllRealtimeSkillDefinitions();
const skillDefinitionsById = new Map(skillDefinitions.map((skill) => [skill.id, skill]));
const zeroStats = () => ({ hp: 0, attack: 0, defense: 0, sp: 0 });
const incrementCount = (counts, id) => {
  counts[id] = (counts[id] ?? 0) + 1;
};
const mergeCounts = (runs, key) => {
  const result = {};
  for (const run of runs) {
    for (const [id, count] of Object.entries(run[key])) result[id] = (result[id] ?? 0) + count;
  }
  return result;
};

const createRng = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const createPlayerFood = ({ food, exp, id, skills, inherited = zeroStats() }) => {
  const definition = foodCatalog.find((candidate) => candidate.id === foodId(food));
  if (!definition) throw new RangeError(`Food not found for fixture: ${food}.`);
  return {
    instanceId: foodInstanceId(id),
    foodId: definition.id,
    level: 1,
    experience: exp,
    stats: definition.baseStats,
    progressionStatBonuses: zeroStats(),
    inheritedStatBonuses: inherited,
    foodSystemStatBonuses: zeroStats(),
    knownMoveIds: [],
    knownBenefitIds: skills.map(skillId),
    equippedSkillIds: skills.map(skillId),
    modifierIds: [],
    miracleCookingCount: 0,
    parentInstanceIds: [],
    createdAt: "2026-08-22T00:00:00.000Z",
  };
};

const playerFixtures = {
  entry: [
    createPlayerFood({ food: "food_egg", exp: 18, id: "chapter1-entry-egg", skills: ["common_050"] }),
    createPlayerFood({ food: "food_white_rice", exp: 18, id: "chapter1-entry-rice", skills: ["common_007"] }),
  ],
  sakuraTown: [
    createPlayerFood({ food: "food_egg", exp: 72, id: "chapter1-town-egg", skills: ["common_050", "common_051"] }),
    createPlayerFood({ food: "food_white_rice", exp: 72, id: "chapter1-town-rice", skills: ["common_007", "common_011"] }),
    createPlayerFood({ food: "food_fish", exp: 42, id: "chapter1-town-fish", skills: ["common_025"] }),
  ],
  sushiGathering: [
    createPlayerFood({ food: "food_egg", exp: 110, id: "chapter1-sushi-egg", skills: ["common_050", "common_051"] }),
    createPlayerFood({ food: "food_fish", exp: 110, id: "chapter1-sushi-fish", skills: ["common_025", "common_029"] }),
    createPlayerFood({ food: "food_udon", exp: 110, id: "chapter1-sushi-udon", skills: ["common_013", "common_017"] }),
  ],
  prePremium: [
    createPlayerFood({ food: "food_egg_sushi", exp: 170, id: "chapter1-premium-egg-sushi", skills: ["move_exclusive_food_egg_sushi_01", "common_051"] }),
    createPlayerFood({ food: "food_salmon_roe_sushi", exp: 170, id: "chapter1-premium-ikura", skills: ["move_exclusive_food_salmon_roe_sushi_01", "common_076"] }),
    createPlayerFood({ food: "food_conveyor_belt_sushi", exp: 170, id: "chapter1-premium-conveyor", skills: ["move_exclusive_food_conveyor_belt_sushi_01", "common_007"] }),
  ],
};

const createBattleDefinitionForEncounter = (encounterId, options = {}) => {
  const request = options.stage
    ? createStageBattleRequest({
        battleSource: options.battleSource ?? "enemy-symbol",
        bossGateId: options.bossGateId,
        encounterId,
        enemySymbolId: `validator-${encounterId}`,
        mapId: options.mapId ?? "sakura-town",
        playerPosition: [0, 0, 0],
        stageClearDefinitionId: options.stageClearDefinitionId,
        stageId: "sakura-town",
        defeatedEnemySymbolIds: [],
        defeatedBossGateIds: [],
        openedChestIds: [],
        sparringVictoryIds: [],
      })
    : createDungeonBattleRequest({
        dungeonId: "sakura-road",
        encounterId,
        enemySymbolId: `validator-${encounterId}`,
        mapId: options.mapId ?? "sakura-road-1",
        playerPosition: [0, 0, 0],
        encounterRandomRolls: options.rolls ?? [0.4, 0],
      });
  return createBattleSession(request);
};

const createExplorationInput = (eventId, playerParty, randomValue = 0) => {
  const request = createExplorationBattleRequest(eventId);
  if (!request) throw new RangeError(`Exploration battle request not found: ${eventId}.`);
  const start = createExplorationBattleStartDefinition(request, {
    experienceTables,
    foodDefinitions: foodCatalog,
    idPrefix: `validator-${eventId}`,
    randomSource: () => randomValue,
  });
  return {
    battleId: eventId,
    battleType: start.battleStateType,
    playerParty,
    enemyParty: start.enemyParty,
  };
};

const createDungeonInput = (encounterId, playerParty, options = {}) => {
  const definition = createBattleDefinitionForEncounter(encounterId, options);
  return {
    battleId: encounterId,
    battleType: definition.battleStateType,
    playerParty,
    enemyParty: definition.enemyParty,
  };
};

const enemyDifficultyScore = (input) => {
  const combatants = createRealtimeProductionCombatants(input);
  return combatants
    .filter((combatant) => combatant.side === "enemy")
    .reduce((total, combatant) =>
      total +
      combatant.maxHp +
      combatant.attack * 5 +
      combatant.defense * 4 +
      combatant.maxSp +
      combatant.equippedSkillIds.length * 50 +
      (input.battleType === "boss" ? 800 : 0), 0);
};

const simulateBattle = ({ input, seed, maxDurationMs = 150000 }) => {
  const rng = createRng(seed);
  const combatants = createRealtimeProductionCombatants(input);
  let state = prepareRealtimeBattle({ battleType: input.battleType, combatants });
  state = applyBattleStartBenefits({ state, skillDefinitions });
  state = startRealtimeBattle({ state, rng });

  const stepMs = 250;
  for (let elapsed = 0; elapsed < maxDurationMs && state.result.status === "ongoing"; elapsed += stepMs) {
    state = advanceRealtimeBattle({
      state,
      deltaMs: stepMs,
      rng,
      skillDefinitions,
    });
  }

  const events = state.actionEvents;
  const finalPlayer = state.combatants.filter((combatant) => combatant.side === "player");
  const finalEnemy = state.combatants.filter((combatant) => combatant.side === "enemy");
  const enemyIds = new Set(finalEnemy.map((combatant) => combatant.instanceId));
  const playerIds = new Set(finalPlayer.map((combatant) => combatant.instanceId));
  const skillUseCombatantIds = new Set();
  for (const event of events) {
    if (event.type === "activeMove" && event.moveId && !event.skippedReason) skillUseCombatantIds.add(event.actorId);
    if (event.type === "realtimePassiveTriggered") skillUseCombatantIds.add(event.ownerCombatantId);
  }
  const equippedCombatants = state.combatants.filter((combatant) => combatant.equippedSkillIds.length > 0);
  const hpRatio = (combatants) =>
    combatants.length === 0
      ? 0
      : combatants.reduce((sum, combatant) => sum + Math.max(0, combatant.currentHp) / combatant.maxHp, 0) / combatants.length;
  const spRatio = (combatants) =>
    combatants.length === 0
      ? 0
      : combatants.reduce((sum, combatant) => sum + Math.max(0, combatant.currentSp) / Math.max(1, combatant.maxSp), 0) / combatants.length;
  const enemySkillActivations = events.filter((event) =>
    event.type === "activeMove" &&
    event.moveId &&
    enemyIds.has(event.actorId) &&
    !event.skippedReason
  ).length;
  const enemySkillActivationById = {};
  const enemyPassiveTriggerById = {};
  for (const event of events) {
    if (event.type === "activeMove" && event.moveId && enemyIds.has(event.actorId) && !event.skippedReason) {
      incrementCount(enemySkillActivationById, event.moveId);
    }
    if (event.type === "realtimePassiveTriggered" && enemyIds.has(event.ownerCombatantId)) {
      incrementCount(enemyPassiveTriggerById, event.skillId);
    }
  }
  const enemyUniqueSkillActivations = events.filter((event) =>
    event.type === "activeMove" &&
    event.moveId &&
    enemyIds.has(event.actorId) &&
    !event.skippedReason &&
    skillDefinitionsById.get(event.moveId)?.source === "unique"
  ).length;
  const activeSkillActivations = events.filter((event) =>
    event.type === "activeMove" &&
    event.moveId &&
    !event.skippedReason
  ).length;
  const passiveTriggers = events.filter((event) => event.type === "realtimePassiveTriggered").length;
  const normalAttacks = events.filter((event) => event.type === "normalAttack").length;
  const skippedEnemyMoves = events.filter((event) =>
    event.type === "activeMove" &&
    enemyIds.has(event.actorId) &&
    event.skippedReason
  ).length;
  const playerDamageTaken = events
    .filter((event) => event.type === "realtimeDamage" && playerIds.has(event.targetId))
    .reduce((sum, event) => sum + event.hpDamage, 0);
  const enemyDamageTaken = events
    .filter((event) => event.type === "realtimeDamage" && enemyIds.has(event.targetId))
    .reduce((sum, event) => sum + event.hpDamage, 0);
  const playerNormalAttackDamage = events
    .filter((event) => event.type === "realtimeDamage" && playerIds.has(event.sourceCombatantId) && !event.sourceSkillId)
    .reduce((sum, event) => sum + event.hpDamage, 0);
  const playerSkillDamage = events
    .filter((event) => event.type === "realtimeDamage" && playerIds.has(event.sourceCombatantId) && event.sourceSkillId)
    .reduce((sum, event) => sum + event.hpDamage, 0);
  const barrierAbsorbed = events
    .filter((event) => event.type === "realtimeDamage")
    .reduce((sum, event) => sum + event.barrierAbsorbedDamage, 0);
  const actualHeal = events
    .filter((event) => event.type === "realtimeOverheal")
    .reduce((sum, event) => sum + event.event.actualHeal, 0);
  const overheal = events
    .filter((event) => event.type === "realtimeOverheal")
    .reduce((sum, event) => sum + event.event.overheal, 0);
  const spRecovered = events
    .filter((event) => event.type === "realtimeSpRecovered" || event.type === "realtimeRegenerationTick")
    .reduce((sum, event) => sum + (event.actualSpRecovered ?? event.recoveredSp ?? 0), 0);

  return {
    elapsedMs: state.elapsedMs,
    status: state.result.status,
    timeout: state.result.status === "ongoing",
    events: events.length,
    playerKo: finalPlayer.filter((combatant) => combatant.knockedOut || combatant.currentHp <= 0).length,
    enemyKo: finalEnemy.filter((combatant) => combatant.knockedOut || combatant.currentHp <= 0).length,
    playerHpRatio: hpRatio(finalPlayer),
    enemyHpRatio: hpRatio(finalEnemy),
    playerSpRatio: spRatio(finalPlayer),
    activeSkillActivations,
    enemySkillActivations,
    enemyUniqueSkillActivations,
    enemySkillActivationById,
    enemyPassiveTriggerById,
    passiveTriggers,
    normalAttacks,
    noSkillCombatantRatio: equippedCombatants.length === 0
      ? 0
      : equippedCombatants.filter((combatant) => !skillUseCombatantIds.has(combatant.instanceId)).length / equippedCombatants.length,
    skippedEnemyMoves,
    playerDamageTaken,
    enemyDamageTaken,
    playerNormalAttackDamage,
    playerSkillDamage,
    barrierAbsorbed,
    actualHeal,
    overheal,
    spRecovered,
    freezeEvents: events.filter((event) => event.type === "realtimeFreezeStarted").length,
    shockEvents: events.filter((event) => event.type === "realtimeTemperatureChanged" && event.shockTriggered).length,
  };
};

const scenarios = [
  { id: "tutorial", input: createExplorationInput("area1-tutorial-battle", playerFixtures.entry, 0), expectedTier: 0 },
  { id: "exploration-normal", input: createExplorationInput("area1-normal-battle", playerFixtures.entry, 0), expectedTier: 1 },
  { id: "sakura-road-normal", input: createDungeonInput("sakura-road-normal-1", playerFixtures.entry, { rolls: [0.4, 0], mapId: "sakura-road-1" }), expectedTier: 2 },
  { id: "exploration-rare", input: createExplorationInput("area1-rare-battle", playerFixtures.sakuraTown, 0), expectedTier: 3 },
  { id: "exploration-strong", input: createExplorationInput("area1-strong-battle", playerFixtures.sakuraTown, 0), expectedTier: 4 },
  {
    id: "prince-ra",
    input: createDungeonInput("sakura-town-prince-ra-first-battle", playerFixtures.sakuraTown, {
      stage: true,
      battleSource: "sparring",
      mapId: "sakura-residential-area",
    }),
    expectedTier: 3,
  },
  {
    id: "premium-tuna-sushi",
    input: createDungeonInput("sakura-town-premium-tuna-sushi-battle", playerFixtures.sushiGathering, {
      stage: true,
      battleSource: "sparring",
      mapId: "sakura-castle-town",
    }),
    expectedTier: 4,
  },
  {
    id: "premium-egg-sushi",
    input: createDungeonInput("sakura-town-premium-egg-sushi-battle", playerFixtures.sushiGathering, {
      stage: true,
      battleSource: "sparring",
      mapId: "sakura-castle-town",
    }),
    expectedTier: 4,
  },
  {
    id: "premium-salmon-roe-sushi",
    input: createDungeonInput("sakura-town-premium-salmon-roe-sushi-battle", playerFixtures.sushiGathering, {
      stage: true,
      battleSource: "sparring",
      mapId: "sakura-castle-town",
    }),
    expectedTier: 4,
  },
  { id: "sakura-road-midboss", input: createDungeonInput("sakura-road-midboss-conveyor-sushi", playerFixtures.prePremium, { mapId: "sakura-road-3" }), expectedTier: 5 },
  {
    id: "premium-sushi-boss",
    input: createDungeonInput("sakura-stage-boss-premium-sushi", playerFixtures.prePremium, {
      stage: true,
      battleSource: "boss-gate",
      bossGateId: "sakura-town-premium-sushi-boss-gate",
      stageClearDefinitionId: "sakura-stage-main-clear",
      mapId: "sakura-castle",
    }),
    expectedTier: 6,
  },
];

const summaries = [];
for (const scenario of scenarios) {
  const score = enemyDifficultyScore(scenario.input);
  const runs = [1, 2, 3, 4, 5].map((offset) => simulateBattle({
    input: scenario.input,
    seed: 24000 + scenario.expectedTier * 100 + offset,
    maxDurationMs: scenario.input.battleType === "boss" ? 240000 : 150000,
  }));
  const timeouts = runs.filter((run) => run.timeout).length;
  check(timeouts === 0, `${scenario.id} should not timeout in small Chapter 1 sanity simulation.`);
  check(runs.every((run) => run.events > 0), `${scenario.id} should produce realtime action events.`);
  summaries.push({
    id: scenario.id,
    score,
    statuses: runs.map((run) => run.status),
    avgDurationMs: Math.round(runs.reduce((sum, run) => sum + run.elapsedMs, 0) / runs.length),
    avgPlayerKo: Number((runs.reduce((sum, run) => sum + run.playerKo, 0) / runs.length).toFixed(2)),
    avgEnemyKo: Number((runs.reduce((sum, run) => sum + run.enemyKo, 0) / runs.length).toFixed(2)),
    avgPlayerHpRatio: Number((runs.reduce((sum, run) => sum + run.playerHpRatio, 0) / runs.length).toFixed(2)),
    avgPlayerSpRatio: Number((runs.reduce((sum, run) => sum + run.playerSpRatio, 0) / runs.length).toFixed(2)),
    avgNormalAttacks: Number((runs.reduce((sum, run) => sum + run.normalAttacks, 0) / runs.length).toFixed(2)),
    avgActiveSkillActivations: Number((runs.reduce((sum, run) => sum + run.activeSkillActivations, 0) / runs.length).toFixed(2)),
    avgPassiveTriggers: Number((runs.reduce((sum, run) => sum + run.passiveTriggers, 0) / runs.length).toFixed(2)),
    avgEnemySkillActivations: Number((runs.reduce((sum, run) => sum + run.enemySkillActivations, 0) / runs.length).toFixed(2)),
    avgEnemyUniqueSkillActivations: Number((runs.reduce((sum, run) => sum + run.enemyUniqueSkillActivations, 0) / runs.length).toFixed(2)),
    enemySkillActivationById: mergeCounts(runs, "enemySkillActivationById"),
    enemyPassiveTriggerById: mergeCounts(runs, "enemyPassiveTriggerById"),
    avgNoSkillCombatantRatio: Number((runs.reduce((sum, run) => sum + run.noSkillCombatantRatio, 0) / runs.length).toFixed(2)),
    skippedEnemyMoves: runs.reduce((sum, run) => sum + run.skippedEnemyMoves, 0),
    playerDamageTaken: runs.reduce((sum, run) => sum + run.playerDamageTaken, 0),
    enemyDamageTaken: runs.reduce((sum, run) => sum + run.enemyDamageTaken, 0),
    playerNormalAttackDamage: runs.reduce((sum, run) => sum + run.playerNormalAttackDamage, 0),
    playerSkillDamage: runs.reduce((sum, run) => sum + run.playerSkillDamage, 0),
    barrierAbsorbed: runs.reduce((sum, run) => sum + run.barrierAbsorbed, 0),
    actualHeal: runs.reduce((sum, run) => sum + run.actualHeal, 0),
    overheal: runs.reduce((sum, run) => sum + run.overheal, 0),
    spRecovered: runs.reduce((sum, run) => sum + run.spRecovered, 0),
    freezeEvents: runs.reduce((sum, run) => sum + run.freezeEvents, 0),
    shockEvents: runs.reduce((sum, run) => sum + run.shockEvents, 0),
    timeouts,
  });
}

const byId = new Map(summaries.map((summary) => [summary.id, summary]));
check(byId.get("tutorial").score < byId.get("exploration-normal").score, "Tutorial enemy should score below normal exploration.");
check(byId.get("exploration-normal").score <= byId.get("exploration-rare").score, "Rare exploration should score at least normal exploration.");
check(byId.get("exploration-rare").score < byId.get("exploration-strong").score, "Strong exploration should score above rare exploration.");
check(byId.get("exploration-strong").score < byId.get("sakura-road-midboss").score, "Midboss should score above strong exploration.");
check(byId.get("sakura-road-midboss").score < byId.get("premium-sushi-boss").score, "Premium Sushi boss should score above midboss.");

if (errors.length > 0) {
  console.error("Chapter 1 battle difficulty validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  console.error(JSON.stringify({ summaries }, null, 2));
  process.exit(1);
}

console.log("Chapter 1 battle difficulty validation passed.");
console.log(JSON.stringify({ scenarios: summaries }, null, 2));
