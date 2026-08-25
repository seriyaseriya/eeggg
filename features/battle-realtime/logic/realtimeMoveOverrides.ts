import type { MoveDefinition, MoveTarget } from "@/features/battle/types";
import type {
  RealtimeTargetFilter,
  RealtimeTargetRule,
} from "@/features/battle-realtime/types";
import type { FoodAttribute } from "@/features/food/types";
import type { MoveId } from "@/features/game/types/ids";

export type RealtimeAutoUseCondition =
  | "hasDamagedHpTarget"
  | "hasMissingSpTarget"
  | "hasKnockedOutAlly"
  | "hasDebuffTarget"
  | "hasEnemyBuffTarget"
  | "hasCopyableEnemyBuff";

export type RealtimeAfterMoveEffect = {
  moveGaugeGain?: number;
};

export type RealtimeMoveDefinition = MoveDefinition & {
  sourceMaster?: "common" | "unique";
  cooldownSeconds?: number;
  realtimeTargetRule?: RealtimeTargetRule;
  targetFilter?: RealtimeTargetFilter;
  realtimeAutoUseConditions?: RealtimeAutoUseCondition[];
  realtimeAfterMove?: RealtimeAfterMoveEffect;
};

export type RealtimeMoveOverride = Partial<Pick<
  RealtimeMoveDefinition,
  | "spCost"
  | "accuracy"
  | "rank"
  | "guaranteedHit"
  | "oncePerBattle"
  | "cooldownSeconds"
  | "realtimeTargetRule"
  | "targetFilter"
  | "realtimeAutoUseConditions"
  | "realtimeAfterMove"
  | "effects"
>>;

export type RealtimeMoveOverrideMap = Partial<Record<MoveId, RealtimeMoveOverride>>;

const allowedOverrideFields = new Set([
  "spCost",
  "accuracy",
  "rank",
  "guaranteedHit",
  "oncePerBattle",
  "cooldownSeconds",
  "realtimeTargetRule",
  "targetFilter",
  "realtimeAutoUseConditions",
  "realtimeAfterMove",
  "effects",
]);

const validRanks = new Set(["D", "C", "B", "A", "S"]);
const validTargets = new Set<MoveTarget>(["singleEnemy", "allEnemies", "singleAlly", "allAllies", "self"]);
const validTargetRules = new Set<RealtimeTargetRule>([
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
const validAutoUseConditions = new Set<RealtimeAutoUseCondition>([
  "hasDamagedHpTarget",
  "hasMissingSpTarget",
  "hasKnockedOutAlly",
  "hasDebuffTarget",
  "hasEnemyBuffTarget",
  "hasCopyableEnemyBuff",
]);
const validFoodAttributes = new Set<FoodAttribute>(["heat", "cold", "grass"]);
const validEffectTypes = new Set([
  "damage",
  "healHp",
  "healSp",
  "statStage",
  "evasionModifier",
  "accuracyModifier",
  "barrier",
  "damageReduction",
  "drain",
  "recoil",
  "cleanse",
  "removeBuff",
  "regeneration",
  "nextAttackBoost",
  "nextAccuracyBoost",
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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const stableJson = (value: unknown) => JSON.stringify(value);

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const assertFiniteNumber = (value: unknown, label: string, options: { min?: number; max?: number } = {}) => {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new RangeError(`${label} must be a finite number.`);
  if (options.min !== undefined && value < options.min) throw new RangeError(`${label} must be >= ${options.min}.`);
  if (options.max !== undefined && value > options.max) throw new RangeError(`${label} must be <= ${options.max}.`);
};

const validateTargetFilter = (value: unknown) => {
  if (value === undefined) return;
  if (!isRecord(value)) throw new RangeError("targetFilter must be an object.");
  const allowed = new Set(["foodSystems", "attributes", "living", "knockedOut", "excludeSelf", "hasBuff", "hasDebuff"]);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw new RangeError(`Unknown targetFilter field: ${key}.`);
  }
  if (value.attributes !== undefined) {
    if (!Array.isArray(value.attributes) || value.attributes.some((entry) => !validFoodAttributes.has(entry as FoodAttribute))) {
      throw new RangeError("targetFilter.attributes contains invalid attribute.");
    }
  }
};

const validateEffect = (effect: unknown, path: string): void => {
  if (!isRecord(effect)) throw new RangeError(`${path} must be an effect object.`);
  if (typeof effect.type !== "string" || !validEffectTypes.has(effect.type)) {
    throw new RangeError(`${path}.type is invalid.`);
  }
  if (effect.target !== undefined && !validTargets.has(effect.target as MoveTarget)) {
    throw new RangeError(`${path}.target is invalid for realtime.`);
  }
  if (effect.chance !== undefined) assertFiniteNumber(effect.chance, `${path}.chance`, { min: 0, max: 1 });
  if (effect.durationTurns !== undefined) throw new RangeError(`${path}.durationTurns is not allowed in realtime overrides.`);
  if (effect.durationSeconds !== undefined) assertFiniteNumber(effect.durationSeconds, `${path}.durationSeconds`, { min: 0 });
  if (effect.type === "damage") assertFiniteNumber(effect.multiplier, `${path}.multiplier`, { min: 0 });
  if (effect.type === "damageReduction") assertFiniteNumber(effect.ratio, `${path}.ratio`, { min: 0, max: 1 });
  if (effect.type === "barrier") assertFiniteNumber(effect.hpRatio, `${path}.hpRatio`, { min: 0 });
  if (effect.type === "drain" || effect.type === "recoil") assertFiniteNumber(effect.ratio, `${path}.ratio`, { min: 0 });
  if (effect.type === "regeneration") assertFiniteNumber(effect.hpRatio, `${path}.hpRatio`, { min: 0 });
  if (effect.type === "multiHit") {
    assertFiniteNumber(effect.minHits, `${path}.minHits`, { min: 1 });
    if (effect.maxHits !== undefined) assertFiniteNumber(effect.maxHits, `${path}.maxHits`, { min: 1 });
    validateEffect(effect.damage, `${path}.damage`);
  }
  if (effect.type === "conditional") {
    if (effect.effects !== undefined) validateEffects(effect.effects, `${path}.effects`);
    if (effect.whenTrue !== undefined) validateEffects(effect.whenTrue, `${path}.whenTrue`);
    if (effect.whenFalse !== undefined) validateEffects(effect.whenFalse, `${path}.whenFalse`);
  }
  if (effect.type === "randomChoice") {
    if (!Array.isArray(effect.choices)) throw new RangeError(`${path}.choices must be an array.`);
    effect.choices.forEach((choice, index) => validateEffects(choice, `${path}.choices.${index}`));
  }
  if (effect.type === "randomPick") {
    if (!Array.isArray(effect.pool)) throw new RangeError(`${path}.pool must be an array.`);
    effect.pool.forEach((choice, index) => validateEffects(choice, `${path}.pool.${index}`));
  }
  if (effect.type === "reactive") validateEffects(effect.effects, `${path}.effects`);
};

const validateEffects = (effects: unknown, path: string) => {
  if (!Array.isArray(effects) || effects.length < 1) throw new RangeError(`${path} must be a non-empty effect array.`);
  effects.forEach((effect, index) => validateEffect(effect, `${path}.${index}`));
};

export const parseRealtimeMoveOverride = (
  value: unknown,
  baseMove: RealtimeMoveDefinition,
): RealtimeMoveOverride => {
  if (!isRecord(value)) throw new RangeError("Realtime move override must be an object.");
  for (const key of Object.keys(value)) {
    if (!allowedOverrideFields.has(key)) throw new RangeError(`Unknown realtime move override field: ${key}.`);
  }
  const override = value as RealtimeMoveOverride;
  if (override.spCost !== undefined) assertFiniteNumber(override.spCost, "spCost", { min: 0 });
  if (override.accuracy !== undefined) assertFiniteNumber(override.accuracy, "accuracy", { min: 0, max: 100 });
  if (override.rank !== undefined && !validRanks.has(override.rank)) throw new RangeError("rank is invalid.");
  if (override.guaranteedHit !== undefined && typeof override.guaranteedHit !== "boolean") throw new RangeError("guaranteedHit must be boolean.");
  if (override.oncePerBattle !== undefined && typeof override.oncePerBattle !== "boolean") throw new RangeError("oncePerBattle must be boolean.");
  if (override.cooldownSeconds !== undefined) assertFiniteNumber(override.cooldownSeconds, "cooldownSeconds", { min: 0 });
  if (override.realtimeTargetRule !== undefined && !validTargetRules.has(override.realtimeTargetRule)) {
    throw new RangeError("realtimeTargetRule is invalid.");
  }
  validateTargetFilter(override.targetFilter);
  if (override.realtimeAutoUseConditions !== undefined) {
    if (
      !Array.isArray(override.realtimeAutoUseConditions) ||
      override.realtimeAutoUseConditions.some((condition) => !validAutoUseConditions.has(condition))
    ) {
      throw new RangeError("realtimeAutoUseConditions contains invalid condition.");
    }
  }
  if (override.realtimeAfterMove !== undefined) {
    if (!isRecord(override.realtimeAfterMove)) throw new RangeError("realtimeAfterMove must be an object.");
    if (override.realtimeAfterMove.moveGaugeGain !== undefined) {
      assertFiniteNumber(override.realtimeAfterMove.moveGaugeGain, "realtimeAfterMove.moveGaugeGain");
    }
  }
  if (override.effects !== undefined) validateEffects(override.effects, "effects");
  const effective = resolveEffectiveRealtimeMoveDefinition(baseMove, override);
  if (effective.id !== baseMove.id) throw new RangeError("Realtime override cannot change MoveId.");
  return clone(override);
};

export const parseRealtimeMoveOverrides = (
  value: unknown,
  baseMoves: readonly RealtimeMoveDefinition[],
): RealtimeMoveOverrideMap => {
  if (!isRecord(value)) throw new RangeError("Realtime move override map must be an object.");
  const baseById = new Map(baseMoves.map((move) => [move.id, move]));
  const parsed: RealtimeMoveOverrideMap = {};
  for (const [id, override] of Object.entries(value)) {
    const baseMove = baseById.get(id as MoveId);
    if (!baseMove) throw new RangeError(`Unknown Realtime MoveId in override: ${id}.`);
    parsed[id as MoveId] = parseRealtimeMoveOverride(override, baseMove);
  }
  return parsed;
};

export const resolveEffectiveRealtimeMoveDefinition = (
  baseMove: RealtimeMoveDefinition,
  override?: RealtimeMoveOverride,
): RealtimeMoveDefinition => ({
  ...clone(baseMove),
  ...(override ? clone(override) : {}),
  id: baseMove.id,
});

export const applyRealtimeMoveOverrides = (
  baseMoves: readonly RealtimeMoveDefinition[],
  overrides: RealtimeMoveOverrideMap,
): RealtimeMoveDefinition[] =>
  baseMoves.map((move) => resolveEffectiveRealtimeMoveDefinition(move, overrides[move.id]));

export const createRealtimeMoveOverrideDiff = (
  baseMove: RealtimeMoveDefinition,
  value: RealtimeMoveOverride,
): RealtimeMoveOverride => {
  const diff: RealtimeMoveOverride = {};
  for (const key of allowedOverrideFields) {
    const typedKey = key as keyof RealtimeMoveOverride;
    if (typedKey in value && stableJson(value[typedKey]) !== stableJson(baseMove[typedKey])) {
      (diff as Record<string, unknown>)[key] = clone(value[typedKey]);
    }
  }
  return diff;
};

export const realtimeAutoUseConditionOptions = [...validAutoUseConditions];
export const realtimeTargetRuleOptions = [...validTargetRules];
