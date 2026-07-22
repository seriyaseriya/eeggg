import type { BattleLogPresentationCue } from "@/features/battle/types";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type HealNumberPresentation = {
  targetId: FoodInstanceId;
  value: number;
};

export const getHealNumberPresentation = (
  presentationCue: BattleLogPresentationCue | undefined,
): HealNumberPresentation | null => {
  if (presentationCue?.kind !== "heal") return null;

  return {
    targetId: presentationCue.targetId,
    value: presentationCue.value,
  };
};
