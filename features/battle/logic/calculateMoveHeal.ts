import type { BattleCombatantState, MoveDefinition, MoveHealEffect } from "@/features/battle/types";
import { getMoveEffectCategory } from "@/features/battle/logic/getMoveEffectCategory";
import type { FoodInstanceId, MoveId } from "@/features/game/types/ids";

type SingleTargetHealMoveDefinition = MoveDefinition & {
  target: "singleAlly" | "self";
};

export type CalculateMoveHealInput = {
  actor: BattleCombatantState;
  target: BattleCombatantState;
  move: MoveDefinition;
};

export type MoveHealResult = {
  actorId: FoodInstanceId;
  targetId: FoodInstanceId;
  moveId: MoveId;
  healAmount: number;
  previousHp: number;
  nextHp: number;
  actualRecoveredHp: number;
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
  assertPositiveInteger(combatant.attack, `${label}.attack`);
  assertPositiveInteger(combatant.defense, `${label}.defense`);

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
};

const findHpRecoveryEffects = (move: MoveDefinition) =>
  move.effects.filter((effect) => effect.type === "hpRecovery").map((effect) => effect.heal);

const getHealEffect = (move: MoveDefinition): MoveHealEffect => {
  if (move.role === "heal") {
    return move.heal;
  }

  const hpRecoveryEffects = findHpRecoveryEffects(move);
  if (hpRecoveryEffects.length !== 1) {
    throw new RangeError("Heal moves must include exactly one HP recovery definition.");
  }

  return hpRecoveryEffects[0];
};

function assertSingleTargetHealMove(move: MoveDefinition): asserts move is SingleTargetHealMoveDefinition {
  if (String(move.id).trim().length === 0) {
    throw new RangeError("MoveDefinition.id must not be empty.");
  }

  if (getMoveEffectCategory(move) !== "heal") {
    throw new RangeError("calculateMoveHeal only supports heal moves.");
  }

  if (move.target !== "singleAlly" && move.target !== "self") {
    throw new RangeError("calculateMoveHeal currently supports only singleAlly and self moves.");
  }
}

const calculateHealAmount = (
  heal: MoveHealEffect,
  actor: BattleCombatantState,
  target: BattleCombatantState,
) => {
  if (!Number.isFinite(heal.amount) || heal.amount <= 0) {
    throw new RangeError("Move heal amount must be a positive finite number.");
  }

  if (heal.valueType === "flat") {
    if (!Number.isInteger(heal.amount)) {
      throw new RangeError("Flat move heal amount must be an integer.");
    }

    return heal.amount;
  }

  if (heal.valueType === "maxHpRatio") {
    return Math.floor(target.maxHp * heal.amount);
  }

  if (heal.valueType === "attackRatio") {
    return Math.floor(actor.attack * heal.amount);
  }

  throw new RangeError(`Unsupported move heal valueType: ${String((heal as { valueType?: unknown }).valueType)}.`);
};

export const calculateMoveHeal = ({
  actor,
  target,
  move,
}: CalculateMoveHealInput): MoveHealResult => {
  assertActiveCombatant(actor, "actor");
  assertActiveCombatant(target, "target");
  assertSingleTargetHealMove(move);

  if (actor.side !== target.side) {
    throw new RangeError("Move heal target must be on the same side as actor.");
  }

  if (move.target === "self" && actor.instanceId !== target.instanceId) {
    throw new RangeError("Self heal moves must target the actor.");
  }

  const healAmount = calculateHealAmount(getHealEffect(move), actor, target);
  if (!Number.isInteger(healAmount) || healAmount <= 0) {
    throw new RangeError("Calculated move heal amount must be a positive integer.");
  }

  const previousHp = target.currentHp;
  const nextHp = Math.min(target.maxHp, previousHp + healAmount);

  return {
    actorId: actor.instanceId,
    targetId: target.instanceId,
    moveId: move.id,
    healAmount,
    previousHp,
    nextHp,
    actualRecoveredHp: nextHp - previousHp,
  };
};
