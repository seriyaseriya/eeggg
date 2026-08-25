import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const generatedPath = path.join(repoRoot, "features/skills/data/generated/commonSkills.json");
const generatorPath = path.join(repoRoot, "scripts/generate-common-skills.mjs");

const expectedTierCounts = {
  basic: 61,
  popular: 102,
  premium: 52,
  golden: 16,
};

const expectedFoodGroups = new Set([
  "bread",
  "rice",
  "noodle",
  "meat",
  "seafood",
  "vegetable",
  "dairy",
  "egg",
  "sweet",
]);

const allowedTags = new Set([
  "normalAttack",
  "heavy",
  "finisher",
  "heal",
  "barrier",
  "buff",
  "debuff",
  "temperature",
  "seed",
  "multiHit",
  "risk",
]);

const allowedTargetRules = new Set([
  "randomEnemy",
  "randomAlly",
  "lowestHpRatioEnemy",
  "lowestHpRatioAlly",
  "highestHpRatioEnemy",
  "self",
  "randomOtherAlly",
  "allEnemies",
  "allAllies",
  "randomKnockedOutAlly",
]);

const allowedAutoUseConditions = new Set([
  "selfHpRatioAtMost",
  "selfSpRatioAtMost",
  "validTargetCountAtLeast",
  "woundedAllyCountAtLeast",
  "partyStatusCountAtLeast",
  "barrierRatioAtMost",
  "temperatureAtLeast",
  "temperatureAtMost",
  "seedCountAtLeast",
  "counterAtLeast",
]);

const fail = (message) => {
  throw new Error(message);
};

if (!fs.existsSync(generatedPath)) {
  fail(`Missing generated common skill data: ${generatedPath}`);
}

const before = fs.readFileSync(generatedPath, "utf8");
execFileSync(process.execPath, [generatorPath], { cwd: repoRoot, stdio: "pipe" });
const after = fs.readFileSync(generatedPath, "utf8");
if (before !== after) {
  fail("Common skill generator is not deterministic or generated data was stale.");
}

const master = JSON.parse(after);
const skills = master.skills;
if (!Array.isArray(skills)) fail("skills must be an array.");
if (skills.length !== 231) fail(`Expected 231 common skills, got ${skills.length}.`);

const ids = new Set();
const tierCounts = {};
const typeCounts = { active: 0, passive: 0 };
let unsupportedCount = 0;

for (let index = 0; index < skills.length; index += 1) {
  const skill = skills[index];
  const expectedId = `common_${String(index + 1).padStart(3, "0")}`;
  if (skill.id !== expectedId) fail(`Expected ${expectedId}, got ${skill.id}.`);
  if (ids.has(skill.id)) fail(`Duplicate skill id: ${skill.id}.`);
  ids.add(skill.id);
  if (skill.source !== "common") fail(`${skill.id}: source must be common.`);
  if (skill.skillType !== "active" && skill.skillType !== "passive") fail(`${skill.id}: invalid skillType.`);
  if (skill.skillKind !== (skill.skillType === "active" ? "move" : "benefit")) fail(`${skill.id}: skillKind mismatch.`);
  typeCounts[skill.skillType] += 1;
  tierCounts[skill.tier] = (tierCounts[skill.tier] ?? 0) + 1;
  if (!expectedFoodGroups.has(skill.foodGroup)) fail(`${skill.id}: invalid foodGroup ${skill.foodGroup}.`);
  if (!allowedTags.has(skill.primaryCategory)) fail(`${skill.id}: invalid primaryCategory ${skill.primaryCategory}.`);
  for (const tag of skill.tags ?? []) {
    if (!allowedTags.has(tag)) fail(`${skill.id}: invalid tag ${tag}.`);
  }
  if (skill.targetQuery && !allowedTargetRules.has(skill.targetQuery.rule)) {
    fail(`${skill.id}: invalid target rule ${skill.targetQuery.rule}.`);
  }
  for (const condition of skill.autoUseCondition ?? []) {
    if (!allowedAutoUseConditions.has(condition.type)) fail(`${skill.id}: invalid auto-use condition ${condition.type}.`);
  }
  if (!Array.isArray(skill.effects) || skill.effects.length < 1) fail(`${skill.id}: effects must not be empty.`);
  if (!skill.supported || skill.unsupportedMechanics?.length > 0) unsupportedCount += 1;
}

if (typeCounts.active !== 162 || typeCounts.passive !== 69) {
  fail(`Expected active/passive 162/69, got ${typeCounts.active}/${typeCounts.passive}.`);
}
for (const [tier, expected] of Object.entries(expectedTierCounts)) {
  if (tierCounts[tier] !== expected) fail(`Expected ${tier} tier count ${expected}, got ${tierCounts[tier] ?? 0}.`);
}
if (unsupportedCount !== 0 || master.summary?.unsupported !== 0) {
  fail(`Expected unsupported 0, got ${unsupportedCount}.`);
}

const generatorSource = fs.readFileSync(generatorPath, "utf8");
if (/if\s*\([^)]*common_\d{3}/.test(generatorSource) || /case\s+["']common_\d{3}/.test(generatorSource)) {
  fail("Generator contains per-skill common ID branching.");
}

console.log("Common Skill validation passed.");
console.log(`total=${skills.length} active=${typeCounts.active} passive=${typeCounts.passive} unsupported=0`);
