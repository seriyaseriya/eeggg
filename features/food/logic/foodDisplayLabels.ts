import type { FoodLayer, FoodRank, FoodSystem } from "@/features/food/types";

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

const foodLayerLabels = {
  basicLower: "下層",
  basicMiddle: "中層",
  basicUpper: "上層",
  popularLowest: "最下層",
  popularLower: "下層",
  popularMiddle: "中層",
  popularUpper: "上層",
  premiumLower: "下層",
  premiumMiddle: "中層",
  premiumUpper: "上層",
  goldenLower: "下層",
  goldenUpper: "上層",
} as const satisfies Record<FoodLayer, string>;

export const getFoodRankLabel = (rank: FoodRank): string => foodRankLabels[rank];

export const getFoodSystemLabel = (system: FoodSystem): string => foodSystemLabels[system];

export const getFoodLayerLabel = (layer: FoodLayer): string => foodLayerLabels[layer];
