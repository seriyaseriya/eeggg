import { createRequire } from "node:module";
import fs from "node:fs";
import Module from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const originalResolveFilename = Module._resolveFilename;
Module._resolveFilename = function resolveFilename(request, parent, isMain, options) {
  if (request.startsWith("@/")) {
    const resolved = path.join(repoRoot, request.slice(2));
    return originalResolveFilename.call(this, fs.existsSync(`${resolved}.ts`) ? `${resolved}.ts` : resolved, parent, isMain, options);
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

require.extensions[".ts"] = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
    },
    fileName: filename,
  });
  module._compile(output.outputText, filename);
};

const {
  advanceRealtimeBattle,
  canAutoUseRealtimeSkill,
  resolveRealtimeTargetIds,
  surrenderRealtimeBattle,
} = require("../features/battle-realtime/logic/advanceRealtimeBattle.ts");
const {
  createRealtimeBattleState,
  createRealtimeCombatantFixture,
  prepareRealtimeBattle,
  prepareAndStartRealtimeBattle,
  startRealtimeBattle,
} = require("../features/battle-realtime/logic/realtimeBattleState.ts");
const {
  applyBattleStartBenefits,
} = require("../features/battle-realtime/logic/realtimeBenefits.ts");
const {
  getEffectiveAttack,
  getEffectiveDefense,
  getEffectiveSpCost,
  getMoveCooldownModifierSeconds,
  getNormalAttackCooldownModifierSeconds,
  tickRealtimeStatuses,
  upsertRealtimeStatus,
} = require("../features/battle-realtime/logic/realtimeStatuses.ts");
const {
  getEffectiveMoveCooldownSeconds,
  getEffectiveNormalAttackCooldownSeconds,
} = require("../features/battle-realtime/logic/realtimeCooldown.ts");
const {
  convertLegacyDurationTurnsToSeconds,
  getEffectiveDamageReductionRatio,
  shouldTickIndividualMoveCooldownWhileKnockedOut,
} = require("../features/battle-realtime/logic/realtimePolicies.ts");
const {
  createRealtimeCombatantFromFoodInstance,
} = require("../features/battle-realtime/logic/createRealtimeCombatantFromFoodInstance.ts");
const {
  getSkillDefinition,
  isActiveMoveSkillDefinition,
  isPassiveBenefitSkillDefinition,
} = require("../features/skills/logic/skillDefinitions.ts");
const {
  getKnownSkillIds,
  getSkillEquipmentValidationIssues,
  getValidEquippedSkillIds,
} = require("../features/skills/logic/skillEquipment.ts");
const {
  resolveLegacySkillIdAlias,
} = require("../features/skills/logic/legacySkillIdMapping.ts");
const {
  deserializePlayerSaveData,
  serializePlayerSaveData,
} = require("../features/save/logic/playerSaveSerialization.ts");
const {
  createInitialPlayerSaveData,
} = require("../features/save/logic/createInitialPlayerSaveData.ts");
const {
  createLevelOneFoodInstance,
} = require("../features/save/logic/createLevelOneFoodInstance.ts");
const {
  foodCatalog,
} = require("../features/food/data/foods.ts");

const errors = [];
const realtimeLabSource = fs.readFileSync(
  path.join(repoRoot, "features/battle-realtime/components/RealtimeBattleLab.tsx"),
  "utf8",
);
const realtimeLabPageSource = fs.readFileSync(
  path.join(repoRoot, "app/dev/realtime-battle-lab/page.tsx"),
  "utf8",
);

const assertScenario = (label, condition) => {
  if (!condition) errors.push(label);
};

const rngFrom = (values) => {
  let index = 0;
  return () => {
    const value = values[index] ?? 0;
    index += 1;
    return value;
  };
};

const move = (overrides = {}) => ({
  id: "move_realtime_validation_damage",
  name: "Realtime validation damage",
  system: "tamago",
  attribute: "none",
  target: "singleEnemy",
  spCost: 2,
  accuracy: 100,
  effects: [{ type: "damage", multiplier: 1 }],
  isExclusive: false,
  role: "attack",
  description: "Realtime validation fixture.",
  ...overrides,
});

const reviveMove = move({
  id: "move_realtime_validation_revive",
  name: "Realtime validation revive",
  target: "singleAlly",
  spCost: 1,
  role: "heal",
  effects: [{ type: "revive", hpRatio: 0.5 }],
});

const benefit = (overrides = {}) => ({
  id: "benefit_realtime_validation",
  skillKind: "benefit",
  name: "Realtime validation benefit",
  description: "Realtime validation benefit fixture.",
  effects: [],
  ...overrides,
});

const makeState = (rng, overrides = {}) =>
  createRealtimeBattleState({
    rng,
    combatants: [
      createRealtimeCombatantFixture({
        instanceId: "rt-player-01",
        foodId: "food_tamagou",
        side: "player",
        partyIndex: 0,
        name: "Player",
        equippedSkillIds: ["move_realtime_validation_damage"],
        attack: 80,
        ...overrides.player,
      }),
      createRealtimeCombatantFixture({
        instanceId: "rt-enemy-01",
        foodId: "food_rice",
        side: "enemy",
        partyIndex: 0,
        name: "Enemy",
        equippedSkillIds: [],
        maxHp: 60,
        currentHp: 60,
        defense: 1,
        ...overrides.enemy,
      }),
      ...(overrides.extraCombatants ?? []),
    ],
  });

{
  const state = makeState(rngFrom([0, 0.99, 0.12, 0.34]));
  assertScenario(
    "Initial gauges should be normalized and less than 1",
    state.combatants.every(
      (combatant) =>
        combatant.normalAttackGauge >= 0 &&
        combatant.normalAttackGauge < 1 &&
        combatant.moveGauge >= 0 &&
        combatant.moveGauge < 1,
    ),
  );
  assertScenario(
    "Initial normal and move gauges should be independently initialized",
    state.combatants[0].normalAttackGauge !== state.combatants[0].moveGauge,
  );
}

{
  let unknownDurationRejected = false;
  try {
    convertLegacyDurationTurnsToSeconds(2);
  } catch {
    unknownDurationRejected = true;
  }
  assertScenario(
    "Legacy realtime duration conversion should use the formal table",
    convertLegacyDurationTurnsToSeconds(1) === 3 &&
      convertLegacyDurationTurnsToSeconds(3) === 10 &&
      unknownDurationRejected,
  );
  const reductionFixture = createRealtimeCombatantFixture({
    instanceId: "rt-reduction-policy",
    foodId: "food_tamagou",
    foodSystem: "egg",
    side: "player",
    partyIndex: 0,
    name: "Reduction policy",
  });
  const reductionState = prepareRealtimeBattle({ combatants: [reductionFixture, createRealtimeCombatantFixture({
    instanceId: "rt-reduction-enemy",
    foodId: "food_bread",
    foodSystem: "bread",
    side: "enemy",
    partyIndex: 0,
    name: "Reduction enemy",
  })] });
  const reductionCombatant = {
    ...reductionState.combatants[0],
    statuses: [
      {
        id: "reduction-a",
        effectKind: "damageReduction",
        value: { valueType: "ratio", value: 0.5 },
        sourceSkillId: "benefit_reduction_a",
        sourceCombatantId: "rt-reduction-policy",
        classification: "buff",
        durationMode: "temporary",
        remainingMs: 1000,
      },
      {
        id: "reduction-b",
        effectKind: "damageReduction",
        value: { valueType: "ratio", value: 0.6 },
        sourceSkillId: "benefit_reduction_b",
        sourceCombatantId: "rt-reduction-policy",
        classification: "buff",
        durationMode: "temporary",
        remainingMs: 1000,
      },
    ],
  };
  assertScenario(
    "Realtime damageReduction and KO cooldown policies should remain isolated",
    Math.abs(getEffectiveDamageReductionRatio(reductionCombatant) - 0.8) < 0.000001 &&
      shouldTickIndividualMoveCooldownWhileKnockedOut() === false,
  );
}

{
  const actor = createRealtimeCombatantFixture({
    instanceId: "rt-filter-actor",
    foodId: "food_tamagou",
    foodSystem: "egg",
    side: "player",
    partyIndex: 0,
    name: "Filter actor",
  });
  const breadEnemy = createRealtimeCombatantFixture({
    instanceId: "rt-filter-bread",
    foodId: "food_bread",
    foodSystem: "bread",
    side: "enemy",
    partyIndex: 0,
    name: "Bread enemy",
    currentHp: 20,
    maxHp: 100,
  });
  const riceEnemy = createRealtimeCombatantFixture({
    instanceId: "rt-filter-rice",
    foodId: "food_rice",
    foodSystem: "rice",
    side: "enemy",
    partyIndex: 1,
    name: "Rice enemy",
    currentHp: 10,
    maxHp: 100,
  });
  const combatants = [actor, breadEnemy, riceEnemy];
  assertScenario(
    "Realtime target filter should apply foodSystem before target rule selection",
    resolveRealtimeTargetIds({
      actor,
      combatants,
      filter: { foodSystems: ["bread"] },
      rng: rngFrom([0]),
      rule: "lowestHpRatioEnemy",
    })[0] === "rt-filter-bread",
  );
  assertScenario(
    "Realtime target filter should produce candidate 0 when no foodSystem matches",
    resolveRealtimeTargetIds({
      actor,
      combatants,
      filter: { foodSystems: ["seafood"] },
      rng: rngFrom([0]),
      rule: "randomEnemy",
    }).length === 0,
  );
  assertScenario(
    "Realtime auto-use should exclude moves after targetFilter removes every target",
    (() => {
      const prepared = prepareRealtimeBattle({ combatants });
      const preparedActor = prepared.combatants.find((combatant) => combatant.instanceId === actor.instanceId);
      return preparedActor !== undefined && !canAutoUseRealtimeSkill(
        preparedActor,
        move({
          id: "move_realtime_validation_filtered",
          targetFilter: { foodSystems: ["seafood"] },
        }),
        prepared.combatants,
      );
    })(),
  );
}

{
  const phaseMove = move({
    id: "move_realtime_validation_phase",
    spCost: 0,
    effects: [
      { type: "healSp", target: "self", valueType: "flat", amount: 1, trigger: "beforeMove" },
      { type: "barrier", target: "self", hpRatio: 0.1, trigger: "beforeDamage" },
      { type: "damage", multiplier: 0.1 },
      { type: "healHp", target: "self", heal: { valueType: "flat", amount: 1 }, trigger: "afterDamage" },
      { type: "healSp", target: "self", valueType: "flat", amount: 1, trigger: "afterMove" },
    ],
  });
  const phaseState = createRealtimeBattleState({
    rng: rngFrom([0, 0.99, 0, 0]),
    combatants: [
      createRealtimeCombatantFixture({
        instanceId: "rt-phase-player",
        foodId: "food_tamagou",
        foodSystem: "egg",
        side: "player",
        partyIndex: 0,
        name: "Phase player",
        equippedSkillIds: [phaseMove.id],
        maxHp: 100,
        currentHp: 90,
        maxSp: 30,
        currentSp: 20,
      }),
      createRealtimeCombatantFixture({
        instanceId: "rt-phase-enemy",
        foodId: "food_bread",
        foodSystem: "bread",
        side: "enemy",
        partyIndex: 0,
        name: "Phase enemy",
        maxHp: 1000,
        currentHp: 1000,
      }),
    ],
  });
  const advanced = advanceRealtimeBattle({
    state: phaseState,
    deltaMs: 100,
    skillDefinitions: [phaseMove],
    rng: rngFrom([0, 0, 0.99, 0.5]),
  });
  const phases = advanced.actionEvents
    .filter((event) => event.type === "realtimeTriggerPhase" && event.moveId === phaseMove.id)
    .map((event) => event.phase);
  assertScenario(
    "Realtime trigger scheduler should run move phases in formal order",
    phases.join(">") === "beforeMove>beforeDamage>damage>afterDamage>afterMove",
  );

  const healOnlyMove = move({
    id: "move_realtime_validation_heal_only_phase",
    target: "singleAlly",
    spCost: 0,
    role: "heal",
    effects: [{ type: "healHp", heal: { valueType: "flat", amount: 1 } }],
  });
  const healState = createRealtimeBattleState({
    rng: rngFrom([0, 0.99, 0, 0]),
    combatants: [
      createRealtimeCombatantFixture({
        instanceId: "rt-heal-player",
        foodId: "food_tamagou",
        foodSystem: "egg",
        side: "player",
        partyIndex: 0,
        name: "Heal player",
        equippedSkillIds: [healOnlyMove.id],
        currentHp: 50,
        maxHp: 100,
      }),
      createRealtimeCombatantFixture({
        instanceId: "rt-heal-enemy",
        foodId: "food_bread",
        foodSystem: "bread",
        side: "enemy",
        partyIndex: 0,
        name: "Heal enemy",
      }),
    ],
  });
  const healed = advanceRealtimeBattle({
    state: healState,
    deltaMs: 100,
    skillDefinitions: [healOnlyMove],
    rng: rngFrom([0]),
  });
  assertScenario(
    "Realtime non-damage moves should not emit a damage phase marker",
    healed.actionEvents.every((event) => event.type !== "realtimeTriggerPhase" || event.phase !== "damage"),
  );
}

{
  const gaugeMove = move({
    id: "move_realtime_validation_gauge_gain",
    spCost: 0,
    effects: [{ type: "damage", multiplier: 0.1 }],
    realtimeAfterMove: { moveGaugeGain: 0.5 },
  });
  const gaugeState = createRealtimeBattleState({
    rng: rngFrom([0, 0.99, 0, 0]),
    combatants: [
      createRealtimeCombatantFixture({
        instanceId: "rt-gauge-player",
        foodId: "food_tamagou",
        foodSystem: "egg",
        side: "player",
        partyIndex: 0,
        name: "Gauge player",
        equippedSkillIds: [gaugeMove.id],
      }),
      createRealtimeCombatantFixture({
        instanceId: "rt-gauge-enemy",
        foodId: "food_bread",
        foodSystem: "bread",
        side: "enemy",
        partyIndex: 0,
        name: "Gauge enemy",
        maxHp: 1000,
        currentHp: 1000,
      }),
    ],
  });
  const advanced = advanceRealtimeBattle({
    state: gaugeState,
    deltaMs: 100,
    skillDefinitions: [gaugeMove],
    rng: rngFrom([0, 0, 0.99, 0.5]),
  });
  const actor = advanced.combatants.find((combatant) => combatant.instanceId === "rt-gauge-player");
  assertScenario(
    "Realtime afterMove moveGaugeGain should apply after the move without recursive same-action firing",
    actor !== undefined &&
      actor.moveGauge >= 0.5 &&
      advanced.actionEvents.filter((event) => event.type === "activeMove" && event.moveId === gaugeMove.id).length === 1,
  );
}

{
  assertScenario(
    "Realtime Battle Lab page should be dev-only protected",
    realtimeLabPageSource.includes('process.env.NODE_ENV === "production"') &&
      realtimeLabPageSource.includes("notFound()"),
  );
  assertScenario(
    "Realtime Battle Lab should use official prepare/apply/start flow",
    realtimeLabSource.includes("prepareAndStartRealtimeBattle") &&
      realtimeLabSource.includes("prepareRealtimeBattle"),
  );
  assertScenario(
    "Realtime Battle Lab should use realtime Skill resolver and Benefit master instead of local benefit fixtures",
    realtimeLabSource.includes("getAllRealtimeSkillDefinitions") &&
      realtimeLabSource.includes("getAllRealtimeBenefitSkillDefinitions") &&
      !realtimeLabSource.includes("const benefitFixtures"),
  );
  assertScenario(
    "Realtime Battle Lab should expose Start/Pause/Resume/Reset controls and speed options",
    ["Start", "Pause", "Resume", "Reset", "0.5x", "1x", "2x"].every((token) => realtimeLabSource.includes(token)),
  );
  assertScenario(
    "Realtime Battle Lab should display gauges, effective cooldowns, statuses, events, and inspector values",
    [
      "normalAttackGauge",
      "moveGauge",
      "getEffectiveNormalAttackCooldownSeconds",
      "getEffectiveMoveCooldownSeconds",
      "statuses",
      "Action Events",
      "Debug Inspector",
    ].every((token) => realtimeLabSource.includes(token)),
  );
}

{
  const moveSkill = getSkillDefinition("move_common_egg_01");
  const benefitSkill = getSkillDefinition("benefit_lab_attack_20");
  assertScenario(
    "Existing Move IDs should resolve as Active Move skills",
    moveSkill?.skillKind === "move" && isActiveMoveSkillDefinition(moveSkill),
  );
  assertScenario(
    "Benefit IDs should resolve as Passive Benefit skills",
    benefitSkill?.skillKind === "benefit" && isPassiveBenefitSkillDefinition(benefitSkill),
  );
  assertScenario("Unknown Skill IDs should not resolve", getSkillDefinition("skill_missing") === undefined);

  const knownSkillIds = [
    resolveLegacySkillIdAlias("move_common_egg_01"),
    resolveLegacySkillIdAlias("move_common_bread_01"),
    "benefit_lab_attack_20",
    "benefit_lab_defense_20",
  ];
  assertScenario(
    "Skill equipment should allow 0 to 4 mixed move/benefit skills",
    getSkillEquipmentValidationIssues({ equippedSkillIds: [], knownSkillIds }).length === 0 &&
      getSkillEquipmentValidationIssues({ equippedSkillIds: knownSkillIds, knownSkillIds }).length === 0,
  );
  assertScenario(
    "Skill equipment should reject 5 or more slots",
    getSkillEquipmentValidationIssues({
      equippedSkillIds: [...knownSkillIds, "benefit_lab_move_ct_minus_05"],
      knownSkillIds: [...knownSkillIds, "benefit_lab_move_ct_minus_05"],
    }).some((issue) => issue.type === "tooMany"),
  );
  assertScenario(
    "Skill equipment should reject duplicates",
    getSkillEquipmentValidationIssues({
      equippedSkillIds: ["move_common_egg_01", "move_common_egg_01"],
      knownSkillIds,
    }).some((issue) => issue.type === "duplicate"),
  );
  assertScenario(
    "Skill equipment should reject unknown and unlearned IDs",
    getSkillEquipmentValidationIssues({
      equippedSkillIds: ["skill_missing", "move_common_sweet_01"],
      knownSkillIds,
    }).some((issue) => issue.type === "unknown") &&
      getSkillEquipmentValidationIssues({
        equippedSkillIds: ["move_common_sweet_01"],
        knownSkillIds,
      }).some((issue) => issue.type === "unlearned"),
  );
}

{
  const oldSave = {
    id: "save_old_realtime_skill",
    saveVersion: 2,
    heroInstanceId: "food_instance_hero",
    fe: 0,
    partyInstanceIds: ["food_instance_hero"],
    ownedFoods: [
      {
        instanceId: "food_instance_hero",
        foodId: "food_egg",
        level: 1,
        experience: 0,
        stats: { hp: 10, attack: 5, defense: 4, sp: 6 },
        progressionStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 },
        inheritedStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 },
        foodSystemStatBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 },
        knownMoveIds: ["move_common_egg_01"],
        modifierIds: [],
        miracleCookingCount: 0,
        parentInstanceIds: [],
        createdAt: "2026-01-01T00:00:00.000Z",
        isHero: true,
        heroName: "Tamagou",
        heroBonus: {},
      },
    ],
    discoveredFoodIds: [],
    learnedRecipeIds: [],
    defeatedBossIds: [],
    storyProgress: { currentChapter: "opening", unlockedAreas: [], flags: {} },
    recipeMapProgress: { clearedStageIds: [], unlockedLocationIds: [] },
    currentWorldLocation: { destination: "food-town", position: { x: 0, y: 0, z: 4.8 } },
    stageExplorationStates: [],
    foodTownStoryProgress: "ready-to-depart",
    tutorialProgress: { completedIds: [] },
    presentationProgress: { completedAreaIntroIds: [], completedOpeningIds: [] },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
  const migrated = deserializePlayerSaveData(JSON.stringify(oldSave));
  const migratedFood = migrated.ownedFoods[0];
  assertScenario(
    "Old saves should migrate missing Skill fields to empty arrays without guessing a loadout",
    Array.isArray(migratedFood.knownBenefitIds) &&
      migratedFood.knownBenefitIds.length === 0 &&
      Array.isArray(migratedFood.equippedSkillIds) &&
      migratedFood.equippedSkillIds.length === 0,
  );
  const roundTripped = deserializePlayerSaveData(serializePlayerSaveData({
    ...migrated,
    ownedFoods: [
      {
        ...migratedFood,
        knownBenefitIds: ["benefit_lab_attack_20"],
        equippedSkillIds: ["move_common_egg_01", "benefit_lab_attack_20"],
      },
    ],
  }));
  assertScenario(
    "Save serialization should roundtrip knownBenefitIds and equippedSkillIds",
    roundTripped.ownedFoods[0].knownBenefitIds.join(",") === "benefit_lab_attack_20" &&
      roundTripped.ownedFoods[0].equippedSkillIds.join(",") === "move_common_egg_01,benefit_lab_attack_20",
  );
  const newSave = createInitialPlayerSaveData({
    saveId: "save_new_skill",
    heroName: "Tamagou",
    createdAt: "2026-01-01T00:00:00.000Z",
    heroInstanceId: "food_instance_new_hero",
  });
  assertScenario(
    "New Game should create legal empty realtime Skill equipment",
    newSave.ownedFoods[0].knownBenefitIds.length === 0 &&
      newSave.ownedFoods[0].equippedSkillIds.length === 0,
  );
}

{
  const egg = foodCatalog.find((food) => food.id === "food_egg");
  const foodInstance = createLevelOneFoodInstance({
    foodDefinition: egg,
    instanceId: "food_instance_adapter",
    createdAt: "2026-01-01T00:00:00.000Z",
    knownMoveIds: ["move_common_egg_01"],
    knownBenefitIds: ["benefit_lab_attack_20"],
    equippedSkillIds: ["move_common_egg_01", "benefit_lab_attack_20", "move_missing"],
  });
  const mappedEggSkill = resolveLegacySkillIdAlias("move_common_egg_01");
  const combatant = createRealtimeCombatantFromFoodInstance({
    foodDefinition: egg,
    foodInstance,
    side: "player",
    partyIndex: 0,
  });
  assertScenario(
    "Realtime production adapter should pass only valid equipped Skills from FoodInstance",
    combatant.equippedSkillIds.join(",") === `${mappedEggSkill},benefit_lab_attack_20`,
  );
  assertScenario(
    "Known Skill resolver should combine known Moves and known Benefits",
    getKnownSkillIds(foodInstance).join(",") === `${mappedEggSkill},benefit_lab_attack_20`,
  );
  assertScenario(
    "Valid equipment sanitizer should not crash on unknown equipped Skill IDs",
    getValidEquippedSkillIds(foodInstance).join(",") === `${mappedEggSkill},benefit_lab_attack_20`,
  );
}

{
  const prepared = prepareRealtimeBattle({
    combatants: [
      createRealtimeCombatantFixture({
        instanceId: "rt-player-01",
        foodId: "food_tamagou",
        side: "player",
        partyIndex: 0,
        name: "Player",
        equippedSkillIds: ["benefit_realtime_validation"],
      }),
      createRealtimeCombatantFixture({
        instanceId: "rt-enemy-01",
        foodId: "food_rice",
        side: "enemy",
        partyIndex: 0,
        name: "Enemy",
      }),
    ],
  });
  const benefited = applyBattleStartBenefits({
    state: prepared,
    skillDefinitions: [
      benefit({
        effects: [
          {
            type: "status",
            target: "self",
            effectKind: "attackModifier",
            value: { valueType: "ratio", value: 0.2 },
          },
        ],
      }),
    ],
  });
  const started = startRealtimeBattle({ state: benefited, rng: rngFrom([0.25, 0.99, 0.75, 0.9]) });
  assertScenario(
    "Battle start benefits should apply before realtime clock and initial gauge",
    benefited.elapsedMs === 0 &&
      benefited.combatants[0].normalAttackGauge === 0 &&
      benefited.combatants[0].statuses.length === 1 &&
      started.phase === "running" &&
      started.combatants[0].normalAttackGauge === 0.25,
  );
  assertScenario(
    "Benefit skills should not be included as active move candidates",
    advanceRealtimeBattle({
      state: started,
      deltaMs: 1000,
      rng: rngFrom([0, 0]),
      skillDefinitions: [
        benefit({
          effects: [
            {
              type: "status",
              target: "self",
              effectKind: "attackModifier",
              value: { valueType: "ratio", value: 0.2 },
            },
          ],
        }),
      ],
    }).actionEvents.some((event) => event.type === "activeMove" && event.skippedReason === "noCandidates"),
  );
}

{
  const state = makeState(rngFrom([0, 0, 0, 0]));
  const combatant = state.combatants[0];
  const first = upsertRealtimeStatus({
    combatant,
    status: {
      id: "skill-a:attackModifier:0",
      effectKind: "attackModifier",
      value: { valueType: "ratio", value: 0.2 },
      sourceSkillId: "skill-a",
      sourceCombatantId: combatant.instanceId,
      classification: "buff",
      durationMode: "temporary",
      remainingMs: 1000,
    },
  }).combatant;
  const second = upsertRealtimeStatus({
    combatant: first,
    status: {
      id: "skill-b:attackModifier:0",
      effectKind: "attackModifier",
      value: { valueType: "ratio", value: 0.3 },
      sourceSkillId: "skill-b",
      sourceCombatantId: combatant.instanceId,
      classification: "buff",
      durationMode: "temporary",
      remainingMs: 1000,
    },
  }).combatant;
  const extended = upsertRealtimeStatus({
    combatant: second,
    status: {
      id: "skill-a:attackModifier:0",
      effectKind: "attackModifier",
      value: { valueType: "ratio", value: 0.2 },
      sourceSkillId: "skill-a",
      sourceCombatantId: combatant.instanceId,
      classification: "buff",
      durationMode: "temporary",
      remainingMs: 500,
    },
  });
  assertScenario(
    "Different source statuses should stack while same source extends duration without adding amount",
    extended.combatant.statuses.length === 2 &&
      getEffectiveAttack(extended.combatant) === combatant.attack * 1.5 &&
      extended.combatant.statuses.find((status) => status.id === "skill-a:attackModifier:0")?.remainingMs === 1500,
  );

  const ticked = tickRealtimeStatuses(
    { ...state, combatants: [extended.combatant, state.combatants[1]] },
    1600,
  );
  assertScenario(
    "Temporary realtime statuses should decrement and expire by milliseconds",
    ticked.combatants[0].statuses.length === 0 &&
      ticked.events.some((event) => event.type === "realtimeStatusExpired"),
  );
}

{
  const state = prepareAndStartRealtimeBattle({
    combatants: [
      createRealtimeCombatantFixture({
        instanceId: "rt-player-01",
        foodId: "food_tamagou",
        side: "player",
        partyIndex: 0,
        name: "Player",
        equippedSkillIds: ["benefit_realtime_validation"],
      }),
      createRealtimeCombatantFixture({
        instanceId: "rt-player-02",
        foodId: "food_bread",
        side: "player",
        partyIndex: 1,
        name: "Ally",
      }),
      createRealtimeCombatantFixture({
        instanceId: "rt-enemy-01",
        foodId: "food_rice",
        side: "enemy",
        partyIndex: 0,
        name: "Enemy",
      }),
    ],
    skillDefinitions: [
      benefit({
        effects: [
          {
            type: "status",
            target: "allAllies",
            effectKind: "attackModifier",
            value: { valueType: "ratio", value: 0.1 },
          },
          {
            type: "status",
            target: "self",
            effectKind: "normalAttackCooldownModifier",
            value: { valueType: "flat", value: -0.2 },
          },
          {
            type: "status",
            target: "self",
            effectKind: "moveCooldownModifier",
            value: { valueType: "flat", value: -0.5 },
          },
          {
            type: "status",
            target: "self",
            effectKind: "spCostModifier",
            value: { valueType: "flat", value: -2 },
          },
        ],
      }),
    ],
    rng: rngFrom([0, 0, 0, 0, 0, 0]),
  });
  const player = state.combatants[0];
  const ally = state.combatants[1];
  assertScenario(
    "Benefit should support self and all allies targets",
    getEffectiveAttack(player) === player.attack * 1.1 &&
      getEffectiveAttack(ally) === ally.attack * 1.1,
  );
  assertScenario(
    "Defense modifier should contribute to effective defense",
    getEffectiveDefense({
      ...player,
      statuses: [
        ...player.statuses,
        {
          id: "benefit-defense:defenseModifier:0",
          effectKind: "defenseModifier",
          value: { valueType: "ratio", value: 0.25 },
          sourceSkillId: "benefit-defense",
          sourceCombatantId: player.instanceId,
          classification: "buff",
          durationMode: "battlePersistent",
        },
      ],
    }) === player.defense * 1.25,
  );
  assertScenario(
    "Benefit should expose cooldown and SP cost modifiers",
    getNormalAttackCooldownModifierSeconds(player) === -0.2 &&
      getMoveCooldownModifierSeconds(player) === -0.5 &&
      getEffectiveSpCost(player, 5) === 3,
  );
}

{
  const state = makeState(rngFrom([0.99, 0, 0, 0]), {
    enemy: { currentHp: 1, maxHp: 1 },
  });
  const enemy = state.combatants[1];
  const advanced = advanceRealtimeBattle({
    state: {
      ...state,
      combatants: [
        state.combatants[0],
        {
          ...enemy,
          statuses: [
            {
              id: "temp:attackModifier:0",
              effectKind: "attackModifier",
              value: { valueType: "ratio", value: 0.5 },
              sourceSkillId: "temp",
              sourceCombatantId: enemy.instanceId,
              classification: "buff",
              durationMode: "temporary",
              remainingMs: 10000,
            },
            {
              id: "persistent:attackModifier:0",
              effectKind: "attackModifier",
              value: { valueType: "ratio", value: 0.5 },
              sourceSkillId: "persistent",
              sourceCombatantId: enemy.instanceId,
              classification: "buff",
              durationMode: "battlePersistent",
            },
          ],
        },
      ],
    },
    deltaMs: 20,
    rng: rngFrom([0, 0.5]),
    skillDefinitions: [],
  });
  const knockedOutEnemy = advanced.combatants.find((combatant) => combatant.instanceId === "rt-enemy-01");
  assertScenario(
    "KO should clear temporary statuses and preserve battlePersistent statuses",
    knockedOutEnemy.knockedOut === true &&
      knockedOutEnemy.statuses.length === 1 &&
      knockedOutEnemy.statuses[0].durationMode === "battlePersistent",
  );
}

{
  assertScenario(
    "Normal attack cooldown should use additive seconds with 0.1 minimum",
    getEffectiveNormalAttackCooldownSeconds([-0.2, -0.1]) === 0.7 &&
      getEffectiveMoveCooldownSeconds([-10]) === 0.1,
  );
}

{
  const state = makeState(rngFrom([0.99, 0, 0, 0]));
  const advanced = advanceRealtimeBattle({
    state,
    deltaMs: 20,
    rng: rngFrom([0, 0.5]),
    skillDefinitions: [],
  });
  assertScenario(
    "Normal attack should auto-fire when gauge reaches 1",
    advanced.actionEvents.some((event) => event.type === "normalAttack" && event.targetId === "rt-enemy-01"),
  );
  assertScenario(
    "Normal attack should consume one gauge cycle with overflow preserved",
    advanced.combatants[0].normalAttackGauge > 0 && advanced.combatants[0].normalAttackGauge < 0.02,
  );
}

{
  const state = makeState(rngFrom([0, 0.99, 0, 0]));
  const advanced = advanceRealtimeBattle({
    state,
    deltaMs: 40,
    rng: rngFrom([0, 0, 0, 0.5]),
    skillDefinitions: [move()],
  });
  const player = advanced.combatants.find((combatant) => combatant.instanceId === "rt-player-01");
  assertScenario(
    "Move gauge should auto-select equipped active moves",
    advanced.actionEvents.some((event) => event.type === "activeMove" && event.moveId === "move_realtime_validation_damage"),
  );
  assertScenario("Move use should spend SP", player.currentSp === player.maxSp - 2);
}

{
  const state = makeState(rngFrom([0, 0.99, 0, 0]), {
    player: { currentSp: 0 },
  });
  const advanced = advanceRealtimeBattle({
    state,
    deltaMs: 40,
    rng: rngFrom([]),
    skillDefinitions: [move()],
  });
  assertScenario(
    "SP shortage should exclude moves and consume move gauge cycle",
    advanced.actionEvents.some((event) => event.type === "activeMove" && event.skippedReason === "noCandidates") &&
      advanced.combatants[0].moveGauge < 0.01,
  );
}

{
  const state = makeState(rngFrom([0.99, 0.99, 0, 0]), {
    enemy: { currentHp: 1, maxHp: 1 },
  });
  const advanced = advanceRealtimeBattle({
    state,
    deltaMs: 40,
    rng: rngFrom([0, 0.5]),
    skillDefinitions: [move()],
  });
  const actionOnlyEvents = advanced.actionEvents.filter((event) => event.type === "normalAttack" || event.type === "activeMove");
  assertScenario(
    "Same-combatant normal and move ready should process as one action set before result",
      actionOnlyEvents[0]?.type === "normalAttack" &&
      actionOnlyEvents[1]?.type === "activeMove" &&
      actionOnlyEvents[1]?.skippedReason === "noValidTarget" &&
      advanced.result.status === "victory",
  );
}

{
  const knockedOutAlly = createRealtimeCombatantFixture({
    instanceId: "rt-player-02",
    foodId: "food_bread",
    side: "player",
    partyIndex: 1,
    name: "Ally",
    maxHp: 40,
    currentHp: 0,
    equippedSkillIds: [],
  });
  const state = makeState(rngFrom([0, 0.99, 0, 0, 0, 0]), {
    player: { equippedSkillIds: ["move_realtime_validation_revive"] },
    extraCombatants: [knockedOutAlly],
  });
  const advanced = advanceRealtimeBattle({
    state,
    deltaMs: 40,
    rng: rngFrom([0, 0]),
    skillDefinitions: [reviveMove],
  });
  const ally = advanced.combatants.find((combatant) => combatant.instanceId === "rt-player-02");
  assertScenario("Revive move should be able to clear knockedOut", ally.knockedOut === false && ally.currentHp === 20);
}

{
  const state = makeState(rngFrom([0, 0, 0, 0]));
  const surrendered = surrenderRealtimeBattle(state);
  const advanced = advanceRealtimeBattle({
    state: surrendered,
    deltaMs: 1000,
    rng: rngFrom([]),
    skillDefinitions: [move()],
  });
  assertScenario(
    "Surrender should stop realtime progression",
    advanced.result.status === "surrendered" && advanced.elapsedMs === surrendered.elapsedMs,
  );
}

{
  const lowEnemy = createRealtimeCombatantFixture({
    instanceId: "rt-enemy-02",
    foodId: "food_bread",
    side: "enemy",
    partyIndex: 1,
    name: "Low Enemy",
    maxHp: 100,
    currentHp: 10,
  });
  const state = makeState(rngFrom([0, 0, 0, 0]), {
    extraCombatants: [lowEnemy],
  });
  assertScenario(
    "Realtime targetRule should resolve lowest/highest HP ratio and other ally targets",
    resolveRealtimeTargetIds({
      actor: state.combatants[0],
      combatants: state.combatants,
      rule: "lowestHpRatioEnemy",
      rng: rngFrom([0]),
    }).join(",") === "rt-enemy-02" &&
      resolveRealtimeTargetIds({
        actor: state.combatants[0],
        combatants: state.combatants,
        rule: "highestHpRatioEnemy",
        rng: rngFrom([0]),
      }).join(",") === "rt-enemy-01" &&
      resolveRealtimeTargetIds({
        actor: state.combatants[0],
        combatants: [
          ...state.combatants,
          createRealtimeCombatantFixture({
            instanceId: "rt-player-02",
            foodId: "food_bread",
            side: "player",
            partyIndex: 1,
            name: "Ally",
          }),
        ],
        rule: "randomOtherAlly",
        rng: rngFrom([0]),
      }).join(",") === "rt-player-02",
  );
}

{
  const state = makeState(rngFrom([0, 0, 0, 0]));
  const healMove = move({
    id: "move_realtime_validation_heal",
    target: "allAllies",
    role: "heal",
    effects: [{ type: "healHp", heal: { valueType: "maxHpRatio", amount: 0.3 } }],
  });
  const spMove = move({
    id: "move_realtime_validation_sp",
    target: "self",
    role: "heal",
    effects: [{ type: "healSp", valueType: "flat", amount: 3 }],
  });
  assertScenario(
    "Realtime auto-use should exclude full HP heal and full SP heal",
    !canAutoUseRealtimeSkill(state.combatants[0], healMove, state.combatants) &&
      !canAutoUseRealtimeSkill(state.combatants[0], spMove, state.combatants),
  );
  assertScenario(
    "Realtime auto-use should allow heal when an affected target is damaged",
    canAutoUseRealtimeSkill(
      { ...state.combatants[0], currentHp: 50 },
      healMove,
      [{ ...state.combatants[0], currentHp: 50 }, state.combatants[1]],
    ),
  );
}

{
  const barrierMove = move({
    id: "move_realtime_validation_barrier",
    target: "self",
    role: "buff",
    spCost: 0,
    effects: [{ type: "barrier", hpRatio: 0.5 }],
  });
  const state = makeState(rngFrom([0, 0.99, 0, 0]));
  const withBarrier = advanceRealtimeBattle({
    state: {
      ...state,
      combatants: [{ ...state.combatants[0], equippedSkillIds: [barrierMove.id] }, state.combatants[1]],
    },
    deltaMs: 40,
    rng: rngFrom([0, 0, 0]),
    skillDefinitions: [barrierMove],
  });
  const protectedPlayer = withBarrier.combatants[0];
  assertScenario(
    "Realtime barrier should be applied as a status with remaining value",
    protectedPlayer.statuses.some((status) => status.effectKind === "barrier" && status.remainingValue === 50),
  );
}

{
  const regenMove = move({
    id: "move_realtime_validation_regen",
    target: "self",
    role: "heal",
    spCost: 0,
    effects: [{ type: "regeneration", hpRatio: 0.1, durationTurns: 3 }],
  });
  const state = makeState(rngFrom([0, 0.99, 0, 0]), {
    player: { currentHp: 50, equippedSkillIds: [regenMove.id] },
  });
  const applied = advanceRealtimeBattle({
    state,
    deltaMs: 40,
    rng: rngFrom([0, 0, 0]),
    skillDefinitions: [regenMove],
  });
  const ticked = tickRealtimeStatuses(applied, 1000);
  assertScenario(
    "Realtime regeneration should tick by milliseconds without turn end",
    ticked.combatants[0].currentHp > applied.combatants[0].currentHp &&
      ticked.events.some((event) => event.type === "realtimeRegenerationTick"),
  );
}

{
  const cooldownMove = move({
    id: "move_realtime_validation_cooldown",
    spCost: 0,
    cooldownTurns: 1,
    effects: [{ type: "damage", multiplier: 0.1 }],
  });
  const state = makeState(rngFrom([0, 0.99, 0, 0]), {
    player: { equippedSkillIds: [cooldownMove.id] },
  });
  const first = advanceRealtimeBattle({
    state,
    deltaMs: 40,
    rng: rngFrom([0, 0, 0.5]),
    skillDefinitions: [cooldownMove],
  });
  const runtime = first.combatants[0].moveRuntime[cooldownMove.id];
  const second = advanceRealtimeBattle({
    state: { ...first, combatants: [{ ...first.combatants[0], moveGauge: 0.99 }, first.combatants[1]] },
    deltaMs: 40,
    rng: rngFrom([]),
    skillDefinitions: [cooldownMove],
  });
  assertScenario(
    "Realtime individual cooldown should exclude a move until its cooldownRemainingMs reaches zero",
    runtime?.cooldownRemainingMs > 0 &&
      second.actionEvents.some((event) => event.type === "activeMove" && event.skippedReason === "noCandidates"),
  );
}

{
  const cooldownSecondsMove = move({
    id: "move_realtime_validation_cooldown_seconds",
    spCost: 0,
    cooldownSeconds: 10,
    effects: [{ type: "damage", multiplier: 0.1 }],
  });
  const state = makeState(rngFrom([0, 0.99, 0, 0]), {
    player: { equippedSkillIds: [cooldownSecondsMove.id] },
    extraCombatants: [
      createRealtimeCombatantFixture({
        instanceId: "rt-cooldown-ally",
        foodId: "food_bread",
        foodSystem: "bread",
        side: "player",
        partyIndex: 1,
        name: "Cooldown ally",
      }),
    ],
  });
  const used = advanceRealtimeBattle({
    state,
    deltaMs: 40,
    rng: rngFrom([0, 0, 0.5]),
    skillDefinitions: [cooldownSecondsMove],
  });
  const runtimeAfterUse = used.combatants[0].moveRuntime[cooldownSecondsMove.id];
  const knockedOut = {
    ...used,
    combatants: [
      {
        ...used.combatants[0],
        currentHp: 0,
        knockedOut: true,
      },
      ...used.combatants.slice(1),
    ],
  };
  const afterKoTime = advanceRealtimeBattle({
    state: knockedOut,
    deltaMs: 250,
    rng: rngFrom([]),
    skillDefinitions: [cooldownSecondsMove],
  });
  const runtimeWhileKo = afterKoTime.combatants[0].moveRuntime[cooldownSecondsMove.id];
  const revived = {
    ...afterKoTime,
    combatants: [
      {
        ...afterKoTime.combatants[0],
        currentHp: 10,
        knockedOut: false,
      },
      ...afterKoTime.combatants.slice(1),
    ],
  };
  const afterReviveTime = advanceRealtimeBattle({
    state: revived,
    deltaMs: 250,
    rng: rngFrom([]),
    skillDefinitions: [cooldownSecondsMove],
  });
  const runtimeAfterRevive = afterReviveTime.combatants[0].moveRuntime[cooldownSecondsMove.id];
  assertScenario(
    "Realtime cooldownSeconds should be 10s and pause while KO, then resume after revive",
    runtimeAfterUse?.cooldownRemainingMs === 10000 &&
      runtimeWhileKo?.cooldownRemainingMs === runtimeAfterUse.cooldownRemainingMs &&
      runtimeAfterRevive?.cooldownRemainingMs < runtimeWhileKo.cooldownRemainingMs,
  );
}

if (errors.length > 0) {
  console.error("Realtime battle validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime battle validation passed.");
