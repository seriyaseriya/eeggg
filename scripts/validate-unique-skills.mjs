import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const generatedPath = path.join(repoRoot, "features/skills/data/generated/uniqueSkills.json");
const generatorPath = path.join(repoRoot, "scripts/generate-unique-skills.mjs");
const oldUniquePath = path.join(repoRoot, "features/battle/data/generated/uniqueMoves.json");

const expectedRanks = {
  basic: 31,
  popular: 53,
  premium: 27,
  golden: 18,
  goldenUpper: 6,
};

const allowedFoodGroups = new Set([
  "bread",
  "rice",
  "noodle",
  "meat",
  "seafood",
  "vegetable",
  "dairy",
  "egg",
  "sweet",
  "none",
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

const fail = (message) => {
  throw new Error(message);
};

const normalizeNameKey = (value) => `${value ?? ""}`
  .normalize("NFKC")
  .replace(/[ー－―‐-]/g, "ー");

if (!fs.existsSync(generatedPath)) fail(`Missing generated unique skill data: ${generatedPath}`);
const before = fs.readFileSync(generatedPath, "utf8");
execFileSync(process.execPath, [generatorPath], { cwd: repoRoot, stdio: "pipe" });
const after = fs.readFileSync(generatedPath, "utf8");
if (before !== after) fail("Unique skill generator is not deterministic or generated data was stale.");

const master = JSON.parse(after);
const skills = master.skills;
const oldMoves = JSON.parse(fs.readFileSync(oldUniquePath, "utf8")).moves;
const oldMovesById = new Map(oldMoves.map((move) => [move.id, move]));
if (!Array.isArray(skills)) fail("skills must be an array.");
if (skills.length !== 135) fail(`Expected 135 unique skills, got ${skills.length}.`);
if (oldMoves.length !== 135) fail(`Expected 135 old unique moves, got ${oldMoves.length}.`);

const ids = new Set();
const foodTiming = new Set();
const typeCounts = { active: 0, passive: 0 };
const rankCounts = {};
let unsupported = 0;

for (let index = 0; index < skills.length; index += 1) {
  const skill = skills[index];
  const oldMove = oldMovesById.get(skill.id);
  if (!oldMove) fail(`${skill.id}: ID does not exist in old unique move master.`);
  if (skill.foodId !== oldMove.uniqueFoodId) fail(`${skill.id}: foodId mismatch against old unique move.`);
  if (normalizeNameKey(skill.name) !== normalizeNameKey(oldMove.name)) fail(`${skill.id}: name mismatch against old unique move.`);
  if (ids.has(skill.id)) fail(`Duplicate skill ID: ${skill.id}.`);
  ids.add(skill.id);
  const foodTimingKey = `${skill.foodId}:${skill.learnTiming}`;
  if (foodTiming.has(foodTimingKey)) fail(`Duplicate foodId + learnTiming: ${foodTimingKey}.`);
  foodTiming.add(foodTimingKey);
  if (skill.source !== "unique") fail(`${skill.id}: source must be unique.`);
  if (skill.skillType !== "active" && skill.skillType !== "passive") fail(`${skill.id}: invalid skillType.`);
  if (skill.skillKind !== (skill.skillType === "active" ? "move" : "benefit")) fail(`${skill.id}: skillKind mismatch.`);
  typeCounts[skill.skillType] += 1;
  rankCounts[skill.rank] = (rankCounts[skill.rank] ?? 0) + 1;
  if (!allowedFoodGroups.has(skill.foodGroup)) fail(`${skill.id}: invalid foodGroup ${skill.foodGroup}.`);
  if (!allowedTags.has(skill.primaryCategory)) fail(`${skill.id}: invalid primaryCategory ${skill.primaryCategory}.`);
  for (const tag of skill.tags ?? []) {
    if (!allowedTags.has(tag)) fail(`${skill.id}: invalid tag ${tag}.`);
  }
  if (!Array.isArray(skill.effects) || skill.effects.length < 1) fail(`${skill.id}: effects must not be empty.`);
  if (skill.skillType === "active" && (!Array.isArray(skill.moveEffects) || skill.moveEffects.length < 1)) {
    fail(`${skill.id}: active skill must expose moveEffects.`);
  }
  if (skill.skillType === "passive" && (!Array.isArray(skill.passiveNodes) || skill.passiveNodes.length < 1)) {
    fail(`${skill.id}: passive skill must expose passiveNodes.`);
  }
  if (!skill.supported || skill.unsupportedMechanics?.length > 0) unsupported += 1;
}

if (typeCounts.active !== 81 || typeCounts.passive !== 54) {
  fail(`Expected active/passive 81/54, got ${typeCounts.active}/${typeCounts.passive}.`);
}
for (const [rank, expected] of Object.entries(expectedRanks)) {
  if (rankCounts[rank] !== expected) fail(`Expected ${rank} rank count ${expected}, got ${rankCounts[rank] ?? 0}.`);
}
if (new Set(skills.map((skill) => skill.foodId)).size !== 123) {
  fail(`Expected 123 unique foods, got ${new Set(skills.map((skill) => skill.foodId)).size}.`);
}
if (unsupported !== 0 || master.summary.unsupported !== 0) fail(`Expected unsupported 0, got ${unsupported}.`);

const generatorSource = fs.readFileSync(generatorPath, "utf8");
if (/if\s*\([^)]*move_exclusive_/.test(generatorSource) || /case\s+["']move_exclusive_/.test(generatorSource)) {
  fail("Generator contains per-skill unique ID branching.");
}

console.log("Unique Skill validation passed.");
console.log(`total=${skills.length} active=${typeCounts.active} passive=${typeCounts.passive} foods=123 unsupported=0`);
