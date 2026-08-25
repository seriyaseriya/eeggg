import type { BattleCombatantState, BattleState } from "@/features/battle/types";
import type { MoveDamageResult } from "@/features/battle/logic/calculateMoveDamage";
import { BATTLE_REST_DURATION_TURNS } from "@/features/battle/logic/battleRest";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type ApplyMoveDamageResultInput = {
  state: BattleState;
  result: MoveDamageResult;
};

const getAllCombatants = (state: BattleState) => [...state.playerCombatants, ...state.enemyCombatants];

const findCombatant = (state: BattleState, instanceId: FoodInstanceId) =>
  getAllCombatants(state).find((combatant) => combatant.instanceId === instanceId);

const assertActionResolutionPhase = (state: BattleState) => {
  if (state.phase !== "action-resolution") {
    throw new RangeError("Move damage results can only be applied during action-resolution phase.");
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

const assertResultIntegrity = (defender: BattleCombatantState, result: MoveDamageResult) => {
  if (String(result.moveId).trim().length === 0) {
    throw new RangeError("MoveDamageResult.moveId must not be empty.");
  }

  for (const [label, value] of [
    ["damage", result.damage],
    ["rawDamage", result.rawDamage],
    ["barrierAbsorbedDamage", result.barrierAbsorbedDamage],
    ["damageReductionAmount", result.damageReductionAmount],
    ["previousHp", result.previousHp],
    ["nextHp", result.nextHp],
  ] as const) {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`MoveDamageResult.${label} must be a non-negative integer.`);
    }
  }

  if (result.previousHp !== defender.currentHp) {
    throw new RangeError("MoveDamageResult.previousHp does not match defender currentHp.");
  }

  if (result.previousHp <= 0) {
    throw new RangeError("MoveDamageResult.previousHp must be greater than 0.");
  }

  if (result.nextHp > defender.maxHp) {
    throw new RangeError("MoveDamageResult.nextHp must not exceed defender maxHp.");
  }

  if (result.nextHp > result.previousHp) {
    throw new RangeError("MoveDamageResult.nextHp must not exceed previousHp.");
  }

  if (!result.hit) {
    if (result.damage !== 0) throw new RangeError("Missed damage moves must deal 0 damage.");
    if (result.rawDamage !== 0) throw new RangeError("Missed damage moves must deal 0 raw damage.");
    if (result.nextHp !== result.previousHp) {
      throw new RangeError("Missed damage moves must not change HP.");
    }
    if (result.becomesResting) {
      throw new RangeError("Missed damage moves must not cause resting.");
    }
    return;
  }

  if (result.rawDamage <= 0) {
    throw new RangeError("Hit damage moves must deal positive raw damage.");
  }

  if (result.damage + result.barrierAbsorbedDamage + result.damageReductionAmount !== result.rawDamage) {
    throw new RangeError("MoveDamageResult mitigation must match raw damage.");
  }

  if (result.nextHp !== Math.max(0, result.previousHp - result.damage)) {
    throw new RangeError("MoveDamageResult.nextHp does not match previousHp and damage.");
  }

  if (result.becomesResting !== (result.nextHp === 0)) {
    throw new RangeError("MoveDamageResult.becomesResting must match nextHp === 0.");
  }
};

const updateCombatantWithMoveDamageResult = (
  combatant: BattleCombatantState,
  result: MoveDamageResult,
): BattleCombatantState => ({
  ...combatant,
  currentHp: result.nextHp,
  statuses: result.nextDefenderStatuses ?? combatant.statuses,
  rest: result.becomesResting
    ? {
        isResting: true,
        remainingTurns: BATTLE_REST_DURATION_TURNS,
      }
    : combatant.rest,
});

export const applyMoveDamageResult = ({
  state,
  result,
}: ApplyMoveDamageResultInput): BattleState => {
  assertActionResolutionPhase(state);

  const attacker = requireCombatant(state, result.attackerId, "Move damage attacker");
  const defender = requireCombatant(state, result.defenderId, "Move damage defender");

  if (attacker.instanceId === defender.instanceId) {
    throw new RangeError("Move damage attacker and defender must be different combatants.");
  }

  if (attacker.side === defender.side) {
    throw new RangeError("Move damage defender must be on the opposing side.");
  }

  assertCombatantHp(attacker, "attacker");
  assertCombatantHp(defender, "defender");

  if (attacker.rest.isResting) {
    throw new RangeError("Move damage attacker must not be resting.");
  }

  if (defender.rest.isResting) {
    throw new RangeError("Move damage defender must not be resting.");
  }

  if (!attacker.knownMoveIds.includes(result.moveId)) {
    throw new RangeError(`Move damage attacker does not know move: ${String(result.moveId)}.`);
  }

  assertResultIntegrity(defender, result);

  if (!result.hit) return state;

  if (defender.side === "player") {
    return {
      ...state,
      playerCombatants: state.playerCombatants.map((combatant) =>
        combatant.instanceId === defender.instanceId
          ? updateCombatantWithMoveDamageResult(combatant, result)
          : combatant,
      ),
    };
  }

  return {
    ...state,
    enemyCombatants: state.enemyCombatants.map((combatant) =>
      combatant.instanceId === defender.instanceId
        ? updateCombatantWithMoveDamageResult(combatant, result)
        : combatant,
    ),
  };
};
