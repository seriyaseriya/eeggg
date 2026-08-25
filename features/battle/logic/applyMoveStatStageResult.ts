import type { BattleCombatantState, BattleState } from "@/features/battle/types";
import type { MoveStatStageResult } from "@/features/battle/logic/calculateMoveStatStage";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type ApplyMoveStatStageResultInput = {
  state: BattleState;
  result: MoveStatStageResult;
};

const getAllCombatants = (state: BattleState) => [...state.playerCombatants, ...state.enemyCombatants];

const findCombatant = (state: BattleState, instanceId: FoodInstanceId) =>
  getAllCombatants(state).find((combatant) => combatant.instanceId === instanceId);

const assertActionResolutionPhase = (state: BattleState) => {
  if (state.phase !== "action-resolution") {
    throw new RangeError("Move stat stage results can only be applied during action-resolution phase.");
  }
};

const assertCombatant = (combatant: BattleCombatantState, label: string) => {
  if (!Number.isInteger(combatant.currentHp) || combatant.currentHp < 1) {
    throw new RangeError(`${label}.currentHp must be at least 1.`);
  }

  if (combatant.rest.isResting) {
    throw new RangeError(`${label} must not be resting.`);
  }
};

const requireCombatant = (state: BattleState, instanceId: FoodInstanceId, label: string) => {
  const combatant = findCombatant(state, instanceId);
  if (!combatant) throw new RangeError(`${label} not found: ${String(instanceId)}.`);
  return combatant;
};

const assertResultIntegrity = (target: BattleCombatantState, result: MoveStatStageResult) => {
  if (String(result.moveId).trim().length === 0) {
    throw new RangeError("MoveStatStageResult.moveId must not be empty.");
  }

  if (result.stat !== "attack" && result.stat !== "defense") {
    throw new RangeError("MoveStatStageResult.stat must be attack or defense.");
  }

  for (const [label, value] of [
    ["previousStage", result.previousStage],
    ["nextStage", result.nextStage],
  ] as const) {
    if (!Number.isInteger(value) || value < -2 || value > 2) {
      throw new RangeError(`MoveStatStageResult.${label} must be an integer between -2 and 2.`);
    }
  }

  if (!Number.isInteger(result.stagesApplied) || result.stagesApplied < -4 || result.stagesApplied > 4) {
    throw new RangeError("MoveStatStageResult.stagesApplied must be an integer between -4 and 4.");
  }

  for (const [label, value] of [
    ["previousRemainingTurns", result.previousRemainingTurns],
    ["nextRemainingTurns", result.nextRemainingTurns],
  ] as const) {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`MoveStatStageResult.${label} must be a non-negative integer.`);
    }
  }

  if (result.nextStage === 0 && result.nextRemainingTurns !== 0) {
    throw new RangeError("MoveStatStageResult.nextRemainingTurns must be 0 when nextStage is 0.");
  }

  if (result.nextStage !== 0 && (result.nextRemainingTurns < 3 || result.nextRemainingTurns > 6)) {
    throw new RangeError("MoveStatStageResult.nextRemainingTurns must be between 3 and 6 when nextStage is active.");
  }

  const currentStatStage = target.statStages[result.stat];
  if (currentStatStage.stage !== result.previousStage) {
    throw new RangeError("MoveStatStageResult.previousStage does not match target stat stage.");
  }

  if (currentStatStage.remainingTurns !== result.previousRemainingTurns) {
    throw new RangeError("MoveStatStageResult.previousRemainingTurns does not match target stat stage.");
  }

  if (result.stagesApplied !== result.nextStage - result.previousStage) {
    throw new RangeError("MoveStatStageResult.stagesApplied must match nextStage - previousStage.");
  }
};

const updateCombatantWithStatStageResult = (
  combatant: BattleCombatantState,
  result: MoveStatStageResult,
): BattleCombatantState => ({
  ...combatant,
  statStages: {
    ...combatant.statStages,
    [result.stat]: {
      stage: result.nextStage,
      remainingTurns: result.nextRemainingTurns,
    },
  },
});

export const applyMoveStatStageResult = ({
  state,
  result,
}: ApplyMoveStatStageResultInput): BattleState => {
  assertActionResolutionPhase(state);

  const actor = requireCombatant(state, result.actorId, "Move stat stage actor");
  const target = requireCombatant(state, result.targetId, "Move stat stage target");

  assertCombatant(actor, "actor");
  assertCombatant(target, "target");

  if (!actor.knownMoveIds.includes(result.moveId)) {
    throw new RangeError(`Move stat stage actor does not know move: ${String(result.moveId)}.`);
  }

  assertResultIntegrity(target, result);

  const targetStage = target.statStages[result.stat];
  if (
    result.stagesApplied === 0 &&
    targetStage.remainingTurns === result.nextRemainingTurns
  ) return state;

  if (target.side === "player") {
    return {
      ...state,
      playerCombatants: state.playerCombatants.map((combatant) =>
        combatant.instanceId === target.instanceId
          ? updateCombatantWithStatStageResult(combatant, result)
          : combatant,
      ),
    };
  }

  return {
    ...state,
    enemyCombatants: state.enemyCombatants.map((combatant) =>
      combatant.instanceId === target.instanceId
        ? updateCombatantWithStatStageResult(combatant, result)
        : combatant,
    ),
  };
};
