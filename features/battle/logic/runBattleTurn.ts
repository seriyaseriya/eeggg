import type { BattleActionQueue, BattleActionQueueEntry, BattleActionSelection, BattleState, MoveDefinition, MoveEffect } from "@/features/battle/types";
import {
  applyBattleLogEntries,
  createBattleResultBattleLogEntries,
  createExpiredEvasionUpBattleLogEntries,
  createExpiredStatStageBattleLogEntries,
  createRegenerationBattleLogEntries,
  createRestRecoveredBattleLogEntries,
} from "@/features/battle/logic/battleLog";
import { endBattleTurn } from "@/features/battle/logic/endBattleTurn";
import { evaluateAndApplyBattleResult } from "@/features/battle/logic/evaluateBattleResult";
import { normalizeMoveEffects } from "@/features/battle/logic/moveEffects";
import { resolveNextBattleAction } from "@/features/battle/logic/resolveNextBattleAction";

export type RunBattleTurnInput = {
  state: BattleState;
  queue: BattleActionQueue;
  moveDefinitions?: readonly MoveDefinition[];
  random: {
    hitRolls: readonly number[];
    damageRolls: readonly number[];
    effectChanceRolls?: readonly number[];
    randomRolls?: readonly number[];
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
  return normalizeMoveEffects(move).some(effectRequiresDamageRoll);
};

const effectRequiresDamageRoll = (effect: MoveEffect): boolean => {
  if (effect.type === "damage" || effect.type === "multiHit") return true;
  if (effect.type === "conditional") {
    return [...(effect.effects ?? []), ...(effect.whenTrue ?? []), ...(effect.whenFalse ?? [])].some(effectRequiresDamageRoll);
  }
  if (effect.type === "randomChoice") return effect.choices.some((choice) => choice.some(effectRequiresDamageRoll));
  if (effect.type === "randomPick") return effect.pool.some((choice) => choice.some(effectRequiresDamageRoll));
  return false;
};

const getEffectDamageRollCount = (effect: MoveEffect, targetCount: number): number => {
  if (effect.type === "damage") return targetCount;
  if (effect.type === "multiHit") return (effect.maxHits ?? effect.minHits) * targetCount;
  if (effect.type === "conditional") {
    const trueCount = [...(effect.effects ?? []), ...(effect.whenTrue ?? [])].reduce(
      (total, nestedEffect) => total + getEffectDamageRollCount(nestedEffect, targetCount),
      0,
    );
    const falseCount = (effect.whenFalse ?? []).reduce(
      (total, nestedEffect) => total + getEffectDamageRollCount(nestedEffect, targetCount),
      0,
    );
    return Math.max(trueCount, falseCount);
  }
  if (effect.type === "randomChoice") {
    return Math.max(0, ...effect.choices.map((choice) =>
      choice.reduce((total, nestedEffect) => total + getEffectDamageRollCount(nestedEffect, targetCount), 0),
    ));
  }
  if (effect.type === "randomPick") {
    const maxPoolCount = Math.max(0, ...effect.pool.map((choice) =>
      choice.reduce((total, nestedEffect) => total + getEffectDamageRollCount(nestedEffect, targetCount), 0),
    ));
    return maxPoolCount * effect.count;
  }
  return 0;
};

const getActionDamageRollCount = (
  action: BattleActionSelection,
  moveDefinitions: readonly MoveDefinition[] | undefined,
) => {
  if (action.command === "attack") return 1;
  if (action.command !== "move") return 0;
  const definitions = requireMoveDefinitions(moveDefinitions);
  const move = requireMoveDefinition(definitions, action);
  const targetCount = Math.max(1, action.targetIds.length);
  return Math.max(
    1,
    normalizeMoveEffects(move).reduce(
      (total, effect) => total + getEffectDamageRollCount(effect, targetCount),
      0,
    ),
  );
};

const getEffectChanceRollCount = (effect: MoveEffect): number => {
  const ownChance = effect.chance === undefined || effect.chance === 1 ? 0 : 1;
  if (effect.type === "conditional") {
    return ownChance + [...(effect.effects ?? []), ...(effect.whenTrue ?? []), ...(effect.whenFalse ?? [])].reduce(
      (total, nestedEffect) => total + getEffectChanceRollCount(nestedEffect),
      0,
    );
  }
  if (effect.type === "randomChoice") {
    return ownChance + Math.max(0, ...effect.choices.map((choice) =>
      choice.reduce((total, nestedEffect) => total + getEffectChanceRollCount(nestedEffect), 0),
    ));
  }
  if (effect.type === "randomPick") {
    return ownChance + effect.pool.reduce(
      (total, choice) => total + choice.reduce((choiceTotal, nestedEffect) => choiceTotal + getEffectChanceRollCount(nestedEffect), 0),
      0,
    );
  }
  return ownChance;
};

const getEffectRandomRollCount = (effect: MoveEffect): number => {
  if (effect.type === "multiHit") return effect.maxHits === undefined ? 0 : 1;
  if (effect.type === "randomChoice") {
    return 1 + Math.max(0, ...effect.choices.map((choice) =>
      choice.reduce((total, nestedEffect) => total + getEffectRandomRollCount(nestedEffect), 0),
    ));
  }
  if (effect.type === "randomPick") {
    return effect.count + effect.pool.reduce(
      (total, choice) => total + choice.reduce((choiceTotal, nestedEffect) => choiceTotal + getEffectRandomRollCount(nestedEffect), 0),
      0,
    );
  }
  if (effect.type === "conditional") {
    return [...(effect.effects ?? []), ...(effect.whenTrue ?? []), ...(effect.whenFalse ?? [])].reduce(
      (total, nestedEffect) => total + getEffectRandomRollCount(nestedEffect),
      0,
    );
  }
  return 0;
};

const getActionEffectRollCounts = (
  action: BattleActionSelection,
  moveDefinitions: readonly MoveDefinition[] | undefined,
) => {
  if (action.command !== "move") return { chance: 0, random: 0 };
  const definitions = requireMoveDefinitions(moveDefinitions);
  const move = requireMoveDefinition(definitions, action);
  return normalizeMoveEffects(move).reduce(
    (totals, effect) => ({
      chance: totals.chance + getEffectChanceRollCount(effect),
      random: totals.random + getEffectRandomRollCount(effect),
    }),
    { chance: 0, random: 0 },
  );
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
  let effectChanceRollIndex = 0;
  let randomRollIndex = 0;

  while (currentQueue.length > 0) {
    const nextAction = currentQueue[0].action;
    const needsRandom = actionRequiresRandom(nextAction, moveDefinitions);
    const damageRollCount = needsRandom ? getActionDamageRollCount(nextAction, moveDefinitions) : 0;
    const effectRollCounts = getActionEffectRollCounts(nextAction, moveDefinitions);
    const hitRoll = needsRandom ? requireRoll(random.hitRolls, hitRollIndex, "hitRolls") : undefined;
    const damageRoll = needsRandom ? requireRoll(random.damageRolls, damageRollIndex, "damageRolls") : undefined;
    const resolved = resolveNextBattleAction({
      state: currentState,
      queue: currentQueue,
      moveDefinitions,
      hitRoll,
      damageRoll,
      damageRolls: needsRandom
        ? random.damageRolls.slice(damageRollIndex, damageRollIndex + damageRollCount)
        : undefined,
      effectChanceRolls: random.effectChanceRolls?.slice(
        effectChanceRollIndex,
        effectChanceRollIndex + effectRollCounts.chance,
      ),
      randomRolls: random.randomRolls?.slice(randomRollIndex, randomRollIndex + effectRollCounts.random),
    });

    if (needsRandom) {
      hitRollIndex += 1;
      damageRollIndex += damageRollCount;
    }
    effectChanceRollIndex += effectRollCounts.chance;
    randomRollIndex += effectRollCounts.random;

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
    ...createRegenerationBattleLogEntries(currentState, stateAfterTurnEnd),
    ...createRestRecoveredBattleLogEntries(currentState, stateAfterTurnEnd),
  ];

  return {
    state: applyBattleLogEntries(stateAfterTurnEnd, turnEndLogs),
    remainingQueue: [],
    resolvedActions,
  };
};
