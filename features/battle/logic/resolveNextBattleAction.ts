import type {
  BattleActionQueue,
  BattleActionQueueEntry,
  BattleActionSelection,
  BattleCombatantState,
  MoveDefinition,
  BattleState,
} from "@/features/battle/types";
import { applyGuardAction } from "@/features/battle/logic/applyGuardAction";
import { applyMoveSpCost } from "@/features/battle/logic/applyMoveSpCost";
import { applyNormalAttackResult } from "@/features/battle/logic/applyNormalAttackResult";
import { applyBattleSurrenderResult } from "@/features/battle/logic/applyBattleSurrenderResult";
import {
  applyBattleLogEntries,
  createGuardStartedBattleLogEntry,
  createSurrenderedBattleLogEntry,
  createNormalAttackBattleLogEntries,
} from "@/features/battle/logic/battleLog";
import { calculateNormalAttack } from "@/features/battle/logic/calculateNormalAttack";
import { resolveMoveEffects } from "@/features/battle/logic/resolveMoveEffects";
import {
  getEffectiveAttributes,
  getReactiveStatuses,
} from "@/features/battle/logic/battleStatuses";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type ResolveNextBattleActionInput = {
  state: BattleState;
  queue: BattleActionQueue;
  moveDefinitions?: readonly MoveDefinition[];
  hitRoll?: number;
  damageRoll?: number;
  damageRolls?: readonly number[];
  effectChanceRolls?: readonly number[];
  randomRolls?: readonly number[];
};

export type ResolveNextBattleActionResult = {
  state: BattleState;
  remainingQueue: BattleActionQueue;
  resolvedAction: BattleActionQueueEntry;
};

const getAllCombatants = (state: BattleState) => [...state.playerCombatants, ...state.enemyCombatants];

const findCombatant = (state: BattleState, instanceId: FoodInstanceId) =>
  getAllCombatants(state).find((combatant) => combatant.instanceId === instanceId);

const assertActionResolutionPhase = (state: BattleState) => {
  if (state.phase !== "action-resolution") {
    throw new RangeError("Battle actions can only be resolved during action-resolution phase.");
  }
};

const assertRoll = (value: number, label: string) => {
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError(`${label} must be 0 or greater and less than 1.`);
  }
};

const requireRoll = (value: number | undefined, label: string) => {
  if (value === undefined) {
    throw new RangeError(`${label} is required for attack actions.`);
  }

  assertRoll(value, label);
  return value;
};

const requireCombatant = (state: BattleState, instanceId: FoodInstanceId, label: string) => {
  const combatant = findCombatant(state, instanceId);
  if (!combatant) throw new RangeError(`${label} not found: ${String(instanceId)}.`);
  return combatant;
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

const assertQueueEntryMatchesAction = (entry: BattleActionQueueEntry) => {
  if (entry.actorId !== entry.action.actorId) {
    throw new RangeError("Battle action queue entry actorId must match action actorId.");
  }
};

const requireAttackTarget = (state: BattleState, action: BattleActionSelection): BattleCombatantState => {
  if (action.command !== "attack") {
    throw new RangeError(`Unsupported battle action command: ${action.command}.`);
  }

  return requireCombatant(state, action.targetId, "Battle action target");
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

const requireMoveTargets = (
  state: BattleState,
  action: BattleActionSelection,
  move: MoveDefinition,
): BattleCombatantState[] => {
  if (action.command !== "move") {
    throw new RangeError(`Unsupported battle action command: ${action.command}.`);
  }

  if (action.targetIds.length < 1) {
    throw new RangeError("Move actions must include at least one target.");
  }
  if (
    move.target === "singleEnemy" ||
    move.target === "selectedEnemy" ||
    move.target === "singleAlly" ||
    move.target === "selectedAlly" ||
    move.target === "self"
  ) {
    if (action.targetIds.length !== 1) {
      throw new RangeError("Single-target move actions must include exactly one target.");
    }
  }

  const targets = action.targetIds.map((targetId) => requireCombatant(state, targetId, "Battle move target"));
  const actor = requireCombatant(state, action.actorId, "Battle action actor");
  if (move.target === "self" && targets[0]?.instanceId !== actor.instanceId) {
    throw new RangeError("Self move actions must target the actor.");
  }
  return targets;
};

const assertGuardActionShape = (action: BattleActionSelection) => {
  if (action.command !== "guard") {
    throw new RangeError(`Unsupported battle action command: ${action.command}.`);
  }

  if ("targetId" in action || "targetIds" in action || "moveId" in action) {
    throw new RangeError("Guard actions must not include target or move fields.");
  }
};

const createResolvedResult = (
  state: BattleState,
  queue: BattleActionQueue,
  nextEntry: BattleActionQueueEntry,
): ResolveNextBattleActionResult => ({
  state,
  remainingQueue: queue.slice(1).map(copyQueueEntry),
  resolvedAction: copyQueueEntry(nextEntry),
});

export const resolveNextBattleAction = ({
  state,
  queue,
  moveDefinitions,
  hitRoll,
  damageRoll,
  damageRolls,
  effectChanceRolls,
  randomRolls,
}: ResolveNextBattleActionInput): ResolveNextBattleActionResult => {
  assertActionResolutionPhase(state);

  const nextEntry = queue[0];
  if (!nextEntry) {
    throw new RangeError("Battle action queue must contain at least one action.");
  }

  assertQueueEntryMatchesAction(nextEntry);

  if (nextEntry.action.command === "attack") {
    const actor = requireCombatant(state, nextEntry.actorId, "Battle action actor");
    const defender = requireAttackTarget(state, nextEntry.action);
    const normalAttackResult = calculateNormalAttack({
      attacker: actor,
      defender,
      attackAttribute: getEffectiveAttributes(actor)[0] ?? "none",
      defenderAttribute: getEffectiveAttributes(defender)[0] ?? "none",
      hitRoll: requireRoll(hitRoll, "hitRoll"),
      damageRoll: requireRoll(damageRoll, "damageRoll"),
    });
    const stateAfterAttack = applyNormalAttackResult({
      state,
      result: normalAttackResult,
    });

    let stateAfterReactive = stateAfterAttack;
    const reactiveLogs = [];
    if (normalAttackResult.evaded) {
      const updatedDefender = requireCombatant(stateAfterAttack, defender.instanceId, "Evading defender");
      for (const status of getReactiveStatuses(updatedDefender, "afterEvade")) {
        const resolvedReactive = resolveMoveEffects({
          state: stateAfterReactive,
          actorId: defender.instanceId,
          targetId: defender.instanceId,
          targetIds: [defender.instanceId],
          move: {
            id: status.moveId,
            name: "reactive",
            system: "common",
            attribute: "none",
            target: "self",
            role: "support",
            spCost: 0,
            accuracy: 100,
            effects: status.effects,
            isExclusive: false,
            description: "",
          } as unknown as MoveDefinition,
          shouldRecordMoveUse: false,
        });
        stateAfterReactive = resolvedReactive.state;
        reactiveLogs.push(...resolvedReactive.logEntries);
      }
    }

    return createResolvedResult(
      applyBattleLogEntries(stateAfterReactive, [
        ...createNormalAttackBattleLogEntries(normalAttackResult),
        ...reactiveLogs,
      ]),
      queue,
      nextEntry,
    );
  }

  if (nextEntry.action.command === "move") {
    const definitions = requireMoveDefinitions(moveDefinitions);
    const move = requireMoveDefinition(definitions, nextEntry.action);
    const stateAfterSpCost = applyMoveSpCost({
      state,
      actorId: nextEntry.action.actorId,
      moveId: nextEntry.action.moveId,
      moveDefinitions: definitions,
    });
    requireCombatant(stateAfterSpCost, nextEntry.actorId, "Battle action actor");
    const targets = requireMoveTargets(stateAfterSpCost, nextEntry.action, move);
    const selectedTarget = targets[0];
    if (!selectedTarget) throw new RangeError("Move actions must resolve at least one target.");
    const actedBeforeTarget = queue.slice(1).some((entry) => entry.actorId === selectedTarget.instanceId);
    const resolvedMoveEffects = resolveMoveEffects({
      state: stateAfterSpCost,
      actorId: nextEntry.actorId,
      targetId: selectedTarget.instanceId,
      targetIds: targets.map((target) => target.instanceId),
      move,
      hitRoll,
      damageRoll,
      damageRolls,
      effectChanceRolls,
      randomRolls,
      actedBeforeTarget,
    });
    return createResolvedResult(
      applyBattleLogEntries(resolvedMoveEffects.state, resolvedMoveEffects.logEntries),
      queue,
      nextEntry,
    );
  }

  if (nextEntry.action.command === "guard") {
    assertGuardActionShape(nextEntry.action);
    const guardedState = applyGuardAction({
      state,
      actorId: nextEntry.action.actorId,
    });

    return createResolvedResult(
      applyBattleLogEntries(guardedState, [
        createGuardStartedBattleLogEntry(nextEntry.action.actorId),
      ]),
      queue,
      nextEntry,
    );
  }

  if (nextEntry.action.command === "surrender") {
    const surrenderedState = applyBattleSurrenderResult({
      state,
      actorId: nextEntry.action.actorId,
    });

    return createResolvedResult(
      applyBattleLogEntries(surrenderedState, [createSurrenderedBattleLogEntry()]),
      queue,
      nextEntry,
    );
  }

  throw new RangeError("Unsupported battle action command.");
};
