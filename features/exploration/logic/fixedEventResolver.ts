import { getExplorationStepDefinitions } from "@/features/exploration/logic/explorationEventQueue";
import type { ExplorationAreaDefinition, ExplorationEventId, ExplorationRunKind } from "@/features/exploration/logic/explorationTypes";

export const resolveFixedExplorationEvent = ({
  definition,
  runKind,
  stepIndex,
}: {
  definition: ExplorationAreaDefinition;
  runKind: ExplorationRunKind;
  stepIndex: number;
}): ExplorationEventId | null => {
  const step = getExplorationStepDefinitions({ definition, runKind })[stepIndex];
  return step?.kind === "fixed" ? step.eventId : null;
};
