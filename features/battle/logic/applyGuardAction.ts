import type { BattleCombatantState, BattleState } from "@/features/battle/types";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type ApplyGuardActionInput = {
  state: BattleState;
  actorId: FoodInstanceId;
};

const getAllCombatants = (state: BattleState) => [...state.playerCombatants, ...state.enemyCombatants];

const findCombatant = (state: BattleState, instanceId: FoodInstanceId) =>
  getAllCombatants(state).find((combatant) => combatant.instanceId === instanceId);

const assertActionResolutionPhase = (state: BattleState) => {
  if (state.phase !== "action-resolution") {
    throw new RangeError("Guard actions can only be applied during action-resolution phase.");
  }
};

const assertActorId = (actorId: FoodInstanceId) => {
  if (String(actorId).trim().length === 0) {
    throw new RangeError("Guard actorId must not be empty.");
  }
};

const requireCombatant = (state: BattleState, instanceId: FoodInstanceId) => {
  const combatant = findCombatant(state, instanceId);
  if (!combatant) throw new RangeError(`Guard actor not found: ${String(instanceId)}.`);
  return combatant;
};

const assertCanGuard = (actor: BattleCombatantState) => {
  if (actor.side !== "player") {
    throw new RangeError("Enemy guard actions are not supported yet.");
  }

  if (actor.rest.isResting) {
    throw new RangeError("Resting combatants cannot guard.");
  }

  if (!Number.isInteger(actor.currentHp) || actor.currentHp < 1) {
    throw new RangeError("Guard actor currentHp must be at least 1.");
  }

  if (actor.guard.isActive) {
    throw new RangeError("Guard actor is already guarding.");
  }
};

const activateGuard = (combatant: BattleCombatantState): BattleCombatantState => ({
  ...combatant,
  guard: {
    ...combatant.guard,
    isActive: true,
  },
});

export const applyGuardAction = ({ state, actorId }: ApplyGuardActionInput): BattleState => {
  assertActionResolutionPhase(state);
  assertActorId(actorId);

  const actor = requireCombatant(state, actorId);
  assertCanGuard(actor);

  return {
    ...state,
    playerCombatants: state.playerCombatants.map((combatant) =>
      combatant.instanceId === actor.instanceId ? activateGuard(combatant) : combatant,
    ),
  };
};
