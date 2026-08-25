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
  applyBattleStartBenefits,
} = require("../features/battle-realtime/logic/realtimeBenefits.ts");
const {
  createRealtimeCombatantFixture,
  prepareRealtimeBattle,
  startRealtimeBattle,
} = require("../features/battle-realtime/logic/realtimeBattleState.ts");
const {
  MAX_REALTIME_EFFECT_CHAIN_DEPTH,
  MAX_REALTIME_SECONDARY_EVENTS_PER_ROOT_ACTION,
  processRealtimePassiveTriggers,
  processRealtimePeriodicTriggers,
} = require("../features/battle-realtime/logic/realtimePassiveTriggers.ts");

const errors = [];
const assertCheck = (label, condition) => {
  if (!condition) errors.push(label);
};

const rng = (values = [0.25]) => {
  let index = 0;
  return () => {
    const value = values[index] ?? values.at(-1) ?? 0.25;
    index += 1;
    return value;
  };
};

const combatant = (patch = {}) => createRealtimeCombatantFixture({
  instanceId: patch.instanceId ?? "rt-trigger-player",
  foodId: patch.foodId ?? "food_tamagou",
  foodSystem: patch.foodSystem ?? "none",
  side: patch.side ?? "player",
  partyIndex: patch.partyIndex ?? 0,
  name: patch.name ?? "Trigger Tester",
  maxHp: patch.maxHp ?? 100,
  currentHp: patch.currentHp,
  maxSp: patch.maxSp ?? 20,
  currentSp: patch.currentSp,
  attack: patch.attack ?? 30,
  defense: patch.defense ?? 5,
  equippedSkillIds: patch.equippedSkillIds ?? [],
});

const baseState = ({ player, enemy, skills }) => applyBattleStartBenefits({
  state: prepareRealtimeBattle({
    combatants: [
      player ?? combatant(),
      enemy ?? combatant({
        instanceId: "rt-trigger-enemy",
        foodId: "food_curry",
        side: "enemy",
        name: "Trigger Target",
        maxHp: 200,
        currentHp: 200,
      }),
    ],
  }),
  skillDefinitions: skills,
});

const benefit = ({ id, triggers }) => ({
  id,
  name: id,
  skillKind: "benefit",
  description: "Realtime trigger validator fixture.",
  effects: [],
  passiveTriggers: triggers,
});

const move = {
  id: "move_rt_trigger_damage",
  name: "Trigger Damage",
  skillKind: "move",
  system: "none",
  attribute: "none",
  target: "singleEnemy",
  spCost: 0,
  accuracy: 100,
  effects: [{ type: "damage", multiplier: 1 }],
  isExclusive: false,
  role: "attack",
  description: "Realtime trigger validator move.",
};

const overhealEvent = {
  type: "realtimeOverheal",
  event: {
    eventId: "overheal-root",
    sourceCombatantId: "rt-trigger-player",
    sourceSkillId: "benefit_overheal_a",
    targetCombatantId: "rt-trigger-player",
    requestedHeal: 30,
    actualHeal: 0,
    overheal: 30,
  },
  chain: {
    eventId: "root-overheal",
    effectChainId: "root-overheal",
    rootActionId: "root-overheal",
    depth: 0,
    sourceCombatantId: "rt-trigger-player",
    sourceSkillId: "benefit_overheal_a",
    targetCombatantId: "rt-trigger-player",
    passiveAncestorIds: [],
  },
};

{
  const skills = [
    benefit({ id: "benefit_overheal_a", triggers: [{ trigger: "onOverheal", effects: [{ type: "barrier", target: "self", valueType: "overhealRatio", amount: 1 }] }] }),
    benefit({ id: "benefit_overheal_b", triggers: [{ trigger: "onOverheal", effects: [{ type: "barrier", target: "self", valueType: "overhealRatio", amount: 0.5 }] }] }),
    benefit({ id: "benefit_overheal_c", triggers: [{ trigger: "onOverheal", effects: [{ type: "barrier", target: "self", valueType: "overhealRatio", amount: 1 }] }] }),
  ];
  const state = baseState({ player: combatant({ equippedSkillIds: skills.map((skill) => skill.id) }), skills });
  const next = processRealtimePassiveTriggers({ state, events: [overhealEvent], skillDefinitions: skills, rng: rng() });
  const totalBarrier = next.combatants[0].statuses
    .filter((status) => status.effectKind === "barrier")
    .reduce((sum, status) => sum + (status.remainingValue ?? 0), 0);
  assertCheck("overheal event can trigger multiple independent passive conversions", totalBarrier === 75);
}

{
  const skills = [
    benefit({
      id: "benefit_loop_a",
      triggers: [
        { id: "a-overheal", trigger: "onOverheal", effects: [{ type: "barrier", target: "self", valueType: "flat", amount: 1 }] },
        { id: "a-barrier", trigger: "onBarrierGained", effects: [{ type: "barrier", target: "self", valueType: "flat", amount: 1 }] },
      ],
    }),
    benefit({ id: "benefit_loop_b", triggers: [{ trigger: "onBarrierGained", effects: [{ type: "barrier", target: "self", valueType: "flat", amount: 1 }] }] }),
  ];
  const state = baseState({ player: combatant({ equippedSkillIds: skills.map((skill) => skill.id) }), skills });
  const next = processRealtimePassiveTriggers({ state, events: [overhealEvent], skillDefinitions: skills, rng: rng() });
  assertCheck("same passive ancestor loop is blocked", next.actionEvents.some((event) => event.type === "realtimePassiveBlocked" && event.reason === "ancestorLoop"));
  assertCheck("different passive branch can still trigger", next.actionEvents.some((event) => event.type === "realtimePassiveTriggered" && event.passiveInstanceId.includes("benefit_loop_b")));
}

{
  const skills = [benefit({ id: "benefit_guard", triggers: [{ trigger: "onOverheal", effects: [{ type: "barrier", target: "self", valueType: "flat", amount: 1 }] }] })];
  const state = baseState({ player: combatant({ equippedSkillIds: ["benefit_guard"] }), skills });
  const deepEvent = { ...overhealEvent, chain: { ...overhealEvent.chain, depth: MAX_REALTIME_EFFECT_CHAIN_DEPTH } };
  const depthBlocked = processRealtimePassiveTriggers({ state, events: [deepEvent], skillDefinitions: skills, rng: rng() });
  assertCheck("chain depth guard blocks secondary effects", depthBlocked.actionEvents.some((event) => event.type === "realtimePassiveBlocked" && event.reason === "chainDepth"));
  const limitedState = {
    ...state,
    passiveRuntime: {
      ...state.passiveRuntime,
      secondaryEventsThisRootAction: {
        [overhealEvent.chain.rootActionId]: MAX_REALTIME_SECONDARY_EVENTS_PER_ROOT_ACTION,
      },
    },
  };
  const limitBlocked = processRealtimePassiveTriggers({ state: limitedState, events: [overhealEvent], skillDefinitions: skills, rng: rng() });
  assertCheck("secondary event guard blocks runaway chains", limitBlocked.actionEvents.some((event) => event.type === "realtimePassiveBlocked" && event.reason === "secondaryLimit"));
}

{
  const skills = [benefit({
    id: "benefit_icd",
    triggers: [{ trigger: "onOverheal", internalCooldown: { scope: "passive", seconds: 5 }, effects: [{ type: "barrier", target: "self", valueType: "flat", amount: 1 }] }],
  })];
  const state = baseState({ player: combatant({ equippedSkillIds: ["benefit_icd"] }), skills });
  const first = processRealtimePassiveTriggers({ state, events: [overhealEvent], skillDefinitions: skills, rng: rng() });
  const second = processRealtimePassiveTriggers({ state: first, events: [overhealEvent], skillDefinitions: skills, rng: rng() });
  assertCheck("passive internal cooldown blocks immediate retrigger", second.actionEvents.some((event) => event.type === "realtimePassiveBlocked" && event.reason === "internalCooldown"));
}

{
  const skills = [benefit({
    id: "benefit_every_two",
    triggers: [{ trigger: "everyNEvents", eventType: "onNormalAttack", eventCount: 2, effects: [{ type: "gauge", target: "self", gauge: "move", amount: 0.2 }] }],
  })];
  const state = baseState({ player: combatant({ equippedSkillIds: ["benefit_every_two"] }), skills });
  const event = { type: "normalAttack", actorId: "rt-trigger-player", hit: false, evaded: false, chain: overhealEvent.chain };
  const first = processRealtimePassiveTriggers({ state, events: [event], skillDefinitions: skills, rng: rng() });
  const second = processRealtimePassiveTriggers({ state: first, events: [event], skillDefinitions: skills, rng: rng() });
  assertCheck("everyNEvents waits for the configured count", second.combatants[0].moveGauge === 0.2);
}

{
  const skills = [benefit({
    id: "benefit_periodic",
    triggers: [{ trigger: "periodic", intervalSeconds: 12, effects: [{ type: "gauge", target: "self", gauge: "move", amount: 0.3 }] }],
  })];
  const state = { ...baseState({ player: combatant({ equippedSkillIds: ["benefit_periodic"] }), skills }), elapsedMs: 12000 };
  const next = processRealtimePeriodicTriggers({ state, skillDefinitions: skills, rng: rng() });
  assertCheck("periodic trigger uses battle clock", next.combatants[0].moveGauge === 0.3);
}

{
  const skills = [benefit({
    id: "benefit_probability",
    triggers: [{ trigger: "onOverheal", condition: { probability: 0.5 }, effects: [{ type: "barrier", target: "self", valueType: "flat", amount: 1 }] }],
  })];
  const state = baseState({ player: combatant({ equippedSkillIds: ["benefit_probability"] }), skills });
  const pass = processRealtimePassiveTriggers({ state, events: [overhealEvent], skillDefinitions: skills, rng: rng([0.25]) });
  const fail = processRealtimePassiveTriggers({ state, events: [overhealEvent], skillDefinitions: skills, rng: rng([0.75]) });
  assertCheck("probability uses injected RNG for pass", pass.combatants[0].statuses.length === 1);
  assertCheck("probability uses injected RNG for fail", fail.combatants[0].statuses.length === 0);
}

{
  const skills = [
    move,
    benefit({
      id: "benefit_gauge_reready",
      triggers: [{ trigger: "onNormalAttack", condition: { sourceIsOwner: true }, effects: [{ type: "gauge", target: "self", gauge: "move", amount: 1 }] }],
    }),
  ];
  const readyState = startRealtimeBattle({
    state: baseState({ player: combatant({ equippedSkillIds: ["benefit_gauge_reready", move.id] }), skills }),
    rng: rng([0, 0, 0, 0]),
  });
  const seeded = {
    ...readyState,
    combatants: readyState.combatants.map((entry) => entry.instanceId === "rt-trigger-player"
      ? { ...entry, normalAttackGauge: 1, moveGauge: 0 }
      : entry),
  };
  const next = advanceRealtimeBattle({ state: seeded, deltaMs: 0, rng: rng([0, 0, 0, 0, 0, 0]), skillDefinitions: skills });
  assertCheck("passive gauge gain can enqueue a same-timestamp move after ready combatants", next.actionEvents.some((event) => event.type === "activeMove" && event.moveId === move.id));
}

if (errors.length > 0) {
  console.error("validate:realtime-triggers failed");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("validate:realtime-triggers passed");
