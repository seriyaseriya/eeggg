import type { ExplorationAreaDefinition, ExplorationState, ExplorationViewModel } from "@/features/exploration/logic/explorationTypes";

const statusLabelByPhase = {
  entering: "旅立ち中",
  walking: "歩行中…",
  "resolving-event": "立ち止まった",
  event: "探索イベント",
  leaving: "移動中",
} as const satisfies Record<ExplorationState["phase"], string>;

export const createExplorationViewModel = ({
  definition,
  state,
}: {
  definition: ExplorationAreaDefinition;
  state: ExplorationState;
}): ExplorationViewModel => ({
  areaId: definition.id,
  areaName: definition.name,
  description: definition.description,
  phase: state.phase,
  routeLabel: definition.routeLabel,
  statusLabel: statusLabelByPhase[state.phase],
  canFastForward: state.phase === "walking",
  showWalkingScene: state.phase !== "leaving",
  showEventOverlay: state.phase === "event" && state.currentEventId !== null,
});
