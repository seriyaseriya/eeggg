import type { BattleActionQueue, BattleActionQueueEntry, BattleActionSelection, BattleState, MoveDefinition } from "@/features/battle/types";
import {
  applyBattleLogEntries,
  createBattleResultBattleLogEntries,
  createExpiredEvasionUpBattleLogEntries,
  createExpiredStatStageBattleLogEntries,
  createRestRecoveredBattleLogEntries,
} from "@/features/battle/logic/battleLog";
import { endBattleTurn } from "@/features/battle/logic/endBattleTurn";
import { evaluateAndApplyBattleResult } from "@/features/battle/logic/evaluateBattleResult";
import { getMoveEffectCategory } from "@/features/battle/logic/getMoveEffectCategory";
import { resolveNextBattleAction } from "@/features/battle/logic/resolveNextBattleAction";

export type RunBattleTurnInput = {
  state: BattleState;
  queue: BattleActionQueue;
  moveDefinitions?: readonly MoveDefinition[];
  random: {
    hitRolls: readonly number[];
    damageRolls: readonly number[];
  };
};

export type RunBattleTurnResult = {
  state: BattleState;
  remainingQueue: BattleActionQueue;
  resolvedActions: BattleActionQueueEntry[];
};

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

const copyQueueEntry = (entry: BattleActionQueueEntry): BattleActionQueueEntry => ({
  actorId: entry.actorId,
  action: copyAction(entry.action),
});

const assertQueue = (queue: BattleActionQueue) => {
  if (queue.length < 1) {
    throw new RangeError("Battle turn queue must contain at least one action.");
  }
};

const requireRoll = (rolls: readonly number[], index: number, label: string) => {
  const value = rolls[index];
  if (value === undefined) {
    throw new RangeError(`${label}[${index}] is required for queued action resolution.`);
  }
  return value;
};

const requireMoveDefinitions = (moveDefinitions: readonly MoveDefinition[] | undefined) => {
  if (!moveDefinitions) {
    throw new RangeError("moveDefinitions are required for move actions.");
  }

  return moveDefinitions;
};

const requireMoveDefinition = (moveDefinitions: readonly MoveDefinition[], action: BattleActionSelection) => {
  if (action.command !== "move") {
    throw new RangeError(`Unsupported battle action command: ${action.command}.`);
  }

  const move = moveDefinitions.find((moveDefinition) => moveDefinition.id === action.moveId);
  if (!move) {
    throw new RangeError(`MoveDefinition not found: ${String(action.moveId)}.`);
  }

  return move;
};

const actionRequiresRandom = (
  action: BattleActionSelection,
  moveDefinitions: readonly MoveDefinition[] | undefined,
) => {
  if (action.command === "attack") return true;
  if (action.command !== "move") return false;

  const definitions = requireMoveDefinitions(moveDefinitions);
  const move = requireMoveDefinition(definitions, action);
  return getMoveEffectCategory(move) === "damage";
};

export const runBattleTurn = ({
  state,
  queue,
  moveDefinitions,
  random,
}: RunBattleTurnInput): RunBattleTurnResult => {
  assertQueue(queue);

  let currentState = state;
  let currentQueue = queue.map(copyQueueEntry);
  const resolvedActions: BattleActionQueueEntry[] = [];
  let hitRollIndex = 0;
  let damageRollIndex = 0;

  while (currentQueue.length > 0) {
    const nextAction = currentQueue[0].action;
    const needsRandom = actionRequiresRandom(nextAction, moveDefinitions);
    const hitRoll = needsRandom ? requireRoll(random.hitRolls, hitRollIndex, "hitRolls") : undefined;
    const damageRoll = needsRandom ? requireRoll(random.damageRolls, damageRollIndex, "damageRolls") : undefined;
    const resolved = resolveNextBattleAction({
      state: currentState,
      queue: currentQueue,
      moveDefinitions,
      hitRoll,
      damageRoll,
    });

    if (needsRandom) {
      hitRollIndex += 1;
      damageRollIndex += 1;
    }

    const stateAfterResultEvaluation = evaluateAndApplyBattleResult(resolved.state);
    const battleResultLogs = createBattleResultBattleLogEntries({
      previousResult: resolved.state.result,
      nextResult: stateAfterResultEvaluation.result,
    });
    const stateAfterResultLogs =
      battleResultLogs.length > 0
        ? applyBattleLogEntries(stateAfterResultEvaluation, battleResultLogs)
        : stateAfterResultEvaluation;
    resolvedActions.push(copyQueueEntry(resolved.resolvedAction));
    currentQueue = resolved.remainingQueue.map(copyQueueEntry);
    currentState = stateAfterResultLogs;

    if (currentState.result.status !== "ongoing") {
      return {
        state: currentState,
        remainingQueue: currentQueue,
        resolvedActions,
      };
    }
  }

  const stateAfterTurnEnd = endBattleTurn({ state: currentState });
  const turnEndLogs = [
    ...createExpiredStatStageBattleLogEntries(currentState, stateAfterTurnEnd),
    ...createExpiredEvasionUpBattleLogEntries(currentState, stateAfterTurnEnd),
    ...createRestRecoveredBattleLogEntries(currentState, stateAfterTurnEnd),
  ];

  return {
    state: applyBattleLogEntries(stateAfterTurnEnd, turnEndLogs),
    remainingQueue: [],
    resolvedActions,
  };
};
