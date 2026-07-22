import type { BattleLogPresentationCue } from "@/features/battle/types";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type BattleCameraPresentation =
  | {
      type: "neutral";
    }
  | {
      type: "actor";
      combatantId: FoodInstanceId;
    }
  | {
      type: "target";
      combatantId: FoodInstanceId;
    };

export const getBattleCameraPresentation = (
  presentationCue: BattleLogPresentationCue | undefined,
): BattleCameraPresentation => {
  switch (presentationCue?.kind) {
    case "focus-actor":
      return {
        type: "actor",
        combatantId: presentationCue.actorId,
      };
    case "damage":
    case "heal":
    case "sp-recovery":
    case "evaded":
      return {
        type: "target",
        combatantId: presentationCue.targetId,
      };
    case "miss":
    case "no-effect":
      return presentationCue.targetId
        ? {
            type: "target",
            combatantId: presentationCue.targetId,
          }
        : {
            type: "neutral",
          };
    default:
      return {
        type: "neutral",
      };
  }
};

export const getBattleAdvancedActorId = (
  presentationCue: BattleLogPresentationCue | undefined,
): FoodInstanceId | null => (presentationCue?.kind === "focus-actor" ? presentationCue.actorId : null);
