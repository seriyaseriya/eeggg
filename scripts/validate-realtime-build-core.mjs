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
  advanceRealtimeBattle,
} = require("../features/battle-realtime/logic/advanceRealtimeBattle.ts");
const {
  createRealtimeCombatantFixture,
  prepareRealtimeBattle,
} = require("../features/battle-realtime/logic/realtimeBattleState.ts");
const {
  addSeed,
  applyTemperatureChange,
  consumeAllSeeds,
  consumeSeeds,
  createOverhealEvent,
  getOvertimeDamageTakenMultiplier,
  isFrozen,
  tickRealtimeResourceTimers,
} = require("../features/battle-realtime/logic/realtimeResources.ts");
const {
  realtimeMoveSummary,
} = require("../features/battle-realtime/data/realtimeMoves.ts");

const errors = [];
const assertCheck = (label, condition) => {
  if (!condition) errors.push(label);
};
const approx = (left, right, epsilon = 0.000001) => Math.abs(left - right) < epsilon;
const rng = () => 0.5;

const combatant = (patch = {}) => {
  const input = createRealtimeCombatantFixture({
    instanceId: patch.instanceId ?? "rt-resource-player",
    foodId: patch.foodId ?? "food_tamagou",
    side: patch.side ?? "player",
    partyIndex: patch.partyIndex ?? 0,
    name: patch.name ?? "Resource Tester",
    maxHp: patch.maxHp ?? 100,
    currentHp: patch.currentHp,
    maxSp: patch.maxSp ?? 20,
    currentSp: patch.currentSp,
    attack: patch.attack ?? 40,
    defense: patch.defense ?? 10,
    equippedSkillIds: patch.equippedSkillIds ?? [],
    controlDurationMultiplier: patch.controlDurationMultiplier,
  });
  return {
    ...input,
    currentHp: input.currentHp ?? input.maxHp,
    currentSp: input.currentSp ?? input.maxSp,
    normalAttackGauge: 0,
    moveGauge: 0,
    knockedOut: (input.currentHp ?? input.maxHp) <= 0,
    moveRuntime: {},
    statuses: [],
    appliedBenefitSkillIds: [],
    temperature: {
      value: 0,
      heatTickAccumulatorMs: 0,
      freezeRemainingMs: 0,
      freezeControlDurationMultiplier: patch.controlDurationMultiplier ?? 1,
      pendingFreezeOnThaw: false,
    },
    seeds: {
      stacks: [],
      nextAppliedOrder: 0,
    },
    controlDurationMultiplier: patch.controlDurationMultiplier ?? 1,
  };
};

const enemy = (patch = {}) => combatant({
  instanceId: patch.instanceId ?? "rt-resource-enemy",
  foodId: patch.foodId ?? "food_bread",
  side: "enemy",
  partyIndex: patch.partyIndex ?? 0,
  name: patch.name ?? "Resource Enemy",
  maxHp: patch.maxHp ?? 100,
  currentHp: patch.currentHp,
  maxSp: patch.maxSp ?? 20,
  currentSp: patch.currentSp,
  attack: patch.attack ?? 30,
  defense: patch.defense ?? 10,
  equippedSkillIds: patch.equippedSkillIds ?? [],
  controlDurationMultiplier: patch.controlDurationMultiplier,
});

const makeRunningState = (combatants, patch = {}) => ({
  ...prepareRealtimeBattle({ combatants, battleType: patch.battleType ?? "normal" }),
  phase: "running",
  elapsedMs: patch.elapsedMs ?? 0,
  overtimeStartMs: patch.overtimeStartMs ?? (patch.battleType === "boss" ? 300000 : 150000),
  overtimeStacks: patch.overtimeStacks ?? 0,
});

const makeRunningStateWithCombatants = (combatants, patch = {}) => ({
  ...makeRunningState(combatants, patch),
  combatants,
});

const masterPath = path.join(repoRoot, "docs/battle/COMMON_SKILL_MASTER.md");
const masterSource = fs.readFileSync(masterPath, "utf8");
assertCheck("COMMON_SKILL_MASTER.md should be the canonical v1.1 file", masterSource.includes("**Version:** 1.1") && masterSource.includes("**Status:** 正式Master / Realtime Battle用"));
assertCheck("Old COMMON_SKILL_MASTER_v1.1.md should not remain", !fs.existsSync(path.join(repoRoot, "docs/battle/COMMON_SKILL_MASTER_v1.1.md")));

const neutral = prepareRealtimeBattle({ combatants: [combatant(), enemy()] }).combatants[1];
const heatFive = applyTemperatureChange({
  combatant: neutral,
  delta: 7,
  nowMs: 1000,
  sourceAttack: 40,
  sourceCombatantId: "rt-resource-player",
  sourceSkillId: "move_resource_heat",
});
assertCheck("Temperature should clamp to +5", heatFive.combatant.temperature.value === 5);
assertCheck("Temperature should set 10s expiration", heatFive.combatant.temperature.expiresAtMs === 11000);

const shock = applyTemperatureChange({
  combatant: heatFive.combatant,
  delta: -3,
  nowMs: 2000,
  sourceAttack: 40,
  sourceCombatantId: "rt-resource-player",
  sourceSkillId: "move_resource_cold",
});
assertCheck("Temperature should cancel opposite stacks per effect", shock.event.canceledStacks === 3 && shock.combatant.temperature.value === 2);
assertCheck("Temperature shock should trigger at 3 canceled stacks", shock.event.shockTriggered && approx(shock.shockMultiplier, 1.65));

const expiredTemp = tickRealtimeResourceTimers({
  ...makeRunningStateWithCombatants([combatant(), shock.combatant]),
  elapsedMs: 13000,
}, 1000);
assertCheck("Temperature should expire after 10s from latest update", expiredTemp.combatants[1].temperature.value === 0);

const frozenNormal = applyTemperatureChange({
  combatant: neutral,
  delta: -5,
  nowMs: 0,
  sourceAttack: 40,
  sourceCombatantId: "rt-resource-player",
  sourceSkillId: "move_resource_freeze",
});
assertCheck("Freeze should start at -5 and reset temperature to -2", isFrozen(frozenNormal.combatant) && frozenNormal.combatant.temperature.value === -2 && frozenNormal.combatant.temperature.freezeRemainingMs === 1500);

const bossTarget = prepareRealtimeBattle({ combatants: [combatant(), enemy({ controlDurationMultiplier: 0.5 })], battleType: "boss" }).combatants[1];
const frozenBoss = applyTemperatureChange({
  combatant: bossTarget,
  delta: -5,
  nowMs: 0,
  sourceAttack: 40,
  sourceCombatantId: "rt-resource-player",
  sourceSkillId: "move_resource_freeze",
});
assertCheck("Boss control duration multiplier should shorten Freeze", frozenBoss.combatant.temperature.freezeRemainingMs === 750);

const refreezeCold = applyTemperatureChange({
  combatant: frozenNormal.combatant,
  delta: -5,
  nowMs: 100,
  sourceAttack: 40,
  sourceCombatantId: "rt-resource-player",
  sourceSkillId: "move_resource_freeze_again",
});
const refrozen = tickRealtimeResourceTimers({
  ...makeRunningStateWithCombatants([combatant(), refreezeCold.combatant]),
  elapsedMs: 1600,
}, 1500);
assertCheck("Freeze should not immediately re-freeze but should re-freeze on thaw if still -5", refreezeCold.combatant.temperature.pendingFreezeOnThaw && refrozen.combatants[1].temperature.freezeRemainingMs === 1500);

let seeded = neutral;
for (let index = 0; index < 7; index += 1) {
  seeded = addSeed({
    combatant: seeded,
    count: 1,
    nowMs: index,
    sourceCombatantId: "rt-resource-player",
    sourceSkillId: `move_seed_${index}`,
  }).combatant;
}
assertCheck("Seed should cap at 5 stacks", seeded.seeds.stacks.length === 5);
const consumedTwo = consumeSeeds({
  combatant: seeded,
  count: 2,
  nowMs: 9000,
  sourceCombatantId: "rt-resource-player",
  sourceSkillId: "move_seed_harvest",
});
assertCheck("Seed consumption should be FIFO with ownership", consumedTwo.event.actualConsumed === 2 && consumedTwo.event.consumedStacks[0].sourceSkillId === "move_seed_0" && consumedTwo.combatant.seeds.stacks.length === 3 && consumedTwo.combatant.seeds.expiresAtMs === 19000);
const allConsumed = consumeAllSeeds({
  combatant: consumedTwo.combatant,
  nowMs: 10000,
  sourceCombatantId: "rt-resource-player",
  sourceSkillId: "move_seed_all_harvest",
});
assertCheck("consumeAllSeeds should consume every remaining seed", allConsumed.event.actualConsumed === 3 && allConsumed.combatant.seeds.stacks.length === 0);
const expiredSeedState = tickRealtimeResourceTimers({
  ...makeRunningStateWithCombatants([combatant(), seeded]),
  elapsedMs: 20000,
}, 1000);
assertCheck("Seed should expire 10s after latest add/update", expiredSeedState.combatants[1].seeds.stacks.length === 0);

const overhealEvent = createOverhealEvent({
  sourceCombatantId: "rt-resource-player",
  sourceSkillId: "move_heal_test",
  targetCombatantId: "rt-resource-player",
  requestedHeal: 30,
  actualHeal: 10,
});
assertCheck("Overheal event should separate actualHeal and overheal", overhealEvent.actualHeal === 10 && overhealEvent.overheal === 20);

const healMove = {
  id: "move_resource_heal",
  name: "Resource Heal",
  system: "none",
  attribute: "none",
  target: "self",
  spCost: 0,
  accuracy: 100,
  effects: [{ type: "healHp", heal: { valueType: "ratio", amount: 0.3 } }],
  isExclusive: false,
  role: "support",
};
const healActor = combatant({ currentHp: 90, equippedSkillIds: [healMove.id] });
let healState = makeRunningState([healActor, enemy()]);
healState.combatants[0].moveGauge = 1;
healState = advanceRealtimeBattle({ state: healState, deltaMs: 0, rng, skillDefinitions: [healMove] });
assertCheck("Realtime heal should emit immutable Overheal event", healState.events.some((event) => event.type === "realtimeOverheal" && event.event.actualHeal === 10 && event.event.overheal === 20));

const regenState = makeRunningStateWithCombatants([{
  ...combatant({ currentHp: 50 }),
  statuses: [
    {
      id: "regen-a",
      effectKind: "regeneration",
      sourceSkillId: "move_regen_a",
      sourceCombatantId: "rt-resource-player",
      classification: "buff",
      durationMode: "temporary",
      remainingMs: 10000,
      tickIntervalMs: 1000,
      tickAccumulatorMs: 0,
      hpRatio: 0.1,
    },
    {
      id: "regen-b",
      effectKind: "regeneration",
      sourceSkillId: "move_regen_b",
      sourceCombatantId: "rt-resource-player",
      classification: "buff",
      durationMode: "temporary",
      remainingMs: 10000,
      tickIntervalMs: 1000,
      tickAccumulatorMs: 500,
      hpRatio: 0.1,
    },
  ],
}, enemy()]);
const regenAdvanced = advanceRealtimeBattle({ state: regenState, deltaMs: 500, rng, skillDefinitions: [], options: { maxDeltaMs: 500 } });
assertCheck("Regeneration statuses should keep independent tick accumulators", regenAdvanced.combatants[0].currentHp === 60 && regenAdvanced.combatants[0].statuses.some((status) => status.id === "regen-a" && status.tickAccumulatorMs === 500));

const heatTarget = applyTemperatureChange({
  combatant: enemy({ currentHp: 100, defense: 1 }),
  delta: 2,
  nowMs: 0,
  sourceAttack: 100,
  sourceCombatantId: "rt-resource-player",
  sourceSkillId: "move_heat_tick",
}).combatant;
const heatAdvanced = advanceRealtimeBattle({
  state: makeRunningStateWithCombatants([combatant({ attack: 100 }), heatTarget]),
  deltaMs: 1000,
  rng,
  skillDefinitions: [],
  options: { maxDeltaMs: 1000 },
});
assertCheck("Heat should tick by combatant cadence and deal damage", heatAdvanced.events.some((event) => event.type === "realtimeHeatTick" && event.damage > 0));

const coldActor = {
  ...combatant(),
  temperature: {
    ...combatant().temperature,
    value: -2,
  },
};
const coldState = advanceRealtimeBattle({
  state: makeRunningStateWithCombatants([coldActor, enemy()]),
  deltaMs: 500,
  rng,
  skillDefinitions: [],
  options: { maxDeltaMs: 500 },
});
assertCheck("Cold should add CT seconds to normal and move gauges", approx(coldState.combatants[0].normalAttackGauge, 500 / 1100) && approx(coldState.combatants[0].moveGauge, 500 / 3300));

const frozenGaugeState = advanceRealtimeBattle({
  state: makeRunningStateWithCombatants([
    applyTemperatureChange({
      combatant: combatant(),
      delta: -5,
      nowMs: 0,
      sourceAttack: 40,
      sourceCombatantId: "rt-resource-enemy",
      sourceSkillId: "move_resource_freeze",
    }).combatant,
    enemy(),
  ]),
  deltaMs: 500,
  rng,
  skillDefinitions: [],
  options: { maxDeltaMs: 500 },
});
assertCheck("Freeze should stop gauges only", frozenGaugeState.combatants[0].normalAttackGauge === 0 && frozenGaugeState.combatants[0].moveGauge === 0);

const overtimeBefore = tickRealtimeResourceTimers(makeRunningState([combatant(), enemy()], { elapsedMs: 149999 }), 0);
const overtimeAfter = tickRealtimeResourceTimers(makeRunningState([combatant(), enemy()], { elapsedMs: 170000 }), 1);
assertCheck("Overtime should start at 150s normal and increase every 10s", overtimeBefore.overtimeStacks === 0 && overtimeAfter.overtimeStacks === 2 && approx(getOvertimeDamageTakenMultiplier(overtimeAfter), 1.2));
const bossOvertime = tickRealtimeResourceTimers(makeRunningState([combatant(), enemy()], { battleType: "boss", elapsedMs: 310000 }), 1);
assertCheck("Boss overtime should start at 300s", bossOvertime.overtimeStartMs === 300000 && bossOvertime.overtimeStacks === 1);

const prepared = prepareRealtimeBattle({ combatants: [combatant({ currentSp: undefined }), enemy()] });
assertCheck("Battle start should default SP to max SP", prepared.combatants[0].currentSp === prepared.combatants[0].maxSp);

const reviveMove = {
  id: "move_resource_revive",
  name: "Resource Revive",
  system: "none",
  attribute: "none",
  target: "singleAlly",
  spCost: 0,
  accuracy: 100,
  effects: [{ type: "revive", hpRatio: 0.5 }],
  isExclusive: false,
  role: "support",
};
let reviveState = makeRunningState([
  combatant({ instanceId: "rt-reviver", equippedSkillIds: [reviveMove.id] }),
  combatant({ instanceId: "rt-dead-ally", partyIndex: 1, currentHp: 0 }),
  enemy(),
]);
reviveState = {
  ...reviveState,
  combatants: reviveState.combatants.map((entry) => {
    if (entry.instanceId === "rt-reviver") return { ...entry, moveGauge: 1 };
    if (entry.instanceId !== "rt-dead-ally") return entry;
    return {
      ...entry,
      knockedOut: true,
      normalAttackGauge: 0.75,
      moveGauge: 0.8,
      moveRuntime: {
        move_resource_other: { useCount: 1, usedThisBattle: true, cooldownRemainingMs: 5000 },
      },
    };
  }),
};
reviveState = advanceRealtimeBattle({ state: reviveState, deltaMs: 0, rng, skillDefinitions: [reviveMove] });
const revived = reviveState.combatants.find((entry) => entry.instanceId === "rt-dead-ally");
assertCheck("Revive should reset gauges and preserve individual cooldown", revived?.knockedOut === false && revived.normalAttackGauge === 0 && revived.moveGauge === 0 && revived.moveRuntime.move_resource_other?.cooldownRemainingMs === 5000);

const orderedCombatants = [
  combatant({ instanceId: "p1", side: "player", partyIndex: 0, maxHp: 999 }),
  enemy({ instanceId: "e1", side: "enemy", partyIndex: 0, maxHp: 999 }),
  combatant({ instanceId: "p2", side: "player", partyIndex: 1, maxHp: 999 }),
  enemy({ instanceId: "e2", side: "enemy", partyIndex: 1, maxHp: 999 }),
  combatant({ instanceId: "p3", side: "player", partyIndex: 2, maxHp: 999 }),
  enemy({ instanceId: "e3", side: "enemy", partyIndex: 2, maxHp: 999 }),
].map((entry) => ({ ...entry, normalAttackGauge: 1 }));
const orderedState = advanceRealtimeBattle({
  state: {
    ...makeRunningState(orderedCombatants),
    combatants: orderedCombatants,
  },
  deltaMs: 0,
  rng,
  skillDefinitions: [],
});
const normalOrder = orderedState.events.filter((event) => event.type === "normalAttack").map((event) => event.actorId).slice(0, 6);
assertCheck("Same timestamp tie-break should be p1,e1,p2,e2,p3,e3", normalOrder.join(",") === "p1,e1,p2,e2,p3,e3");

assertCheck("Realtime 366 generated moves should remain intact", realtimeMoveSummary.formalTotal === 366 && realtimeMoveSummary.unsupportedCount === 0);

if (errors.length > 0) {
  console.error("Realtime build core validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime build core validation passed.");
console.log(JSON.stringify({
  formalRealtimeMoves: realtimeMoveSummary.formalTotal,
  unsupportedCount: realtimeMoveSummary.unsupportedCount,
  commonMaster: "docs/battle/COMMON_SKILL_MASTER.md",
}, null, 2));
