import type { BattleLogPresentationCue } from "@/features/battle/types";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type BattleResultPresentationKind =
  | "damage"
  | "evaded"
  | "heal"
  | "miss"
  | "no-effect"
  | "sp-recovery";

export type BattleResultPresentation = {
  kind: BattleResultPresentationKind;
  targetId: FoodInstanceId;
  text?: string;
};

export const getBattleResultPresentation = (
  presentationCue: BattleLogPresentationCue | undefined,
): BattleResultPresentation | null => {
  switch (presentationCue?.kind) {
    case "damage":
      return {
        kind: "damage",
        targetId: presentationCue.targetId,
      };
    case "heal":
      return {
        kind: "heal",
        targetId: presentationCue.targetId,
      };
    case "sp-recovery":
      return {
        kind: "sp-recovery",
        targetId: presentationCue.targetId,
      };
    case "miss":
      return presentationCue.targetId
        ? {
            kind: "miss",
            targetId: presentationCue.targetId,
            text: "ミス！",
          }
        : null;
    case "evaded":
      return {
        kind: "evaded",
        targetId: presentationCue.targetId,
        text: "よけた！",
      };
    case "no-effect":
      return presentationCue.targetId
        ? {
            kind: "no-effect",
            targetId: presentationCue.targetId,
            text: "効果なし",
          }
        : null;
    default:
      return null;
  }
};
