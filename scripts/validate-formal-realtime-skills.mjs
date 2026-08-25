import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const commonPath = path.join(repoRoot, "features/skills/data/generated/commonSkills.json");
const uniquePath = path.join(repoRoot, "features/skills/data/generated/uniqueSkills.json");

const fail = (message) => {
  throw new Error(message);
};

const common = JSON.parse(fs.readFileSync(commonPath, "utf8"));
const unique = JSON.parse(fs.readFileSync(uniquePath, "utf8"));
const commonSkills = common.skills;
const uniqueSkills = unique.skills;

if (commonSkills.length !== 231) fail(`Expected Common 231, got ${commonSkills.length}.`);
if (uniqueSkills.length !== 135) fail(`Expected Unique 135, got ${uniqueSkills.length}.`);
if (common.summary.unsupported !== 0) fail(`Common unsupported must be 0, got ${common.summary.unsupported}.`);
if (unique.summary.unsupported !== 0) fail(`Unique unsupported must be 0, got ${unique.summary.unsupported}.`);

const ids = new Set();
for (const skill of [...commonSkills, ...uniqueSkills]) {
  if (ids.has(skill.id)) fail(`Duplicate formal realtime skill ID: ${skill.id}.`);
  ids.add(skill.id);
}

const active = [...commonSkills, ...uniqueSkills].filter((skill) => skill.skillType === "active").length;
const passive = [...commonSkills, ...uniqueSkills].filter((skill) => skill.skillType === "passive").length;
if (active !== 243 || passive !== 123) fail(`Expected formal active/passive 243/123, got ${active}/${passive}.`);

console.log("Formal realtime skill validation passed.");
console.log(JSON.stringify({
  total: commonSkills.length + uniqueSkills.length,
  common: commonSkills.length,
  unique: uniqueSkills.length,
  active,
  passive,
  unsupported: 0,
}, null, 2));
