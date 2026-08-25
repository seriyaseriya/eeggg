import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const root = process.cwd();
const readJson = (relativePath) => JSON.parse(readFileSync(resolve(root, relativePath), "utf8"));

const commonMasterPath = "features/battle/data/generated/commonMoves.json";
const uniqueMasterPath = "features/battle/data/generated/uniqueMoves.json";
const vfxAssignmentPath = "features/battle-vfx/data/generated/moveVfxAssignments.json";
const outputPath = "features/battle-realtime/data/generated/realtimeMoveDefinitions.json";

const generatedCommonMoves = readJson(commonMasterPath);
const generatedUniqueMoves = readJson(uniqueMasterPath);
const vfxAssignments = readJson(vfxAssignmentPath).assignments ?? {};

const formalCommonMoves = (generatedCommonMoves.moves ?? []).map((move) => ({ ...move, source: "common" }));
const formalUniqueMoves = (generatedUniqueMoves.moves ?? []).map((move) => ({ ...move, source: "unique" }));
const formalMoves = [...formalCommonMoves, ...formalUniqueMoves];

const durationSecondsByTurns = new Map([
  [1, 3],
  [3, 10],
]);

const explicitCooldownSecondsByMoveId = new Map([
  ["move_common_noodle_21", 10],
]);

const priorityConversions = new Map([
  ["move_exclusive_food_conveyor_belt_sushi_01", { realtimeAfterMove: { moveGaugeGain: 0.5 } }],
  ["move_exclusive_food_human_02", {}],
]);

const errors = [];
const counters = {
  durationConversionCount: 0,
  targetConversionCount: 0,
  autoUseConditionCount: 0,
  individualCooldownCount: 0,
  priorityExplicitConversionCount: 0,
};

const convertDurationTurns = (turns, moveId) => {
  const seconds = durationSecondsByTurns.get(turns);
  if (seconds === undefined) {
    errors.push(`${moveId}: unsupported durationTurns ${turns}`);
    return undefined;
  }
  counters.durationConversionCount += 1;
  return seconds;
};

const convertTarget = (target) => {
  if (target === "selectedEnemy") {
    counters.targetConversionCount += 1;
    return "singleEnemy";
  }
  if (target === "selectedAlly") {
    counters.targetConversionCount += 1;
    return "singleAlly";
  }
  return target;
};

const targetToRealtimeRule = (target) => {
  if (target === "singleEnemy") return "randomEnemy";
  if (target === "singleAlly") return "randomAlly";
  if (target === "allEnemies") return "allEnemies";
  if (target === "allAllies") return "allAllies";
  if (target === "self") return "self";
  errors.push(`Unsupported realtime target after conversion: ${target}`);
  return "randomEnemy";
};

const collectAutoUseConditions = (effects, output = new Set()) => {
  for (const effect of effects ?? []) {
    if (effect.type === "healHp" || effect.type === "hpRecovery") output.add("hasDamagedHpTarget");
    if (effect.type === "healSp" || effect.type === "spRecovery") output.add("hasMissingSpTarget");
    if (effect.type === "revive") output.add("hasKnockedOutAlly");
    if (effect.type === "cleanse") output.add("hasDebuffTarget");
    if (effect.type === "removeBuff") output.add("hasEnemyBuffTarget");
    if (effect.type === "copyBuffs") output.add("hasCopyableEnemyBuff");
    if (effect.effects) collectAutoUseConditions(effect.effects, output);
    if (effect.whenTrue) collectAutoUseConditions(effect.whenTrue, output);
    if (effect.whenFalse) collectAutoUseConditions(effect.whenFalse, output);
    if (effect.choices) for (const choice of effect.choices) collectAutoUseConditions(choice, output);
    if (effect.pool) for (const choice of effect.pool) collectAutoUseConditions(choice, output);
  }
  return output;
};

const convertEffect = (effect, moveId) => {
  const converted = { ...effect };
  if (converted.target !== undefined) {
    converted.target = convertTarget(converted.target);
  }
  if (converted.durationTurns !== undefined) {
    converted.durationSeconds = convertDurationTurns(converted.durationTurns, moveId);
    delete converted.durationTurns;
  }
  if (converted.damage !== undefined) {
    converted.damage = convertEffect(converted.damage, moveId);
  }
  if (converted.effects !== undefined) {
    converted.effects = converted.effects.map((nested) => convertEffect(nested, moveId));
  }
  if (converted.whenTrue !== undefined) {
    converted.whenTrue = converted.whenTrue.map((nested) => convertEffect(nested, moveId));
  }
  if (converted.whenFalse !== undefined) {
    converted.whenFalse = converted.whenFalse.map((nested) => convertEffect(nested, moveId));
  }
  if (converted.choices !== undefined) {
    converted.choices = converted.choices.map((choice) => choice.map((nested) => convertEffect(nested, moveId)));
  }
  if (converted.pool !== undefined) {
    converted.pool = converted.pool.map((choice) => choice.map((nested) => convertEffect(nested, moveId)));
  }
  return converted;
};

const containsLegacyField = (value, fieldName) => {
  if (!value || typeof value !== "object") return false;
  if (Object.prototype.hasOwnProperty.call(value, fieldName)) return true;
  return Object.values(value).some((child) =>
    Array.isArray(child)
      ? child.some((entry) => containsLegacyField(entry, fieldName))
      : containsLegacyField(child, fieldName),
  );
};

const convertMove = (sourceMove) => {
  const { source, ...move } = sourceMove;
  const converted = {
    ...move,
    target: convertTarget(move.target),
    effects: (move.effects ?? []).map((effect) => convertEffect(effect, move.id)),
    sourceMaster: source,
  };
  converted.realtimeTargetRule = targetToRealtimeRule(converted.target);

  const autoUseConditions = [...collectAutoUseConditions(converted.effects)].sort();
  if (autoUseConditions.length > 0) {
    converted.realtimeAutoUseConditions = autoUseConditions;
    counters.autoUseConditionCount += 1;
  }

  const vfx = vfxAssignments[move.id];
  if (Array.isArray(vfx)) converted.visualEffects = vfx;

  if (converted.cooldownTurns !== undefined) {
    const cooldownSeconds = explicitCooldownSecondsByMoveId.get(move.id);
    if (cooldownSeconds === undefined) {
      errors.push(`${move.id}: cooldownTurns requires explicit realtime cooldownSeconds.`);
    } else {
      converted.cooldownSeconds = cooldownSeconds;
      counters.individualCooldownCount += 1;
    }
    delete converted.cooldownTurns;
  }

  if (converted.priority !== undefined && converted.priority !== 0) {
    const priorityConversion = priorityConversions.get(move.id);
    if (priorityConversion === undefined) {
      errors.push(`${move.id}: priority requires explicit realtime conversion.`);
    } else {
      Object.assign(converted, priorityConversion);
      counters.priorityExplicitConversionCount += 1;
    }
    delete converted.priority;
  } else {
    delete converted.priority;
  }

  if (containsLegacyField(converted, "durationTurns")) {
    errors.push(`${move.id}: durationTurns leaked into realtime output.`);
  }
  if (containsLegacyField(converted, "cooldownTurns")) {
    errors.push(`${move.id}: cooldownTurns leaked into realtime output.`);
  }
  if (containsLegacyField(converted, "priority")) {
    errors.push(`${move.id}: priority leaked into realtime output.`);
  }

  return converted;
};

if (formalCommonMoves.length !== 231) errors.push(`Expected 231 formal common moves, got ${formalCommonMoves.length}.`);
if (formalUniqueMoves.length !== 135) errors.push(`Expected 135 formal unique moves, got ${formalUniqueMoves.length}.`);
if (formalMoves.length !== 366) errors.push(`Expected 366 formal moves, got ${formalMoves.length}.`);

const convertedMoves = formalMoves.map(convertMove).sort((left, right) => left.id.localeCompare(right.id));
const duplicateIds = convertedMoves
  .map((move) => move.id)
  .filter((id, index, ids) => ids.indexOf(id) !== index);
if (duplicateIds.length > 0) errors.push(`Duplicate realtime MoveId: ${[...new Set(duplicateIds)].join(", ")}`);

if (errors.length > 0) {
  console.error("Realtime move generation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

const output = {
  notice: "AUTO-GENERATED - DO NOT EDIT. Run npm run generate:realtime-moves.",
  source: {
    commonMoves: commonMasterPath,
    uniqueMoves: uniqueMasterPath,
    moveVfxAssignments: vfxAssignmentPath,
  },
  conversionRules: {
    durationTurnsToSeconds: { 1: 3, 3: 10 },
    explicitCooldownSeconds: Object.fromEntries(explicitCooldownSecondsByMoveId),
    priorityConversions: {
      move_exclusive_food_conveyor_belt_sushi_01: "afterMove self moveGauge +0.5",
      move_exclusive_food_human_02: "priority removed",
    },
  },
  summary: {
    formalTotal: formalMoves.length,
    common: formalCommonMoves.length,
    unique: formalUniqueMoves.length,
    ...counters,
    unsupportedCount: 0,
  },
  moves: convertedMoves,
};

mkdirSync(dirname(resolve(root, outputPath)), { recursive: true });
writeFileSync(resolve(root, outputPath), `${JSON.stringify(output, null, 2)}\n`);
console.log(JSON.stringify(output.summary, null, 2));
