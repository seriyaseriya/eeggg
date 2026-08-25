import { EXPLORATION_EVENT_TABLES } from "@/features/exploration/data/explorationEventTables";
import { EXPLORATION_EVENT_POOLS } from "@/features/exploration/data/explorationNothingEventDefinitions";
import { getExplorationStepDefinitions } from "@/features/exploration/logic/explorationEventQueue";
import { resolveFixedExplorationEvent } from "@/features/exploration/logic/fixedEventResolver";
import type { ExplorationAreaDefinition, ExplorationEventId, ExplorationEventPoolId, ExplorationEventTableDefinition, ExplorationRunKind } from "@/features/exploration/logic/explorationTypes";
import { resolveWeightedExplorationEvent, type RandomSource } from "@/features/exploration/logic/weightedEventResolver";

export const getExplorationEventTable = (eventTableId: ExplorationAreaDefinition["eventTableId"]) => {
  const eventTable: ExplorationEventTableDefinition | undefined = EXPLORATION_EVENT_TABLES.find((table) => table.id === eventTableId);
  if (!eventTable) throw new RangeError(`ExplorationEventTable not found: ${eventTableId}.`);
  return eventTable;
};

export const getExplorationEventPool = (eventPoolId: ExplorationEventPoolId) => {
  const eventPool = EXPLORATION_EVENT_POOLS.find((pool) => pool.id === eventPoolId);
  if (!eventPool) throw new RangeError(`ExplorationEventPool not found: ${eventPoolId}.`);
  return eventPool;
};

export const resolveExplorationEventFromPool = ({
  eventPoolId,
  randomSource,
}: {
  eventPoolId: ExplorationEventPoolId;
  randomSource: RandomSource;
}): ExplorationEventId => {
  const eventPool = getExplorationEventPool(eventPoolId);
  return resolveWeightedExplorationEvent({
    entries: eventPool.eventIds.map((eventId) => ({ eventId, weight: 1 })),
    randomValue: randomSource(),
  }).eventId;
};

export const resolveNextExplorationEvent = ({
  definition,
  randomSource,
  runKind,
  stepIndex,
}: {
  definition: ExplorationAreaDefinition;
  randomSource: RandomSource;
  runKind: ExplorationRunKind;
  stepIndex: number;
}): ExplorationEventId => {
  const fixedEventId = resolveFixedExplorationEvent({ definition, runKind, stepIndex });
  if (fixedEventId) return fixedEventId;

  const step = getExplorationStepDefinitions({ definition, runKind })[stepIndex];
  if (!step) throw new RangeError(`Exploration step not found: ${definition.id} step ${stepIndex}.`);
  if (step.kind !== "random") throw new RangeError(`Unsupported exploration step kind: ${step.kind}.`);

  const resolvedEntry = resolveWeightedExplorationEvent({
    entries: getExplorationEventTable(definition.eventTableId).entries,
    randomValue: randomSource(),
  });
  if (resolvedEntry.eventPoolId) {
    return resolveExplorationEventFromPool({ eventPoolId: resolvedEntry.eventPoolId, randomSource });
  }
  if (!resolvedEntry.eventId) throw new RangeError(`Exploration event table entry has no EventId: ${definition.eventTableId}.`);
  return resolvedEntry.eventId;
};
