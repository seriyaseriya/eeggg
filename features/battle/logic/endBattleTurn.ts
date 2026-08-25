import type { BattleCombatantState, BattleState } from "@/features/battle/types";
import { updateCombatantStatusesForTurnEnd } from "@/features/battle/logic/battleStatuses";
import { decrementMoveCooldowns } from "@/features/battle/logic/moveRuntime";

export type EndBattleTurnInput = {
  state: BattleState;
};

const assertActionResolutionPhase = (state: BattleState) => {
  if (state.phase !== "action-resolution") {
    throw new RangeError("Battle turns can only end from action-resolution phase.");
  }
};

const assertCombatantState = (combatant: BattleCombatantState, label: string) => {
  if (!Number.isInteger(combatant.maxHp) || combatant.maxHp <= 0) {
    throw new RangeError(`${label}.maxHp must be a positive integer.`);
  }

  if (!Number.isInteger(combatant.currentHp) || combatant.currentHp < 0) {
    throw new RangeError(`${label}.currentHp must be a non-negative integer.`);
  }

  if (combatant.currentHp > combatant.maxHp) {
    throw new RangeError(`${label}.currentHp must not exceed maxHp.`);
  }

  if (!Number.isInteger(combatant.rest.remainingTurns) || combatant.rest.remainingTurns < 0) {
    throw new RangeError(`${label}.rest.remainingTurns must be a non-negative integer.`);
  }

  if (combatant.rest.isResting) {
    if (combatant.rest.remainingTurns < 1) {
      throw new RangeError(`${label}.rest.remainingTurns must be at least 1 while resting.`);
    }
    return;
  }

  if (combatant.rest.remainingTurns !== 0) {
    throw new RangeError(`${label}.rest.remainingTurns must be 0 while not resting.`);
  }

  if (combatant.currentHp < 1) {
    throw new RangeError(`${label}.currentHp must be at least 1 while not resting.`);
  }
};

const assertTimedStatStage = (
  timedStage: BattleCombatantState["statStages"]["attack"],
  label: string,
) => {
  if (!Number.isInteger(timedStage.stage) || timedStage.stage < -2 || timedStage.stage > 2) {
    throw new RangeError(`${label}.stage must be an integer between -2 and 2.`);
  }

  if (!Number.isInteger(timedStage.remainingTurns) || timedStage.remainingTurns < 0) {
    throw new RangeError(`${label}.remainingTurns must be a non-negative integer.`);
  }

  if (timedStage.stage === 0 && timedStage.remainingTurns !== 0) {
    throw new RangeError(`${label}.remainingTurns must be 0 when stage is 0.`);
  }

  if (timedStage.stage !== 0 && timedStage.remainingTurns < 1) {
    throw new RangeError(`${label}.remainingTurns must be at least 1 when stage is active.`);
  }
};

const assertTimedEffects = (combatant: BattleCombatantState, label: string) => {
  assertTimedStatStage(combatant.statStages.attack, `${label}.statStages.attack`);
  assertTimedStatStage(combatant.statStages.defense, `${label}.statStages.defense`);

  if (!Number.isInteger(combatant.evasionUp.remainingTurns) || combatant.evasionUp.remainingTurns < 0) {
    throw new RangeError(`${label}.evasionUp.remainingTurns must be a non-negative integer.`);
  }

  if (!combatant.evasionUp.isActive && combatant.evasionUp.remainingTurns !== 0) {
    throw new RangeError(`${label}.evasionUp.remainingTurns must be 0 when evasionUp is inactive.`);
  }

  if (combatant.evasionUp.isActive && combatant.evasionUp.remainingTurns < 1) {
    throw new RangeError(`${label}.evasionUp.remainingTurns must be at least 1 when evasionUp is active.`);
  }
};

const decrementTimedStatStage = (
  timedStage: BattleCombatantState["statStages"]["attack"],
): BattleCombatantState["statStages"]["attack"] => {
  if (timedStage.stage === 0) return timedStage;

  const nextRemainingTurns = timedStage.remainingTurns - 1;
  if (nextRemainingTurns === 0) {
    return {
      stage: 0,
      remainingTurns: 0,
    };
  }

  return {
    ...timedStage,
    remainingTurns: nextRemainingTurns,
  };
};

const decrementEvasionUp = (
  evasionUp: BattleCombatantState["evasionUp"],
): BattleCombatantState["evasionUp"] => {
  if (!evasionUp.isActive) return evasionUp;

  const nextRemainingTurns = evasionUp.remainingTurns - 1;
  if (nextRemainingTurns === 0) {
    return {
      isActive: false,
      remainingTurns: 0,
    };
  }

  return {
    ...evasionUp,
    remainingTurns: nextRemainingTurns,
  };
};

const updateCombatantForTurnEnd = (combatant: BattleCombatantState): BattleCombatantState => {
  const shouldClearGuard = combatant.guard.isActive;
  const nextAttackStage = decrementTimedStatStage(combatant.statStages.attack);
  const nextDefenseStage = decrementTimedStatStage(combatant.statStages.defense);
  const nextEvasionUp = decrementEvasionUp(combatant.evasionUp);
  const timedEffectsChanged =
    nextAttackStage !== combatant.statStages.attack ||
    nextDefenseStage !== combatant.statStages.defense ||
    nextEvasionUp !== combatant.evasionUp;

  if (!combatant.rest.isResting) {
    const statusResult = updateCombatantStatusesForTurnEnd(combatant);
    const nextRuntimeCombatant = decrementMoveCooldowns(statusResult.combatant);
    const statusesChanged = statusResult.combatant !== combatant || nextRuntimeCombatant !== statusResult.combatant;
    if (!shouldClearGuard && !timedEffectsChanged && !statusesChanged) return combatant;

    return {
      ...nextRuntimeCombatant,
      guard: shouldClearGuard
        ? {
            ...combatant.guard,
            isActive: false,
          }
        : combatant.guard,
      statStages: timedEffectsChanged
        ? {
            attack: nextAttackStage,
            defense: nextDefenseStage,
          }
        : nextRuntimeCombatant.statStages,
      evasionUp: nextEvasionUp,
    };
  }

  const statusResult = updateCombatantStatusesForTurnEnd(combatant);
  const nextRuntimeCombatant = decrementMoveCooldowns(statusResult.combatant);
  const nextRemainingTurns = combatant.rest.remainingTurns - 1;
  const recoversFromRest = nextRemainingTurns === 0;

  return {
    ...nextRuntimeCombatant,
    currentHp: recoversFromRest ? Math.floor(combatant.maxHp / 2) : combatant.currentHp,
    guard: shouldClearGuard
      ? {
          ...combatant.guard,
          isActive: false,
        }
      : combatant.guard,
    rest: {
      isResting: !recoversFromRest,
      remainingTurns: nextRemainingTurns,
    },
    statStages: timedEffectsChanged
      ? {
          attack: nextAttackStage,
          defense: nextDefenseStage,
        }
      : combatant.statStages,
    evasionUp: nextEvasionUp,
  };
};

const updateCombatantsForTurnEnd = (combatants: readonly BattleCombatantState[], sideLabel: string) =>
  combatants.map((combatant, index) => {
    assertCombatantState(combatant, `${sideLabel}[${index}]`);
    assertTimedEffects(combatant, `${sideLabel}[${index}]`);
    return updateCombatantForTurnEnd(combatant);
  });

export const endBattleTurn = ({ state }: EndBattleTurnInput): BattleState => {
  assertActionResolutionPhase(state);

  if (!Number.isInteger(state.turnNumber) || state.turnNumber < 1) {
    throw new RangeError("BattleState.turnNumber must be a positive integer.");
  }

  return {
    ...state,
    phase: "command-selection",
    turnNumber: state.turnNumber + 1,
    playerCombatants: updateCombatantsForTurnEnd(state.playerCombatants, "playerCombatants"),
    enemyCombatants: updateCombatantsForTurnEnd(state.enemyCombatants, "enemyCombatants"),
    selectedActions: [],
  };
};
