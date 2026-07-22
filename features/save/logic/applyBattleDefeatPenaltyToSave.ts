import type { BattleDefeatPenaltyResult } from "@/features/battle/types";
import type { PlayerSaveData } from "@/features/save/types";

export type ApplyBattleDefeatPenaltyToPlayerSaveDataInput = {
  saveData: PlayerSaveData;
  penaltyResult: BattleDefeatPenaltyResult;
};

const assertNonNegativeSafeInteger = (value: number, label: string) => {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer.`);
  }
};

const assertValidPenaltyResult = (result: BattleDefeatPenaltyResult) => {
  assertNonNegativeSafeInteger(result.previousFe, "penaltyResult.previousFe");
  assertNonNegativeSafeInteger(result.lostFe, "penaltyResult.lostFe");
  assertNonNegativeSafeInteger(result.nextFe, "penaltyResult.nextFe");

  if (result.lostFe > result.previousFe) {
    throw new RangeError("penaltyResult.lostFe must not exceed penaltyResult.previousFe.");
  }

  if (result.nextFe !== result.previousFe - result.lostFe) {
    throw new RangeError("Battle defeat penalty result FE values are inconsistent.");
  }
};

export const applyBattleDefeatPenaltyToPlayerSaveData = ({
  saveData,
  penaltyResult,
}: ApplyBattleDefeatPenaltyToPlayerSaveDataInput): PlayerSaveData => {
  assertNonNegativeSafeInteger(saveData.fe, "saveData.fe");
  assertValidPenaltyResult(penaltyResult);

  if (saveData.fe !== penaltyResult.previousFe) {
    throw new RangeError("penaltyResult.previousFe must match saveData.fe.");
  }

  return {
    ...saveData,
    fe: penaltyResult.nextFe,
  };
};
