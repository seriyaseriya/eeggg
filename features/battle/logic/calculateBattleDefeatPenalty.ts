import type {
  BattleDefeatPenaltyResult,
  BattleDefeatPenaltyViewModel,
} from "@/features/battle/types";

const DEFEAT_FE_LOSS_RATE = 0.2;

const assertNonNegativeSafeInteger = (value: number, label: string) => {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer.`);
  }
};

export const calculateBattleDefeatPenalty = (currentFe: number): BattleDefeatPenaltyResult => {
  assertNonNegativeSafeInteger(currentFe, "currentFe");

  const lostFe = Math.round(currentFe * DEFEAT_FE_LOSS_RATE);
  const nextFe = Math.max(0, currentFe - lostFe);

  assertNonNegativeSafeInteger(lostFe, "lostFe");
  assertNonNegativeSafeInteger(nextFe, "nextFe");

  return {
    previousFe: currentFe,
    lostFe,
    nextFe,
  };
};

export const createBattleDefeatPenaltyViewModel = (
  result: BattleDefeatPenaltyResult,
): BattleDefeatPenaltyViewModel => {
  assertNonNegativeSafeInteger(result.previousFe, "result.previousFe");
  assertNonNegativeSafeInteger(result.lostFe, "result.lostFe");
  assertNonNegativeSafeInteger(result.nextFe, "result.nextFe");

  if (result.nextFe !== result.previousFe - result.lostFe) {
    throw new RangeError("Battle defeat penalty result FE values are inconsistent.");
  }

  return {
    lostFe: {
      label: "失ったFE",
      value: result.lostFe,
      displayValue: `-${result.lostFe}`,
    },
  };
};
