import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const errors = [];

const readSource = (relativePath) => readFileSync(resolve(root, relativePath), "utf8");
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const battleRewardSource = readSource("features/food/logic/battleReward.ts");
const rewardSummarySource = readSource("features/save/logic/applyBattleRewardSummaryToSave.ts");
const applyRewardSource = readSource("features/food/logic/applyBattleReward.ts");
const growthViewModelSource = readSource("features/battle/logic/createBattleGrowthResultViewModel.ts");

check(
  battleRewardSource.includes("export const HOME_EXPERIENCE_RATE = 0.75"),
  "Bench experience rate should remain centralized at 75%.",
);
check(
  battleRewardSource.includes("Math.ceil(Math.floor(baseExperience) * rate)"),
  "Distributed experience should round bench fractional EXP upward with Math.ceil.",
);
check(
  rewardSummarySource.includes("const homeFoods = saveData.ownedFoods") &&
    rewardSummarySource.includes(".filter((foodInstance) => !participantInstanceIdSet.has(foodInstance.instanceId))") &&
    rewardSummarySource.includes("homeFoods,"),
  "Reward summary should build homeFoods from owned non-party instances by instanceId.",
);
check(
  applyRewardSource.includes("...battleRewardResult.participantResults") &&
    applyRewardSource.includes("...battleRewardResult.homeResults"),
  "Reward application should reuse the existing participant + home result pipeline.",
);
check(
  growthViewModelSource.includes("rewardResult.participantResults") &&
    !growthViewModelSource.includes("rewardResult.homeResults"),
  "Battle Result presentation should keep focusing participant results, not bench entries.",
);

if (errors.length > 0) {
  console.error("Bench experience validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Bench experience validation passed.");
console.log(JSON.stringify({ benchRate: 0.75, rounding: "ceil", display: "participants-only" }, null, 2));
