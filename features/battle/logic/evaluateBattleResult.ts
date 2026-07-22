import type { BattleCombatantState, BattleResultState, BattleState } from "@/features/battle/types";

export type ApplyBattleResultInput = {
  state: BattleState;
  result: BattleResultState;
};

const allowedEvaluationPhases = new Set(["action-resolution", "turn-end"]);

const assertEvaluationPhase = (state: BattleState) => {
  if (!allowedEvaluationPhases.has(state.phase)) {
    throw new RangeError("Battle result can only be evaluated during action-resolution or turn-end phase.");
  }
};

const assertParty = (combatants: readonly BattleCombatantState[], label: string) => {
  if (combatants.length < 1) {
    throw new RangeError(`${label} must include at least one combatant.`);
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

  if (!Number.isInteger(combatant.rest.remainingTurns)) {
    throw new RangeError(`${label}.rest.remainingTurns must be an integer.`);
  }

  if (combatant.rest.isResting) {
    if (combatant.currentHp !== 0) {
      throw new RangeError(`${label}.currentHp must be 0 while resting.`);
    }

    if (combatant.rest.remainingTurns < 1) {
      throw new RangeError(`${label}.rest.remainingTurns must be at least 1 while resting.`);
    }
    return;
  }

  if (combatant.currentHp < 1) {
    throw new RangeError(`${label}.currentHp must be at least 1 while not resting.`);
  }

  if (combatant.rest.remainingTurns !== 0) {
    throw new RangeError(`${label}.rest.remainingTurns must be 0 while not resting.`);
  }
};

const isRestingCombatant = (combatant: BattleCombatantState) =>
  combatant.currentHp === 0 && combatant.rest.isResting && combatant.rest.remainingTurns >= 1;

const assertBattleStateCanBeEvaluated = (state: BattleState) => {
  assertEvaluationPhase(state);
  assertParty(state.playerCombatants, "playerCombatants");
  assertParty(state.enemyCombatants, "enemyCombatants");

  state.playerCombatants.forEach((combatant, index) =>
    assertCombatantState(combatant, `playerCombatants[${index}]`),
  );
  state.enemyCombatants.forEach((combatant, index) =>
    assertCombatantState(combatant, `enemyCombatants[${index}]`),
  );
};

export const evaluateBattleResult = (state: BattleState): BattleResultState => {
  if (state.result.status !== "ongoing") return state.result;

  assertBattleStateCanBeEvaluated(state);

  const allPlayersResting = state.playerCombatants.every(isRestingCombatant);
  const allEnemiesResting = state.enemyCombatants.every(isRestingCombatant);

  if (allPlayersResting && allEnemiesResting) {
    throw new RangeError("Both battle sides are fully resting; draw handling is not defined.");
  }

  if (allEnemiesResting) return { status: "victory" };
  if (allPlayersResting) return { status: "defeat" };
  return { status: "ongoing" };
};

export const applyBattleResult = ({ state, result }: ApplyBattleResultInput): BattleState => {
  if (state.result.status !== "ongoing") return state;
  if (result.status === "ongoing" || result.status === "surrendered") return state;

  if (result.status === "victory") {
    return {
      ...state,
      phase: "victory",
      result,
    };
  }

  return {
    ...state,
    phase: "defeat",
    result,
  };
};

export const evaluateAndApplyBattleResult = (state: BattleState): BattleState =>
  applyBattleResult({
    state,
    result: evaluateBattleResult(state),
  });
