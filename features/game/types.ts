import type { SaveId } from "@/features/save/types";

export type GamePhase = "title" | "playing";

export type GameState = {
  phase: GamePhase;
  activeSaveId?: SaveId;
};
