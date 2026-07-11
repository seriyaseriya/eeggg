import type { SaveId } from "@/features/game/types/ids";

export type GamePhase = "title" | "playing";

export type GameState = {
  phase: GamePhase;
  activeSaveId?: SaveId;
};
