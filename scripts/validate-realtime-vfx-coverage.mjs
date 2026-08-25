import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { installRealtimeTsLoader, repoRoot } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);

const {
  getAllRealtimeSkillDefinitions,
} = require("../features/battle-realtime/data/realtimeMoves.ts");
const {
  getFormalSkillVisualEffectBindings,
  getFormalSkillVisualEffectCoverageKind,
} = require("../features/battle-vfx/logic/formalSkillVisualEffects.ts");
const { battleVfxDefinitionsById } = require("../features/battle-vfx/data/battleVfxDefinitions.ts");

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const formalSkills = getAllRealtimeSkillDefinitions()
  .filter((skill) => skill.source === "common" || skill.source === "unique");
const commonSkills = formalSkills.filter((skill) => skill.source === "common");
const uniqueSkills = formalSkills.filter((skill) => skill.source === "unique");
const anchors = new Set(["target", "user", "screen"]);
const triggers = new Set(["moveUsed", "hit", "heal", "buff", "debuff", "barrier", "revive"]);

const increment = (record, key) => {
  record[key] = (record[key] ?? 0) + 1;
};

const summary = {
  total: formalSkills.length,
  common: commonSkills.length,
  unique: uniqueSkills.length,
  commonBreakdown: { dedicated: 0, common: 0, unset: 0 },
  uniqueBreakdown: { dedicated: 0, common: 0, unset: 0 },
  categoryCounts: {},
  targetAnchorCounts: {},
  invalidBindings: 0,
  targetAnchorMismatches: 0,
};

for (const skill of formalSkills) {
  const coverageKind = getFormalSkillVisualEffectCoverageKind(skill);
  const breakdown = skill.source === "common" ? summary.commonBreakdown : summary.uniqueBreakdown;
  breakdown[coverageKind] += 1;
  const bindings = getFormalSkillVisualEffectBindings(skill);
  const resolvedTargetRule = skill.targetQuery?.rule ?? skill.realtimeTargetRule;
  const allTargetRule = resolvedTargetRule === "allEnemies" || resolvedTargetRule === "allAllies";
  for (const binding of bindings) {
    const definition = battleVfxDefinitionsById.get(binding.visualEffectId);
    if (!definition) {
      summary.invalidBindings += 1;
      errors.push(`${skill.id}: unknown VFX ${binding.visualEffectId}`);
      continue;
    }
    if (!anchors.has(binding.anchor ?? definition.defaultAnchor)) {
      summary.invalidBindings += 1;
      errors.push(`${skill.id}: invalid VFX anchor ${String(binding.anchor)}`);
    }
    if (!triggers.has(binding.trigger)) {
      summary.invalidBindings += 1;
      errors.push(`${skill.id}: invalid VFX trigger ${String(binding.trigger)}`);
    }
    if (allTargetRule && (binding.anchor ?? definition.defaultAnchor) !== "screen") {
      summary.targetAnchorMismatches += 1;
      errors.push(`${skill.id}: all-target Skill should use screen VFX anchor`);
    }
    increment(summary.categoryCounts, definition.category);
    increment(summary.targetAnchorCounts, binding.anchor ?? definition.defaultAnchor);
  }
}

const screenSource = fs.readFileSync(path.join(repoRoot, "features", "battle-realtime", "components", "RealtimeProductionBattleScreen.tsx"), "utf8");
check(screenSource.includes("setActiveVfx([])"), "Production screen should clear VFX on result cleanup.");
check(screenSource.includes("MAX_ACTIVE_VFX = 8"), "Production screen should cap active VFX queue.");
check(screenSource.includes("getEventVfxContext"), "Production screen should resolve VFX from runtime events instead of only move start.");
check(screenSource.includes("binding.trigger === vfxContext.trigger"), "Production VFX should respect presentation trigger.");
check(formalSkills.length === 366, "Formal Skill VFX audit should cover 366 Skills.");
check(commonSkills.length === 231, "Formal Common Skill VFX audit should cover 231 Skills.");
check(uniqueSkills.length === 135, "Formal Unique Skill VFX audit should cover 135 Skills.");
check(summary.invalidBindings === 0, "Formal Skill VFX bindings should not reference invalid VFX definitions.");
check(summary.targetAnchorMismatches === 0, "Formal all-target VFX bindings should use screen anchor.");

if (errors.length > 0) {
  console.error("Realtime VFX coverage validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime VFX coverage validation passed.");
console.log(JSON.stringify(summary, null, 2));
