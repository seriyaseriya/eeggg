import type {
  BattleActionQueue,
  BattleActionSelection,
  BattleCombatantState,
  BattlePhase,
  BattleState,
} from "@/features/battle/types";
import type { FoodInstanceId } from "@/features/game/types/ids";

const QUEUE_CREATABLE_PHASES: BattlePhase[] = ["command-selection", "action-resolution"];

const isResting = (combatant: BattleCombatantState) => combatant.rest.isResting;

const getAllCombatants = (state: BattleState) => [...state.playerCombatants, ...state.enemyCombatants];

const copyAction = (action: BattleActionSelection): BattleActionSelection => {
  if (action.command === "attack") {
    return {
      command: "attack",
      actorId: action.actorId,
      targetId: action.targetId,
    };
  }

  if (action.command === "guard") {
    return {
      command: "guard",
      actorId: action.actorId,
    };
  }

  if (action.command === "move") {
    return {
      command: "move",
      actorId: action.actorId,
      moveId: action.moveId,
      targetIds: [...action.targetIds],
    };
  }

  return {
    command: "surrender",
    actorId: action.actorId,
  };
};

const assertQueueCreatablePhase = (phase: BattleState["phase"]) => {
  if (!QUEUE_CREATABLE_PHASES.includes(phase)) {
    throw new RangeError(`Battle action queue cannot be created during ${phase} phase.`);
  }
};

const createCombatantsById = (state: BattleState) =>
  new Map(getAllCombatants(state).map((combatant) => [combatant.instanceId, combatant]));

const createSelectedActionsByActorId = (
  state: BattleState,
  combatantsById: ReadonlyMap<FoodInstanceId, BattleCombatantState>,
) => {
  const selectedActionsByActorId = new Map<FoodInstanceId, BattleActionSelection>();

  for (const action of state.selectedActions) {
    const actor = combatantsById.get(action.actorId);
    if (!actor) {
      throw new RangeError(`Selected action actor not found: ${String(action.actorId)}.`);
    }

    if (actor.side !== "player") {
      throw new RangeError(`Enemy actions are not supported in player action queue: ${String(action.actorId)}.`);
    }

    if (selectedActionsByActorId.has(action.actorId)) {
      throw new RangeError(`Duplicate selected action actor: ${String(action.actorId)}.`);
    }

    selectedActionsByActorId.set(action.actorId, action);
  }

  return selectedActionsByActorId;
};

export const createBattleActionQueue = (state: BattleState): BattleActionQueue => {
  assertQueueCreatablePhase(state.phase);

  const combatantsById = createCombatantsById(state);
  const selectedActionsByActorId = createSelectedActionsByActorId(state, combatantsById);
  const queue: BattleActionQueue = [];

  for (const combatant of state.playerCombatants) {
    if (isResting(combatant)) continue;

    const action = selectedActionsByActorId.get(combatant.instanceId);
    if (!action) {
      throw new RangeError(`Missing selected action for player combatant: ${String(combatant.instanceId)}.`);
    }

    queue.push({
      actorId: combatant.instanceId,
      action: copyAction(action),
    });
  }

  return queue;
};
