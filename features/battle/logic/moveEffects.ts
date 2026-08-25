import type { MoveDefinition, MoveEffect } from "@/features/battle/types";

export type NormalizedMoveEffect =
  | Extract<MoveEffect, { type: "damage" }>
  | Extract<MoveEffect, { type: "healHp" }>
  | Extract<MoveEffect, { type: "healSp" }>
  | Extract<MoveEffect, { type: "statStage" }>
  | Extract<MoveEffect, { type: "evasionModifier" }>
  | Extract<MoveEffect, { type: "barrier" }>
  | Extract<MoveEffect, { type: "damageReduction" }>
  | Extract<MoveEffect, { type: "drain" }>
  | Extract<MoveEffect, { type: "recoil" }>
  | Extract<MoveEffect, { type: "cleanse" }>
  | Extract<MoveEffect, { type: "removeBuff" }>
  | Extract<MoveEffect, { type: "regeneration" }>
  | Extract<MoveEffect, { type: "nextAttackBoost" }>
  | Extract<MoveEffect, { type: "nextAccuracyBoost" }>
  | Extract<MoveEffect, { type: "accuracyModifier" }>
  | Extract<MoveEffect, { type: "revive" }>
  | Extract<MoveEffect, { type: "multiHit" }>
  | Extract<MoveEffect, { type: "conditional" }>
  | Extract<MoveEffect, { type: "randomChoice" }>
  | Extract<MoveEffect, { type: "randomPick" }>
  | Extract<MoveEffect, { type: "copyBuffs" }>
  | Extract<MoveEffect, { type: "changeAttribute" }>
  | Extract<MoveEffect, { type: "reactive" }>
  | Extract<MoveEffect, { type: "repeatMove" }>;

export type NormalizedDamageEffect = Extract<NormalizedMoveEffect, { type: "damage" }>;
export type NormalizedHealHpEffect = Extract<NormalizedMoveEffect, { type: "healHp" }>;
export type NormalizedHealSpEffect = Extract<NormalizedMoveEffect, { type: "healSp" }>;
export type NormalizedEvasionModifierEffect = Extract<
  NormalizedMoveEffect,
  { type: "evasionModifier" }
>;

const normalizeLegacyEffect = (effect: MoveEffect): NormalizedMoveEffect => {
  if (effect.type === "hpRecovery") {
    return {
      type: "healHp",
      heal: effect.heal,
      target: effect.target,
      chance: effect.chance,
      trigger: effect.trigger,
    };
  }

  if (effect.type === "spRecovery") {
    return {
      type: "healSp",
      valueType: effect.valueType,
      amount: effect.amount,
      target: effect.target,
      chance: effect.chance,
      trigger: effect.trigger,
    };
  }

  if (effect.type === "normalAttackEvasion") {
    return {
      type: "evasionModifier",
      evasionChance: effect.evasionChance,
      durationTurns: effect.durationTurns,
      target: effect.target,
      chance: effect.chance,
      trigger: effect.trigger,
    };
  }

  if (
    effect.type === "damage" ||
    effect.type === "healHp" ||
    effect.type === "healSp" ||
    effect.type === "statStage" ||
    effect.type === "evasionModifier" ||
    effect.type === "barrier" ||
    effect.type === "damageReduction" ||
    effect.type === "drain" ||
    effect.type === "recoil" ||
    effect.type === "cleanse" ||
    effect.type === "removeBuff" ||
    effect.type === "regeneration" ||
    effect.type === "nextAttackBoost" ||
    effect.type === "nextAccuracyBoost" ||
    effect.type === "accuracyModifier" ||
    effect.type === "revive" ||
    effect.type === "multiHit" ||
    effect.type === "conditional" ||
    effect.type === "randomChoice" ||
    effect.type === "randomPick" ||
    effect.type === "copyBuffs" ||
    effect.type === "changeAttribute" ||
    effect.type === "reactive" ||
    effect.type === "repeatMove"
  ) {
    return effect;
  }

  throw new RangeError(`Unsupported MoveEffect type: ${String((effect as { type?: unknown }).type)}.`);
};

const hasEffectType = (move: MoveDefinition, type: NormalizedMoveEffect["type"]) =>
  move.effects.some((effect) => normalizeLegacyEffect(effect).type === type);

const effectProducesDamage = (effect: MoveEffect): boolean => {
  if (effect.type === "damage" || effect.type === "multiHit") return true;
  if (effect.type === "conditional") {
    return [...(effect.effects ?? []), ...(effect.whenTrue ?? []), ...(effect.whenFalse ?? [])].some(effectProducesDamage);
  }
  if (effect.type === "randomChoice") return effect.choices.some((choice) => choice.some(effectProducesDamage));
  if (effect.type === "randomPick") return effect.pool.some((choice) => choice.some(effectProducesDamage));
  return false;
};

const assertNoLegacyAndEffectDoubleDefinition = (move: MoveDefinition) => {
  if (move.role === "attack" && move.damageMultiplier !== undefined && hasEffectType(move, "damage")) {
    throw new RangeError("MoveDefinition must not define both legacy damageMultiplier and damage effect.");
  }

  if (move.role === "heal" && move.heal !== undefined && hasEffectType(move, "healHp")) {
    throw new RangeError("MoveDefinition must not define both legacy heal and healHp effect.");
  }
};

export const normalizeMoveEffects = (move: MoveDefinition): NormalizedMoveEffect[] => {
  assertNoLegacyAndEffectDoubleDefinition(move);

  const effects = move.effects.map(normalizeLegacyEffect);
  if (move.role === "attack" && !move.effects.some(effectProducesDamage)) {
    if (move.damageMultiplier === undefined) {
      throw new RangeError("Attack MoveDefinition must include damageMultiplier or a damage effect.");
    }
    effects.unshift({
      type: "damage",
      multiplier: move.damageMultiplier,
    });
  }

  if (move.role === "heal" && !hasEffectType(move, "healHp")) {
    if (!move.heal) {
      throw new RangeError("Heal MoveDefinition must include heal or a healHp effect.");
    }
    effects.unshift({
      type: "healHp",
      heal: move.heal,
    });
  }

  if (effects.length === 0) {
    throw new RangeError("MoveDefinition.effects must not resolve to an empty effect list.");
  }

  return effects;
};

export const getNormalizedMoveEffectsByType = <Type extends NormalizedMoveEffect["type"]>(
  move: MoveDefinition,
  type: Type,
): Extract<NormalizedMoveEffect, { type: Type }>[] =>
  normalizeMoveEffects(move).filter(
    (effect): effect is Extract<NormalizedMoveEffect, { type: Type }> => effect.type === type,
  );

export const getSingleNormalizedMoveEffect = <Type extends NormalizedMoveEffect["type"]>(
  move: MoveDefinition,
  type: Type,
): Extract<NormalizedMoveEffect, { type: Type }> => {
  const effects = getNormalizedMoveEffectsByType(move, type);
  if (effects.length !== 1) {
    throw new RangeError(`MoveDefinition must include exactly one ${type} effect.`);
  }

  return effects[0];
};

export const shouldApplyMoveEffect = (
  effect: NormalizedMoveEffect,
  chanceRoll?: number,
): boolean => {
  const chance = effect.chance ?? 1;
  if (!Number.isFinite(chance) || chance < 0 || chance > 1) {
    throw new RangeError("MoveEffect.chance must be between 0 and 1.");
  }

  if (chance === 1) return true;
  if (chanceRoll === undefined) {
    throw new RangeError("chanceRoll is required for chance-based MoveEffects.");
  }

  if (!Number.isFinite(chanceRoll) || chanceRoll < 0 || chanceRoll >= 1) {
    throw new RangeError("chanceRoll must be 0 or greater and less than 1.");
  }

  return chanceRoll < chance;
};
