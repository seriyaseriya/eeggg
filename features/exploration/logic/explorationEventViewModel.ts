import { FIXED_EXPLORATION_EVENT_DEFINITIONS } from "@/features/exploration/data/explorationFixedEventDefinitions";
import { RANDOM_EXPLORATION_EVENT_DEFINITIONS } from "@/features/exploration/data/explorationEventDefinitions";
import { NOTHING_EXPLORATION_EVENT_DEFINITIONS } from "@/features/exploration/data/explorationNothingEventDefinitions";
import type {
  ExplorationEventDefinition,
  ExplorationEventId,
  ExplorationEventPresentationPhase,
  ExplorationEventViewModel,
} from "@/features/exploration/logic/explorationTypes";

const typeLabelByEventType = {
  "normal-battle": "エンカウント",
  "rare-battle": "レアな気配",
  "strong-battle": "強敵",
  friend: "出会い",
  fe: "きらめき",
  nothing: "旅のひとこま",
  "fixed-arrival": "固定イベント",
} as const satisfies Record<ExplorationEventDefinition["type"], string>;

const getExplorationEventDefinition = (eventId: ExplorationEventId): ExplorationEventDefinition => {
  const eventDefinition = [...RANDOM_EXPLORATION_EVENT_DEFINITIONS, ...NOTHING_EXPLORATION_EVENT_DEFINITIONS, ...FIXED_EXPLORATION_EVENT_DEFINITIONS].find(
    (event) => event.id === eventId,
  );
  if (!eventDefinition) throw new RangeError(`ExplorationEventDefinition not found: ${eventId}.`);
  return eventDefinition;
};

export const createExplorationEventViewModel = ({
  eventId,
  presentationPhase,
  resolvedResultText,
  selectedChoiceIndex,
}: {
  eventId: ExplorationEventId;
  presentationPhase: ExplorationEventPresentationPhase;
  resolvedResultText?: string;
  selectedChoiceIndex: number;
}): ExplorationEventViewModel => {
  const definition = getExplorationEventDefinition(eventId);
  const safeChoiceIndex = Math.min(Math.max(0, selectedChoiceIndex), definition.choices.length - 1);
  const selectedChoice = definition.choices[safeChoiceIndex];

  return {
    eventId: definition.id,
    eventType: definition.type,
    typeLabel: typeLabelByEventType[definition.type],
    title: definition.title,
    description: definition.description,
    imagePath: definition.imagePath,
    choices: definition.choices.map((choice) => ({
      action: choice.action,
      id: choice.id,
      label: choice.label,
    })),
    isChoiceListVisible: definition.choices.length > 1 || (definition.type !== "normal-battle" && definition.type !== "rare-battle"),
    selectedChoiceIndex: safeChoiceIndex,
    presentationPhase,
    resultText: presentationPhase === "result" ? resolvedResultText ?? selectedChoice?.resultText : undefined,
    confirmLabel: presentationPhase === "prompt" ? "決定" : definition.type === "fixed-arrival" ? "道しるべを確認する" : "先へ進む",
  };
};

export const getAllExplorationEventDefinitions = () =>
  [...RANDOM_EXPLORATION_EVENT_DEFINITIONS, ...NOTHING_EXPLORATION_EVENT_DEFINITIONS, ...FIXED_EXPLORATION_EVENT_DEFINITIONS] as const;
