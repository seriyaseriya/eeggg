import type { ModifierDefinition } from "@/features/food/types";
import { modifierId } from "@/features/game/types/ids";

export const sampleModifierDefinitions = [
  {
    id: modifierId("modifier_spicy"),
    name: "激辛",
    description: "攻撃が固定値で上がる、勢い重視の修飾詞。",
    rarity: "common",
    selectionWeight: 40,
    placement: "prefix",
    effects: [{ kind: "flatStatBonus", stat: "attack", amount: 3 }],
  },
  {
    id: modifierId("modifier_love_filled"),
    name: "愛情たっぷり",
    description: "毎ターン最大HPに応じて少し回復する、やさしい修飾詞。",
    rarity: "rare",
    selectionWeight: 20,
    placement: "prefix",
    effects: [{ kind: "turnRecovery", stat: "hp", valueType: "maxStatRatio", amount: 0.05 }],
  },
  {
    id: modifierId("modifier_sparkling"),
    name: "キラキラ",
    description: "FE獲得量が少し増える、発見が楽しくなる修飾詞。",
    rarity: "epic",
    selectionWeight: 8,
    placement: "prefix",
    effects: [{ kind: "feMultiplier", multiplier: 1.1 }],
  },
  {
    id: modifierId("modifier_legendary"),
    name: "伝説の",
    description: "全能力とボスへのダメージが上がり、熱属性も帯びる特別な修飾詞。",
    rarity: "legendary",
    selectionWeight: 1,
    placement: "prefix",
    effects: [
      { kind: "statMultiplier", stat: "all", multiplier: 1.05 },
      { kind: "bossDamageMultiplier", multiplier: 1.15 },
      { kind: "addAttribute", attribute: "heat" },
    ],
  },
] satisfies ModifierDefinition[];

export const sampleModifiers = sampleModifierDefinitions;
