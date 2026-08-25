import type { ExplorationAreaDefinition, ExplorationRunKind } from "@/features/exploration/logic/explorationTypes";

type ExplorationStepOwner = Pick<ExplorationAreaDefinition, "firstExplorationSteps" | "steps">;

export const getExplorationStepDefinitions = ({
  definition,
  runKind,
}: {
  definition: ExplorationStepOwner;
  runKind: ExplorationRunKind;
}) => (runKind === "first" ? definition.firstExplorationSteps : definition.steps);

export const getCurrentExplorationStep = ({
  definition,
  runKind,
  stepIndex,
}: {
  definition: ExplorationStepOwner;
  runKind: ExplorationRunKind;
  stepIndex: number;
}) => getExplorationStepDefinitions({ definition, runKind })[stepIndex] ?? null;

export const hasNextExplorationStep = ({
  definition,
  runKind,
  stepIndex,
}: {
  definition: ExplorationStepOwner;
  runKind: ExplorationRunKind;
  stepIndex: number;
}) => stepIndex + 1 < getExplorationStepDefinitions({ definition, runKind }).length;
