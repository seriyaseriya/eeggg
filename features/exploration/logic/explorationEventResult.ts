import { RANDOM_EXPLORATION_EVENT_DEFINITIONS } from "@/features/exploration/data/explorationEventDefinitions";
import { FIXED_EXPLORATION_EVENT_DEFINITIONS } from "@/features/exploration/data/explorationFixedEventDefinitions";
import { NOTHING_EXPLORATION_EVENT_DEFINITIONS } from "@/features/exploration/data/explorationNothingEventDefinitions";
import { resolveWeightedExplorationEvent, type RandomSource } from "@/features/exploration/logic/weightedEventResolver";
import type { ExplorationEventId } from "@/features/exploration/logic/explorationTypes";

export type ExplorationResolvedEventResult = {
  resultText: string;
  feReward?: {
    id: "large" | "medium" | "small";
    label: string;
    amount: number;
  };
};

export const createExplorationEventResult = ({
  choiceIndex,
  eventId,
  randomSource,
}: {
  choiceIndex: number;
  eventId: ExplorationEventId;
  randomSource: RandomSource;
}): ExplorationResolvedEventResult => {
  const eventDefinition = [
    ...RANDOM_EXPLORATION_EVENT_DEFINITIONS,
    ...NOTHING_EXPLORATION_EVENT_DEFINITIONS,
    ...FIXED_EXPLORATION_EVENT_DEFINITIONS,
  ].find((event) => event.id === eventId);
  const selectedChoice = eventDefinition?.choices[Math.max(0, choiceIndex)];
  if (!eventDefinition || !selectedChoice) {
    return { resultText: "タマゴゥたちは、また先へ進むことにした。" };
  }

  if (eventDefinition.type === "fe" && eventDefinition.feRewards) {
    const reward = resolveWeightedExplorationEvent({
      entries: eventDefinition.feRewards,
      randomValue: randomSource(),
    });
    return {
      feReward: {
        id: reward.id,
        label: reward.label,
        amount: reward.amount,
      },
      resultText: `${reward.label}のFE（${reward.amount}FE）を見つけた。FE加算は、今後ここから接続される。`,
    };
  }

  return { resultText: selectedChoice.resultText };
};
