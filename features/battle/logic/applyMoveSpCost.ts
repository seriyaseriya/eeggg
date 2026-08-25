import type { BattleCombatantState, BattleState, MoveDefinition } from "@/features/battle/types";
import { getMoveUnavailableReason } from "@/features/battle/logic/moveRuntime";
import type { FoodInstanceId, MoveId } from "@/features/game/types/ids";

export type ApplyMoveSpCostInput = {
  state: BattleState;
  actorId: FoodInstanceId;
  moveId: MoveId;
  moveDefinitions: readonly MoveDefinition[];
};

const getAllCombatants = (state: BattleState) => [...state.playerCombatants, ...state.enemyCombatants];

const findCombatant = (state: BattleState, instanceId: FoodInstanceId) =>
  getAllCombatants(state).find((combatant) => combatant.instanceId === instanceId);

const findMoveDefinition = (moveDefinitions: readonly MoveDefinition[], moveId: MoveId) =>
  moveDefinitions.find((moveDefinition) => moveDefinition.id === moveId);

const assertActionResolutionPhase = (state: BattleState) => {
  if (state.phase !== "action-resolution") {
    throw new RangeError("Move SP cost can only be applied during action-resolution phase.");
  }
};

const assertNonEmptyId = (value: FoodInstanceId | MoveId, label: string) => {
  if (String(value).trim().length === 0) {
    throw new RangeError(`${label} must not be empty.`);
  }
};

const assertSpCost = (spCost: number) => {
  if (!Number.isInteger(spCost) || spCost < 0) {
    throw new RangeError("MoveDefinition.spCost must be a non-negative integer.");
  }
};

const assertActorResourceState = (actor: BattleCombatantState) => {
  if (actor.rest.isResting) {
    throw new RangeError("Resting combatants cannot use moves.");
  }

  if (!Number.isInteger(actor.currentHp) || actor.currentHp < 1) {
    throw new RangeError("Move actor currentHp must be at least 1.");
  }

  if (!Number.isInteger(actor.maxSp) || actor.maxSp < 0) {
    throw new RangeError("Move actor maxSp must be a non-negative integer.");
  }

  if (!Number.isInteger(actor.currentSp) || actor.currentSp < 0) {
    throw new RangeError("Move actor currentSp must be a non-negative integer.");
  }

  if (actor.currentSp > actor.maxSp) {
    throw new RangeError("Move actor currentSp must not exceed maxSp.");
  }
};

const requireCombatant = (state: BattleState, instanceId: FoodInstanceId) => {
  const combatant = findCombatant(state, instanceId);
  if (!combatant) throw new RangeError(`Move actor not found: ${String(instanceId)}.`);
  return combatant;
};

const requireMoveDefinition = (moveDefinitions: readonly MoveDefinition[], moveId: MoveId) => {
  const moveDefinition = findMoveDefinition(moveDefinitions, moveId);
  if (!moveDefinition) throw new RangeError(`MoveDefinition not found: ${String(moveId)}.`);
  return moveDefinition;
};

const spendSp = (combatant: BattleCombatantState, spCost: number): BattleCombatantState => ({
  ...combatant,
  currentSp: combatant.currentSp - spCost,
});

export const applyMoveSpCost = ({
  state,
  actorId,
  moveId,
  moveDefinitions,
}: ApplyMoveSpCostInput): BattleState => {
  assertActionResolutionPhase(state);
  assertNonEmptyId(actorId, "actorId");
  assertNonEmptyId(moveId, "moveId");

  const actor = requireCombatant(state, actorId);
  assertActorResourceState(actor);

  const moveDefinition = requireMoveDefinition(moveDefinitions, moveId);
  assertSpCost(moveDefinition.spCost);

  if (!actor.knownMoveIds.includes(moveId)) {
    throw new RangeError(`Actor does not know move: ${String(moveId)}.`);
  }

  const unavailableReason = getMoveUnavailableReason(actor, moveDefinition);
  if (unavailableReason === "sp") {
    throw new RangeError(`Not enough SP for move: ${String(moveId)}.`);
  }
  if (unavailableReason === "oncePerBattle") {
    throw new RangeError(`Move is already used this battle: ${String(moveId)}.`);
  }
  if (unavailableReason === "cooldown") {
    throw new RangeError(`Move is cooling down: ${String(moveId)}.`);
  }

  if (moveDefinition.spCost === 0) {
    return state;
  }

  if (actor.side === "enemy") {
    return {
      ...state,
      enemyCombatants: state.enemyCombatants.map((combatant) =>
        combatant.instanceId === actor.instanceId ? spendSp(combatant, moveDefinition.spCost) : combatant,
      ),
    };
  }

  return {
    ...state,
    playerCombatants: state.playerCombatants.map((combatant) =>
      combatant.instanceId === actor.instanceId ? spendSp(combatant, moveDefinition.spCost) : combatant,
    ),
  };
};
