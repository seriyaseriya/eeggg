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
      resolveJsonModule: true,
      jsx: ts.JsxEmit.ReactJSX,
    },
    fileName: filename,
  });
  module._compile(output.outputText, filename);
};

const {
  applyRealtimeBuildModifiers,
  consumeBarrier,
  consumeHeat,
  consumeMatchingOneShotCharges,
  consumeSeedResource,
  evaluateRealtimeAutoUseConditions,
  getBarrierValue,
  getSkillRuntimeTags,
  incrementBuildCounter,
  resetBuildCounter,
  resolveBuildResourceValue,
  resolveBuildScalingValue,
  resolveRealtimeTargetQuery,
} = require("../features/battle-realtime/logic/realtimeBuildRuntime.ts");
const {
  createRealtimeCombatantFixture,
  prepareRealtimeBattle,
  startRealtimeBattle,
} = require("../features/battle-realtime/logic/realtimeBattleState.ts");
const {
  advanceRealtimeBattle,
} = require("../features/battle-realtime/logic/advanceRealtimeBattle.ts");
const {
  addSeed,
  applyTemperatureChange,
} = require("../features/battle-realtime/logic/realtimeResources.ts");
const {
  upsertRealtimeStatus,
} = require("../features/battle-realtime/logic/realtimeStatuses.ts");
const {
  realtimeMoveSummary,
} = require("../features/battle-realtime/data/realtimeMoves.ts");

const errors = [];
const assertCheck = (label, condition) => {
  if (!condition) errors.push(label);
};
const approx = (left, right, epsilon = 0.000001) => Math.abs(left - right) < epsilon;
const rng = (value = 0) => () => value;

const combatant = (patch = {}) => {
  const input = createRealtimeCombatantFixture({
    instanceId: patch.instanceId ?? "rt-build-player",
    foodId: patch.foodId ?? "food_tamagou",
    foodSystem: patch.foodSystem ?? "none",
    side: patch.side ?? "player",
    partyIndex: patch.partyIndex ?? 0,
    name: patch.name ?? "Build Tester",
    maxHp: patch.maxHp ?? 100,
    currentHp: patch.currentHp,
    maxSp: patch.maxSp ?? 20,
    currentSp: patch.currentSp,
    attack: patch.attack ?? 30,
    defense: patch.defense ?? 5,
    equippedSkillIds: patch.equippedSkillIds ?? [],
  });
  return {
    ...input,
    attributes: patch.attributes ?? [],
  };
};

const readyState = (playerPatch = {}, enemyPatch = {}) => startRealtimeBattle({
  state: prepareRealtimeBattle({
    combatants: [
      combatant(playerPatch),
      combatant({
        instanceId: "rt-build-enemy",
        foodId: "food_curry",
        side: "enemy",
        name: "Build Target",
        maxHp: 100,
        currentHp: 100,
        ...enemyPatch,
      }),
    ],
  }),
  rng: rng(0),
});

{
  const skill = {
    id: "move_build_heavy",
    primaryCategory: "heavy",
    tags: ["heavy", "finisher"],
    effects: [{ type: "damage", multiplier: 4 }],
  };
  const tags = getSkillRuntimeTags(skill);
  assertCheck("runtime tags keep primaryCategory separate from tags", tags.primaryCategory === "heavy" && tags.tags.includes("finisher"));
}

{
  const state = readyState();
  const owner = {
    ...state.combatants[0],
    buildRuntime: {
      ...state.combatants[0].buildRuntime,
      persistentModifiers: [
        { id: "m1", kind: "tagDamage", sourceSkillId: "benefit_tag", valueType: "ratio", value: 0.05, scope: { type: "tag", tag: "heavy" } },
      ],
    },
  };
  const value = applyRealtimeBuildModifiers({
    baseValue: 100,
    combatant: owner,
    kind: "tagDamage",
    skill: { tags: ["heavy"] },
  });
  assertCheck("tag-scoped modifier applies without skill-id branching", approx(value, 105));
}

{
  let owner = readyState().combatants[0];
  owner = {
    ...owner,
    buildRuntime: {
      ...owner.buildRuntime,
      persistentModifiers: [
        { id: "snowball-a", kind: "normalAttackCooldown", sourceSkillId: "benefit_snowball", valueType: "flat", value: -0.01 },
        { id: "snowball-b", kind: "normalAttackCooldown", sourceSkillId: "benefit_snowball", valueType: "flat", value: -0.02 },
      ],
    },
  };
  const value = applyRealtimeBuildModifiers({ baseValue: 0, combatant: owner, kind: "normalAttackCooldown" });
  assertCheck("battle persistent snowball modifiers stack without hard cap in modifier layer", approx(value, -0.03));
}

{
  let owner = readyState().combatants[0];
  owner = incrementBuildCounter(owner, "normalAttackActionCount");
  owner = incrementBuildCounter(owner, "normalAttackActionCount", 2);
  owner = incrementBuildCounter(owner, "sinceSkill", 1, "sinceSkillUse");
  owner = resetBuildCounter(owner, "sinceSkill");
  assertCheck("counter accumulation and reset are data driven", owner.buildRuntime.counters.normalAttackActionCount.value === 3 && owner.buildRuntime.counters.sinceSkill === undefined);
}

{
  let owner = {
    ...readyState().combatants[0],
    buildRuntime: {
      ...readyState().combatants[0].buildRuntime,
      oneShotCharges: [{
        id: "charge-1",
        sourceSkillId: "benefit_charge",
        remainingCharges: 1,
        targetTags: ["heavy", "finisher"],
        modifier: { id: "charge-mod", kind: "spCost", sourceSkillId: "benefit_charge", valueType: "ratio", value: -0.5 },
      }],
    },
  };
  const result = consumeMatchingOneShotCharges({ combatant: owner, kind: "spCost", skill: { tags: ["heavy"] } });
  assertCheck("one-shot charge consumes by target tag", result.modifiers.length === 1 && result.combatant.buildRuntime.oneShotCharges.length === 0);
}

{
  const state = readyState();
  const barrierStatus = {
    id: "barrier-test",
    effectKind: "barrier",
    sourceSkillId: "benefit_barrier",
    sourceCombatantId: state.combatants[0].instanceId,
    classification: "buff",
    durationMode: "temporary",
    remainingMs: 10000,
    remainingValue: 40,
  };
  const withBarrier = upsertRealtimeStatus({ combatant: state.combatants[0], status: barrierStatus }).combatant;
  const barrierConsumed = consumeBarrier(withBarrier, 25);
  const barrierBeforeConsume = getBarrierValue(withBarrier);
  const heatApplied = applyTemperatureChange({
    combatant: barrierConsumed.combatant,
    delta: 4,
    nowMs: 0,
    sourceAttack: 30,
    sourceCombatantId: withBarrier.instanceId,
    sourceSkillId: "benefit_heat",
  }).combatant;
  const heatConsumed = consumeHeat(heatApplied, 2);
  const seeded = addSeed({
    combatant: heatConsumed.combatant,
    count: 3,
    nowMs: 0,
    sourceCombatantId: withBarrier.instanceId,
    sourceSkillId: "benefit_seed",
  }).combatant;
  const seedConsumed = consumeSeedResource({
    combatant: seeded,
    count: 2,
    nowMs: 100,
    sourceCombatantId: withBarrier.instanceId,
    sourceSkillId: "benefit_seed_consume",
  });
  assertCheck(
    "barrier heat seed consumption reports actual consumed values",
    barrierBeforeConsume === 40 && barrierConsumed.actualConsumed === 25 && heatConsumed.actualConsumed === 2 && seedConsumed.event.actualConsumed === 2,
  );
}

{
  let owner = readyState().combatants[0];
  owner = incrementBuildCounter(owner, "hitCount", 4);
  const rawCounterValue = resolveBuildResourceValue({
    combatant: owner,
    expression: { type: "counter", counterId: "hitCount" },
  });
  const value = resolveBuildScalingValue({
    combatant: owner,
    expression: { resource: { type: "counter", counterId: "hitCount" }, multiplierPerUnit: 0.1, base: 1, maxUnits: 3 },
  });
  assertCheck("dynamic scaling uses resource resolver with per-unit cap", rawCounterValue === 4 && approx(value, 1.3));
}

{
  const state = readyState({}, {
    foodSystem: "sushi",
    currentHp: 20,
    maxHp: 100,
    currentSp: 5,
  });
  const target = {
    ...state.combatants[1],
    temperature: { ...state.combatants[1].temperature, value: 4 },
  };
  const nextState = { ...state, combatants: [state.combatants[0], target] };
  const ids = resolveRealtimeTargetQuery({
    actor: nextState.combatants[0],
    combatants: nextState.combatants,
    query: {
      rule: "randomEnemy",
      filter: { foodSystems: ["sushi"], minHeatLevel: 3, maxHpRatio: 0.4, minSp: 1 },
      priority: "highestHeatLevel",
      selection: "first",
    },
    rng: rng(0),
  });
  assertCheck("target filter priority selection resolves food system and resource predicates", ids[0] === "rt-build-enemy");
}

{
  const state = readyState({ currentHp: 30, maxHp: 100 });
  const ok = evaluateRealtimeAutoUseConditions({
    actor: state.combatants[0],
    combatants: state.combatants,
    conditions: [
      { type: "selfHpRatioAtMost", ratio: 0.4 },
      { type: "validTargetCountAtLeast", count: 1 },
    ],
    targetQuery: { rule: "randomEnemy", filter: { living: true } },
    rng: rng(0),
  });
  assertCheck("auto-use conditions support AND semantics", ok);
}

{
  const state = readyState();
  const coldTarget = applyTemperatureChange({
    combatant: { ...state.combatants[1], temperature: { ...state.combatants[1].temperature, value: -2 } },
    delta: 3,
    nowMs: 0,
    sourceAttack: 30,
    sourceCombatantId: state.combatants[0].instanceId,
    sourceSkillId: "benefit_temperature_modifier",
  });
  assertCheck("temperature amount modifier can be applied before one-effect shock judgment", coldTarget.event.canceledStacks === 2 && coldTarget.event.shockTriggered === false);
  const shockTarget = applyTemperatureChange({
    combatant: { ...state.combatants[1], temperature: { ...state.combatants[1].temperature, value: -2 } },
    delta: 4,
    nowMs: 0,
    sourceAttack: 30,
    sourceCombatantId: state.combatants[0].instanceId,
    sourceSkillId: "benefit_temperature_modifier",
  });
  assertCheck("temperature modifier result participates in same effect shock judgment", shockTarget.event.canceledStacks === 2 && shockTarget.event.shockTriggered === false);
  const strongerShock = applyTemperatureChange({
    combatant: { ...state.combatants[1], temperature: { ...state.combatants[1].temperature, value: -3 } },
    delta: 4,
    nowMs: 0,
    sourceAttack: 30,
    sourceCombatantId: state.combatants[0].instanceId,
    sourceSkillId: "benefit_temperature_modifier",
  });
  assertCheck("three or more canceled stacks still trigger shock after modified amount", strongerShock.event.canceledStacks === 3 && strongerShock.event.shockTriggered === true);
}

{
  const move = {
    id: "move_build_validation",
    name: "Build Runtime Move",
    skillKind: "move",
    system: "none",
    attribute: "none",
    target: "singleEnemy",
    spCost: 0,
    accuracy: 100,
    effects: [{ type: "damage", multiplier: 1 }],
    isExclusive: false,
    role: "attack",
    description: "Build runtime validator move.",
  };
  const state = startRealtimeBattle({
    state: prepareRealtimeBattle({
      combatants: [
        combatant({ equippedSkillIds: [move.id] }),
        combatant({ instanceId: "rt-build-enemy", foodId: "food_curry", side: "enemy", name: "Build Target", currentHp: 100 }),
      ],
    }),
    rng: rng(0),
  });
  const boosted = {
    ...state,
    combatants: state.combatants.map((entry) => entry.instanceId === "rt-build-player"
      ? {
          ...entry,
          moveGauge: 1,
          buildRuntime: {
            ...entry.buildRuntime,
            persistentModifiers: [{ id: "damage-plus", kind: "moveDamage", sourceSkillId: "benefit_damage", valueType: "ratio", value: 1 }],
          },
        }
      : entry),
  };
  const baseAdvanced = advanceRealtimeBattle({
    state: {
      ...state,
      combatants: state.combatants.map((entry) => entry.instanceId === "rt-build-player" ? { ...entry, moveGauge: 1 } : entry),
    },
    deltaMs: 0,
    rng: rng(0),
    skillDefinitions: [move],
  });
  const boostedAdvanced = advanceRealtimeBattle({ state: boosted, deltaMs: 0, rng: rng(0), skillDefinitions: [move] });
  const baseDamage = 100 - baseAdvanced.combatants[1].currentHp;
  const boostedDamage = 100 - boostedAdvanced.combatants[1].currentHp;
  assertCheck("build damage modifier is connected to realtime move execution", boostedDamage > baseDamage);
}

assertCheck("formal realtime 366 remains available", realtimeMoveSummary.formalTotal === 366 && realtimeMoveSummary.unsupportedCount === 0);

if (errors.length > 0) {
  console.error("validate:realtime-build-runtime failed");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("validate:realtime-build-runtime passed");
