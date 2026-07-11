import type { FoodAttribute, FoodId, FoodSystem } from "@/features/food/types";
import type { BossId, FoodInstanceId, MoveId } from "@/features/game/types/ids";

export type BattleId = string;
export type { MoveId } from "@/features/game/types/ids";

export type BattleCommand = "attack" | "guard" | "move" | "surrender";

export type MoveTarget =
  | "singleEnemy"
  | "allEnemies"
  | "singleAlly"
  | "allAllies"
  | "self";

export type MoveRole = "attack" | "heal" | "buff" | "debuff" | "support";

export type MoveAttribute = FoodAttribute | "none";
export type EffectDurationTurns = 3 | 4 | 5 | 6;
export type StatStageTarget = "attack" | "defense";

export type MoveHealEffect = {
  valueType: "flat" | "maxHpRatio" | "attackRatio";
  amount: number;
};

export type MoveEffect =
  | {
      type: "statStage";
      stat: StatStageTarget;
      stages: -2 | -1 | 1 | 2;
      /** Usually 3 to 6 turns, depending on the move. */
      durationTurns: EffectDurationTurns;
    }
  | {
      type: "normalAttackEvasion";
      evasionChance: number;
      /** Usually 3 to 6 turns, depending on the move. */
      durationTurns: EffectDurationTurns;
    }
  | {
      type: "hpRecovery";
      heal: MoveHealEffect;
    }
  | {
      type: "spRecovery";
      valueType: "flat" | "maxSpRatio";
      amount: number;
    };

export type MoveDefinitionBase = {
  id: MoveId;
  name: string;
  system: FoodSystem;
  attribute: MoveAttribute;
  target: MoveTarget;
  /** Integer 0 or greater. */
  spCost: number;
  /** 0 to 100. */
  accuracy: number;
  effects: MoveEffect[];
  isExclusive: boolean;
  description: string;
};

export type AttackMoveDefinition = MoveDefinitionBase & {
  role: "attack";
  /** Multiplier applied to the base damage formula. 0 or greater. */
  damageMultiplier: number;
};

export type HealMoveDefinition = MoveDefinitionBase & {
  role: "heal";
  heal: MoveHealEffect;
};

export type BuffMoveDefinition = MoveDefinitionBase & {
  role: "buff";
};

export type DebuffMoveDefinition = MoveDefinitionBase & {
  role: "debuff";
};

export type SupportMoveDefinition = MoveDefinitionBase & {
  role: "support";
};

export type MoveDefinition =
  | AttackMoveDefinition
  | HealMoveDefinition
  | BuffMoveDefinition
  | DebuffMoveDefinition
  | SupportMoveDefinition;

export type LearnableMoveLevel = 1 | 5 | 10 | 15 | 20 | 25 | 30;

export type LearnableMove = {
  level: LearnableMoveLevel;
  moveId: MoveId;
  isExclusive: boolean;
};

export type BattleParticipant = {
  foodInstanceId: FoodInstanceId;
  currentHp: number;
  currentSp: number;
};

export type BossDefinition = {
  id: BossId;
  foodId: FoodId;
  name: string;
  battlePartyFoodIds: FoodId[];
  actionPatternId?: string;
};

export type Battle = {
  id: BattleId;
  turn: number;
  availableCommands: BattleCommand[];
  participants: {
    player: BattleParticipant[];
    enemy: BattleParticipant[];
  };
};

export type Move = MoveDefinition;
