import { notFound } from "next/navigation";
import { BattleResultPanel } from "@/features/battle/components/BattleResultPanel";
import type { BattleRewardViewModel } from "@/features/battle/types";
import { foodId, foodInstanceId } from "@/features/game/types/ids";

const isProduction = process.env.NODE_ENV === "production";

const previewRewardViewModel: BattleRewardViewModel = {
  experience: { label: "パーティ経験値", value: 120, displayValue: "+120" },
  fe: { label: "FE", value: 60, displayValue: "+60" },
  growthResults: [
    {
      instanceId: foodInstanceId("preview-result-food-1"),
      foodId: foodId("food_egg"),
      foodName: "タマゴゥ！",
      portraitSrc: "/images/characters/foods/tamagou.png",
      spritePath: "/sprites/foods/placeholder-egg.png",
      experienceGained: { label: "経験値", value: 120, displayValue: "+120" },
      experience: { previous: 80, next: 200, levelStart: 0, levelEnd: 220 },
      level: { previous: 4, next: 5, leveledUp: true, displayValue: "Lv.4 → Lv.5" },
      statIncreases: { hp: 2, attack: 1, defense: 0, sp: 1 },
      learnedMoveNames: ["たまごスマッシュ"],
    },
    {
      instanceId: foodInstanceId("preview-result-food-2"),
      foodId: foodId("food_white_rice"),
      foodName: "白ご飯",
      portraitSrc: "/images/characters/foods/white-rice.png",
      spritePath: "/images/characters/foods/white-rice.png",
      experienceGained: { label: "経験値", value: 120, displayValue: "+120" },
      experience: { previous: 260, next: 380, levelStart: 220, levelEnd: 480 },
      level: { previous: 5, next: 5, leveledUp: false, displayValue: null },
      statIncreases: { hp: 0, attack: 0, defense: 0, sp: 0 },
      learnedMoveNames: [],
    },
    {
      instanceId: foodInstanceId("preview-result-food-3"),
      foodId: foodId("food_udon"),
      foodName: "うどん",
      portraitSrc: "/images/characters/foods/udon.png",
      spritePath: "/images/characters/foods/udon.png",
      experienceGained: { label: "経験値", value: 120, displayValue: "+120" },
      experience: { previous: 450, next: 720, levelStart: 220, levelEnd: 760 },
      level: { previous: 5, next: 7, leveledUp: true, displayValue: "Lv.5 → Lv.7" },
      statIncreases: { hp: 3, attack: 2, defense: 1, sp: 0 },
      learnedMoveNames: ["麺ビンタ"],
    },
  ],
  recipeRewards: [{ name: "鶏肉" }],
};

export default function BattleResultPreviewPage() {
  if (isProduction) notFound();
  return <BattleResultPanel rewardViewModel={previewRewardViewModel} />;
}
