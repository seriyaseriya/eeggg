import type { BattleRewardSummary, BattleRewardViewModel } from "@/features/battle/types";

const toPositiveDisplayValue = (value: number) => `+${value}`;

export const createBattleRewardViewModel = (
  rewardSummary: BattleRewardSummary,
): BattleRewardViewModel => ({
  experience: {
    label: "パーティ経験値",
    value: rewardSummary.partyExperience,
    displayValue: toPositiveDisplayValue(rewardSummary.partyExperience),
  },
  fe: {
    label: "FE",
    value: rewardSummary.earnedFe,
    displayValue: toPositiveDisplayValue(rewardSummary.earnedFe),
  },
  growthResults: [],
});
