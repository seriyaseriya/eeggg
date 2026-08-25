import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { installRealtimeTsLoader, repoRoot } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);

const {
  getAllRealtimeSkillDefinitions,
  getRealtimeSkillDefinition,
} = require("../features/battle-realtime/data/realtimeMoves.ts");
const {
  getSkillDefinition,
} = require("../features/skills/logic/skillDefinitions.ts");
const {
  canAutoUseRealtimeSkill,
  advanceRealtimeBattle,
  surrenderRealtimeBattle,
} = require("../features/battle-realtime/logic/advanceRealtimeBattle.ts");
const {
  applyBattleStartBenefits,
} = require("../features/battle-realtime/logic/realtimeBenefits.ts");
const {
  prepareRealtimeBattle,
  startRealtimeBattle,
} = require("../features/battle-realtime/logic/realtimeBattleState.ts");
const {
  createDevRealtimeProductionBattleInput,
  createRealtimeProductionBattleInputFromBattleDefinition,
  createRealtimeProductionCombatants,
} = require("../features/battle-realtime/logic/realtimeProductionAdapter.ts");
const {
  foodInstanceId,
  saveId,
  skillId,
} = require("../features/game/types/ids.ts");
const {
  foodCatalog,
} = require("../features/food/data/foods.ts");
const {
  equipSkillInSlot,
  getKnownSkillIds,
  unequipSkill,
} = require("../features/skills/logic/skillEquipment.ts");
const {
  legacyCommonSkillAliasCount,
  resolveLegacySkillIdAlias,
} = require("../features/skills/logic/legacySkillIdMapping.ts");
const {
  loadPlayerSaveData,
  savePlayerSaveData,
} = require("../features/save/storage/playerSaveStorage.ts");

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const createRng = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const formalSkills = getAllRealtimeSkillDefinitions().filter((skill) => skill.source === "common" || skill.source === "unique");
const activeFormalSkillIds = formalSkills.filter((skill) => skill.skillKind === "move").map((skill) => skill.id);
const passiveFormalSkillIds = formalSkills.filter((skill) => skill.skillKind === "benefit").map((skill) => skill.id);
const commonActiveSkillIds = formalSkills.filter((skill) => skill.source === "common" && skill.skillKind === "move").map((skill) => skill.id);
const uniqueActiveSkillIds = formalSkills.filter((skill) => skill.source === "unique" && skill.skillKind === "move").map((skill) => skill.id);
const skillDefinitions = getAllRealtimeSkillDefinitions();
check(formalSkills.length === 366, "Formal realtime resolver should expose 366 formal skills.");
check(legacyCommonSkillAliasCount > 0, "Legacy Common Skill aliases should be generated from existing masters.");
check(getSkillDefinition(commonActiveSkillIds[0])?.source === "common", "Skill equipment resolver should resolve Formal Common skills.");
check(getSkillDefinition(uniqueActiveSkillIds[0])?.source === "unique", "Skill equipment resolver should resolve Formal Unique skills.");
check(getSkillDefinition(passiveFormalSkillIds[0])?.skillKind === "benefit", "Skill equipment resolver should resolve Formal Passive skills.");

const stripSkills = (input) => ({
  ...input,
  playerParty: input.playerParty.map((food) => ({
    ...food,
    inheritedStatBonuses: { ...food.inheritedStatBonuses, hp: 5000 },
    equippedSkillIds: [],
  })),
  enemyParty: input.enemyParty.map((enemy) => ({
    ...enemy,
    inheritedStatBonuses: { ...enemy.inheritedStatBonuses, hp: 5000 },
    equippedSkillIds: [],
  })),
});

const withPlayerSkills = (input, playerSkillIds, enemySkillIds = []) => ({
  ...input,
  playerParty: input.playerParty.map((food, index) => ({
    ...food,
    equippedSkillIds: index === 0 ? playerSkillIds : [],
  })),
  enemyParty: input.enemyParty.map((enemy, index) => ({
    ...enemy,
    equippedSkillIds: index === 0 ? enemySkillIds : [],
  })),
});

const createMemoryStorage = () => {
  const store = new Map();
  return {
    getItem: (key) => store.get(key) ?? null,
    removeItem: (key) => store.delete(key),
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
};

const createTraceSaveData = (equippedSkillIds = []) => {
  const foodDefinition = foodCatalog.find((food) => food.id === "food_egg");
  if (!foodDefinition) throw new Error("food_egg definition missing.");
  return {
    id: saveId("skill_equipment_trace"),
    saveVersion: 2,
    heroInstanceId: foodInstanceId("trace_food_hero"),
    fe: 0,
    partyInstanceIds: [foodInstanceId("trace_food_hero")],
    ownedFoods: [{
      instanceId: foodInstanceId("trace_food_hero"),
      foodId: foodDefinition.id,
      level: 1,
      experience: 0,
      stats: foodDefinition.baseStats,
      progressionStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 },
      inheritedStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 },
      foodSystemStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 },
      knownMoveIds: ["move_common_egg_01", "move_common_egg_02", "move_exclusive_food_egg_01"].map(skillId),
      knownBenefitIds: ["common_005"].map(skillId),
      equippedSkillIds: equippedSkillIds.map(skillId),
      modifierIds: [],
      miracleCookingCount: 0,
      parentInstanceIds: [],
      createdAt: "2026-08-23T00:00:00.000Z",
      isHero: true,
      heroName: "Trace Tamagou",
      heroBonus: {},
    }],
    discoveredFoodIds: [],
    learnedRecipeIds: [],
    defeatedBossIds: [],
    storyProgress: { currentChapter: "trace", unlockedAreas: [], flags: {} },
    recipeMapProgress: { clearedStageIds: [], unlockedLocationIds: [] },
    currentWorldLocation: { destination: "food-town" },
    stageExplorationStates: [],
    foodTownStoryProgress: "ready-to-depart",
    tutorialProgress: { completedIds: [] },
    presentationProgress: { completedAreaIntroIds: [], completedOpeningIds: [] },
    createdAt: "2026-08-23T00:00:00.000Z",
    updatedAt: "2026-08-23T00:00:00.000Z",
  };
};

const updateTraceFoodEquipment = ({ saveData, updater }) => ({
  ...saveData,
  ownedFoods: saveData.ownedFoods.map((food) =>
    food.instanceId === saveData.heroInstanceId ? updater(food) : food,
  ),
});

const saveAndLoadTrace = (saveData) => {
  const storage = createMemoryStorage();
  const saved = savePlayerSaveData({
    saveData,
    updatedAt: "2026-08-23T00:00:01.000Z",
    storage,
    key: "trace",
  });
  const loaded = loadPlayerSaveData({ storage, key: "trace" });
  if (!loaded) throw new Error("Trace save did not load.");
  return { saved, loaded };
};

const createTraceBattleDefinition = () => ({
  battleContract: {
    kind: "normal-encounter",
    normalReward: "victory-only",
    specialReward: "none",
    victoryProgression: "none",
    defeatProgression: "none",
    surrenderProgression: "none",
    returnPolicy: "dungeon",
  },
  battleEngine: "realtime",
  encounterId: "trace",
  battleType: "dungeon",
  battleStateType: "normal",
  enemyParty: [{
    instanceId: foodInstanceId("trace_enemy_1"),
    foodId: "food_bread",
    experience: 0,
    knownMoveIds: ["move_common_bread_01"].map(skillId),
    equippedSkillIds: ["common_001"].map(skillId),
    inheritedStatBonuses: { hp: 1000, attack: 0, defense: 0, sp: 0 },
    progressionStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 },
    foodSystemStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 },
    miracleCookingCount: 0,
    modifierIds: [],
  }],
  rewardDefinition: { partyExperience: 0, earnedFe: 0 },
  returnContext: {
    returnScene: "dungeon",
    dungeonId: "trace",
    mapId: "trace",
    enemySymbolId: "trace",
    playerPosition: [0, 0, 0],
  },
});

const traceProductionFlow = (saveData) => {
  const uiFood = saveData.ownedFoods.find((food) => food.instanceId === saveData.heroInstanceId);
  const { saved, loaded } = saveAndLoadTrace(saveData);
  const loadedFood = loaded.ownedFoods.find((food) => food.instanceId === loaded.heroInstanceId);
  const realtimeInput = createRealtimeProductionBattleInputFromBattleDefinition({
    battleDefinition: createTraceBattleDefinition(),
    battleId: "trace_realtime",
    saveData: loaded,
  });
  const adapterInputFood = realtimeInput.playerParty[0];
  const combatants = createRealtimeProductionCombatants(realtimeInput);
  const playerCombatant = combatants.find((combatant) => combatant.side === "player");
  const ready = prepareRealtimeBattle({ battleType: realtimeInput.battleType, combatants });
  const playerState = ready.combatants.find((combatant) => combatant.side === "player");
  const activeDefinitionsById = new Map(skillDefinitions.filter((skill) => skill.skillKind === "move").map((skill) => [skill.id, skill]));
  const runtimeCandidates = (playerState?.equippedSkillIds ?? [])
    .map((id) => activeDefinitionsById.get(id))
    .filter((move) => move && canAutoUseRealtimeSkill(playerState, move, ready.combatants))
    .map((move) => move.id);

  return {
    ui: uiFood?.equippedSkillIds ?? [],
    saved: saved.ownedFoods.find((food) => food.instanceId === saved.heroInstanceId)?.equippedSkillIds ?? [],
    loaded: loadedFood?.equippedSkillIds ?? [],
    battleCreate: loaded.partyInstanceIds.flatMap((instanceId) =>
      loaded.ownedFoods.find((food) => food.instanceId === instanceId)?.equippedSkillIds ?? [],
    ),
    adapterInput: adapterInputFood?.equippedSkillIds ?? [],
    combatantOutput: playerCombatant?.equippedSkillIds ?? [],
    runtimeCandidates,
  };
};

const advanceFor = ({ state, rng, durationMs, stepMs = 250 }) => {
  let current = state;
  for (let elapsed = 0; elapsed < durationMs && current.result.status === "ongoing"; elapsed += stepMs) {
    current = advanceRealtimeBattle({
      state: current,
      deltaMs: stepMs,
      rng,
      skillDefinitions,
    });
  }
  return current;
};

for (const scenario of ["one-vs-one", "three-vs-one", "three-vs-three", "passive-heavy"]) {
  const input = createDevRealtimeProductionBattleInput(scenario);
  const combatants = createRealtimeProductionCombatants(input);
  check(combatants.length >= 2 && combatants.length <= 6, `${scenario} should adapt 1-3 combatants per side.`);
  check(combatants.some((combatant) => combatant.side === "player"), `${scenario} should include player combatants.`);
  check(combatants.some((combatant) => combatant.side === "enemy"), `${scenario} should include enemy combatants.`);
  check(combatants.every((combatant) => combatant.currentSp === combatant.maxSp), `${scenario} should start SP at max.`);
  check(combatants.every((combatant) => combatant.equippedSkillIds.length >= 1 && combatant.equippedSkillIds.length <= 4), `${scenario} dev fixture should explicitly equip 1-4 formal skills.`);
  check(combatants.every((combatant) => combatant.equippedSkillIds.every((skillId) => {
    const skill = getRealtimeSkillDefinition(skillId);
    return skill?.source === "common" || skill?.source === "unique";
  })), `${scenario} should not use legacy realtime compatibility skills.`);

  const rng = createRng(19000 + scenario.length);
  const ready = prepareRealtimeBattle({ battleType: input.battleType, combatants });
  const withBenefits = applyBattleStartBenefits({ state: ready, skillDefinitions });
  check(withBenefits.phase === "ready" && withBenefits.elapsedMs === 0, `${scenario} benefit presentation should not advance the clock.`);
  check(withBenefits.combatants.every((combatant) => combatant.normalAttackGauge === 0 && combatant.moveGauge === 0), `${scenario} benefit presentation should not initialize gauges.`);
  check(withBenefits.actionEvents.some((event) => event.type === "benefitApplied") || scenario !== "passive-heavy", `${scenario} should present battle-start benefits when benefits are equipped.`);

  const running = startRealtimeBattle({ state: withBenefits, rng });
  check(running.phase === "running", `${scenario} should enter running phase after benefit presentation.`);
  check(running.combatants.every((combatant) =>
    combatant.normalAttackGauge >= 0 &&
    combatant.normalAttackGauge < 1 &&
    combatant.moveGauge >= 0 &&
    combatant.moveGauge < 1
  ), `${scenario} should initialize both gauges from runtime state.`);

  const surrendered = surrenderRealtimeBattle(running);
  check(surrendered.result.status === "surrendered" && surrendered.phase === "surrendered", `${scenario} should support realtime surrender result.`);
  const afterSurrender = advanceRealtimeBattle({
    state: surrendered,
    deltaMs: 5000,
    rng,
    skillDefinitions,
  });
  check(afterSurrender.elapsedMs === surrendered.elapsedMs, `${scenario} should stop progression after surrender.`);

  const advanced = advanceFor({ state: running, rng, durationMs: 6000 });
  check(advanced.elapsedMs > running.elapsedMs, `${scenario} should advance battle clock only while running.`);
  check(advanced.actionEvents.some((event) => event.type === "normalAttack" || event.type === "activeMove"), `${scenario} should produce runtime action events.`);
}

const baseInput = createDevRealtimeProductionBattleInput("one-vs-one");
const zeroSkillInput = stripSkills(baseInput);
const zeroSkillCombatants = createRealtimeProductionCombatants(zeroSkillInput);
check(zeroSkillCombatants.every((combatant) => combatant.equippedSkillIds.length === 0), "Production adapter should preserve empty equippedSkillIds without fallback.");
const zeroReady = prepareRealtimeBattle({ battleType: zeroSkillInput.battleType, combatants: zeroSkillCombatants });
const zeroWithBenefits = applyBattleStartBenefits({ state: zeroReady, skillDefinitions });
check(!zeroWithBenefits.actionEvents.some((event) => event.type === "benefitApplied"), "0 Passive should produce no battle-start benefit presentation.");
check(zeroWithBenefits.elapsedMs === 0 && zeroWithBenefits.combatants.every((combatant) => combatant.normalAttackGauge === 0 && combatant.moveGauge === 0), "Benefit 0 path should not advance clock or gauges before start.");
const zeroRunning = startRealtimeBattle({ state: zeroWithBenefits, rng: createRng(4200) });
const zeroAdvanced = advanceFor({ state: zeroRunning, rng: createRng(4201), durationMs: 5000 });
check(zeroAdvanced.actionEvents.some((event) => event.type === "activeMove" && event.skippedReason === "noCandidates"), "0 Active should safely consume move gauge cycles as noCandidates.");

const activeOnlyInput = withPlayerSkills(baseInput, activeFormalSkillIds.slice(0, 4), activeFormalSkillIds.slice(4, 8));
const oneActiveInput = withPlayerSkills(baseInput, [activeFormalSkillIds[0]], []);
const oneActiveCombatants = createRealtimeProductionCombatants(oneActiveInput);
check(oneActiveCombatants[0].equippedSkillIds.join(",") === activeFormalSkillIds[0], "1 Active equipment should be preserved exactly.");

const activeOnly = applyBattleStartBenefits({
  state: prepareRealtimeBattle({ battleType: activeOnlyInput.battleType, combatants: createRealtimeProductionCombatants(activeOnlyInput) }),
  skillDefinitions,
});
check(!activeOnly.actionEvents.some((event) => event.type === "benefitApplied"), "4 Active / 0 Passive should have no battle-start benefits.");
check(activeOnly.combatants[0].equippedSkillIds.join(",") === activeFormalSkillIds.slice(0, 4).join(","), "4 Active equipment should preserve A/B/C/D order exactly.");

const passiveOnlyInput = withPlayerSkills(baseInput, passiveFormalSkillIds.slice(0, 4), activeFormalSkillIds.slice(0, 1));
const passiveOnlyReady = prepareRealtimeBattle({ battleType: passiveOnlyInput.battleType, combatants: createRealtimeProductionCombatants(passiveOnlyInput) });
const passiveOnlyBenefits = applyBattleStartBenefits({ state: passiveOnlyReady, skillDefinitions });
check(passiveOnlyBenefits.actionEvents.some((event) => event.type === "benefitApplied"), "4 Passive should present battle-start benefits when passive start effects exist.");
check(passiveOnlyBenefits.elapsedMs === 0 && passiveOnlyBenefits.combatants.every((combatant) => combatant.normalAttackGauge === 0 && combatant.moveGauge === 0), "Benefit presentation should keep clock and gauges stopped.");
const passiveSurrendered = surrenderRealtimeBattle(passiveOnlyBenefits);
check(passiveSurrendered.result.status === "surrendered", "Benefit presentation should be safely surrenderable.");

const mixedInput = withPlayerSkills(baseInput, [activeFormalSkillIds[0], activeFormalSkillIds[1], passiveFormalSkillIds[0], passiveFormalSkillIds[1]], activeFormalSkillIds.slice(2, 4));
const mixedCombatants = createRealtimeProductionCombatants(mixedInput);
check(mixedCombatants[0].equippedSkillIds.length === 4, "Active + Passive mixed equipment should be preserved.");
check(mixedCombatants[0].equippedSkillIds.join(",") === [activeFormalSkillIds[0], activeFormalSkillIds[1], passiveFormalSkillIds[0], passiveFormalSkillIds[1]].join(","), "Active + Passive mixed equipment should preserve exact Skill IDs.");
const commonUniqueInput = withPlayerSkills(baseInput, [commonActiveSkillIds[0], uniqueActiveSkillIds[0], passiveFormalSkillIds[0]], []);
const commonUniqueCombatants = createRealtimeProductionCombatants(commonUniqueInput);
check(commonUniqueCombatants[0].equippedSkillIds.join(",") === [commonActiveSkillIds[0], uniqueActiveSkillIds[0], passiveFormalSkillIds[0]].join(","), "Common + Unique + Passive equipment should be preserved.");
const changedInput = withPlayerSkills(baseInput, [activeFormalSkillIds[1]], []);
const changedCombatants = createRealtimeProductionCombatants(changedInput);
check(changedCombatants[0].equippedSkillIds.join(",") === activeFormalSkillIds[1] && !changedCombatants[0].equippedSkillIds.includes(activeFormalSkillIds[0]), "Updated equipment should use latest FoodInstance.equippedSkillIds and drop previous skills.");
const preStartSurrendered = surrenderRealtimeBattle(prepareRealtimeBattle({ battleType: mixedInput.battleType, combatants: mixedCombatants }));
check(preStartSurrendered.result.status === "surrendered" && preStartSurrendered.phase === "surrendered", "Pre-start surrender should be supported.");

const legacyTraceA = skillId("move_common_egg_01");
const legacyTraceB = skillId("move_common_egg_02");
const formalTraceA = resolveLegacySkillIdAlias(legacyTraceA);
const formalTraceB = resolveLegacySkillIdAlias(legacyTraceB);
const uniqueTraceSkill = skillId("move_exclusive_food_egg_01");
const passiveTraceSkill = skillId("common_005");
check(formalTraceA !== legacyTraceA && formalTraceB !== legacyTraceB, "Trace legacy Common move ids should map to Formal Common skill ids.");

const traceInitialSave = createTraceSaveData([]);
const traceInitialFood = traceInitialSave.ownedFoods[0];
const traceKnownSkillIds = getKnownSkillIds(traceInitialFood);
check(traceKnownSkillIds.includes(formalTraceA) && traceKnownSkillIds.includes(formalTraceB), "Skill equipment UI should expose legacy learned Common moves as Formal Common skill ids.");
check(!traceKnownSkillIds.includes(legacyTraceA) && !traceKnownSkillIds.includes(legacyTraceB), "Skill equipment UI should not expose legacy Common move ids after alias normalization.");

const traceSaveA = updateTraceFoodEquipment({
  saveData: traceInitialSave,
  updater: (food) => ({
    ...food,
    equippedSkillIds: equipSkillInSlot({
      currentEquippedSkillIds: food.equippedSkillIds,
      knownSkillIds: getKnownSkillIds(food),
      skillId: legacyTraceA,
      slotIndex: 0,
    }),
  }),
});
const traceA = traceProductionFlow(traceSaveA);
for (const [stage, ids] of Object.entries(traceA)) {
  check(ids.join(",") === formalTraceA, `A equipment should stay Formal A through ${stage}.`);
}

const traceSaveB = updateTraceFoodEquipment({
  saveData: traceSaveA,
  updater: (food) => ({
    ...food,
    equippedSkillIds: equipSkillInSlot({
      currentEquippedSkillIds: unequipSkill({
        currentEquippedSkillIds: food.equippedSkillIds,
        skillId: formalTraceA,
      }),
      knownSkillIds: getKnownSkillIds(food),
      skillId: legacyTraceB,
      slotIndex: 0,
    }),
  }),
});
const traceB = traceProductionFlow(traceSaveB);
for (const [stage, ids] of Object.entries(traceB)) {
  check(ids.join(",") === formalTraceB && !ids.includes(formalTraceA), `A -> B equipment change should drop A and keep only B through ${stage}.`);
}

const traceZero = traceProductionFlow(createTraceSaveData([]));
for (const [stage, ids] of Object.entries(traceZero)) {
  check(ids.length === 0, `0 Skill equipment should stay empty through ${stage}.`);
}

const traceFourSave = [legacyTraceA, legacyTraceB, uniqueTraceSkill, passiveTraceSkill].reduce(
  (saveData, nextSkillId, slotIndex) =>
    updateTraceFoodEquipment({
      saveData,
      updater: (food) => ({
        ...food,
        equippedSkillIds: equipSkillInSlot({
          currentEquippedSkillIds: food.equippedSkillIds,
          knownSkillIds: getKnownSkillIds(food),
          skillId: nextSkillId,
          slotIndex,
        }),
      }),
    }),
  createTraceSaveData([]),
);
const traceFour = traceProductionFlow(traceFourSave);
const expectedTraceFour = [formalTraceA, formalTraceB, uniqueTraceSkill, passiveTraceSkill];
for (const [stage, ids] of Object.entries(traceFour)) {
  const expected = stage === "runtimeCandidates" ? expectedTraceFour.slice(0, 3) : expectedTraceFour;
  check(ids.join(",") === expected.join(","), `4 Skill Common + Unique + Passive equipment should flow correctly through ${stage}.`);
}

const traceLegacyRawSave = createTraceSaveData([String(legacyTraceA)]);
const traceLegacyRaw = traceProductionFlow(traceLegacyRawSave);
check(traceLegacyRaw.adapterInput.join(",") === legacyTraceA, "Existing raw legacy save should reach adapter input unchanged.");
check(traceLegacyRaw.combatantOutput.join(",") === formalTraceA, "Production adapter should normalize existing raw legacy player equipment to Formal skill ids.");
check(traceLegacyRaw.runtimeCandidates.join(",") === formalTraceA, "Runtime candidates should use normalized Formal skill ids for existing raw legacy equipment.");

const screenSource = fs.readFileSync(path.join(repoRoot, "features", "battle-realtime", "components", "RealtimeProductionBattleScreen.tsx"), "utf8");
const adapterSource = fs.readFileSync(path.join(repoRoot, "features", "battle-realtime", "logic", "realtimeProductionAdapter.ts"), "utf8");
const routeSource = fs.readFileSync(path.join(repoRoot, "app", "dev", "realtime-production-battle", "page.tsx"), "utf8");

check(screenSource.includes("advanceRealtimeBattle") && screenSource.includes("startRealtimeBattle"), "Production screen should use realtime runtime entry points.");
check(screenSource.includes("battleState.result.status") && !screenSource.includes("every((combatant) => combatant.currentHp"), "Production screen should present runtime result instead of deriving victory from HP.");
check(screenSource.includes("BattleVfxPlayer") && screenSource.includes("getFormalSkillVisualEffectBindings"), "Production screen should connect optional VFX presentation without blocking logic.");
check(screenSource.includes("surrenderRealtimeBattle"), "Production screen should use runtime surrender.");
check(!screenSource.includes("Realtime開始") && !screenSource.includes("canStart") && !screenSource.includes("showBenefits"), "Production screen should expose Start / Surrender only and auto-start realtime after benefits.");
check(!screenSource.includes("2x") && !screenSource.includes("Pause"), "Production screen should not expose dev speed or pause controls.");
check(adapterSource.includes("FoodInstance") && adapterSource.includes("BattleEnemyInput") && adapterSource.includes("resolveFoodPortrait"), "Production adapter should accept production food/enemy inputs and portrait metadata.");
check(!adapterSource.includes("getDefaultFormalSkillIdsForFood") && !adapterSource.includes("commonActiveSkillsByFoodGroup") && adapterSource.includes('source !== "common"'), "Production adapter should not auto-equip fallback skills and should still reject compatibility skills.");
check(!adapterSource.includes("getEnemyFormalSkillLoadout"), "Production adapter should not apply enemy formal loadout resolution to player equipment.");
check(!adapterSource.includes("voice") && !adapterSource.includes("Voice"), "Production adapter should not filter Skill equipment by Voice availability.");
check(routeSource.includes("process.env.NODE_ENV === \"production\"") && routeSource.includes("notFound()"), "Dev route should be production-protected.");

if (errors.length > 0) {
  console.error("Realtime production battle validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime production battle validation passed.");
console.log(JSON.stringify({
  formalSkills: formalSkills.length,
  scenarios: 4,
  zeroSkillPreserved: true,
  route: "/dev/realtime-production-battle",
}, null, 2));
