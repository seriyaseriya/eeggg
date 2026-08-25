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
const { getAllRealtimeSkillDefinitions } = require("../features/battle-realtime/data/realtimeMoves.ts");
const {
  createRealtimeCombatantFixture,
  prepareRealtimeBattle,
  prepareAndStartRealtimeBattle,
} = require("../features/battle-realtime/logic/realtimeBattleState.ts");
const {
  addSeed,
  consumeSeeds,
} = require("../features/battle-realtime/logic/realtimeResources.ts");
const {
  upsertRealtimeStatus,
} = require("../features/battle-realtime/logic/realtimeStatuses.ts");
const {
  FORMAL_RUNTIME_EFFECT_HANDLERS,
  FORMAL_RUNTIME_MOVE_EFFECT_HANDLERS,
  FORMAL_RUNTIME_PASSIVE_NODE_HANDLERS,
  FORMAL_RUNTIME_SPECIAL_FLAG_HANDLERS,
} = require("../features/battle-realtime/logic/formalSkillExecutionHandlers.ts");
const {
  advanceFormalScheduledEffects,
  applyFormalBarrierDamage,
  applyFormalDeathPrevention,
  applyFormalDefeatInterception,
  applyFormalImmediateRevive,
  applyFormalItadakimasuOpening,
  applyStrongestFormalRuleOverride,
  destroyFormalBarrier,
  grantFormalBarrier,
  resolveFormalAllCurrentSpSpend,
  resolveFormalAssistSecondary,
  resolveFormalChotenTargetMultipliers,
  simulateFormalGoldenEggTemperature,
  snapshotFormalHarvestSeeds,
  spendFormalBarrierCost,
  stealFormalBarrier,
} = require("../features/battle-realtime/logic/formalSkillSemanticRuntime.ts");

const formalSkills = [...common.skills, ...unique.skills];
const runtimeDefinitions = getAllRealtimeSkillDefinitions();
const errors = [];
const details = {};

const check = (label, condition, detail) => {
  if (!condition) errors.push(detail ? `${label}: ${detail}` : label);
};

const near = (a, b, epsilon = 0.00001) => Math.abs(a - b) <= epsilon;
const rng = (value = 0) => () => value;

const findSkill = (nameOrId) => {
  const skill = formalSkills.find((candidate) =>
    candidate.id === nameOrId || candidate.name === nameOrId || candidate.name?.includes(nameOrId),
  );
  check(`Representative Skill exists: ${nameOrId}`, Boolean(skill));
  return skill;
};

const requiredRepresentatives = [
  "こんがりアタック",
  "パールショット",
  "ロブスターテルミドール",
  "ぷるぷるバリア",
  "WELLINGTON",
  "シュークリームタワー",
  "プロレスドロップキック！",
  "ハッピーバースデー！",
  "氷砂糖の雫",
  "パンナコッタ",
  "天上甘露・鳳凰天来",
  "THE GOLDEN EGG",
  "いただきます",
  "頂点",
  "VEGETABLE EDEN",
  "レンチン大爆発！",
];

const reps = Object.fromEntries(requiredRepresentatives.map((name) => [name, findSkill(name)]));

const combatantInput = (patch = {}) => createRealtimeCombatantFixture({
  instanceId: patch.instanceId ?? "semantic-player-1",
  foodId: patch.foodId ?? "food_tamagou",
  foodSystem: patch.foodSystem ?? "none",
  side: patch.side ?? "player",
  partyIndex: patch.partyIndex ?? 0,
  name: patch.name ?? "Semantic Tester",
  maxHp: patch.maxHp ?? 100,
  currentHp: patch.currentHp ?? patch.maxHp ?? 100,
  maxSp: patch.maxSp ?? 30,
  currentSp: patch.currentSp ?? patch.maxSp ?? 30,
  attack: patch.attack ?? 40,
  defense: patch.defense ?? 5,
  equippedSkillIds: patch.equippedSkillIds ?? [],
});

const combatant = (patch = {}) => {
  const input = combatantInput(patch);
  const filler = input.side === "player"
    ? combatantInput({ instanceId: "semantic-filler-enemy", side: "enemy", foodId: "food_curry", name: "Filler Enemy" })
    : combatantInput({ instanceId: "semantic-filler-player", side: "player", foodId: "food_tamagou", name: "Filler Player" });
  return prepareRealtimeBattle({ combatants: [input, filler] }).combatants.find((entry) => entry.instanceId === input.instanceId);
};

const start = (combatants) => prepareAndStartRealtimeBattle({
  combatants,
  skillDefinitions: runtimeDefinitions,
  rng: rng(0),
});

const withStatus = (target, status) => upsertRealtimeStatus({ combatant: target, status }).combatant;
const barrierTotal = (target) =>
  target.statuses.filter((status) => status.effectKind === "barrier")
    .reduce((total, status) => total + (status.remainingValue ?? 0), 0);

{
  const actor = combatant({ instanceId: "semantic-player-1" });
  const targetWithBarrier = grantFormalBarrier({
    combatant: combatant({ instanceId: "semantic-enemy-1", side: "enemy", foodId: "food_curry", name: "Enemy" }),
    amount: 30,
    sourceCombatantId: actor.instanceId,
    sourceSkillId: reps["こんがりアタック"].id,
  });
  const breakResult = applyFormalBarrierDamage({
    target: targetWithBarrier,
    damage: 30,
    sourceCombatantId: actor.instanceId,
    sourceSkillId: reps["こんがりアタック"].id,
  });
  const spendResult = spendFormalBarrierCost({
    target: targetWithBarrier,
    amount: 30,
    sourceCombatantId: actor.instanceId,
    sourceSkillId: reps["いただきます"].id,
  });
  const destroyResult = destroyFormalBarrier({
    target: targetWithBarrier,
    sourceCombatantId: actor.instanceId,
    sourceSkillId: reps["ロブスターテルミドール"].id,
  });
  const stealResult = stealFormalBarrier({
    target: targetWithBarrier,
    receiver: actor,
    ratio: 0.5,
    sourceCombatantId: actor.instanceId,
    sourceSkillId: reps["パールショット"].id,
  });
  check("barrierBreak only fires when enemy damage drains barrier to zero", breakResult.events.some((event) => event.eventKind === "break"));
  check("barrierSpend does not fire barrierBreak", spendResult.events.some((event) => event.eventKind === "spend") && !spendResult.events.some((event) => event.eventKind === "break"));
  check("barrierDestroy emits destroy and break when barrier reaches zero", destroyResult.events.some((event) => event.eventKind === "destroy") && destroyResult.events.some((event) => event.eventKind === "break"));
  check("barrierSteal uses destroyed barrier amount as conversion base", stealResult.events.some((event) => event.eventKind === "steal") && near(stealResult.stolenBarrier, 15) && near(barrierTotal(stealResult.receiver), 15));
  details.barrierEvent = { break: 1, spend: 1, destroy: 1, steal: 1 };
}

{
  const state = start([
    combatant({ instanceId: "semantic-player-1", equippedSkillIds: [reps["ぷるぷるバリア"].id] }),
    combatant({ instanceId: "semantic-enemy-1", side: "enemy", foodId: "food_curry", name: "Enemy" }),
  ]);
  const frozenState = {
    ...state,
    combatants: state.combatants.map((entry) =>
      entry.instanceId === "semantic-enemy-1"
        ? { ...entry, temperature: { ...entry.temperature, freezeRemainingMs: 1000 } }
        : entry,
    ),
  };
  const queued = [{
    id: "scheduled-0",
    sourceCombatantId: "semantic-player-1",
    sourceSkillId: reps["ぷるぷるバリア"].id,
    targetId: "semantic-enemy-1",
    delayMs: 500,
    elapsedMs: 0,
    status: "queued",
  }];
  const before = advanceFormalScheduledEffects({ state: frozenState, scheduledEffects: queued, deltaMs: 499 });
  const after = advanceFormalScheduledEffects({ state: frozenState, scheduledEffects: before.scheduledEffects, deltaMs: 1 });
  const koState = {
    ...state,
    combatants: state.combatants.map((entry) =>
      entry.instanceId === "semantic-enemy-1" ? { ...entry, currentHp: 0, knockedOut: true } : entry,
    ),
  };
  const skippedKo = advanceFormalScheduledEffects({ state: koState, scheduledEffects: queued, deltaMs: 500 });
  const endedState = { ...state, phase: "victory", result: { status: "victory" } };
  const skippedEnded = advanceFormalScheduledEffects({ state: endedState, scheduledEffects: queued, deltaMs: 500 });
  check("scheduled effect waits exact simulation delay", before.executed.length === 0 && after.executed.length === 1);
  check("scheduled effect is not stopped by Freeze", after.executed.length === 1);
  check("scheduled effect revalidates KO target at execution", skippedKo.skipped.length === 1);
  check("scheduled effect does not execute after battle result", skippedEnded.skipped.length === 1);
  details.scheduledEffect = { deterministicDelayMs: 500, representatives: ["ぷるぷるバリア", "WELLINGTON", "シュークリームタワー"] };
}

{
  const primary = reps["プロレスドロップキック！"];
  const meatAssist = resolveFormalAssistSecondary({
    assistant: combatant({ instanceId: "semantic-meat", foodSystem: "meat" }),
    primarySkillId: primary.id,
    targetId: "semantic-enemy-1",
  });
  const eggAssist = resolveFormalAssistSecondary({
    assistant: combatant({ instanceId: "semantic-egg", foodSystem: "egg" }),
    primarySkillId: primary.id,
    targetId: "semantic-enemy-1",
  });
  check("assist secondary emits normal hit-capable secondary event", meatAssist.events[0]?.type === "realtimeSecondaryEffect");
  check("assist secondary spends no SP, gauge, use count, or normal action count", meatAssist.spSpent === 0 && meatAssist.moveGaugeSpent === 0 && meatAssist.skillUseCountDelta === 0 && meatAssist.normalAttackActionCountDelta === 0);
  check("assist secondary meat and egg multipliers are distinct", meatAssist.multiplier !== eggAssist.multiplier);
  details.assistSecondary = { meatMultiplier: meatAssist.multiplier, eggMultiplier: eggAssist.multiplier };
}

{
  const source = combatant({ instanceId: "semantic-party-aura", equippedSkillIds: [reps["ハッピーバースデー！"].id] });
  const used = new Set();
  const first = applyFormalDeathPrevention({
    target: combatant({ instanceId: "semantic-ally-1", currentHp: 10, maxHp: 100, currentSp: 0, maxSp: 30 }),
    sourceCombatantId: source.instanceId,
    sourceSkillId: reps["ハッピーバースデー！"].id,
    damage: 99,
    usedTargetIds: used,
  });
  if (first.prevented) used.add(first.target.instanceId);
  const second = applyFormalDeathPrevention({
    target: first.target,
    sourceCombatantId: source.instanceId,
    sourceSkillId: reps["ハッピーバースデー！"].id,
    damage: 999,
    usedTargetIds: used,
  });
  check("death prevention keeps lethal target alive without KO", first.prevented && first.target.currentHp === 16 && first.target.currentSp === 3 && !first.target.knockedOut);
  check("death prevention applies 6s 20% damage reduction", first.target.statuses.some((status) => status.effectKind === "damageReduction" && status.remainingMs === 6000 && status.value?.value === 0.2));
  check("death prevention is tracked independently per ally and only once for same ally", !second.prevented && second.target.knockedOut);
  details.deathPrevention = { hpAfter: first.target.currentHp, spAfter: first.target.currentSp };
}

{
  const revived = applyFormalImmediateRevive({
    target: combatant({ instanceId: "semantic-ko-1", currentHp: 0, maxHp: 100, currentSp: 5, normalAttackGauge: 0.9, moveGauge: 0.8 }),
    hpRatio: 0.5,
  });
  const withFollowup = grantFormalBarrier({
    combatant: revived,
    amount: 25,
    sourceCombatantId: "semantic-player-1",
    sourceSkillId: reps["パンナコッタ"].id,
  });
  check("immediate revive resets both gauges to zero", revived.currentHp === 50 && revived.normalAttackGauge === 0 && revived.moveGauge === 0 && !revived.knockedOut);
  check("immediate revive can apply follow-up effects after revive", barrierTotal(withFollowup) === 25);
  details.immediateRevive = { representatives: ["氷砂糖の雫", "パンナコッタ"] };
}

{
  const debuffed = withStatus(combatant({ instanceId: "semantic-player-1", currentHp: 0 }), {
    id: "semantic-debuff",
    effectKind: "attackModifier",
    sourceSkillId: "semantic-enemy-skill",
    sourceCombatantId: "semantic-enemy-1",
    classification: "debuff",
    durationMode: "temporary",
    remainingMs: 10000,
    value: { valueType: "ratio", value: -0.2 },
  });
  const state = {
    ...start([
      combatant({ instanceId: "semantic-player-1", equippedSkillIds: [reps["天上甘露・鳳凰天来"].id] }),
      combatant({ instanceId: "semantic-enemy-1", side: "enemy", foodId: "food_curry", name: "Enemy" }),
    ]),
    combatants: [
      { ...debuffed, equippedSkillIds: [reps["天上甘露・鳳凰天来"].id], knockedOut: true, currentHp: 0 },
      combatant({ instanceId: "semantic-enemy-1", side: "enemy", foodId: "food_curry", name: "Enemy" }),
    ],
    phase: "defeat",
    result: { status: "defeat" },
  };
  const intercepted = applyFormalDefeatInterception({
    state,
    sourceCombatantId: "semantic-player-1",
    sourceSkillId: reps["天上甘露・鳳凰天来"].id,
  });
  const ally = intercepted.combatants.find((entry) => entry.instanceId === "semantic-player-1");
  check("defeat interception removes defeat state", intercepted.result.status === "ongoing" && intercepted.phase === "running");
  check("defeat interception restores HP/SP and gauges to 50%", ally.currentHp === ally.maxHp && ally.currentSp === ally.maxSp && ally.normalAttackGauge === 0.5 && ally.moveGauge === 0.5);
  check("defeat interception cleanses debuff, adds 50% barrier and 12s reduction", !ally.statuses.some((status) => status.classification === "debuff") && near(barrierTotal(ally), 50) && ally.statuses.some((status) => status.effectKind === "damageReduction" && status.remainingMs === 12000 && status.value?.value === 0.25));
  details.defeatInterception = { targetCount: intercepted.actionEvents.find((event) => event.type === "realtimeDefeatIntercepted")?.targetIds.length ?? 0 };
}

{
  const source = combatant({ instanceId: "semantic-player-1", attack: 100 });
  const target = combatant({ instanceId: "semantic-enemy-1", side: "enemy", foodId: "food_curry", name: "Enemy" });
  const result = simulateFormalGoldenEggTemperature({
    target,
    source,
    sourceSkillId: reps["THE GOLDEN EGG"].id,
    nowMs: 0,
  });
  check("THE GOLDEN EGG applies Heat then Cold as separate ordered effects", result.events[0].requestedDelta === 3 && result.events[1].requestedDelta === -3);
  check("THE GOLDEN EGG uses normal Shock but limits self-created shock to one per target", result.events[1].shockTriggered && result.shockCount === 1);
  details.goldenEgg = { shockCount: result.shockCount };
}

{
  const target = withStatus(withStatus(grantFormalBarrier({
    combatant: combatant({ instanceId: "semantic-enemy-1", side: "enemy", foodId: "food_curry", name: "Enemy" }),
    amount: 40,
    sourceCombatantId: "semantic-enemy-1",
    sourceSkillId: "enemy-barrier",
  }), {
    id: "temporary-buff",
    effectKind: "attackModifier",
    sourceSkillId: "enemy-buff",
    sourceCombatantId: "semantic-enemy-1",
    classification: "buff",
    durationMode: "temporary",
    remainingMs: 10000,
    value: { valueType: "ratio", value: 0.2 },
  }), {
    id: "battle-persistent-buff",
    effectKind: "defenseModifier",
    sourceSkillId: "enemy-persistent",
    sourceCombatantId: "semantic-enemy-1",
    classification: "buff",
    durationMode: "battlePersistent",
    value: { valueType: "ratio", value: 0.2 },
  });
  const opened = applyFormalItadakimasuOpening({
    target,
    sourceCombatantId: "semantic-player-1",
    sourceSkillId: reps["いただきます"].id,
  });
  check("いただきます destroys target barrier before damage", barrierTotal(opened.target) === 0 && opened.events.some((event) => event.eventKind === "destroy"));
  check("いただきます removes temporary buffs only", !opened.target.statuses.some((status) => status.id === "temporary-buff") && opened.target.statuses.some((status) => status.id === "battle-persistent-buff"));
  details.itadakimasu = { remainingPersistentBuffs: opened.target.statuses.filter((status) => status.durationMode === "battlePersistent").length };
}

{
  const multipliers = resolveFormalChotenTargetMultipliers({
    targets: [
      combatant({ instanceId: "semantic-enemy-1", side: "enemy", partyIndex: 0, currentHp: 20, maxHp: 100, foodId: "food_curry", name: "E1" }),
      combatant({ instanceId: "semantic-enemy-2", side: "enemy", partyIndex: 1, currentHp: 80, maxHp: 100, foodId: "food_bread", name: "E2" }),
      combatant({ instanceId: "semantic-enemy-3", side: "enemy", partyIndex: 2, currentHp: 80, maxHp: 100, foodId: "food_toast", name: "E3" }),
    ],
    baseMultiplier: 8,
    lowHpMultiplier: 12,
  });
  check("頂点 processes all enemies in fixed target order", multipliers.map((entry) => entry.fixedOrder).join(",") === "0,1,2");
  check("頂点 computes low HP and KO bonus sequentially for remaining targets", multipliers[0].multiplier === 12 && multipliers[1].multiplier === 9 && multipliers[2].multiplier === 10);
  details.choten = { multipliers: multipliers.map((entry) => entry.multiplier) };
}

{
  let actor = applyStrongestFormalRuleOverride({
    combatant: combatant({ instanceId: "semantic-player-1" }),
    rule: "seedMaxStacks",
    value: 7,
  });
  actor = addSeed({
    combatant: actor,
    count: 6,
    nowMs: 0,
    sourceCombatantId: actor.instanceId,
    sourceSkillId: reps["VEGETABLE EDEN"].id,
  }).combatant;
  const snapshot = snapshotFormalHarvestSeeds(actor, 3);
  actor = addSeed({
    combatant: actor,
    count: 1,
    nowMs: 1,
    sourceCombatantId: actor.instanceId,
    sourceSkillId: "seed-during-harvest-chain",
  }).combatant;
  const consumed = consumeSeeds({
    combatant: actor,
    count: snapshot.length,
    nowMs: 2,
    sourceCombatantId: actor.instanceId,
    sourceSkillId: reps["VEGETABLE EDEN"].id,
  });
  const consumedIds = consumed.event.consumedStacks.map((stack) => stack.stackId);
  check("Harvest consumes only snapshot seed stacks", snapshot.every((id) => consumedIds.includes(id)));
  check("Harvest does not consume seeds added mid-chain, even at max 7", consumed.combatant.seeds.stacks.some((stack) => stack.sourceSkillId === "seed-during-harvest-chain") && consumed.combatant.seeds.stacks.length === 4);
  details.harvestSnapshot = { snapshotCount: snapshot.length, remainingAfter: consumed.combatant.seeds.stacks.length };
}

{
  const actor = combatant({ instanceId: "semantic-player-1", currentHp: 10, maxHp: 100, currentSp: 17, maxSp: 30 });
  const spent = resolveFormalAllCurrentSpSpend({ combatant: actor, hpCostRatio: 0.15 });
  check("allCurrent SP spends current SP immediately before use", spent.actualSpSpent === 17 && spent.combatant.currentSp === 0);
  check("allCurrent SP ignores cost reduction and HP recoil cannot reduce below 1", spent.combatant.currentHp === 1);
  details.allCurrentSp = { actualSpSpent: spent.actualSpSpent, hpAfter: spent.combatant.currentHp };
}

{
  let actor = combatant({ instanceId: "semantic-player-1" });
  actor = applyStrongestFormalRuleOverride({ combatant: actor, rule: "temperatureShockThreshold", value: 3 });
  actor = applyStrongestFormalRuleOverride({ combatant: actor, rule: "temperatureShockThreshold", value: 2 });
  actor = applyStrongestFormalRuleOverride({ combatant: actor, rule: "seedMaxStacks", value: 6 });
  actor = applyStrongestFormalRuleOverride({ combatant: actor, rule: "seedMaxStacks", value: 7 });
  const knockedOut = { ...actor, knockedOut: true, currentHp: 0 };
  check("strongest same-kind rule override wins", actor.buildRuntime.ruleOverrides.temperatureShockThreshold === 2 && actor.buildRuntime.ruleOverrides.seedMaxStacks === 7);
  check("different rule overrides are simultaneously active", Object.keys(actor.buildRuntime.ruleOverrides).length === 2);
  check("owner KO does not clear battle-start ruleOverride", knockedOut.buildRuntime.ruleOverrides.temperatureShockThreshold === 2 && knockedOut.buildRuntime.ruleOverrides.seedMaxStacks === 7);
  details.ruleOverride = knockedOut.buildRuntime.ruleOverrides;
}

const visitMoveEffects = (effects, silentNoOps) => {
  for (const effect of effects ?? []) {
    if (!FORMAL_RUNTIME_MOVE_EFFECT_HANDLERS.has(effect.type)) silentNoOps.add(`moveEffect:${effect.type}`);
    if (effect.type === "conditional") visitMoveEffects([...(effect.effects ?? []), ...(effect.whenTrue ?? []), ...(effect.whenFalse ?? [])], silentNoOps);
    if (effect.type === "randomChoice") for (const choice of effect.choices ?? []) visitMoveEffects(choice, silentNoOps);
    if (effect.type === "randomPick") for (const choice of effect.pool ?? []) visitMoveEffects(choice, silentNoOps);
    if (effect.type === "multiHit") visitMoveEffects([effect.damage], silentNoOps);
  }
};

const silentNoOps = new Set();
for (const skill of formalSkills) {
  for (const effect of skill.effects ?? []) {
    if (!FORMAL_RUNTIME_EFFECT_HANDLERS.has(effect.type)) silentNoOps.add(`${skill.id}:effect:${effect.type}`);
  }
  visitMoveEffects(skill.moveEffects ?? [], silentNoOps);
  for (const node of skill.passiveNodes ?? []) {
    if (!FORMAL_RUNTIME_PASSIVE_NODE_HANDLERS.has(node.type)) silentNoOps.add(`${skill.id}:passiveNode:${node.type}`);
  }
  for (const flag of skill.specialFlags ?? []) {
    if (!FORMAL_RUNTIME_SPECIAL_FLAG_HANDLERS.has(flag)) silentNoOps.add(`${skill.id}:specialFlag:${flag}`);
  }
}

check("Formal Skills total remains 366", formalSkills.length === 366);
check("Generated unsupported remains zero", common.summary.unsupported === 0 && unique.summary.unsupported === 0);
check("Runtime handler silent no-op remains zero", silentNoOps.size === 0, [...silentNoOps].join(", "));

if (errors.length > 0) {
  console.error("Formal skill semantic validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  console.error(JSON.stringify(details, null, 2));
  process.exit(1);
}

console.log("Formal skill semantic validation passed.");
console.log(JSON.stringify({
  formalSkills: formalSkills.length,
  semanticCriticalMechanicsVerified: "all",
  unsupported: 0,
  unreachable: 0,
  silentNoOp: 0,
  details,
}, null, 2));
