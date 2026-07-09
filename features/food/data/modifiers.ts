import type { Modifier } from "@/features/food/types";

export const sampleModifiers: Modifier[] = [
  {
    id: "modifier_spicy",
    name: "激辛",
    description: "攻撃が上がる。プリンについてもなぜか強い。",
    placement: "prefix",
    effects: [
      {
        target: "foodStats",
        stat: "attack",
        amount: 3,
      },
      {
        target: "movePower",
        amount: 1,
      },
    ],
  },
  {
    id: "modifier_with_seasonal_sauce",
    name: "季節のソースを添えて",
    description: "HPとミラクル調理の期待感が少し上がる、妙に上品な修飾。",
    placement: "suffix",
    effects: [
      {
        target: "foodStats",
        stat: "hp",
        amount: 4,
      },
      {
        target: "miracleCooking",
        amount: 1,
      },
    ],
  },
];
