import type { BattleLogPresentationCue } from "@/features/battle/types";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type SpRecoveryNumberPresentation = {
  targetId: FoodInstanceId;
  value: number;
};

export const getSpRecoveryNumberPresentation = (
  presentationCue: BattleLogPresentationCue | undefined,
): SpRecoveryNumberPresentation | null => {
  if (presentationCue?.kind !== "sp-recovery") return null;

  return {
    targetId: presentationCue.targetId,
    value: presentationCue.value,
  };
};
