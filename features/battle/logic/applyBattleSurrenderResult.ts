import type { BattleState } from "@/features/battle/types";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type ApplyBattleSurrenderResultInput = {
  state: BattleState;
  actorId: FoodInstanceId;
};

const findPlayerCombatant = (state: BattleState, actorId: FoodInstanceId) =>
  state.playerCombatants.find((combatant) => combatant.instanceId === actorId);

export const applyBattleSurrenderResult = ({
  state,
  actorId,
}: ApplyBattleSurrenderResultInput): BattleState => {
  if (state.phase !== "command-selection" && state.phase !== "action-resolution") {
    throw new RangeError("Surrender can only be resolved during command-selection or action-resolution phase.");
  }

  if (state.result.status !== "ongoing") {
    throw new RangeError("Surrender can only be resolved while battle result is ongoing.");
  }

  if (state.battleType !== "normal") {
    throw new RangeError("Surrender can only be resolved in normal battles.");
  }

  if (!actorId) {
    throw new RangeError("Surrender actorId must not be empty.");
  }

  const actor = findPlayerCombatant(state, actorId);
  if (!actor) {
    throw new RangeError(`Surrender actor must be an active player combatant: ${String(actorId)}.`);
  }

  if (actor.rest.isResting) {
    throw new RangeError("Resting combatants cannot surrender.");
  }

  if (actor.currentHp < 1) {
    throw new RangeError("Surrender actor must have at least 1 HP.");
  }

  return {
    ...state,
    phase: "surrendered",
    result: {
      status: "surrendered",
    },
  };
};
