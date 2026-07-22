import type {
  BattleResultState,
  BattleRewardDefinition,
  BattleRewardSummary,
} from "@/features/battle/types";

export type CreateBattleRewardSummaryInput = {
  battleResult: BattleResultState;
  rewardDefinition: BattleRewardDefinition;
};

const assertNonNegativeInteger = (value: number, label: string) => {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative integer.`);
  }
};

export const createBattleRewardSummary = ({
  battleResult,
  rewardDefinition,
}: CreateBattleRewardSummaryInput): BattleRewardSummary | null => {
  assertNonNegativeInteger(rewardDefinition.partyExperience, "rewardDefinition.partyExperience");
  assertNonNegativeInteger(rewardDefinition.earnedFe, "rewardDefinition.earnedFe");

  if (battleResult.status !== "victory") return null;

  return {
    partyExperience: rewardDefinition.partyExperience,
    earnedFe: rewardDefinition.earnedFe,
  };
};
