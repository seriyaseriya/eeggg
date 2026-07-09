import type { MoveId } from "@/features/battle/types";
import type { CookingRecipeId, EvolutionRecipeId } from "@/features/cooking/types";

export type FoodId = string;
export type ModifierId = string;

export type FoodRank = "基本" | "人気" | "高級" | "黄金";

export type FoodSystem =
  | "パン"
  | "ご飯"
  | "麺"
  | "肉"
  | "魚介"
  | "野菜"
  | "チーズ"
  | "タマゴ"
  | "スイーツ";

export type FoodStats = {
  hp: number;
  attack: number;
  defense: number;
  speed: number;
};

export type ModifierEffect = {
  target: "foodStats" | "miracleCooking" | "movePower";
  stat?: keyof FoodStats;
  amount: number;
};

export type Modifier = {
  id: ModifierId;
  name: string;
  description: string;
  placement: "prefix" | "suffix";
  effects: ModifierEffect[];
};

export type Food = {
  id: FoodId;
  name: string;
  rank: FoodRank;
  primarySystem: FoodSystem;
  secondarySystems: FoodSystem[];
  baseStats: FoodStats;
  defaultMoveIds: MoveId[];
  modifierSlots: number;
  evolutionRecipeIds: EvolutionRecipeId[];
  cookingRecipeIds: CookingRecipeId[];
  encyclopediaText: string;
  isGoldenArmyMember: boolean;
};
