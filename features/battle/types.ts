import type { FoodSystem } from "@/features/food/types";

export type BattleId = string;
export type MoveId = string;

export type BattleCommand = "攻撃" | "技" | "にげる";

export type MoveRole = "物理攻撃" | "高火力" | "魔法攻撃" | "バフ" | "デバフ" | "回復" | "サポート";

export type Move = {
  id: MoveId;
  name: string;
  system: FoodSystem;
  role: MoveRole;
  power: number;
  accuracy: number;
  learnedAtLevel: number;
  inheritance: "miracleCooking";
  description: string;
};

export type BattleParticipant = {
  foodInstanceId: string;
  currentHp: number;
};

export type Battle = {
  id: BattleId;
  turn: number;
  availableCommands: BattleCommand[];
  participants: BattleParticipant[];
};
