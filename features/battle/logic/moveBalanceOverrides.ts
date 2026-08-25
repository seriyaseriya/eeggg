import type { MoveAttribute, MoveDefinition, MoveTarget, MoveVisualEffectTrigger } from "@/features/battle/types";
import type { BattleVfxAnchor } from "@/features/battle-vfx/types";
import { battleVfxDefinitionIds } from "@/features/battle-vfx/data/battleVfxDefinitions";
import type { FoodSystem } from "@/features/food/types";
import type { MoveId } from "@/features/game/types/ids";

export type MoveBalanceOverride = Partial<
  Pick<
    MoveDefinition,
    | "rank"
    | "attribute"
    | "target"
    | "spCost"
    | "accuracy"
    | "priority"
    | "guaranteedHit"
    | "oncePerBattle"
    | "cooldownTurns"
    | "usageScaling"
    | "visualEffectId"
    | "visualEffects"
    | "effects"
  >
>;

export type MoveBalanceOverrideMap = Record<MoveId, MoveBalanceOverride>;

const moveTargets = new Set<MoveTarget>([
  "selectedEnemy",
  "singleEnemy",
  "allEnemies",
  "selectedAlly",
  "singleAlly",
  "allAllies",
  "self",
]);
const moveAttributes = new Set<MoveAttribute>(["heat", "cold", "grass", "none"]);
const foodSystems = new Set<FoodSystem>(["bread", "rice", "noodle", "meat", "seafood", "vegetable", "dairy", "egg", "sweet", "none"]);
const ranks = new Set(["D", "C", "B", "A", "S"]);
const battleVfxIds = new Set(battleVfxDefinitionIds);
const visualEffectTriggers = new Set<MoveVisualEffectTrigger>([
  "moveUsed",
  "hit",
  "heal",
  "buff",
  "debuff",
  "barrier",
  "revive",
]);
const visualEffectAnchors = new Set<BattleVfxAnchor>(["target", "user", "screen"]);
const triggers = new Set(["onMove", "beforeMove", "beforeDamage", "afterDamage", "afterMove"]);
const reactiveTriggers = new Set(["afterEvade"]);
const stats = new Set(["attack", "defense"]);
const conditionTypes = new Set(["selfHpAtMost", "targetHpAtMost", "actedBeforeTarget", "targetAttribute", "selfRankLowerThanTarget", "notHitThisTurn"]);
const effectTypes = new Set([
  "damage",
  "healHp",
  "healSp",
  "statStage",
  "evasionModifier",
  "barrier",
  "damageReduction",
  "drain",
  "recoil",
  "cleanse",
  "removeBuff",
  "regeneration",
  "nextAttackBoost",
  "nextAccuracyBoost",
  "accuracyModifier",
  "revive",
  "copyBuffs",
  "changeAttribute",
  "reactive",
  "repeatMove",
  "multiHit",
  "conditional",
  "randomChoice",
  "randomPick",
  "normalAttackEvasion",
  "hpRecovery",
  "spRecovery",
]);

const overrideKeys = new Set([
  "rank",
  "attribute",
  "target",
  "spCost",
  "accuracy",
  "priority",
  "guaranteedHit",
  "oncePerBattle",
  "cooldownTurns",
  "usageScaling",
  "visualEffectId",
  "visualEffects",
  "effects",
]);

const commonEffectKeys = ["type", "target", "chance", "trigger"] as const;
const allowedEffectKeysByType: Record<string, Set<string>> = Object.fromEntries(
  [
    ["damage", ["multiplier", "defenseIgnoreRatio", "ignorePositiveDefenseStages", "ignoreAllPositiveDefenseStages"]],
    ["healHp", ["heal"]],
    ["healSp", ["valueType", "amount"]],
    ["statStage", ["stat", "mode", "stages", "durationTurns"]],
    ["evasionModifier", ["evasionChance", "durationTurns"]],
    ["barrier", ["hpRatio"]],
    ["damageReduction", ["ratio", "durationTurns", "hitCount"]],
    ["drain", ["ratio"]],
    ["recoil", ["valueType", "ratio"]],
    ["cleanse", ["mode"]],
    ["removeBuff", ["mode"]],
    ["regeneration", ["hpRatio", "durationTurns"]],
    ["nextAttackBoost", ["multiplier", "durationTurns", "untilUsed"]],
    ["nextAccuracyBoost", ["accuracy", "durationTurns", "untilUsed"]],
    ["accuracyModifier", ["accuracyDelta", "durationTurns"]],
    ["revive", ["hpRatio"]],
    ["copyBuffs", ["stats"]],
    ["changeAttribute", ["attribute", "selection", "durationTurns"]],
    ["reactive", ["reactiveTrigger", "effects", "durationTurns"]],
    ["repeatMove", ["repeatCount", "consumeSp"]],
    ["multiHit", ["minHits", "maxHits", "damage"]],
    ["conditional", ["condition", "effects", "whenTrue", "whenFalse"]],
    ["randomChoice", ["choices"]],
    ["randomPick", ["pool", "count", "replacement"]],
    ["normalAttackEvasion", ["evasionChance", "durationTurns"]],
    ["hpRecovery", ["heal"]],
    ["spRecovery", ["valueType", "amount"]],
  ].map(([type, keys]) => [type, new Set([...commonEffectKeys, ...(keys as string[])])]),
);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const assertRecord = (value: unknown, path: string): Record<string, unknown> => {
  if (!isRecord(value)) throw new RangeError(`${path} must be an object.`);
  return value;
};

const assertFiniteNumber = (value: unknown, path: string): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new RangeError(`${path} must be a finite number.`);
  return value;
};

const assertRatio = (value: unknown, path: string) => {
  const numberValue = assertFiniteNumber(value, path);
  if (numberValue < 0 || numberValue > 1) throw new RangeError(`${path} must be between 0 and 1.`);
};

const assertPositive = (value: unknown, path: string) => {
  const numberValue = assertFiniteNumber(value, path);
  if (numberValue <= 0) throw new RangeError(`${path} must be greater than 0.`);
};

const assertNonNegative = (value: unknown, path: string) => {
  const numberValue = assertFiniteNumber(value, path);
  if (numberValue < 0) throw new RangeError(`${path} must be 0 or greater.`);
};

const assertIntegerPositive = (value: unknown, path: string) => {
  const numberValue = assertFiniteNumber(value, path);
  if (!Number.isInteger(numberValue) || numberValue <= 0) throw new RangeError(`${path} must be a positive integer.`);
};

const assertEnum = (value: unknown, values: Set<string>, path: string) => {
  if (typeof value !== "string" || !values.has(value)) throw new RangeError(`${path} is invalid.`);
};

const assertOptionalBoolean = (value: unknown, path: string) => {
  if (value !== undefined && typeof value !== "boolean") throw new RangeError(`${path} must be a boolean.`);
};

const assertOnlyKnownKeys = (record: Record<string, unknown>, allowedKeys: Set<string>, path: string) => {
  for (const key of Object.keys(record)) {
    if (!allowedKeys.has(key)) throw new RangeError(`${path}.${key} is not supported.`);
  }
};

const validateVisualEffectId = (value: unknown, path: string) => {
  if (typeof value !== "string" || value.length < 1) throw new RangeError(`${path} must be a non-empty string.`);
  if (!battleVfxIds.has(value)) throw new RangeError(`${path} does not exist in Battle VFX registry: ${value}.`);
};

const validateVisualEffectBindings = (value: unknown, path: string) => {
  if (!Array.isArray(value)) throw new RangeError(`${path} must be an array.`);
  value.forEach((bindingValue, index) => {
    const bindingPath = `${path}[${index}]`;
    const binding = assertRecord(bindingValue, bindingPath);
    assertOnlyKnownKeys(binding, new Set(["visualEffectId", "trigger", "anchor"]), bindingPath);
    validateVisualEffectId(binding.visualEffectId, `${bindingPath}.visualEffectId`);
    assertEnum(binding.trigger, visualEffectTriggers, `${bindingPath}.trigger`);
    if (binding.anchor !== undefined) assertEnum(binding.anchor, visualEffectAnchors, `${bindingPath}.anchor`);
  });
};

const validateHeal = (value: unknown, path: string) => {
  const heal = assertRecord(value, path);
  assertOnlyKnownKeys(heal, new Set(["valueType", "amount"]), path);
  assertEnum(heal.valueType, new Set(["flat", "maxHpRatio", "attackRatio"]), `${path}.valueType`);
  if (heal.valueType === "flat") assertNonNegative(heal.amount, `${path}.amount`);
  else assertRatio(heal.amount, `${path}.amount`);
};

const validateEffectArray = (value: unknown, path: string) => {
  if (!Array.isArray(value)) throw new RangeError(`${path} must be an array.`);
  if (value.length === 0) throw new RangeError(`${path} must not be empty.`);
  value.forEach((effect, index) => validateMoveEffect(effect, `${path}[${index}]`));
};

const validateCondition = (value: unknown, path: string) => {
  const condition = assertRecord(value, path);
  assertEnum(condition.type, conditionTypes, `${path}.type`);
  if (condition.type === "selfHpAtMost" || condition.type === "targetHpAtMost") assertRatio(condition.ratio, `${path}.ratio`);
  if (condition.type === "targetAttribute") assertEnum(condition.attribute, moveAttributes, `${path}.attribute`);
  if (condition.type === "selfRankLowerThanTarget") assertEnum(condition.stat, stats, `${path}.stat`);
};

export const validateMoveEffect = (value: unknown, path = "effect") => {
  const effect = assertRecord(value, path);
  assertEnum(effect.type, effectTypes, `${path}.type`);
  const type = String(effect.type);
  const allowedKeys = allowedEffectKeysByType[type];
  assertOnlyKnownKeys(effect, allowedKeys, path);
  if (effect.target !== undefined) assertEnum(effect.target, moveTargets, `${path}.target`);
  if (effect.chance !== undefined) assertRatio(effect.chance, `${path}.chance`);
  if (effect.trigger !== undefined) assertEnum(effect.trigger, triggers, `${path}.trigger`);

  switch (type) {
    case "damage":
      assertPositive(effect.multiplier, `${path}.multiplier`);
      if (effect.defenseIgnoreRatio !== undefined) assertRatio(effect.defenseIgnoreRatio, `${path}.defenseIgnoreRatio`);
      if (effect.ignorePositiveDefenseStages !== undefined) assertIntegerPositive(effect.ignorePositiveDefenseStages, `${path}.ignorePositiveDefenseStages`);
      assertOptionalBoolean(effect.ignoreAllPositiveDefenseStages, `${path}.ignoreAllPositiveDefenseStages`);
      break;
    case "healHp":
    case "hpRecovery":
      validateHeal(effect.heal, `${path}.heal`);
      break;
    case "healSp":
    case "spRecovery":
      assertEnum(effect.valueType, new Set(["flat", "maxSpRatio"]), `${path}.valueType`);
      if (effect.valueType === "flat") assertNonNegative(effect.amount, `${path}.amount`);
      else assertRatio(effect.amount, `${path}.amount`);
      break;
    case "statStage":
      assertEnum(effect.stat, stats, `${path}.stat`);
      if (effect.mode !== undefined) assertEnum(effect.mode, new Set(["add", "setToMax"]), `${path}.mode`);
      assertEnum(String(effect.stages), new Set(["-2", "-1", "1", "2"]), `${path}.stages`);
      assertIntegerPositive(effect.durationTurns, `${path}.durationTurns`);
      break;
    case "evasionModifier":
    case "normalAttackEvasion":
      assertRatio(effect.evasionChance, `${path}.evasionChance`);
      assertIntegerPositive(effect.durationTurns, `${path}.durationTurns`);
      break;
    case "accuracyModifier":
      assertFiniteNumber(effect.accuracyDelta, `${path}.accuracyDelta`);
      assertIntegerPositive(effect.durationTurns, `${path}.durationTurns`);
      break;
    case "barrier":
      assertRatio(effect.hpRatio, `${path}.hpRatio`);
      break;
    case "damageReduction":
      assertRatio(effect.ratio, `${path}.ratio`);
      if (effect.durationTurns !== undefined) assertIntegerPositive(effect.durationTurns, `${path}.durationTurns`);
      if (effect.hitCount !== undefined) assertIntegerPositive(effect.hitCount, `${path}.hitCount`);
      if (effect.durationTurns === undefined && effect.hitCount === undefined) throw new RangeError(`${path} must define durationTurns or hitCount.`);
      break;
    case "drain":
      assertRatio(effect.ratio, `${path}.ratio`);
      break;
    case "recoil":
      assertEnum(effect.valueType, new Set(["maxHpRatio", "damageRatio"]), `${path}.valueType`);
      assertRatio(effect.ratio, `${path}.ratio`);
      break;
    case "cleanse":
    case "removeBuff":
      assertEnum(effect.mode, new Set(["one", "all"]), `${path}.mode`);
      break;
    case "regeneration":
      assertRatio(effect.hpRatio, `${path}.hpRatio`);
      assertIntegerPositive(effect.durationTurns, `${path}.durationTurns`);
      break;
    case "nextAttackBoost":
      assertPositive(effect.multiplier, `${path}.multiplier`);
      if (effect.durationTurns !== undefined) assertIntegerPositive(effect.durationTurns, `${path}.durationTurns`);
      assertOptionalBoolean(effect.untilUsed, `${path}.untilUsed`);
      break;
    case "nextAccuracyBoost":
      assertFiniteNumber(effect.accuracy, `${path}.accuracy`);
      if (effect.durationTurns !== undefined) assertIntegerPositive(effect.durationTurns, `${path}.durationTurns`);
      assertOptionalBoolean(effect.untilUsed, `${path}.untilUsed`);
      break;
    case "revive":
      assertRatio(effect.hpRatio, `${path}.hpRatio`);
      break;
    case "copyBuffs":
      if (!Array.isArray(effect.stats) || effect.stats.length === 0) throw new RangeError(`${path}.stats must not be empty.`);
      effect.stats.forEach((stat, index) => assertEnum(stat, stats, `${path}.stats[${index}]`));
      break;
    case "changeAttribute":
      if (effect.attribute !== undefined) assertEnum(effect.attribute, moveAttributes, `${path}.attribute`);
      if (effect.selection !== undefined) assertEnum(effect.selection, new Set(["runtimeChoice"]), `${path}.selection`);
      if (effect.attribute === undefined && effect.selection === undefined) throw new RangeError(`${path} must define attribute or selection.`);
      assertIntegerPositive(effect.durationTurns, `${path}.durationTurns`);
      break;
    case "reactive":
      assertEnum(effect.reactiveTrigger, reactiveTriggers, `${path}.reactiveTrigger`);
      validateEffectArray(effect.effects, `${path}.effects`);
      assertIntegerPositive(effect.durationTurns, `${path}.durationTurns`);
      break;
    case "repeatMove":
      assertIntegerPositive(effect.repeatCount, `${path}.repeatCount`);
      assertOptionalBoolean(effect.consumeSp, `${path}.consumeSp`);
      break;
    case "multiHit":
      assertIntegerPositive(effect.minHits, `${path}.minHits`);
      if (effect.maxHits !== undefined) {
        assertIntegerPositive(effect.maxHits, `${path}.maxHits`);
        if (Number(effect.maxHits) < Number(effect.minHits)) throw new RangeError(`${path}.maxHits must be greater than or equal to minHits.`);
      }
      validateMoveEffect(effect.damage, `${path}.damage`);
      if (assertRecord(effect.damage, `${path}.damage`).type !== "damage") throw new RangeError(`${path}.damage must be a damage effect.`);
      break;
    case "conditional":
      validateCondition(effect.condition, `${path}.condition`);
      if (effect.effects !== undefined) validateEffectArray(effect.effects, `${path}.effects`);
      if (effect.whenTrue !== undefined) validateEffectArray(effect.whenTrue, `${path}.whenTrue`);
      if (effect.whenFalse !== undefined) validateEffectArray(effect.whenFalse, `${path}.whenFalse`);
      if (effect.effects === undefined && effect.whenTrue === undefined && effect.whenFalse === undefined) {
        throw new RangeError(`${path} must define effects, whenTrue, or whenFalse.`);
      }
      break;
    case "randomChoice":
      if (!Array.isArray(effect.choices) || effect.choices.length === 0) throw new RangeError(`${path}.choices must not be empty.`);
      effect.choices.forEach((choice, index) => validateEffectArray(choice, `${path}.choices[${index}]`));
      break;
    case "randomPick":
      if (!Array.isArray(effect.pool) || effect.pool.length === 0) throw new RangeError(`${path}.pool must not be empty.`);
      effect.pool.forEach((choice, index) => validateEffectArray(choice, `${path}.pool[${index}]`));
      assertIntegerPositive(effect.count, `${path}.count`);
      assertOptionalBoolean(effect.replacement, `${path}.replacement`);
      break;
  }
};

export const parseMoveBalanceOverride = (value: unknown, baseMove?: MoveDefinition): MoveBalanceOverride => {
  const override = assertRecord(value, "override");
  assertOnlyKnownKeys(override, overrideKeys, "override");
  if (override.rank !== undefined) assertEnum(override.rank, ranks, "override.rank");
  if (override.attribute !== undefined) assertEnum(override.attribute, moveAttributes, "override.attribute");
  if (override.target !== undefined) assertEnum(override.target, moveTargets, "override.target");
  if (override.spCost !== undefined) assertNonNegative(override.spCost, "override.spCost");
  if (override.accuracy !== undefined) {
    const accuracy = assertFiniteNumber(override.accuracy, "override.accuracy");
    if (accuracy < 0 || accuracy > 100) throw new RangeError("override.accuracy must be between 0 and 100.");
  }
  if (override.priority !== undefined) assertFiniteNumber(override.priority, "override.priority");
  assertOptionalBoolean(override.guaranteedHit, "override.guaranteedHit");
  assertOptionalBoolean(override.oncePerBattle, "override.oncePerBattle");
  if (override.cooldownTurns !== undefined) assertIntegerPositive(override.cooldownTurns, "override.cooldownTurns");
  if (override.visualEffectId !== undefined && typeof override.visualEffectId !== "string") {
    throw new RangeError("override.visualEffectId must be a string.");
  }
  if (typeof override.visualEffectId === "string") validateVisualEffectId(override.visualEffectId, "override.visualEffectId");
  if (override.visualEffects !== undefined) validateVisualEffectBindings(override.visualEffects, "override.visualEffects");
  if (override.usageScaling !== undefined) {
    const scaling = assertRecord(override.usageScaling, "override.usageScaling");
    assertOnlyKnownKeys(scaling, new Set(["property", "perUse", "max"]), "override.usageScaling");
    assertEnum(scaling.property, new Set(["damageMultiplier"]), "override.usageScaling.property");
    assertPositive(scaling.perUse, "override.usageScaling.perUse");
    assertPositive(scaling.max, "override.usageScaling.max");
  }
  if (override.effects !== undefined) validateEffectArray(override.effects, "override.effects");
  if (baseMove) validateEffectiveMove(resolveEffectiveMoveDefinition(baseMove, override));
  return override as MoveBalanceOverride;
};

export const parseMoveBalanceOverrides = (
  value: unknown,
  baseMoves: readonly MoveDefinition[],
): MoveBalanceOverrideMap => {
  const overrides = assertRecord(value, "moveBalanceOverrides");
  const baseMovesById = new Map(baseMoves.map((move) => [move.id, move]));
  const parsed: MoveBalanceOverrideMap = {};
  for (const [moveId, override] of Object.entries(overrides)) {
    const baseMove = baseMovesById.get(moveId as MoveId);
    if (!baseMove) throw new RangeError(`Unknown override MoveId: ${moveId}.`);
    parsed[moveId as MoveId] = parseMoveBalanceOverride(override, baseMove);
  }
  return parsed;
};

export const validateEffectiveMove = (move: MoveDefinition) => {
  if (!foodSystems.has(move.system)) throw new RangeError(`${move.id}.system is invalid.`);
  if (move.rank !== undefined && !ranks.has(move.rank)) throw new RangeError(`${move.id}.rank is invalid.`);
  if (!moveTargets.has(move.target)) throw new RangeError(`${move.id}.target is invalid.`);
  if (!moveAttributes.has(move.attribute)) throw new RangeError(`${move.id}.attribute is invalid.`);
  assertNonNegative(move.spCost, `${move.id}.spCost`);
  if (move.accuracy < 0 || move.accuracy > 100) throw new RangeError(`${move.id}.accuracy must be between 0 and 100.`);
  if (move.visualEffectId !== undefined && !battleVfxIds.has(move.visualEffectId)) {
    throw new RangeError(`${move.id}.visualEffectId does not exist in Battle VFX registry: ${move.visualEffectId}.`);
  }
  if (move.visualEffects !== undefined) validateVisualEffectBindings(move.visualEffects, `${move.id}.visualEffects`);
  if (!Array.isArray(move.effects) || move.effects.length === 0) throw new RangeError(`${move.id}.effects must not be empty.`);
  move.effects.forEach((effect, index) => validateMoveEffect(effect, `${move.id}.effects[${index}]`));
};

export const resolveEffectiveMoveDefinition = (
  baseMove: MoveDefinition,
  override?: MoveBalanceOverride,
): MoveDefinition => {
  if (!override) return baseMove;
  const effective = {
    ...baseMove,
    ...override,
    id: baseMove.id,
    name: baseMove.name,
    system: baseMove.system,
    isExclusive: baseMove.isExclusive,
    description: baseMove.description,
    role: baseMove.role,
  } as MoveDefinition;
  validateEffectiveMove(effective);
  return effective;
};

const overrideDiffKeys: (keyof MoveBalanceOverride)[] = [
  "rank",
  "attribute",
  "target",
  "spCost",
  "accuracy",
  "priority",
  "guaranteedHit",
  "oncePerBattle",
  "cooldownTurns",
  "usageScaling",
  "visualEffectId",
  "visualEffects",
  "effects",
];

const jsonEqual = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

export const createMoveBalanceOverrideDiff = (
  baseMove: MoveDefinition,
  override: MoveBalanceOverride,
): MoveBalanceOverride => {
  const effectiveMove = resolveEffectiveMoveDefinition(baseMove, override);
  const diff: MoveBalanceOverride = {};
  for (const key of overrideDiffKeys) {
    if (key in override && !jsonEqual(effectiveMove[key], baseMove[key])) {
      diff[key] = effectiveMove[key] as never;
    }
  }
  return diff;
};

export const applyMoveBalanceOverrides = (
  baseMoves: readonly MoveDefinition[],
  overrides: MoveBalanceOverrideMap,
): MoveDefinition[] => baseMoves.map((move) => resolveEffectiveMoveDefinition(move, overrides[move.id]));
