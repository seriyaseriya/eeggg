import type { BattleMoveViewModel, MoveDefinition, MoveVisualEffectBinding } from "@/features/battle/types";

export type MoveVisualEffectSource = Pick<MoveDefinition | BattleMoveViewModel, "visualEffectId" | "visualEffects">;

export const getMoveVisualEffectBindings = (move: MoveVisualEffectSource | undefined): MoveVisualEffectBinding[] => {
  if (!move) return [];
  if (move.visualEffects !== undefined) {
    return move.visualEffects.map((binding) => ({ ...binding }));
  }
  if (move.visualEffectId) {
    return [
      {
        visualEffectId: move.visualEffectId,
        trigger: "moveUsed",
      },
    ];
  }
  return [];
};
