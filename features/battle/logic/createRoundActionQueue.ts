import type {
  BattleActionQueue,
  BattleActionQueueEntry,
  BattleActionSelection,
  BattleSide,
  BattleState,
} from "@/features/battle/types";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type CreateEnemyBattleActionQueueInput = {
  state: BattleState;
  enemyActions: readonly BattleActionSelection[];
};

export type MergeBattleActionQueuesInput = {
  firstSide: BattleSide;
  playerQueue: readonly BattleActionQueueEntry[];
  enemyQueue: readonly BattleActionQueueEntry[];
};

export type CreateRoundActionQueueInput = {
  state: BattleState;
  playerQueue: readonly BattleActionQueueEntry[];
  enemyActions: readonly BattleActionSelection[];
};

const isActionableEnemy = (combatant: BattleState["enemyCombatants"][number]) =>
  combatant.currentHp >= 1 && !combatant.rest.isResting;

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

const assertQueueEntryMatchesAction = (entry: BattleActionQueueEntry) => {
  if (entry.actorId !== entry.action.actorId) {
    throw new RangeError("Battle action queue entry actorId must match action actorId.");
  }
};

const copyQueueEntry = (entry: BattleActionQueueEntry): BattleActionQueueEntry => {
  assertQueueEntryMatchesAction(entry);

  return {
    actorId: entry.actorId,
    action: copyAction(entry.action),
  };
};

const assertFirstSide = (firstSide: BattleSide) => {
  if (firstSide !== "player" && firstSide !== "enemy") {
    throw new RangeError(`Unsupported firstSide: ${String(firstSide)}.`);
  }
};

const createEnemyCombatantsById = (state: BattleState) =>
  new Map<FoodInstanceId, BattleState["enemyCombatants"][number]>(
    state.enemyCombatants.map((combatant) => [combatant.instanceId, combatant]),
  );

const createEnemyActionsByActorId = (
  state: BattleState,
  enemyActions: readonly BattleActionSelection[],
) => {
  const enemyCombatantsById = createEnemyCombatantsById(state);
  const enemyActionsByActorId = new Map<FoodInstanceId, BattleActionSelection>();

  for (const action of enemyActions) {
    const actor = enemyCombatantsById.get(action.actorId);
    if (!actor) {
      throw new RangeError(`Enemy action actor not found: ${String(action.actorId)}.`);
    }

    if (!isActionableEnemy(actor)) {
      throw new RangeError(`Enemy action actor is not actionable: ${String(action.actorId)}.`);
    }

    if (enemyActionsByActorId.has(action.actorId)) {
      throw new RangeError(`Duplicate enemy action actor: ${String(action.actorId)}.`);
    }

    enemyActionsByActorId.set(action.actorId, action);
  }

  return enemyActionsByActorId;
};

export const createEnemyBattleActionQueue = ({
  state,
  enemyActions,
}: CreateEnemyBattleActionQueueInput): BattleActionQueue => {
  const enemyActionsByActorId = createEnemyActionsByActorId(state, enemyActions);
  const queue: BattleActionQueue = [];

  for (const combatant of state.enemyCombatants) {
    if (!isActionableEnemy(combatant)) continue;

    const action = enemyActionsByActorId.get(combatant.instanceId);
    if (!action) {
      throw new RangeError(`Missing enemy action for combatant: ${String(combatant.instanceId)}.`);
    }

    queue.push({
      actorId: combatant.instanceId,
      action: copyAction(action),
    });
  }

  return queue;
};

export const mergeBattleActionQueues = ({
  firstSide,
  playerQueue,
  enemyQueue,
}: MergeBattleActionQueuesInput): BattleActionQueue => {
  assertFirstSide(firstSide);

  const copiedPlayerQueue = playerQueue.map(copyQueueEntry);
  const copiedEnemyQueue = enemyQueue.map(copyQueueEntry);

  return firstSide === "player"
    ? [...copiedPlayerQueue, ...copiedEnemyQueue]
    : [...copiedEnemyQueue, ...copiedPlayerQueue];
};

export const createRoundActionQueue = ({
  state,
  playerQueue,
  enemyActions,
}: CreateRoundActionQueueInput): BattleActionQueue =>
  mergeBattleActionQueues({
    firstSide: state.firstSide,
    playerQueue,
    enemyQueue: createEnemyBattleActionQueue({
      state,
      enemyActions,
    }),
  });
