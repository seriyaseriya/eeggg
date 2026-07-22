import type { FoodRank, FoodSystem } from "@/features/food/types";

const foodRankLabels = {
  basic: "基本",
  popular: "人気",
  premium: "高級",
  golden: "黄金",
} as const satisfies Record<FoodRank, string>;

const foodSystemLabels = {
  bread: "パン",
  rice: "ご飯",
  noodle: "麺",
  meat: "肉",
  seafood: "魚介",
  vegetable: "野菜",
  dairy: "乳製品",
  egg: "タマゴ",
  sweet: "スイーツ",
  none: "なし",
} as const satisfies Record<FoodSystem, string>;

export const getFoodRankLabel = (rank: FoodRank): string => foodRankLabels[rank];

export const getFoodSystemLabel = (system: FoodSystem): string => foodSystemLabels[system];