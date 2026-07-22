import type {
  BattleActionQueue,
  BattleActionQueueEntry,
  BattleActionSelection,
  BattleCombatantState,
  MoveDefinition,
  BattleState,
} from "@/features/battle/types";
import { applyGuardAction } from "@/features/battle/logic/applyGuardAction";
import { applyMoveDamageResult } from "@/features/battle/logic/applyMoveDamageResult";
import { applyMoveHealResult } from "@/features/battle/logic/applyMoveHealResult";
import { applyMoveSpCost } from "@/features/battle/logic/applyMoveSpCost";
import { applyMoveStatStageResult } from "@/features/battle/logic/applyMoveStatStageResult";
import { applyMoveSupportResult } from "@/features/battle/logic/applyMoveSupportResult";
import { applyNormalAttackResult } from "@/features/battle/logic/applyNormalAttackResult";
import { applyBattleSurrenderResult } from "@/features/battle/logic/applyBattleSurrenderResult";
import {
  applyBattleLogEntries,
  createGuardStartedBattleLogEntry,
  createSurrenderedBattleLogEntry,
  createMoveEvasionUpBattleLogEntries,
  createMoveDamageBattleLogEntries,
  createMoveHealBattleLogEntries,
  createMoveSpRecoveryBattleLogEntries,
  createMoveStatStageBattleLogEntries,
  createNormalAttackBattleLogEntries,
} from "@/features/battle/logic/battleLog";
import { calculateMoveDamage } from "@/features/battle/logic/calculateMoveDamage";
import { calculateMoveHeal } from "@/features/battle/logic/calculateMoveHeal";
import { calculateMoveStatStage } from "@/features/battle/logic/calculateMoveStatStage";
import { calculateMoveSupport } from "@/features/battle/logic/calculateMoveSupport";
import { calculateNormalAttack } from "@/features/battle/logic/calculateNormalAttack";
import { getMoveEffectCategory, type MoveEffectCategory } from "@/features/battle/logic/getMoveEffectCategory";
import { getTypeEffectivenessAgainstAttributes } from "@/features/battle/logic/getTypeEffectivenessAgainstAttributes";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type ResolveNextBattleActionInput = {
  state: BattleState;
  queue: BattleActionQueue;
  moveDefinitions?: readonly MoveDefinition[];
  hitRoll?: number;
  damageRoll?: number;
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

const requireMoveTarget = (state: BattleState, action: BattleActionSelection): BattleCombatantState => {
  if (action.command !== "move") {
    throw new RangeError(`Unsupported battle action command: ${action.command}.`);
  }

  if (action.targetIds.length !== 1) {
    throw new RangeError("Move actions must include exactly one target.");
  }

  return requireCombatant(state, action.targetIds[0], "Battle move target");
};

const assertSupportedMoveCategory = (category: MoveEffectCategory) => {
  if (
    category !== "damage" &&
    category !== "heal" &&
    category !== "buff" &&
    category !== "debuff" &&
    category !== "support"
  ) {
    throw new RangeError(
      "resolveNextBattleAction currently supports only damage, heal, buff, debuff, and support moves.",
    );
  }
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
      hitRoll: requireRoll(hitRoll, "hitRoll"),
      damageRoll: requireRoll(damageRoll, "damageRoll"),
    });
    const stateAfterAttack = applyNormalAttackResult({
      state,
      result: normalAttackResult,
    });

    return createResolvedResult(
      applyBattleLogEntries(stateAfterAttack, createNormalAttackBattleLogEntries(normalAttackResult)),
      queue,
      nextEntry,
    );
  }

  if (nextEntry.action.command === "move") {
    const definitions = requireMoveDefinitions(moveDefinitions);
    const move = requireMoveDefinition(definitions, nextEntry.action);
    const category = getMoveEffectCategory(move);
    assertSupportedMoveCategory(category);
    const stateAfterSpCost = applyMoveSpCost({
      state,
      actorId: nextEntry.action.actorId,
      moveId: nextEntry.action.moveId,
      moveDefinitions: definitions,
    });
    const actor = requireCombatant(stateAfterSpCost, nextEntry.actorId, "Battle action actor");
    const target = requireMoveTarget(stateAfterSpCost, nextEntry.action);

    if (category === "damage") {
      const typeEffectiveness = getTypeEffectivenessAgainstAttributes(move.attribute, target.attributes);
      const moveDamageResult = calculateMoveDamage({
        attacker: actor,
        defender: target,
        move,
        typeEffectiveness,
        hitRoll: requireRoll(hitRoll, "hitRoll"),
        damageRoll: requireRoll(damageRoll, "damageRoll"),
      });
      const stateAfterMoveDamage = applyMoveDamageResult({
        state: stateAfterSpCost,
        result: moveDamageResult,
      });

      return createResolvedResult(
        applyBattleLogEntries(stateAfterMoveDamage, createMoveDamageBattleLogEntries(moveDamageResult)),
        queue,
        nextEntry,
      );
    }

    if (category === "heal") {
      const moveHealResult = calculateMoveHeal({
        actor,
        target,
        move,
      });
      const stateAfterMoveHeal = applyMoveHealResult({
        state: stateAfterSpCost,
        result: moveHealResult,
      });

      return createResolvedResult(
        applyBattleLogEntries(stateAfterMoveHeal, createMoveHealBattleLogEntries(moveHealResult)),
        queue,
        nextEntry,
      );
    }

    if (category === "support") {
      const moveSupportResult = calculateMoveSupport({
        actor,
        target,
        move,
      });
      const stateAfterMoveSupport = applyMoveSupportResult({
        state: stateAfterSpCost,
        result: moveSupportResult,
      });

      if (moveSupportResult.kind === "spRecovery") {
        return createResolvedResult(
          applyBattleLogEntries(
            stateAfterMoveSupport,
            createMoveSpRecoveryBattleLogEntries(moveSupportResult),
          ),
          queue,
          nextEntry,
        );
      }

      return createResolvedResult(
        applyBattleLogEntries(
          stateAfterMoveSupport,
          createMoveEvasionUpBattleLogEntries(moveSupportResult),
        ),
        queue,
        nextEntry,
      );
    }

    const moveStatStageResult = calculateMoveStatStage({
      actor,
      target,
      move,
    });
    const stateAfterMoveStatStage = applyMoveStatStageResult({
      state: stateAfterSpCost,
      result: moveStatStageResult,
    });

    return createResolvedResult(
      applyBattleLogEntries(
        stateAfterMoveStatStage,
        createMoveStatStageBattleLogEntries(moveStatStageResult),
      ),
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
