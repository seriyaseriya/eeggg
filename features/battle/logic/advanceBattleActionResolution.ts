import type { BattleActionQueue, BattleActionQueueEntry, BattleActionSelection, BattleState, MoveDefinition } from "@/features/battle/types";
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

export type AdvanceBattleActionResolutionInput = {
  state: BattleState;
  queue: BattleActionQueue;
  moveDefinitions?: readonly MoveDefinition[];
  hitRoll?: number;
  damageRoll?: number;
  damageRolls?: readonly number[];
  effectChanceRolls?: readonly number[];
  randomRolls?: readonly number[];
};

export type AdvanceBattleActionResolutionResult = {
  state: BattleState;
  remainingQueue: BattleActionQueue;
  resolvedAction: BattleActionQueueEntry;
};

export type EndBattleActionResolutionTurnInput = {
  state: BattleState;
};

export type CanResolveQueuedBattleActionInput = {
  state: BattleState;
  action: BattleActionSelection;
  moveDefinitions?: readonly MoveDefinition[];
};

const getAllCombatants = (state: BattleState) => [...state.playerCombatants, ...state.enemyCombatants];

const findCombatant = (state: BattleState, actorId: BattleActionSelection["actorId"]) =>
  getAllCombatants(state).find((combatant) => combatant.instanceId === actorId);

const findTargetCombatants = (state: BattleState, action: BattleActionSelection) => {
  if (action.command === "attack") {
    const target = findCombatant(state, action.targetId);
    return target ? [target] : [];
  }

  if (action.command === "move") {
    return action.targetIds
      .map((targetId) => findCombatant(state, targetId))
      .filter((combatant): combatant is NonNullable<ReturnType<typeof findCombatant>> => combatant !== undefined);
  }

  return [];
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

const assertActionResolutionPhase = (state: BattleState) => {
  if (state.phase !== "action-resolution") {
    throw new RangeError("Queued battle actions can only be advanced during action-resolution phase.");
  }
};

const assertQueueEntryActorMatchesAction = (entry: BattleActionQueueEntry) => {
  if (entry.actorId !== entry.action.actorId) {
    throw new RangeError("QueueEntry.actorId must match action.actorId.");
  }
};

export const canResolveQueuedBattleAction = ({
  state,
  action,
  moveDefinitions,
}: CanResolveQueuedBattleActionInput): boolean => {
  assertActionResolutionPhase(state);

  const actor = findCombatant(state, action.actorId);
  if (!actor) {
    throw new RangeError(`Queued action actor not found: ${String(action.actorId)}.`);
  }

  if (actor.rest.isResting) {
    return false;
  }

  if (action.command === "move" && moveDefinitions) {
    const move = moveDefinitions.find((definition) => definition.id === action.moveId);
    if (move && normalizeMoveEffects(move).some((effect) => effect.type === "revive")) return true;
  }

  return !findTargetCombatants(state, action).some((target) => target.rest.isResting);
};

const skipQueuedBattleAction = (state: BattleState, queue: BattleActionQueue) => ({
  state,
  remainingQueue: queue.slice(1).map(copyQueueEntry),
  resolvedAction: copyQueueEntry(queue[0]),
});

export const advanceBattleActionResolution = ({
  state,
  queue,
  moveDefinitions,
  hitRoll,
  damageRoll,
  damageRolls,
  effectChanceRolls,
  randomRolls,
}: AdvanceBattleActionResolutionInput): AdvanceBattleActionResolutionResult => {
  const nextEntry = queue[0];

  if (nextEntry) {
    assertQueueEntryActorMatchesAction(nextEntry);

    if (!canResolveQueuedBattleAction({ state, action: nextEntry.action, moveDefinitions })) {
      return skipQueuedBattleAction(state, queue);
    }
  }

  const resolved = resolveNextBattleAction({
    state,
    queue,
    moveDefinitions,
    hitRoll,
    damageRoll,
    damageRolls,
    effectChanceRolls,
    randomRolls,
  });
  const stateAfterResultEvaluation = evaluateAndApplyBattleResult(resolved.state);
  const battleResultLogs = createBattleResultBattleLogEntries({
    previousResult: resolved.state.result,
    nextResult: stateAfterResultEvaluation.result,
  });

  return {
    state:
      battleResultLogs.length > 0
        ? applyBattleLogEntries(stateAfterResultEvaluation, battleResultLogs)
        : stateAfterResultEvaluation,
    remainingQueue: resolved.remainingQueue.map(copyQueueEntry),
    resolvedAction: copyQueueEntry(resolved.resolvedAction),
  };
};

export const endBattleActionResolutionTurn = ({ state }: EndBattleActionResolutionTurnInput): BattleState => {
  const stateAfterTurnEnd = endBattleTurn({ state });
  const turnEndLogs = [
    ...createExpiredStatStageBattleLogEntries(state, stateAfterTurnEnd),
    ...createExpiredEvasionUpBattleLogEntries(state, stateAfterTurnEnd),
    ...createRegenerationBattleLogEntries(state, stateAfterTurnEnd),
    ...createRestRecoveredBattleLogEntries(state, stateAfterTurnEnd),
  ];

  return applyBattleLogEntries(stateAfterTurnEnd, turnEndLogs);
};
