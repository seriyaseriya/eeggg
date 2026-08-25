import type {
  BattleActionQueue,
  BattleActionQueueEntry,
  BattleActionSelection,
  BattleSide,
  BattleState,
  MoveDefinition,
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
  moveDefinitions?: readonly MoveDefinition[];
};

export type CreateRoundActionQueueInput = {
  state: BattleState;
  playerQueue: readonly BattleActionQueueEntry[];
  enemyActions: readonly BattleActionSelection[];
  moveDefinitions?: readonly MoveDefinition[];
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

const getActionPriority = (
  action: BattleActionSelection,
  moveDefinitions?: readonly MoveDefinition[],
) => {
  if (action.command !== "move") return 0;
  const move = moveDefinitions?.find((definition) => definition.id === action.moveId);
  return move?.priority ?? 0;
};

const sortQueueByPriority = (
  queue: readonly BattleActionQueueEntry[],
  moveDefinitions?: readonly MoveDefinition[],
): BattleActionQueue =>
  queue
    .map((entry, index) => ({
      entry,
      index,
      priority: getActionPriority(entry.action, moveDefinitions),
    }))
    .sort((left, right) => right.priority - left.priority || left.index - right.index)
    .map(({ entry }) => copyQueueEntry(entry));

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
  moveDefinitions,
}: MergeBattleActionQueuesInput): BattleActionQueue => {
  assertFirstSide(firstSide);

  const copiedPlayerQueue = playerQueue.map(copyQueueEntry);
  const copiedEnemyQueue = enemyQueue.map(copyQueueEntry);

  const merged = firstSide === "player"
    ? [...copiedPlayerQueue, ...copiedEnemyQueue]
    : [...copiedEnemyQueue, ...copiedPlayerQueue];

  return sortQueueByPriority(merged, moveDefinitions);
};

export const createRoundActionQueue = ({
  state,
  playerQueue,
  enemyActions,
  moveDefinitions,
}: CreateRoundActionQueueInput): BattleActionQueue =>
  mergeBattleActionQueues({
    firstSide: state.firstSide,
    playerQueue,
    moveDefinitions,
    enemyQueue: createEnemyBattleActionQueue({
      state,
      enemyActions,
    }),
  });
