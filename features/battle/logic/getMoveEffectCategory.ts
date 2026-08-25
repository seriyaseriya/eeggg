import type { MoveDefinition, MoveEffect, MoveRole } from "@/features/battle/types";
import { normalizeMoveEffects } from "@/features/battle/logic/moveEffects";

export type MoveEffectCategory = "damage" | "heal" | "buff" | "debuff" | "support" | "hybrid";

const MOVE_ROLES: readonly MoveRole[] = ["attack", "heal", "buff", "debuff", "support"];

const assertNumber = (value: number, label: string) => {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${label} must be a finite number.`);
  }
};

const effectProducesDamage = (effect: MoveEffect): boolean => {
  if (effect.type === "damage" || effect.type === "multiHit") return true;
  if (effect.type === "conditional") {
    return [...(effect.effects ?? []), ...(effect.whenTrue ?? []), ...(effect.whenFalse ?? [])].some(effectProducesDamage);
  }
  if (effect.type === "randomChoice") return effect.choices.some((choice) => choice.some(effectProducesDamage));
  if (effect.type === "randomPick") return effect.pool.some((choice) => choice.some(effectProducesDamage));
  return false;
};

const assertMoveDefinition = (move: MoveDefinition) => {
  if (!move || typeof move !== "object") {
    throw new RangeError("MoveDefinition must be an object.");
  }

  if (!MOVE_ROLES.includes(move.role)) {
    throw new RangeError(`Unsupported MoveDefinition.role: ${String(move.role)}.`);
  }

  if (!Array.isArray(move.effects)) {
    throw new RangeError("MoveDefinition.effects must be an array.");
  }

  if (move.role === "attack") {
    const hasDamageEffect = move.effects.some(effectProducesDamage);
    if (move.damageMultiplier === undefined && !hasDamageEffect) {
      throw new RangeError("Attack MoveDefinition must include damageMultiplier or a damage effect.");
    }

    if (move.damageMultiplier !== undefined) {
      assertNumber(move.damageMultiplier, "MoveDefinition.damageMultiplier");
    }
    if (move.damageMultiplier !== undefined && move.damageMultiplier < 0) {
      throw new RangeError("MoveDefinition.damageMultiplier must be 0 or greater.");
    }
  }

  if (move.role === "heal") {
    const hasHealHpEffect = move.effects.some((effect) => effect.type === "healHp");
    if (!move.heal && !hasHealHpEffect) {
      throw new RangeError("Heal MoveDefinition must include heal or a healHp effect.");
    }

    if (move.heal) {
      assertNumber(move.heal.amount, "MoveDefinition.heal.amount");
    }
  }
};

const addEffectCategory = (categories: Set<Exclude<MoveEffectCategory, "hybrid">>, effect: MoveEffect) => {
  if (effect.type === "damage" || effect.type === "multiHit") {
    categories.add("damage");
    return;
  }

  if (effect.type === "statStage") {
    if (effect.mode === "setToMax") {
      categories.add("buff");
      return;
    }

    if (effect.stages > 0) {
      categories.add("buff");
      return;
    }

    if (effect.stages < 0) {
      categories.add("debuff");
      return;
    }

    throw new RangeError("statStage effect stages must not be 0.");
  }

  if (effect.type === "healHp" || effect.type === "hpRecovery") {
    categories.add("heal");
    return;
  }

  if (
    effect.type === "evasionModifier" ||
    effect.type === "healSp" ||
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
    effect.type === "copyBuffs" ||
    effect.type === "changeAttribute" ||
    effect.type === "reactive" ||
    effect.type === "repeatMove" ||
    effect.type === "normalAttackEvasion" ||
    effect.type === "spRecovery"
  ) {
    categories.add("support");
    return;
  }

  if (effect.type === "conditional") {
    for (const nestedEffect of [...(effect.effects ?? []), ...(effect.whenTrue ?? []), ...(effect.whenFalse ?? [])]) {
      addEffectCategory(categories, nestedEffect);
    }
    return;
  }

  if (effect.type === "randomChoice") {
    for (const choice of effect.choices) {
      for (const nestedEffect of choice) addEffectCategory(categories, nestedEffect);
    }
    return;
  }

  if (effect.type === "randomPick") {
    for (const choice of effect.pool) {
      for (const nestedEffect of choice) addEffectCategory(categories, nestedEffect);
    }
    return;
  }

  throw new RangeError(`Unsupported MoveEffect type: ${String((effect as { type?: unknown }).type)}.`);
};

export const getMoveEffectCategory = (move: MoveDefinition): MoveEffectCategory => {
  assertMoveDefinition(move);

  const categories = new Set<Exclude<MoveEffectCategory, "hybrid">>();

  for (const effect of normalizeMoveEffects(move)) {
    addEffectCategory(categories, effect);
  }

  if (categories.size === 0) {
    throw new RangeError("MoveDefinition must include at least one classifiable effect.");
  }

  if (categories.size > 1) {
    return "hybrid";
  }

  const [category] = categories;
  return category;
};
