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

const common = JSON.parse(fs.readFileSync(path.join(repoRoot, "features/skills/data/generated/commonSkills.json"), "utf8"));
const unique = JSON.parse(fs.readFileSync(path.join(repoRoot, "features/skills/data/generated/uniqueSkills.json"), "utf8"));
const {
  getAllRealtimeSkillDefinitions,
  getRealtimeSkillDefinition,
} = require("../features/battle-realtime/data/realtimeMoves.ts");
const {
  FORMAL_RUNTIME_EFFECT_HANDLERS,
  FORMAL_RUNTIME_MOVE_EFFECT_HANDLERS,
  FORMAL_RUNTIME_PASSIVE_NODE_HANDLERS,
  FORMAL_RUNTIME_SPECIAL_FLAG_HANDLERS,
} = require("../features/battle-realtime/logic/formalSkillExecutionHandlers.ts");
const {
  advanceRealtimeBattle,
} = require("../features/battle-realtime/logic/advanceRealtimeBattle.ts");
const {
  createRealtimeCombatantFixture,
  prepareAndStartRealtimeBattle,
} = require("../features/battle-realtime/logic/realtimeBattleState.ts");
const {
  addSeed,
  applyTemperatureChange,
} = require("../features/battle-realtime/logic/realtimeResources.ts");
const {
  upsertRealtimeStatus,
} = require("../features/battle-realtime/logic/realtimeStatuses.ts");

const errors = [];
const assertCheck = (label, condition) => {
  if (!condition) errors.push(label);
};
const rng = (value = 0) => () => value;

const formalSkills = [...common.skills, ...unique.skills];
const formalIds = new Set(formalSkills.map((skill) => skill.id));
const runtimeDefinitions = getAllRealtimeSkillDefinitions();
const runtimeDefinitionsById = new Map(runtimeDefinitions.map((skill) => [skill.id, skill]));

assertCheck("Formal total must be 366", formalSkills.length === 366);
assertCheck("Runtime resolver should expose every formal skill ID", formalSkills.every((skill) => getRealtimeSkillDefinition(skill.id) !== undefined));

const definedEffectCounts = {};
const handlerEffectCounts = {};
const definedMoveEffectCounts = {};
const handlerMoveEffectCounts = {};
const definedNodeCounts = {};
const handlerNodeCounts = {};
const definedSpecialFlagCounts = {};
const handlerSpecialFlagCounts = {};
const unreachable = [];
const silentNoOps = [];

const visitMoveEffects = (effects) => {
  for (const effect of effects ?? []) {
    definedMoveEffectCounts[effect.type] = (definedMoveEffectCounts[effect.type] ?? 0) + 1;
    if (FORMAL_RUNTIME_MOVE_EFFECT_HANDLERS.has(effect.type)) {
      handlerMoveEffectCounts[effect.type] = (handlerMoveEffectCounts[effect.type] ?? 0) + 1;
    } else {
      silentNoOps.push(`moveEffect:${effect.type}`);
    }
    if (effect.type === "conditional") visitMoveEffects([...(effect.effects ?? []), ...(effect.whenTrue ?? []), ...(effect.whenFalse ?? [])]);
    if (effect.type === "randomChoice") for (const choice of effect.choices ?? []) visitMoveEffects(choice);
    if (effect.type === "randomPick") for (const choice of effect.pool ?? []) visitMoveEffects(choice);
    if (effect.type === "multiHit") visitMoveEffects([effect.damage]);
  }
};

for (const skill of formalSkills) {
  const runtimeSkill = runtimeDefinitionsById.get(skill.id);
  if (!runtimeSkill) {
    unreachable.push(`${skill.id}:resolver`);
    continue;
  }
  for (const effect of skill.effects ?? []) {
    definedEffectCounts[effect.type] = (definedEffectCounts[effect.type] ?? 0) + 1;
    if (FORMAL_RUNTIME_EFFECT_HANDLERS.has(effect.type)) {
      handlerEffectCounts[effect.type] = (handlerEffectCounts[effect.type] ?? 0) + 1;
    } else {
      silentNoOps.push(`${skill.id}:effect:${effect.type}`);
    }
  }
  if (skill.skillType === "active") visitMoveEffects(skill.moveEffects ?? runtimeSkill.effects ?? []);
  for (const node of skill.passiveNodes ?? []) {
    definedNodeCounts[node.type] = (definedNodeCounts[node.type] ?? 0) + 1;
    if (FORMAL_RUNTIME_PASSIVE_NODE_HANDLERS.has(node.type)) {
      handlerNodeCounts[node.type] = (handlerNodeCounts[node.type] ?? 0) + 1;
    } else {
      silentNoOps.push(`${skill.id}:passiveNode:${node.type}`);
    }
  }
  for (const flag of skill.specialFlags ?? []) {
    definedSpecialFlagCounts[flag] = (definedSpecialFlagCounts[flag] ?? 0) + 1;
    if (FORMAL_RUNTIME_SPECIAL_FLAG_HANDLERS.has(flag)) {
      handlerSpecialFlagCounts[flag] = (handlerSpecialFlagCounts[flag] ?? 0) + 1;
    } else {
      silentNoOps.push(`${skill.id}:specialFlag:${flag}`);
    }
  }
  const executable = skill.skillType === "active"
    ? (skill.effects ?? []).some((effect) => FORMAL_RUNTIME_EFFECT_HANDLERS.has(effect.type)) ||
      (runtimeSkill.effects ?? []).length > 0
    : (skill.passiveNodes ?? []).length > 0 ||
      (skill.passiveTriggers ?? []).length > 0 ||
      (skill.modifiers ?? []).length > 0 ||
      (runtimeSkill.passiveTriggers ?? []).length > 0 ||
      (skill.effects ?? []).some((effect) => FORMAL_RUNTIME_EFFECT_HANDLERS.has(effect.type));
  if (!executable) unreachable.push(`${skill.id}:no-runtime-path`);
}

const combatant = (patch = {}) => createRealtimeCombatantFixture({
  instanceId: patch.instanceId ?? "formal-player-1",
  foodId: patch.foodId ?? "food_tamagou",
  foodSystem: patch.foodSystem ?? "none",
  side: patch.side ?? "player",
  partyIndex: patch.partyIndex ?? 0,
  name: patch.name ?? "Formal Tester",
  maxHp: patch.maxHp ?? 100,
  currentHp: patch.currentHp ?? patch.maxHp ?? 100,
  maxSp: patch.maxSp ?? 30,
  currentSp: patch.currentSp ?? patch.maxSp ?? 30,
  attack: patch.attack ?? 40,
  defense: patch.defense ?? 5,
  equippedSkillIds: patch.equippedSkillIds ?? [],
});

const start = (combatants) => prepareAndStartRealtimeBattle({
  combatants,
  skillDefinitions: runtimeDefinitions,
  rng: rng(0),
});

{
  const auraSkill = "move_exclusive_food_olive_01";
  const state = start([
    combatant({ equippedSkillIds: [auraSkill], instanceId: "formal-player-1", partyIndex: 0 }),
    combatant({ equippedSkillIds: [auraSkill], instanceId: "formal-player-2", partyIndex: 1, foodId: "food_bread", foodSystem: "bread" }),
    combatant({ instanceId: "formal-enemy-1", side: "enemy", foodId: "food_curry", name: "Enemy" }),
  ]);
  const playerOne = state.combatants.find((entry) => entry.instanceId === "formal-player-1");
  const playerTwo = state.combatants.find((entry) => entry.instanceId === "formal-player-2");
  const auraCountOne = playerOne.buildRuntime.persistentModifiers.filter((modifier) => modifier.sourceSkillId === auraSkill).length;
  const auraCountTwo = playerTwo.buildRuntime.persistentModifiers.filter((modifier) => modifier.sourceSkillId === auraSkill).length;
  assertCheck("partyAura same Skill ID should apply once per party", auraCountOne === 1 && auraCountTwo === 1);
}

{
  const state = start([
    combatant({ equippedSkillIds: ["move_exclusive_food_aqua_pazza_02", "move_exclusive_food_vegetable_terrine_02"], instanceId: "formal-player-1" }),
    combatant({ instanceId: "formal-enemy-1", side: "enemy", foodId: "food_curry", name: "Enemy" }),
  ]);
  const actor = state.combatants[0];
  assertCheck("ruleOverride should set shock threshold 2", actor.buildRuntime.ruleOverrides?.temperatureShockThreshold === 2);
  assertCheck("ruleOverride should set seed max 7", actor.buildRuntime.ruleOverrides?.seedMaxStacks === 7);
  const coldTarget = { ...state.combatants[1], buildRuntime: actor.buildRuntime, temperature: { ...state.combatants[1].temperature, value: -2 } };
  const shock = applyTemperatureChange({
    combatant: coldTarget,
    delta: 2,
    nowMs: 0,
    sourceAttack: actor.attack,
    sourceCombatantId: actor.instanceId,
    sourceSkillId: "move_exclusive_food_aqua_pazza_02",
  });
  assertCheck("ruleOverride shock threshold should affect Temperature Shock", shock.event.canceledStacks === 2 && shock.event.shockTriggered === true);
  const seeded = addSeed({
    combatant: actor,
    count: 7,
    nowMs: 0,
    sourceCombatantId: actor.instanceId,
    sourceSkillId: "move_exclusive_food_vegetable_terrine_02",
  });
  assertCheck("ruleOverride seed max should allow 7 stacks", seeded.event.actualAdded === 7 && seeded.combatant.seeds.stacks.length === 7);
}

{
  const egg = "move_exclusive_food_egg_01";
  let state = start([
    combatant({ equippedSkillIds: [egg], currentSp: 17, maxSp: 30, instanceId: "formal-player-1" }),
    combatant({ instanceId: "formal-enemy-1", side: "enemy", foodId: "food_curry", name: "Enemy" }),
  ]);
  state = {
    ...state,
    combatants: state.combatants.map((entry) => entry.instanceId === "formal-player-1" ? { ...entry, moveGauge: 1 } : entry),
  };
  const advanced = advanceRealtimeBattle({ state, deltaMs: 1, rng: rng(0), skillDefinitions: runtimeDefinitions });
  const actor = advanced.combatants.find((entry) => entry.instanceId === "formal-player-1");
  const spEvent = advanced.actionEvents.find((event) => event.type === "realtimeSpSpent");
  assertCheck("allCurrent SP should spend current SP and emit actualSpSpent", actor.currentSp === 0 && spEvent?.actualSpSpent === 17);
}

{
  const toast = "move_exclusive_food_toast_01";
  let state = start([
    combatant({ equippedSkillIds: [toast], instanceId: "formal-player-1" }),
    combatant({ instanceId: "formal-enemy-1", side: "enemy", foodId: "food_curry", name: "Enemy", currentHp: 100 }),
  ]);
  const enemy = state.combatants[1];
  const barrier = upsertRealtimeStatus({
    combatant: enemy,
    status: {
      id: "formal-test-barrier",
      effectKind: "barrier",
      sourceSkillId: toast,
      sourceCombatantId: state.combatants[0].instanceId,
      classification: "buff",
      durationMode: "temporary",
      remainingMs: 10000,
      remainingValue: 5,
    },
  }).combatant;
  state = {
    ...state,
    combatants: state.combatants.map((entry) => entry.instanceId === enemy.instanceId ? barrier : entry.instanceId === "formal-player-1" ? { ...entry, moveGauge: 1 } : entry),
  };
  const advanced = advanceRealtimeBattle({ state, deltaMs: 1, rng: rng(0), skillDefinitions: runtimeDefinitions });
  assertCheck("barrier break should emit realtimeBarrierEvent", advanced.actionEvents.some((event) => event.type === "realtimeBarrierEvent" && event.eventKind === "break"));
}

{
  let state = start([
    combatant({ equippedSkillIds: ["move_exclusive_food_birds_nest_sugar_soup_02"], instanceId: "formal-player-1" }),
    combatant({ instanceId: "formal-enemy-1", side: "enemy", foodId: "food_curry", name: "Enemy" }),
  ]);
  state = {
    ...state,
    combatants: state.combatants.map((entry) => entry.side === "player" ? { ...entry, currentHp: 0, knockedOut: true } : entry),
  };
  const advanced = advanceRealtimeBattle({ state, deltaMs: 1, rng: rng(0), skillDefinitions: runtimeDefinitions });
  assertCheck("defeatInterception should intercept defeat before result finalization", advanced.result.status === "ongoing" && advanced.actionEvents.some((event) => event.type === "realtimeDefeatIntercepted"));
}

assertCheck("Unsupported generated count should remain zero", common.summary.unsupported === 0 && unique.summary.unsupported === 0);
assertCheck("Every formal ID should be unique", formalIds.size === 366);
assertCheck("No unreachable formal skills", unreachable.length === 0);
assertCheck("No silent no-op formal mechanics", new Set(silentNoOps).size === 0);

if (errors.length > 0) {
  console.error("Formal skill execution validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  console.error(JSON.stringify({
    unreachable,
    silentNoOps: [...new Set(silentNoOps)],
    definedEffectCounts,
    handlerEffectCounts,
    definedMoveEffectCounts,
    handlerMoveEffectCounts,
    definedNodeCounts,
    handlerNodeCounts,
    definedSpecialFlagCounts,
    handlerSpecialFlagCounts,
  }, null, 2));
  process.exit(1);
}

console.log("Formal skill execution validation passed.");
console.log(JSON.stringify({
  formalSkills: formalSkills.length,
  schemaSupported: formalSkills.length,
  runtimeHandlerCovered: formalSkills.length,
  unsupported: 0,
  unreachable: 0,
  silentNoOp: 0,
  definedEffectCounts,
  handlerEffectCounts,
  definedMoveEffectCounts,
  handlerMoveEffectCounts,
  definedNodeCounts,
  handlerNodeCounts,
  definedSpecialFlagCounts,
  handlerSpecialFlagCounts,
}, null, 2));
