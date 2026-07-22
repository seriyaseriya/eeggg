import type { BattleCombatantState, BattleState } from "@/features/battle/types";
import type { MoveHealResult } from "@/features/battle/logic/calculateMoveHeal";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type ApplyMoveHealResultInput = {
  state: BattleState;
  result: MoveHealResult;
};

const getAllCombatants = (state: BattleState) => [...state.playerCombatants, ...state.enemyCombatants];

const findCombatant = (state: BattleState, instanceId: FoodInstanceId) =>
  getAllCombatants(state).find((combatant) => combatant.instanceId === instanceId);

const assertActionResolutionPhase = (state: BattleState) => {
  if (state.phase !== "action-resolution") {
    throw new RangeError("Move heal results can only be applied during action-resolution phase.");
  }
};

const assertCombatantHp = (combatant: BattleCombatantState, label: string) => {
  if (!Number.isInteger(combatant.maxHp) || combatant.maxHp <= 0) {
    throw new RangeError(`${label}.maxHp must be a positive integer.`);
  }

  if (!Number.isInteger(combatant.currentHp) || combatant.currentHp < 0) {
    throw new RangeError(`${label}.currentHp must be a non-negative integer.`);
  }

  if (combatant.currentHp > combatant.maxHp) {
    throw new RangeError(`${label}.currentHp must not exceed maxHp.`);
  }

  if (combatant.currentHp < 1) {
    throw new RangeError(`${label}.currentHp must be at least 1.`);
  }
};

const requireCombatant = (state: BattleState, instanceId: FoodInstanceId, label: string) => {
  const combatant = findCombatant(state, instanceId);
  if (!combatant) throw new RangeError(`${label} not found: ${String(instanceId)}.`);
  return combatant;
};

const assertResultIntegrity = (target: BattleCombatantState, result: MoveHealResult) => {
  if (String(result.moveId).trim().length === 0) {
    throw new RangeError("MoveHealResult.moveId must not be empty.");
  }

  for (const [label, value] of [
    ["healAmount", result.healAmount],
    ["previousHp", result.previousHp],
    ["nextHp", result.nextHp],
    ["actualRecoveredHp", result.actualRecoveredHp],
  ] as const) {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`MoveHealResult.${label} must be a non-negative integer.`);
    }
  }

  if (result.healAmount <= 0) {
    throw new RangeError("MoveHealResult.healAmount must be greater than 0.");
  }

  if (result.previousHp !== target.currentHp) {
    throw new RangeError("MoveHealResult.previousHp does not match target currentHp.");
  }

  if (result.previousHp <= 0) {
    throw new RangeError("MoveHealResult.previousHp must be greater than 0.");
  }

  if (result.nextHp < result.previousHp) {
    throw new RangeError("MoveHealResult.nextHp must not be lower than previousHp.");
  }

  if (result.nextHp > target.maxHp) {
    throw new RangeError("MoveHealResult.nextHp must not exceed target maxHp.");
  }

  if (result.actualRecoveredHp !== result.nextHp - result.previousHp) {
    throw new RangeError("MoveHealResult.actualRecoveredHp must match nextHp - previousHp.");
  }

  if (result.nextHp !== Math.min(target.maxHp, result.previousHp + result.healAmount)) {
    throw new RangeError("MoveHealResult.nextHp does not match previousHp, healAmount, and target maxHp.");
  }
};

const updateCombatantWithMoveHealResult = (
  combatant: BattleCombatantState,
  result: MoveHealResult,
): BattleCombatantState => ({
  ...combatant,
  currentHp: result.nextHp,
});

export const applyMoveHealResult = ({
  state,
  result,
}: ApplyMoveHealResultInput): BattleState => {
  assertActionResolutionPhase(state);

  const actor = requireCombatant(state, result.actorId, "Move heal actor");
  const target = requireCombatant(state, result.targetId, "Move heal target");

  if (actor.side !== target.side) {
    throw new RangeError("Move heal target must be on the same side as actor.");
  }

  assertCombatantHp(actor, "actor");
  assertCombatantHp(target, "target");

  if (actor.rest.isResting) {
    throw new RangeError("Move heal actor must not be resting.");
  }

  if (target.rest.isResting) {
    throw new RangeError("Move heal target must not be resting.");
  }

  if (!actor.knownMoveIds.includes(result.moveId)) {
    throw new RangeError(`Move heal actor does not know move: ${String(result.moveId)}.`);
  }

  assertResultIntegrity(target, result);

  if (result.actualRecoveredHp === 0) return state;

  if (target.side === "player") {
    return {
      ...state,
      playerCombatants: state.playerCombatants.map((combatant) =>
        combatant.instanceId === target.instanceId
          ? updateCombatantWithMoveHealResult(combatant, result)
          : combatant,
      ),
    };
  }

  return {
    ...state,
    enemyCombatants: state.enemyCombatants.map((combatant) =>
      combatant.instanceId === target.instanceId
        ? updateCombatantWithMoveHealResult(combatant, result)
        : combatant,
    ),
  };
};
