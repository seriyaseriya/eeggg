import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const generatedPath = path.join(repoRoot, "features/skills/data/generated/commonSkills.json");
const generatorPath = path.join(repoRoot, "scripts/generate-common-skills.mjs");
const executorPath = path.join(repoRoot, "features/battle-realtime/logic/advanceRealtimeBattle.ts");
const passivePath = path.join(repoRoot, "features/battle-realtime/logic/realtimePassiveTriggers.ts");

const fail = (message) => {
  throw new Error(message);
};

const master = JSON.parse(fs.readFileSync(generatedPath, "utf8"));
const skills = master.skills;
const byId = new Map(skills.map((skill) => [skill.id, skill]));

const activeExecutableEffects = new Set([
  "damage",
  "multiHitDamage",
  "healHp",
  "healSp",
  "barrier",
  "damageReduction",
  "statModifier",
  "evasionModifier",
  "cooldownModifier",
  "temperature",
  "seed",
  "drain",
  "gauge",
  "regen",
  "cleanse",
  "recoil",
  "revive",
  "reactive",
  "counter",
]);

const passiveExecutableTriggers = new Set([
  "onNormalAttack",
  "onNormalAttackHit",
  "onSkillUsed",
  "onDamageTaken",
  "onHeal",
  "onOverheal",
  "onSpRecovered",
  "onBarrierGained",
  "onBuffApplied",
  "onDebuffApplied",
  "onTemperatureChanged",
  "onSeedConsumed",
  "everyNEvents",
  "periodic",
]);

if (skills.length !== 231) fail(`Expected 231 common skills, got ${skills.length}.`);

const unreachable = [];
const mechanicCounts = {};
const passiveTriggerCounts = {};
for (const skill of skills) {
  for (const effect of skill.effects ?? []) {
    mechanicCounts[effect.type] = (mechanicCounts[effect.type] ?? 0) + 1;
  }
  for (const trigger of skill.passiveTriggers ?? []) {
    passiveTriggerCounts[trigger.trigger] = (passiveTriggerCounts[trigger.trigger] ?? 0) + 1;
  }
  const executable = skill.skillType === "active"
    ? (skill.effects ?? []).some((effect) => activeExecutableEffects.has(effect.type)) && (skill.moveEffects ?? []).length > 0
    : (skill.modifiers ?? []).length > 0 ||
      (skill.passiveTriggers ?? []).some((trigger) => passiveExecutableTriggers.has(trigger.trigger)) ||
      (skill.effects ?? []).some((effect) => activeExecutableEffects.has(effect.type));
  if (!executable) unreachable.push(`${skill.id}:${skill.name}`);
}

if (unreachable.length > 0) fail(`Unreachable common skill mechanics: ${unreachable.join(", ")}`);
if (master.summary.unsupported !== 0) fail(`Unsupported count must be 0, got ${master.summary.unsupported}.`);

const requireSkill = (id) => {
  const skill = byId.get(id);
  if (!skill) fail(`Missing required skill ${id}.`);
  return skill;
};

const requireEffect = (skill, predicate, label) => {
  if (!(skill.effects ?? []).some(predicate) && !(skill.moveEffects ?? []).some(predicate)) {
    fail(`${skill.id} ${skill.name}: missing ${label}.`);
  }
};

requireEffect(requireSkill("common_001"), (effect) => effect.type === "damage", "damage");
requireEffect(requireSkill("common_216"), (effect) =>
  effect.type === "barrier" &&
  effect.bonusWhenBarrierRatioAtLeast === 0.5 &&
  effect.bonusCurrentBarrierRatio === 0.1,
"post-barrier bonus");
requireEffect(requireSkill("common_216"), (effect) => effect.type === "damageReduction", "damage reduction");
requireEffect(requireSkill("common_185"), (effect) => effect.type === "temperature", "temperature");
requireEffect(requireSkill("common_218"), (effect) => effect.type === "damage", "normal attack counter scaling base damage");
requireEffect(requireSkill("common_089"), (effect) => effect.type === "reactive" && effect.reactiveTrigger === "afterEvade", "afterEvade reactive effect");

const common219 = requireSkill("common_219");
if (!common219.modifiers.some((modifier) => modifier.kind === "normalAttackCooldown")) fail("common_219 must expose persistent normal attack cooldown modifier.");
if (!common219.passiveTriggers.some((trigger) => trigger.trigger === "everyNEvents")) fail("common_219 must expose everyNEvents trigger.");

const common221 = requireSkill("common_221");
if (!common221.passiveTriggers.some((trigger) => trigger.trigger === "onSpRecovered" && trigger.internalCooldown?.seconds === 0.5)) {
  fail("common_221 must expose onSpRecovered trigger with ICD 0.5s.");
}

const common227 = requireSkill("common_227");
if (!common227.passiveTriggers.some((trigger) => trigger.trigger === "onSeedConsumed")) fail("common_227 must expose onSeedConsumed trigger.");

const common230 = requireSkill("common_230");
if (!common230.passiveTriggers.some((trigger) => trigger.trigger === "onSkillUsed")) fail("common_230 must expose onSkillUsed trigger.");

const triggerCoverage = [
  "onSkillUsed",
  "onDamageTaken",
  "onHeal",
  "onOverheal",
  "onSpRecovered",
  "onBarrierGained",
  "onBuffApplied",
  "onSeedConsumed",
  "onTemperatureChanged",
  "everyNEvents",
  "periodic",
];
for (const trigger of triggerCoverage) {
  if (!passiveTriggerCounts[trigger]) fail(`No Common Skill covers passive trigger ${trigger}.`);
}

const executorSource = fs.readFileSync(executorPath, "utf8");
for (const effectType of ["temperature", "seed", "gauge", "statModifier", "cooldownModifier"]) {
  if (!executorSource.includes(`effect.type === "${effectType}"`)) fail(`Realtime executor does not handle ${effectType}.`);
}
const passiveSource = fs.readFileSync(passivePath, "utf8");
for (const trigger of ["onOverheal", "onSpRecovered", "onSeedConsumed", "onSkillUsed"]) {
  if (!passiveSource.includes(`trigger.trigger === "${trigger}"`)) fail(`Passive trigger runner does not handle ${trigger}.`);
}

const generatorSource = fs.readFileSync(generatorPath, "utf8");
if (/if\s*\([^)]*common_\d{3}/.test(generatorSource) || /case\s+["']common_\d{3}/.test(generatorSource)) {
  fail("Common Skill generator contains per-skill ID branching.");
}

const activeCount = skills.filter((skill) => skill.skillType === "active").length;
const passiveCount = skills.filter((skill) => skill.skillType === "passive").length;
if (activeCount !== 162 || passiveCount !== 69) fail(`Expected active/passive 162/69, got ${activeCount}/${passiveCount}.`);

console.log("Common Skill runtime validation passed.");
console.log(JSON.stringify({
  total: skills.length,
  runtimeExecutable: skills.length - unreachable.length,
  unsupported: master.summary.unsupported,
  unreachable: unreachable.length,
  active: activeCount,
  passive: passiveCount,
  representativeMechanics: {
    damage: mechanicCounts.damage ?? 0,
    barrier: mechanicCounts.barrier ?? 0,
    temperature: mechanicCounts.temperature ?? 0,
    seed: mechanicCounts.seed ?? 0,
    gauge: mechanicCounts.gauge ?? 0,
    passiveTriggers: passiveTriggerCounts,
  },
}, null, 2));
