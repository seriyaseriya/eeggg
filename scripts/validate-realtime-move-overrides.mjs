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
    return originalResolveFilename.call(
      this,
      fs.existsSync(`${resolved}.ts`) ? `${resolved}.ts` : resolved,
      parent,
      isMain,
      options,
    );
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
const overrideSource = JSON.parse(fs.readFileSync(
  path.join(repoRoot, "features/battle-realtime/data/realtimeMoveOverrides.json"),
  "utf8",
));
const editorSource = fs.readFileSync(
  path.join(repoRoot, "features/battle-realtime/components/RealtimeMoveEditor.tsx"),
  "utf8",
);
const apiSource = fs.readFileSync(
  path.join(repoRoot, "app/api/dev/realtime-move-editor/route.ts"),
  "utf8",
);
const pageSource = fs.readFileSync(
  path.join(repoRoot, "app/dev/realtime-move-editor/page.tsx"),
  "utf8",
);
const realtimeMovesSource = fs.readFileSync(
  path.join(repoRoot, "features/battle-realtime/data/realtimeMoves.ts"),
  "utf8",
);
const battleLabSource = fs.readFileSync(
  path.join(repoRoot, "features/battle-realtime/components/RealtimeBattleLab.tsx"),
  "utf8",
);

const {
  applyRealtimeMoveOverrides,
  createRealtimeMoveOverrideDiff,
  parseRealtimeMoveOverride,
  parseRealtimeMoveOverrides,
  resolveEffectiveRealtimeMoveDefinition,
} = require("../features/battle-realtime/logic/realtimeMoveOverrides.ts");

const errors = [];
const assertCheck = (label, condition) => {
  if (!condition) errors.push(label);
};
const assertThrows = (label, fn) => {
  try {
    fn();
    errors.push(label);
  } catch {
    // expected
  }
};

const moves = realtimeMaster.moves ?? [];
const baseById = new Map(moves.map((move) => [move.id, move]));
const train = baseById.get("move_exclusive_food_conveyor_belt_sushi_01");
const apex = baseById.get("move_exclusive_food_human_02");
const kaedama = baseById.get("move_common_noodle_21");
const sample = baseById.get("move_common_egg_01") ?? moves[0];

const parsedEmpty = parseRealtimeMoveOverrides({}, moves);
const emptyEffective = applyRealtimeMoveOverrides(moves, parsedEmpty);
assertCheck("Empty realtime override should preserve 366 moves", emptyEffective.length === 366);
assertCheck("Realtime generated common count should be 231", realtimeMaster.summary?.common === 231);
assertCheck("Realtime generated unique count should be 135", realtimeMaster.summary?.unique === 135);
assertCheck("Realtime generated unsupported count should be 0", realtimeMaster.summary?.unsupportedCount === 0);

const validOverride = parseRealtimeMoveOverride({
  spCost: sample.spCost + 1,
  accuracy: 99,
  rank: "A",
  guaranteedHit: false,
  oncePerBattle: true,
  cooldownSeconds: 2.5,
  realtimeTargetRule: "randomEnemy",
  targetFilter: { attributes: ["heat"] },
  realtimeAutoUseConditions: ["hasDamagedHpTarget"],
  realtimeAfterMove: { moveGaugeGain: 0.25 },
  effects: [{ type: "damage", multiplier: 1.25 }],
}, sample);
const validEffective = resolveEffectiveRealtimeMoveDefinition(sample, validOverride);
assertCheck("Valid override should merge SP cost", validEffective.spCost === sample.spCost + 1);
assertCheck("Valid override should support explicit false boolean values", validEffective.guaranteedHit === false);
assertCheck("Valid override should merge realtimeAfterMove", validEffective.realtimeAfterMove?.moveGaugeGain === 0.25);

const diff = createRealtimeMoveOverrideDiff(sample, {
  spCost: sample.spCost,
  accuracy: sample.accuracy,
  effects: sample.effects,
});
assertCheck("Reset-equivalent diff should be empty", Object.keys(diff).length === 0);

assertThrows("Unknown realtime MoveId should be rejected", () =>
  parseRealtimeMoveOverrides({ move_missing: { spCost: 1 } }, moves),
);
assertThrows("Unknown realtime override field should be rejected", () =>
  parseRealtimeMoveOverride({ spCost: 1, madeUpField: true }, sample),
);
assertThrows("Invalid realtime effect should be rejected", () =>
  parseRealtimeMoveOverride({ effects: [{ type: "madeUpEffect" }] }, sample),
);
assertThrows("Legacy durationTurns should be rejected in overrides", () =>
  parseRealtimeMoveOverride({ effects: [{ type: "statStage", stat: "attack", stages: 1, durationTurns: 3 }] }, sample),
);

parseRealtimeMoveOverrides(overrideSource, moves);

assertCheck("Kaedama generated cooldownSeconds should remain 10", kaedama?.cooldownSeconds === 10);
assertCheck(
  "Chousoku Train generated moveGaugeGain conversion should remain 0.5",
  train?.realtimeAfterMove?.moveGaugeGain === 0.5 && train?.priority === undefined,
);
assertCheck("Apex generated priority should remain removed", apex?.priority === undefined);
assertCheck("Apex generated core effects should remain present", (
  apex?.effects?.some((effect) => effect.type === "damage" && effect.multiplier === 15 && effect.defenseIgnoreRatio === 1) &&
  apex?.effects?.some((effect) => effect.type === "healHp") &&
  apex?.effects?.some((effect) => effect.type === "healSp") &&
  apex?.effects?.some((effect) => effect.type === "barrier")
) === true);

assertCheck("Runtime resolver should apply realtime overrides", realtimeMovesSource.includes("applyRealtimeMoveOverrides"));
assertCheck("Runtime resolver should expose effective getRealtimeMoveDefinition", realtimeMovesSource.includes("getRealtimeMoveDefinition"));
assertCheck("Realtime Battle Lab should use realtime skill definitions", battleLabSource.includes("getAllRealtimeSkillDefinitions"));
assertCheck("Realtime Move Editor page should be production protected", pageSource.includes("notFound()"));
assertCheck("Realtime Move Editor API should use revision conflict checks", apiSource.includes("expectedRevision") && apiSource.includes("409"));
assertCheck("Realtime Move Editor should show Base / Override / Effective", editorSource.includes("Generated Base") && editorSource.includes("Override") && editorSource.includes("Effective"));

if (errors.length > 0) {
  console.error("Realtime move override validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime move override validation passed.");
console.log(JSON.stringify({
  total: moves.length,
  common: realtimeMaster.summary.common,
  unique: realtimeMaster.summary.unique,
  unsupportedCount: realtimeMaster.summary.unsupportedCount,
  overrideCount: Object.keys(overrideSource).length,
}, null, 2));
