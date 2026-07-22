import type { BattleLogPresentationCue } from "@/features/battle/types";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type DamageNumberPresentation = {
  targetId: FoodInstanceId;
  value: number;
};

export const getDamageNumberPresentation = (
  presentationCue: BattleLogPresentationCue | undefined,
): DamageNumberPresentation | null => {
  if (presentationCue?.kind !== "damage") return null;

  return {
    targetId: presentationCue.targetId,
    value: presentationCue.value,
  };
};
