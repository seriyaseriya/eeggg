import type { BattleCombatantState, MoveDefinition, MoveEffect } from "@/features/battle/types";
import { getMoveEffectCategory } from "@/features/battle/logic/getMoveEffectCategory";
import { normalizeMoveEffects } from "@/features/battle/logic/moveEffects";
import type { FoodInstanceId, MoveId } from "@/features/game/types/ids";

type SingleTargetSupportMoveDefinition = MoveDefinition & {
  target: "singleAlly" | "allAllies" | "self";
};

type SpRecoveryEffect = Extract<MoveEffect, { type: "healSp" }>;
type EvasionUpEffect = Extract<MoveEffect, { type: "evasionModifier" }>;

export type CalculateMoveSupportInput = {
  actor: BattleCombatantState;
  target: BattleCombatantState;
  move: MoveDefinition;
};

export type MoveSupportResult =
  | {
      kind: "spRecovery";
      actorId: FoodInstanceId;
      targetId: FoodInstanceId;
      moveId: MoveId;
      recoveryAmount: number;
      previousSp: number;
      nextSp: number;
      actualRecoveredSp: number;
    }
  | {
      kind: "evasionUp";
      actorId: FoodInstanceId;
      targetId: FoodInstanceId;
      moveId: MoveId;
      previousIsActive: boolean;
      nextIsActive: true;
      previousRemainingTurns: number;
      nextRemainingTurns: number;
    };

const assertPositiveInteger = (value: number, label: string) => {
  if (!Number.isInteger(value) || value <= 0) {
    throw new RangeError(`${label} must be a positive integer.`);
  }
};

const assertNonNegativeInteger = (value: number, label: string) => {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative integer.`);
  }
};

const assertActiveCombatant = (combatant: BattleCombatantState, label: string) => {
  if (String(combatant.instanceId).trim().length === 0) {
    throw new RangeError(`${label}.instanceId must not be empty.`);
  }

  assertPositiveInteger(combatant.maxHp, `${label}.maxHp`);
  assertNonNegativeInteger(combatant.currentHp, `${label}.currentHp`);
  assertNonNegativeInteger(combatant.maxSp, `${label}.maxSp`);
  assertNonNegativeInteger(combatant.currentSp, `${label}.currentSp`);

  if (combatant.currentHp > combatant.maxHp) {
    throw new RangeError(`${label}.currentHp must not exceed maxHp.`);
  }

  if (combatant.currentSp > combatant.maxSp) {
    throw new RangeError(`${label}.currentSp must not exceed maxSp.`);
  }

  if (combatant.currentHp < 1) {
    throw new RangeError(`${label}.currentHp must be at least 1.`);
  }

  if (combatant.rest.isResting) {
    throw new RangeError(`${label} must not be resting.`);
  }

  if (!Number.isInteger(combatant.evasionUp.remainingTurns) || combatant.evasionUp.remainingTurns < 0) {
    throw new RangeError(`${label}.evasionUp.remainingTurns must be a non-negative integer.`);
  }

  if (!combatant.evasionUp.isActive && combatant.evasionUp.remainingTurns !== 0) {
    throw new RangeError(`${label}.evasionUp.remainingTurns must be 0 when evasionUp is inactive.`);
  }

  if (combatant.evasionUp.isActive && combatant.evasionUp.remainingTurns < 1) {
    throw new RangeError(`${label}.evasionUp.remainingTurns must be at least 1 when evasionUp is active.`);
  }
};

function assertSingleTargetSupportMove(move: MoveDefinition): asserts move is SingleTargetSupportMoveDefinition {
  if (String(move.id).trim().length === 0) {
    throw new RangeError("MoveDefinition.id must not be empty.");
  }

  if (getMoveEffectCategory(move) !== "support") {
    throw new RangeError("calculateMoveSupport only supports support moves.");
  }

  if (move.target !== "singleAlly" && move.target !== "allAllies" && move.target !== "self") {
    throw new RangeError("calculateMoveSupport currently supports only ally and self moves.");
  }
}

const getSingleSupportEffect = (move: MoveDefinition): SpRecoveryEffect | EvasionUpEffect => {
  const effects = normalizeMoveEffects(move).filter(
    (effect): effect is SpRecoveryEffect | EvasionUpEffect =>
      effect.type === "healSp" || effect.type === "evasionModifier",
  );
  if (effects.length !== 1) throw new RangeError("Support moves must include exactly one support effect.");
  return effects[0];
};

const calculateSpRecoveryAmount = (effect: SpRecoveryEffect, target: BattleCombatantState) => {
  if (!Number.isFinite(effect.amount) || effect.amount <= 0) {
    throw new RangeError("SP recovery amount must be a positive finite number.");
  }

  if (effect.valueType === "flat") {
    if (!Number.isInteger(effect.amount)) {
      throw new RangeError("Flat SP recovery amount must be an integer.");
    }

    return effect.amount;
  }

  if (effect.valueType === "maxSpRatio") {
    if (effect.amount > 1) {
      throw new RangeError("maxSpRatio SP recovery amount must be 1 or less.");
    }

    return Math.floor(target.maxSp * effect.amount);
  }

  throw new RangeError(`Unsupported SP recovery valueType: ${String(effect.valueType)}.`);
};

const assertEvasionEffect = (effect: EvasionUpEffect) => {
  if (!Number.isFinite(effect.evasionChance) || effect.evasionChance <= 0 || effect.evasionChance > 100) {
    throw new RangeError("Evasion chance must be greater than 0 and at most 100.");
  }

  if (!Number.isInteger(effect.durationTurns) || effect.durationTurns < 3 || effect.durationTurns > 6) {
    throw new RangeError("Evasion durationTurns must be an integer between 3 and 6.");
  }
};

export const calculateMoveSupport = ({
  actor,
  target,
  move,
}: CalculateMoveSupportInput): MoveSupportResult => {
  assertActiveCombatant(actor, "actor");
  assertActiveCombatant(target, "target");
  assertSingleTargetSupportMove(move);

  if (actor.side !== target.side) {
    throw new RangeError("Support move target must be on the same side as actor.");
  }

  if (move.target === "self" && actor.instanceId !== target.instanceId) {
    throw new RangeError("Self support moves must target the actor.");
  }

  const effect = getSingleSupportEffect(move);
  if (effect.type === "healSp") {
    const recoveryAmount = calculateSpRecoveryAmount(effect, target);
    if (!Number.isInteger(recoveryAmount) || recoveryAmount <= 0) {
      throw new RangeError("Calculated SP recovery amount must be a positive integer.");
    }

    const previousSp = target.currentSp;
    const nextSp = Math.min(target.maxSp, previousSp + recoveryAmount);

    return {
      kind: "spRecovery",
      actorId: actor.instanceId,
      targetId: target.instanceId,
      moveId: move.id,
      recoveryAmount,
      previousSp,
      nextSp,
      actualRecoveredSp: nextSp - previousSp,
    };
  }

  assertEvasionEffect(effect);

  return {
    kind: "evasionUp",
    actorId: actor.instanceId,
    targetId: target.instanceId,
    moveId: move.id,
    previousIsActive: target.evasionUp.isActive,
    nextIsActive: true,
    previousRemainingTurns: target.evasionUp.remainingTurns,
    nextRemainingTurns: effect.durationTurns,
  };
};
