import { getExplorationStepDefinitions } from "@/features/exploration/logic/explorationEventQueue";
import type { ExplorationAreaDefinition, ExplorationAreaId, ExplorationRunKind, ExplorationState, ExplorationStateEvent } from "@/features/exploration/logic/explorationTypes";

const allowedTransitions = {
  entering: ["walking"],
  walking: ["resolving-event"],
  "resolving-event": ["event"],
  event: ["walking", "leaving"],
  leaving: [],
} as const satisfies Record<ExplorationState["phase"], readonly ExplorationState["phase"][]>;

export const createInitialExplorationState = ({
  areaId,
  runKind,
}: {
  areaId: ExplorationAreaId;
  runKind: ExplorationRunKind;
}): ExplorationState => ({
  areaId,
  currentEventId: null,
  currentStepIndex: 0,
  phase: "entering",
  runKind,
});

export const canAdvanceExploration = (
  currentPhase: ExplorationState["phase"],
  nextPhase: ExplorationState["phase"],
) => (allowedTransitions[currentPhase] as readonly ExplorationState["phase"][]).includes(nextPhase);

export const advanceExplorationPhase = (
  state: ExplorationState,
  event: ExplorationStateEvent,
  definition?: Pick<ExplorationAreaDefinition, "firstExplorationSteps" | "steps">,
): ExplorationState => {
  if (event.type === "event-complete") {
    const hasNextStep = definition
      ? state.currentStepIndex + 1 < getExplorationStepDefinitions({ definition, runKind: state.runKind }).length
      : false;
    const nextPhase = hasNextStep ? "walking" : "leaving";
    if (!canAdvanceExploration(state.phase, nextPhase)) return state;
    return {
      ...state,
      currentEventId: null,
      currentStepIndex: hasNextStep ? state.currentStepIndex + 1 : state.currentStepIndex,
      phase: nextPhase,
    };
  }

  const nextPhaseByEvent = {
    "fade-in-complete": "walking",
    "walking-complete": "resolving-event",
    "event-ready": "event",
    leave: "leaving",
  } as const satisfies Record<Exclude<ExplorationStateEvent["type"], "event-complete">, ExplorationState["phase"]>;
  const nextPhase = nextPhaseByEvent[event.type];
  if (!canAdvanceExploration(state.phase, nextPhase)) return state;
  return {
    ...state,
    currentEventId: event.type === "event-ready" ? event.eventId : state.currentEventId,
    phase: nextPhase,
  };
};
