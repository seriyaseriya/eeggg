import type {
  BattleActionSelection,
  BattleCombatantState,
  BattleState,
  MoveDefinition,
  MoveTarget,
} from "@/features/battle/types";
import { normalizeMoveEffects } from "@/features/battle/logic/moveEffects";
import { getMoveUnavailableReason } from "@/features/battle/logic/moveRuntime";
import type { FoodInstanceId, MoveId } from "@/features/game/types/ids";

const isPlayerAction = (state: BattleState, action: BattleActionSelection) =>
  state.playerCombatants.some((combatant) => combatant.instanceId === action.actorId);

const isResting = (combatant: BattleCombatantState) => combatant.rest.isResting;

const getAllCombatants = (state: BattleState) => [...state.playerCombatants, ...state.enemyCombatants];

const findCombatant = (state: BattleState, instanceId: FoodInstanceId) =>
  getAllCombatants(state).find((combatant) => combatant.instanceId === instanceId);

const getActivePlayerCombatants = (state: BattleState) =>
  state.playerCombatants.filter((combatant) => !isResting(combatant));

const getSelectedPlayerActorIds = (state: BattleState) =>
  new Set(
    state.selectedActions
      .filter((action) => isPlayerAction(state, action))
      .map((action) => action.actorId),
  );

const assertNoExtraTargetFields = (action: BattleActionSelection) => {
  if ("targetId" in action || "targetIds" in action || "moveId" in action) {
    throw new RangeError(`${action.command} action must not include target or move fields.`);
  }
};

const requireCombatant = (state: BattleState, instanceId: FoodInstanceId, label: string) => {
  const combatant = findCombatant(state, instanceId);
  if (!combatant) throw new RangeError(`${label} not found: ${String(instanceId)}.`);
  return combatant;
};

const requireMoveDefinition = (
  moveDefinitions: readonly MoveDefinition[],
  moveId: MoveId,
) => {
  const moveDefinition = moveDefinitions.find((move) => move.id === moveId);
  if (!moveDefinition) throw new RangeError(`MoveDefinition not found: ${String(moveId)}.`);
  return moveDefinition;
};

const getActiveEnemies = (state: BattleState, actor: BattleCombatantState) =>
  (actor.side === "player" ? state.enemyCombatants : state.playerCombatants).filter((combatant) => !isResting(combatant));

const getActiveAllies = (state: BattleState, actor: BattleCombatantState) =>
  (actor.side === "player" ? state.playerCombatants : state.enemyCombatants).filter((combatant) => !isResting(combatant));

const getAllies = (state: BattleState, actor: BattleCombatantState) =>
  actor.side === "player" ? state.playerCombatants : state.enemyCombatants;

const getTargetCandidates = (
  state: BattleState,
  actor: BattleCombatantState,
  target: MoveTarget,
  includeRestingAllies = false,
) => {
  switch (target) {
    case "selectedEnemy":
    case "singleEnemy":
      return {
        targetIds: getActiveEnemies(state, actor).map((combatant) => combatant.instanceId),
        requiresExactSet: false,
        requiredCount: 1,
      };
    case "allEnemies":
      return {
        targetIds: getActiveEnemies(state, actor).map((combatant) => combatant.instanceId),
        requiresExactSet: true,
        requiredCount: undefined,
      };
    case "selectedAlly":
    case "singleAlly":
      return {
        targetIds: (includeRestingAllies ? getAllies(state, actor) : getActiveAllies(state, actor)).map((combatant) => combatant.instanceId),
        requiresExactSet: false,
        requiredCount: 1,
      };
    case "allAllies":
      return {
        targetIds: (includeRestingAllies ? getAllies(state, actor) : getActiveAllies(state, actor)).map((combatant) => combatant.instanceId),
        requiresExactSet: true,
        requiredCount: undefined,
      };
    case "self":
      return {
        targetIds: [actor.instanceId],
        requiresExactSet: true,
        requiredCount: 1,
      };
  }
};

const assertTargetIdsMatch = (
  state: BattleState,
  actor: BattleCombatantState,
  targetIds: readonly FoodInstanceId[],
  target: MoveTarget,
  includeRestingAllies = false,
) => {
  const candidates = getTargetCandidates(state, actor, target, includeRestingAllies);
  const candidateSet = new Set(candidates.targetIds);

  if (candidates.requiredCount !== undefined && targetIds.length !== candidates.requiredCount) {
    throw new RangeError(`${target} requires exactly ${candidates.requiredCount} target(s).`);
  }

  for (const targetId of targetIds) {
    if (!candidateSet.has(targetId)) {
      throw new RangeError(`Invalid target for ${target}: ${String(targetId)}.`);
    }
  }

  if (candidates.requiresExactSet) {
    if (targetIds.length !== candidates.targetIds.length) {
      throw new RangeError(`${target} requires all valid targets.`);
    }

    const targetSet = new Set(targetIds);
    for (const candidateId of candidates.targetIds) {
      if (!targetSet.has(candidateId)) {
        throw new RangeError(`${target} is missing required target: ${String(candidateId)}.`);
      }
    }
  }
};

const assertSelectableActor = (state: BattleState, action: BattleActionSelection) => {
  if (state.phase !== "command-selection") {
    throw new RangeError("Player actions can only be selected during command-selection phase.");
  }

  const actor = requireCombatant(state, action.actorId, "Actor");
  if (actor.side !== "player") {
    throw new RangeError("Only player combatants can select player actions.");
  }

  if (isResting(actor)) {
    throw new RangeError("Resting combatants cannot select actions.");
  }

  const nextActor = getNextPlayerCombatantToSelect(state);
  if (!nextActor || nextActor.instanceId !== actor.instanceId) {
    throw new RangeError("Action actor does not match the next selectable player combatant.");
  }

  if (state.selectedActions.some((selectedAction) => selectedAction.actorId === action.actorId)) {
    throw new RangeError(`Action is already selected for actor: ${String(action.actorId)}.`);
  }

  return actor;
};

export const beginPlayerCommandSelection = (state: BattleState): BattleState => ({
  ...state,
  phase: "command-selection",
  currentSide: "player",
});

export const getNextPlayerCombatantToSelect = (state: BattleState): BattleCombatantState | null => {
  const selectedActorIds = getSelectedPlayerActorIds(state);
  return getActivePlayerCombatants(state).find((combatant) => !selectedActorIds.has(combatant.instanceId)) ?? null;
};

export const areAllPlayerActionsSelected = (state: BattleState) => {
  const activePlayerCombatants = getActivePlayerCombatants(state);
  const selectedActorIds = getSelectedPlayerActorIds(state);

  return activePlayerCombatants.every((combatant) => selectedActorIds.has(combatant.instanceId));
};

export const selectPlayerBattleAction = (
  state: BattleState,
  action: BattleActionSelection,
  moveDefinitions: readonly MoveDefinition[] = [],
): BattleState => {
  const actor = assertSelectableActor(state, action);

  if (action.command === "attack") {
    const target = requireCombatant(state, action.targetId, "Attack target");
    if (target.side !== "enemy") throw new RangeError("Attack target must be an enemy combatant.");
    if (isResting(target)) throw new RangeError("Attack target must not be resting.");
    assertTargetIdsMatch(state, actor, [action.targetId], "singleEnemy");
  }

  if (action.command === "guard") {
    assertNoExtraTargetFields(action);
  }

  if (action.command === "move") {
    if (!actor.knownMoveIds.includes(action.moveId)) {
      throw new RangeError(`Actor does not know move: ${String(action.moveId)}.`);
    }

    const moveDefinition = requireMoveDefinition(moveDefinitions, action.moveId);
    const unavailableReason = getMoveUnavailableReason(actor, moveDefinition);
    if (unavailableReason === "sp") {
      throw new RangeError(`Not enough SP for move: ${String(action.moveId)}.`);
    }
    if (unavailableReason === "oncePerBattle") {
      throw new RangeError(`Move is already used this battle: ${String(action.moveId)}.`);
    }
    if (unavailableReason === "cooldown") {
      throw new RangeError(`Move is cooling down: ${String(action.moveId)}.`);
    }

    const isReviveMove = normalizeMoveEffects(moveDefinition).some((effect) => effect.type === "revive");
    assertTargetIdsMatch(state, actor, action.targetIds, moveDefinition.target, isReviveMove);
  }

  if (action.command === "surrender") {
    assertNoExtraTargetFields(action);
    if (state.battleType !== "normal") {
      throw new RangeError("Surrender can only be selected in normal battles.");
    }
  }

  return {
    ...state,
    selectedActions: [...state.selectedActions, action],
  };
};

export const removeLastPlayerBattleAction = (state: BattleState): BattleState => {
  let lastPlayerActionIndex = -1;
  for (let index = state.selectedActions.length - 1; index >= 0; index -= 1) {
    if (isPlayerAction(state, state.selectedActions[index])) {
      lastPlayerActionIndex = index;
      break;
    }
  }

  if (lastPlayerActionIndex < 0) return state;

  return {
    ...state,
    selectedActions: state.selectedActions.filter((_, index) => index !== lastPlayerActionIndex),
  };
};
