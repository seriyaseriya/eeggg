import type { PlayerSaveData } from "@/features/save/types";

export type ApplyExplorationFeRewardInput = {
  amount: number;
  playerSaveData: PlayerSaveData;
};

export type ApplyExplorationFeRewardResult = {
  nextPlayerSaveData: PlayerSaveData;
  resultMessage: string;
};

const assertNonNegativeSafeInteger = (value: number, label: string) => {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer.`);
  }
};

export const applyExplorationFeReward = ({
  amount,
  playerSaveData,
}: ApplyExplorationFeRewardInput): ApplyExplorationFeRewardResult => {
  assertNonNegativeSafeInteger(playerSaveData.fe, "playerSaveData.fe");
  assertNonNegativeSafeInteger(amount, "amount");

  const nextFe = playerSaveData.fe + amount;
  assertNonNegativeSafeInteger(nextFe, "nextFe");

  return {
    nextPlayerSaveData: {
      ...playerSaveData,
      fe: nextFe,
    },
    resultMessage: `${amount}FEを手に入れた！`,
  };
};
