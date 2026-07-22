import type { BattleCombatantState, BattleState } from "@/features/battle/types";
import type { MoveSupportResult } from "@/features/battle/logic/calculateMoveSupport";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type ApplyMoveSupportResultInput = {
  state: BattleState;
  result: MoveSupportResult;
};

const getAllCombatants = (state: BattleState) => [...state.playerCombatants, ...state.enemyCombatants];

const findCombatant = (state: BattleState, instanceId: FoodInstanceId) =>
  getAllCombatants(state).find((combatant) => combatant.instanceId === instanceId);

const assertActionResolutionPhase = (state: BattleState) => {
  if (state.phase !== "action-resolution") {
    throw new RangeError("Move support results can only be applied during action-resolution phase.");
  }
};

const assertActiveCombatant = (combatant: BattleCombatantState, label: string) => {
  if (!Number.isInteger(combatant.maxHp) || combatant.maxHp <= 0) {
    throw new RangeError(`${label}.maxHp must be a positive integer.`);
  }

  if (!Number.isInteger(combatant.currentHp) || combatant.currentHp < 1) {
    throw new RangeError(`${label}.currentHp must be at least 1.`);
  }

  if (combatant.currentHp > combatant.maxHp) {
    throw new RangeError(`${label}.currentHp must not exceed maxHp.`);
  }

  if (!Number.isInteger(combatant.maxSp) || combatant.maxSp < 0) {
    throw new RangeError(`${label}.maxSp must be a non-negative integer.`);
  }

  if (!Number.isInteger(combatant.currentSp) || combatant.currentSp < 0) {
    throw new RangeError(`${label}.currentSp must be a non-negative integer.`);
  }

  if (combatant.currentSp > combatant.maxSp) {
    throw new RangeError(`${label}.currentSp must not exceed maxSp.`);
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

const requireCombatant = (state: BattleState, instanceId: FoodInstanceId, label: string) => {
  const combatant = findCombatant(state, instanceId);
  if (!combatant) throw new RangeError(`${label} not found: ${String(instanceId)}.`);
  return combatant;
};

const assertKnownMove = (actor: BattleCombatantState, result: MoveSupportResult) => {
  if (String(result.moveId).trim().length === 0) {
    throw new RangeError("MoveSupportResult.moveId must not be empty.");
  }

  if (!actor.knownMoveIds.includes(result.moveId)) {
    throw new RangeError(`Move support actor does not know move: ${String(result.moveId)}.`);
  }
};

const assertSpRecoveryResult = (target: BattleCombatantState, result: MoveSupportResult) => {
  if (result.kind !== "spRecovery") return;

  for (const [label, value] of [
    ["recoveryAmount", result.recoveryAmount],
    ["previousSp", result.previousSp],
    ["nextSp", result.nextSp],
    ["actualRecoveredSp", result.actualRecoveredSp],
  ] as const) {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`MoveSupportResult.${label} must be a non-negative integer.`);
    }
  }

  if (result.recoveryAmount <= 0) {
    throw new RangeError("MoveSupportResult.recoveryAmount must be greater than 0.");
  }

  if (target.currentSp !== result.previousSp) {
    throw new RangeError("MoveSupportResult.previousSp does not match target currentSp.");
  }

  if (result.nextSp < result.previousSp) {
    throw new RangeError("MoveSupportResult.nextSp must not be lower than previousSp.");
  }

  if (result.nextSp > target.maxSp) {
    throw new RangeError("MoveSupportResult.nextSp must not exceed target maxSp.");
  }

  if (result.actualRecoveredSp !== result.nextSp - result.previousSp) {
    throw new RangeError("MoveSupportResult.actualRecoveredSp must match nextSp - previousSp.");
  }

  if (result.nextSp !== Math.min(target.maxSp, result.previousSp + result.recoveryAmount)) {
    throw new RangeError("MoveSupportResult.nextSp does not match previousSp, recoveryAmount, and target maxSp.");
  }
};

const assertEvasionUpResult = (target: BattleCombatantState, result: MoveSupportResult) => {
  if (result.kind !== "evasionUp") return;

  if (result.nextIsActive !== true) {
    throw new RangeError("MoveSupportResult evasionUp must set evasion active.");
  }

  if (target.evasionUp.isActive !== result.previousIsActive) {
    throw new RangeError("MoveSupportResult.previousIsActive does not match target evasionUp state.");
  }

  for (const [label, value] of [
    ["previousRemainingTurns", result.previousRemainingTurns],
    ["nextRemainingTurns", result.nextRemainingTurns],
  ] as const) {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`MoveSupportResult.${label} must be a non-negative integer.`);
    }
  }

  if (target.evasionUp.remainingTurns !== result.previousRemainingTurns) {
    throw new RangeError("MoveSupportResult.previousRemainingTurns does not match target evasionUp state.");
  }

  if (result.previousIsActive && result.previousRemainingTurns < 1) {
    throw new RangeError("MoveSupportResult.previousRemainingTurns must be at least 1 when evasionUp was active.");
  }

  if (!result.previousIsActive && result.previousRemainingTurns !== 0) {
    throw new RangeError("MoveSupportResult.previousRemainingTurns must be 0 when evasionUp was inactive.");
  }

  if (result.nextRemainingTurns < 3 || result.nextRemainingTurns > 6) {
    throw new RangeError("MoveSupportResult.nextRemainingTurns must be between 3 and 6 when evasionUp is active.");
  }
};

const updateCombatantWithSupportResult = (
  combatant: BattleCombatantState,
  result: MoveSupportResult,
): BattleCombatantState => {
  if (result.kind === "spRecovery") {
    return {
      ...combatant,
      currentSp: result.nextSp,
    };
  }

  return {
    ...combatant,
    evasionUp: {
      ...combatant.evasionUp,
      isActive: result.nextIsActive,
      remainingTurns: result.nextRemainingTurns,
    },
  };
};

export const applyMoveSupportResult = ({
  state,
  result,
}: ApplyMoveSupportResultInput): BattleState => {
  assertActionResolutionPhase(state);

  const actor = requireCombatant(state, result.actorId, "Move support actor");
  const target = requireCombatant(state, result.targetId, "Move support target");

  if (actor.side !== target.side) {
    throw new RangeError("Move support target must be on the same side as actor.");
  }

  assertActiveCombatant(actor, "actor");
  assertActiveCombatant(target, "target");
  assertKnownMove(actor, result);
  assertSpRecoveryResult(target, result);
  assertEvasionUpResult(target, result);

  if (result.kind === "spRecovery" && result.actualRecoveredSp === 0) return state;
  if (
    result.kind === "evasionUp" &&
    target.evasionUp.isActive === result.nextIsActive &&
    target.evasionUp.remainingTurns === result.nextRemainingTurns
  ) return state;

  if (target.side === "player") {
    return {
      ...state,
      playerCombatants: state.playerCombatants.map((combatant) =>
        combatant.instanceId === target.instanceId
          ? updateCombatantWithSupportResult(combatant, result)
          : combatant,
      ),
    };
  }

  return {
    ...state,
    enemyCombatants: state.enemyCombatants.map((combatant) =>
      combatant.instanceId === target.instanceId
        ? updateCombatantWithSupportResult(combatant, result)
        : combatant,
    ),
  };
};
