import type { MoveDefinition, MoveEffect, MoveRole } from "@/features/battle/types";

export type MoveEffectCategory = "damage" | "heal" | "buff" | "debuff" | "support" | "hybrid";

const MOVE_ROLES: readonly MoveRole[] = ["attack", "heal", "buff", "debuff", "support"];

const assertNumber = (value: number, label: string) => {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${label} must be a finite number.`);
  }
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
    assertNumber(move.damageMultiplier, "MoveDefinition.damageMultiplier");
    if (move.damageMultiplier < 0) {
      throw new RangeError("MoveDefinition.damageMultiplier must be 0 or greater.");
    }
  }

  if (move.role === "heal") {
    if (!move.heal || typeof move.heal !== "object") {
      throw new RangeError("Heal MoveDefinition must include heal.");
    }
    assertNumber(move.heal.amount, "MoveDefinition.heal.amount");
  }
};

const addEffectCategory = (categories: Set<Exclude<MoveEffectCategory, "hybrid">>, effect: MoveEffect) => {
  if (effect.type === "statStage") {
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

  if (effect.type === "hpRecovery") {
    categories.add("heal");
    return;
  }

  if (effect.type === "normalAttackEvasion" || effect.type === "spRecovery") {
    categories.add("support");
    return;
  }

  throw new RangeError(`Unsupported MoveEffect type: ${String((effect as { type?: unknown }).type)}.`);
};

export const getMoveEffectCategory = (move: MoveDefinition): MoveEffectCategory => {
  assertMoveDefinition(move);

  const categories = new Set<Exclude<MoveEffectCategory, "hybrid">>();

  if (move.role === "attack") {
    categories.add("damage");
  }

  if (move.role === "heal") {
    categories.add("heal");
  }

  for (const effect of move.effects) {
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
