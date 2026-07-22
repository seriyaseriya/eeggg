import type { BattlePhase } from "@/features/battle/types";

export type BattleAdvanceKind = "show-next-log" | "show-battle-outcome" | "resolve-next-action" | "end-turn" | "none";

export type GetBattleAdvanceKindInput = {
  hasPendingLogs: boolean;
  isBattleFinished: boolean;
  hasQueuedActions: boolean;
  phase: BattlePhase;
};

export const getBattleAdvanceKind = ({
  hasPendingLogs,
  isBattleFinished,
  hasQueuedActions,
  phase,
}: GetBattleAdvanceKindInput): BattleAdvanceKind => {
  if (hasPendingLogs) return "show-next-log";
  if (isBattleFinished) return "show-battle-outcome";
  if (hasQueuedActions) return "resolve-next-action";
  if (phase === "action-resolution") return "end-turn";
  return "none";
};
