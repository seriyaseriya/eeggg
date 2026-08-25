import { RANDOM_EXPLORATION_EVENT_DEFINITIONS } from "@/features/exploration/data/explorationEventDefinitions";
import type { ExplorationEventId } from "@/features/exploration/logic/explorationTypes";
import type { FoodDefinition, FoodId, FoodInstance } from "@/features/food/types";
import type { FoodInstanceId } from "@/features/game/types/ids";
import { addOwnedFoodInstanceToPlayerSaveData } from "@/features/save/logic/addOwnedFoodInstanceToPlayerSaveData";
import { createLevelOneFoodInstance } from "@/features/save/logic/createLevelOneFoodInstance";
import { MAX_OWNED_FOOD_COUNT } from "@/features/save/logic/cookRecipe";
import type { PlayerSaveData } from "@/features/save/types";

export type ExplorationCompanionJoinRequest = {
  eventId: ExplorationEventId;
  foodId: FoodId;
};

export type ApplyExplorationCompanionJoinInput = {
  createdAt: string;
  foodDefinitions: readonly Pick<FoodDefinition, "baseStats" | "id" | "levelRewards" | "name">[];
  foodId: FoodId;
  newFoodInstanceId: FoodInstanceId;
  playerSaveData: PlayerSaveData;
};

export type ApplyExplorationCompanionJoinResult = {
  joinedFoodInstance: FoodInstance;
  nextPlayerSaveData: PlayerSaveData;
  resultMessage: string;
};

const getFriendEventDefinition = (eventId: ExplorationEventId) => {
  const eventDefinition = RANDOM_EXPLORATION_EVENT_DEFINITIONS.find((event) => event.id === eventId);
  if (!eventDefinition || eventDefinition.type !== "friend" || !eventDefinition.friendCandidates) {
    throw new RangeError(`Exploration friend event not found: ${eventId}.`);
  }
  return eventDefinition;
};

const assertRandomValue = (randomValue: number) => {
  if (!Number.isFinite(randomValue) || randomValue < 0 || randomValue >= 1) {
    throw new RangeError("randomSource must return a number greater than or equal to 0 and less than 1.");
  }
};

export const createExplorationCompanionJoinRequest = ({
  eventId,
  randomSource,
}: {
  eventId: ExplorationEventId;
  randomSource: () => number;
}): ExplorationCompanionJoinRequest => {
  const eventDefinition = getFriendEventDefinition(eventId);
  const randomValue = randomSource();
  assertRandomValue(randomValue);
  const candidateIndex = Math.min(
    eventDefinition.friendCandidates.length - 1,
    Math.floor(randomValue * eventDefinition.friendCandidates.length),
  );
  const candidate = eventDefinition.friendCandidates[candidateIndex];
  if (!candidate) throw new RangeError(`Exploration friend candidate not found: ${eventId}.`);

  return {
    eventId,
    foodId: candidate.foodId as FoodId,
  };
};

export const applyExplorationCompanionJoin = ({
  createdAt,
  foodDefinitions,
  foodId,
  newFoodInstanceId,
  playerSaveData,
}: ApplyExplorationCompanionJoinInput): ApplyExplorationCompanionJoinResult => {
  if (playerSaveData.ownedFoods.length >= MAX_OWNED_FOOD_COUNT) {
    throw new RangeError(`ownedFoods cannot exceed ${MAX_OWNED_FOOD_COUNT}.`);
  }
  if (playerSaveData.ownedFoods.some((food) => food.instanceId === newFoodInstanceId)) {
    throw new RangeError(`FoodInstanceId already exists: ${newFoodInstanceId}.`);
  }

  const foodDefinition = foodDefinitions.find((definition) => definition.id === foodId);
  if (!foodDefinition) {
    throw new RangeError(`FoodDefinition not found: ${foodId}.`);
  }

  const joinedFoodInstance = createLevelOneFoodInstance({
    createdAt,
    foodDefinition,
    instanceId: newFoodInstanceId,
  });

  return {
    joinedFoodInstance,
    nextPlayerSaveData: addOwnedFoodInstanceToPlayerSaveData({
      foodInstance: joinedFoodInstance,
      saveData: playerSaveData,
    }),
    resultMessage: `${foodDefinition.name}が仲間になった！`,
  };
};
