import type { PlayerSaveData } from "@/features/save/types";

export type FinalizePlayerSaveDataInput = {
  saveData: PlayerSaveData;
  updatedAt: PlayerSaveData["updatedAt"];
};

const isoUtcDateTimePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const assertValidSaveTimestamp = (value: string, label: string) => {
  if (!isoUtcDateTimePattern.test(value) || Number.isNaN(Date.parse(value))) {
    throw new RangeError(`${label} must be an ISO 8601 UTC timestamp string.`);
  }
};

export const finalizePlayerSaveData = ({
  saveData,
  updatedAt,
}: FinalizePlayerSaveDataInput): PlayerSaveData => {
  assertValidSaveTimestamp(saveData.createdAt, "saveData.createdAt");
  assertValidSaveTimestamp(updatedAt, "updatedAt");

  if (Date.parse(updatedAt) < Date.parse(saveData.createdAt)) {
    throw new RangeError("updatedAt must not be earlier than saveData.createdAt.");
  }

  return {
    ...saveData,
    updatedAt,
  };
};
