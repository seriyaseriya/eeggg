import type { FoodInstanceId } from "@/features/food/types";
import type { PlayerSaveData } from "@/features/save/types";

export type ApplyPartyFormationToPlayerSaveDataInput = {
  saveData: PlayerSaveData;
  partyInstanceIds: readonly FoodInstanceId[];
};

const MIN_PARTY_SIZE = 1;
const MAX_PARTY_SIZE = 3;

const assertPartySize = (partyInstanceIds: readonly FoodInstanceId[]) => {
  if (partyInstanceIds.length < MIN_PARTY_SIZE || partyInstanceIds.length > MAX_PARTY_SIZE) {
    throw new RangeError(
      `partyInstanceIds must contain ${MIN_PARTY_SIZE} to ${MAX_PARTY_SIZE} food instances.`,
    );
  }
};

const assertUniquePartyIds = (partyInstanceIds: readonly FoodInstanceId[]) => {
  const seen = new Set<FoodInstanceId>();
  const duplicates = new Set<FoodInstanceId>();

  for (const instanceId of partyInstanceIds) {
    if (seen.has(instanceId)) duplicates.add(instanceId);
    seen.add(instanceId);
  }

  if (duplicates.size > 0) {
    throw new RangeError(`Duplicate partyInstanceIds: ${[...duplicates].join(", ")}.`);
  }
};

export const applyPartyFormationToPlayerSaveData = ({
  partyInstanceIds,
  saveData,
}: ApplyPartyFormationToPlayerSaveDataInput): PlayerSaveData => {
  assertPartySize(partyInstanceIds);
  assertUniquePartyIds(partyInstanceIds);

  const ownedFoodIds = new Set(saveData.ownedFoods.map((food) => food.instanceId));
  const unknownIds = partyInstanceIds.filter((instanceId) => !ownedFoodIds.has(instanceId));

  if (unknownIds.length > 0) {
    throw new RangeError(`Party food instances are not owned: ${unknownIds.join(", ")}.`);
  }

  return {
    ...saveData,
    partyInstanceIds: [...partyInstanceIds],
  };
};
