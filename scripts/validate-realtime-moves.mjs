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

const realtimeMaster = JSON.parse(fs.readFileSync(
  path.join(repoRoot, "features/battle-realtime/data/generated/realtimeMoveDefinitions.json"),
  "utf8",
));
const {
  convertLegacyDurationTurnsToSeconds,
  getEffectiveDamageReductionRatio,
} = require("../features/battle-realtime/logic/realtimePolicies.ts");
const {
  createRealtimeCombatantFixture,
  prepareRealtimeBattle,
} = require("../features/battle-realtime/logic/realtimeBattleState.ts");

const errors = [];
const assertCheck = (label, condition) => {
  if (!condition) errors.push(label);
};

const moves = realtimeMaster.moves ?? [];
const byId = new Map(moves.map((move) => [move.id, move]));

const visit = (value, visitor) => {
  if (!value || typeof value !== "object") return;
  visitor(value);
  if (Array.isArray(value)) {
    for (const entry of value) visit(entry, visitor);
    return;
  }
  for (const child of Object.values(value)) visit(child, visitor);
};

let durationSecondsCount = 0;
let legacyDurationLeakCount = 0;
let legacyCooldownLeakCount = 0;
let priorityLeakCount = 0;
const effectTypes = new Set();
const validRules = new Set(["randomEnemy", "randomAlly", "allEnemies", "allAllies", "self"]);

for (const move of moves) {
  if (!validRules.has(move.realtimeTargetRule)) {
    errors.push(`${move.id}: invalid realtimeTargetRule ${move.realtimeTargetRule}`);
  }
  if (move.target === "selectedEnemy" || move.target === "selectedAlly") {
    errors.push(`${move.id}: manual target leaked into realtime move target.`);
  }
  visit(move, (entry) => {
    if (entry.durationSeconds !== undefined) durationSecondsCount += 1;
    if (entry.durationTurns !== undefined) legacyDurationLeakCount += 1;
    if (entry.cooldownTurns !== undefined) legacyCooldownLeakCount += 1;
    if (entry.priority !== undefined) priorityLeakCount += 1;
    if (typeof entry.type === "string") effectTypes.add(entry.type);
    if (entry.target === "selectedEnemy" || entry.target === "selectedAlly") {
      errors.push(`${move.id}: manual target leaked into nested effect.`);
    }
  });
}

assertCheck("Realtime generated master should contain exactly 366 formal moves", moves.length === 366);
assertCheck("Realtime generated common count should be 231", realtimeMaster.summary?.common === 231);
assertCheck("Realtime generated unique count should be 135", realtimeMaster.summary?.unique === 135);
assertCheck("Realtime generated unsupported count should be 0", realtimeMaster.summary?.unsupportedCount === 0);
assertCheck("Realtime generated moves should convert all legacy durationTurns", legacyDurationLeakCount === 0);
assertCheck("Realtime generated moves should not leak cooldownTurns", legacyCooldownLeakCount === 0);
assertCheck("Realtime generated moves should not leak priority", priorityLeakCount === 0);
assertCheck("Realtime generated moves should contain seconds-based duration effects", durationSecondsCount === 228);
assertCheck(
  "Realtime duration table should remain formal",
  convertLegacyDurationTurnsToSeconds(1) === 3 && convertLegacyDurationTurnsToSeconds(3) === 10,
);

const kaedama = byId.get("move_common_noodle_21");
assertCheck("Kaedama should convert to cooldownSeconds 10", kaedama?.cooldownSeconds === 10);

const train = byId.get("move_exclusive_food_conveyor_belt_sushi_01");
assertCheck(
  "Chousoku Train should convert priority to moveGaugeGain 0.5",
  train?.priority === undefined &&
    train?.realtimeAfterMove?.moveGaugeGain === 0.5 &&
    train?.effects?.some((effect) => effect.type === "damage" && effect.multiplier === 3),
);

const apex = byId.get("move_exclusive_food_human_02");
assertCheck(
  "Apex should remove priority while preserving core effects",
  apex?.priority === undefined &&
    apex?.effects?.some((effect) => effect.type === "damage" && effect.multiplier === 15 && effect.defenseIgnoreRatio === 1) &&
    apex?.effects?.some((effect) => effect.type === "healSp") &&
    apex?.effects?.some((effect) => effect.type === "barrier") &&
    apex?.effects?.some((effect) => effect.type === "healHp"),
);

const reductionState = prepareRealtimeBattle({
  combatants: [
    createRealtimeCombatantFixture({
      instanceId: "rt-reduction",
      foodId: "food_tamagou",
      foodSystem: "egg",
      side: "player",
      partyIndex: 0,
      name: "Reduction",
    }),
    createRealtimeCombatantFixture({
      instanceId: "rt-target",
      foodId: "food_bread",
      foodSystem: "bread",
      side: "enemy",
      partyIndex: 0,
      name: "Target",
    }),
  ],
});
const reductionBase = reductionState.combatants[0];
const reductionCombatant = (ratios) => ({
  ...reductionBase,
  statuses: ratios.map((ratio, index) => ({
    id: `reduction-${index}`,
    effectKind: "damageReduction",
    value: { valueType: "ratio", value: ratio },
    sourceSkillId: `benefit_reduction_${index}`,
    sourceCombatantId: reductionBase.instanceId,
    classification: "buff",
    durationMode: "temporary",
    remainingMs: 1000,
  })),
});

assertCheck("DamageReduction 0.5 + 0.5 should be 0.75", Math.abs(getEffectiveDamageReductionRatio(reductionCombatant([0.5, 0.5])) - 0.75) < 0.000001);
assertCheck("DamageReduction 0.5 x3 should be 0.875", Math.abs(getEffectiveDamageReductionRatio(reductionCombatant([0.5, 0.5, 0.5])) - 0.875) < 0.000001);
assertCheck("DamageReduction 0.15 + 0.5 should be 0.575", Math.abs(getEffectiveDamageReductionRatio(reductionCombatant([0.15, 0.5])) - 0.575) < 0.000001);

for (const type of [
  "barrier",
  "regeneration",
  "multiHit",
  "repeatMove",
  "conditional",
  "randomChoice",
  "randomPick",
  "changeAttribute",
  "reactive",
]) {
  assertCheck(`Realtime generated moves should include complex effect ${type}`, effectTypes.has(type));
}

if (errors.length > 0) {
  console.error("Realtime move validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime move validation passed.");
console.log(JSON.stringify({
  total: moves.length,
  common: realtimeMaster.summary.common,
  unique: realtimeMaster.summary.unique,
  durationSecondsCount,
  individualCooldownCount: realtimeMaster.summary.individualCooldownCount,
  priorityExplicitConversionCount: realtimeMaster.summary.priorityExplicitConversionCount,
  unsupportedCount: realtimeMaster.summary.unsupportedCount,
}, null, 2));
