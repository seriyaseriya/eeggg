import type { BattleState } from "@/features/battle/types";
import { areAllPlayerActionsSelected } from "@/features/battle/logic/battleActionSelection";
import { createBattleActionQueue } from "@/features/battle/logic/createBattleActionQueue";

const assertNoRestingPlayerReservations = (state: BattleState) => {
  const playerCombatantsById = new Map(state.playerCombatants.map((combatant) => [combatant.instanceId, combatant]));

  for (const action of state.selectedActions) {
    const actor = playerCombatantsById.get(action.actorId);
    if (actor?.rest.isResting) {
      throw new RangeError(`Resting player combatants must not have selected actions: ${String(action.actorId)}.`);
    }
  }
};

export const beginBattleActionResolution = (state: BattleState): BattleState => {
  if (state.phase !== "command-selection") {
    throw new RangeError("Battle action resolution can only begin from command-selection phase.");
  }

  if (state.result.status !== "ongoing") {
    throw new RangeError("Battle action resolution can only begin for an ongoing battle.");
  }

  if (!areAllPlayerActionsSelected(state)) {
    throw new RangeError("Battle action resolution requires all actionable player actions to be selected.");
  }

  assertNoRestingPlayerReservations(state);
  createBattleActionQueue(state);

  return {
    ...state,
    phase: "action-resolution",
  };
};
