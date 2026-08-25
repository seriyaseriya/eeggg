import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const generatedPath = path.join(repoRoot, "features/skills/data/generated/uniqueSkills.json");
const generatorPath = path.join(repoRoot, "scripts/generate-unique-skills.mjs");

const fail = (message) => {
  throw new Error(message);
};

const master = JSON.parse(fs.readFileSync(generatedPath, "utf8"));
const skills = master.skills;
if (skills.length !== 135) fail(`Expected 135 unique skills, got ${skills.length}.`);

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
  "guaranteedHit",
  "counter",
]);

const passiveNodeTypes = new Set(["partyAura", "ownerEffect", "ownerTrigger", "ruleOverride"]);
const unreachable = [];
const mechanicCounts = {};
const nodeCounts = {};
const flagCounts = {};

for (const skill of skills) {
  for (const effect of skill.effects ?? []) {
    mechanicCounts[effect.type] = (mechanicCounts[effect.type] ?? 0) + 1;
  }
  for (const node of skill.passiveNodes ?? []) {
    nodeCounts[node.type] = (nodeCounts[node.type] ?? 0) + 1;
    if (!passiveNodeTypes.has(node.type)) fail(`${skill.id}: unknown passive node ${node.type}.`);
  }
  for (const flag of skill.specialFlags ?? []) {
    flagCounts[flag] = (flagCounts[flag] ?? 0) + 1;
  }
  const executable = skill.skillType === "active"
    ? (skill.moveEffects ?? []).length > 0 ||
      (skill.effects ?? []).some((effect) => activeExecutableEffects.has(effect.type))
    : (skill.passiveNodes ?? []).length > 0 ||
      (skill.passiveTriggers ?? []).length > 0 ||
      (skill.modifiers ?? []).length > 0 ||
      (skill.effects ?? []).some((effect) => activeExecutableEffects.has(effect.type));
  if (!executable) unreachable.push(`${skill.id}:${skill.name}`);
}

if (unreachable.length > 0) fail(`Unreachable unique skill mechanics: ${unreachable.join(", ")}`);
if (master.summary.unsupported !== 0) fail(`Unsupported must be 0, got ${master.summary.unsupported}.`);

const byName = new Map(skills.map((skill) => [skill.name, skill]));
const byId = new Map(skills.map((skill) => [skill.id, skill]));

const requireSkillByName = (name) => {
  const skill = byName.get(name);
  if (!skill) fail(`Missing required unique skill ${name}.`);
  return skill;
};

const requireFlag = (skill, flag) => {
  if (!(skill.specialFlags ?? []).includes(flag)) fail(`${skill.id} ${skill.name}: missing flag ${flag}.`);
};

const microwave = requireSkillByName("レンチン大爆発！");
if (microwave.spCostMode !== "allCurrent") fail("レンチン大爆発！ must use allCurrent SP cost mode.");
if (microwave.resourceConsumption?.resource !== "sp" || microwave.resourceConsumption?.mode !== "allCurrent") {
  fail("レンチン大爆発！ must expose allCurrent SP resource consumption.");
}
requireFlag(microwave, "actualSpSpent");

const toast = requireSkillByName("こんがりアタック");
requireFlag(toast, "barrierBreak");

const pearl = requireSkillByName("パールショット");
requireFlag(pearl, "barrierSteal");

const golden = requireSkillByName("THE GOLDEN EGG");
if ((golden.effects ?? []).filter((effect) => effect.type === "temperature").length < 2) {
  fail("THE GOLDEN EGG must expose consecutive temperature effects.");
}

const phoenix = requireSkillByName("天上甘露・鳳凰天来");
requireFlag(phoenix, "defeatInterception");

const king = requireSkillByName("KING OF FOOD");
if (king.foodGroup !== "none") fail("KING OF FOOD must preserve foodGroup none.");
requireFlag(king, "foodGroupNone");

const birdNest = byId.get("move_exclusive_food_birds_nest_sugar_soup_02");
if (!birdNest || !birdNest.passiveNodes.some((node) => node.type === "ownerTrigger")) {
  fail("Bird's nest high-level unique must expose ownerTrigger passive node.");
}

if (!nodeCounts.partyAura) fail("Expected at least one partyAura passive node.");
if (!nodeCounts.ruleOverride) fail("Expected at least one ruleOverride passive node.");
if (!flagCounts.barrierBreak || !flagCounts.actualSpSpent || !flagCounts.defeatInterception) {
  fail("Expected representative special flags for barrierBreak, actualSpSpent, and defeatInterception.");
}

const generatorSource = fs.readFileSync(generatorPath, "utf8");
if (/if\s*\([^)]*move_exclusive_/.test(generatorSource) || /case\s+["']move_exclusive_/.test(generatorSource)) {
  fail("Unique Skill generator contains per-skill ID branching.");
}

const activeCount = skills.filter((skill) => skill.skillType === "active").length;
const passiveCount = skills.filter((skill) => skill.skillType === "passive").length;
if (activeCount !== 81 || passiveCount !== 54) fail(`Expected active/passive 81/54, got ${activeCount}/${passiveCount}.`);

console.log("Unique Skill runtime validation passed.");
console.log(JSON.stringify({
  total: skills.length,
  runtimeExecutable: skills.length - unreachable.length,
  unsupported: master.summary.unsupported,
  unreachable: unreachable.length,
  active: activeCount,
  passive: passiveCount,
  passiveNodes: nodeCounts,
  specialFlags: flagCounts,
  representativeMechanics: {
    damage: mechanicCounts.damage ?? 0,
    barrier: mechanicCounts.barrier ?? 0,
    temperature: mechanicCounts.temperature ?? 0,
    seed: mechanicCounts.seed ?? 0,
    healHp: mechanicCounts.healHp ?? 0,
  },
}, null, 2));
