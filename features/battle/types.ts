import type { FoodAttribute, FoodId, FoodStats, FoodSystem } from "@/features/food/types";
import type { BossId, FoodInstanceId, MoveId } from "@/features/game/types/ids";

export type BattleId = string;
export type { MoveId } from "@/features/game/types/ids";

export type BattleCommand = "attack" | "guard" | "move" | "surrender";
export type BattleType = "normal" | "boss";
export type BattlePhase =
  | "intro"
  | "command-selection"
  | "action-resolution"
  | "turn-end"
  | "victory"
  | "defeat"
  | "surrendered";
export type BattleSide = "player" | "enemy";
export type BattlePartyIndex = 0 | 1 | 2;
export type BattleStatStage = -2 | -1 | 0 | 1 | 2;
export type BattleTimedStatStage = {
  stage: BattleStatStage;
  remainingTurns: number;
};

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

export type BattleParticipant = {
  foodInstanceId: FoodInstanceId;
  currentHp: number;
  currentSp: number;
};

export type BattleCombatantState = {
  instanceId: FoodInstanceId;
  foodId: FoodId;
  attributes: readonly FoodAttribute[];
  side: BattleSide;
  partyIndex: BattlePartyIndex;
  name: string;
  spritePath: string;
  level: number;
  maxHp: number;
  currentHp: number;
  maxSp: number;
  currentSp: number;
  attack: number;
  defense: number;
  knownMoveIds: MoveId[];
  rest: {
    isResting: boolean;
    remainingTurns: number;
  };
  statStages: {
    attack: BattleTimedStatStage;
    defense: BattleTimedStatStage;
  };
  guard: {
    isActive: boolean;
  };
  evasionUp: {
    isActive: boolean;
    remainingTurns: number;
  };
};

export type BattleActionSelection =
  | {
      command: "attack";
      actorId: FoodInstanceId;
      targetId: FoodInstanceId;
    }
  | {
      command: "guard";
      actorId: FoodInstanceId;
    }
  | {
      command: "move";
      actorId: FoodInstanceId;
      moveId: MoveId;
      targetIds: FoodInstanceId[];
    }
  | {
      command: "surrender";
      actorId: FoodInstanceId;
    };

export type BattleActionQueueEntry = {
  actorId: FoodInstanceId;
  action: BattleActionSelection;
};

export type BattleActionQueue = BattleActionQueueEntry[];

export type BattleLogType =
  | "attack-started"
  | "move-used"
  | "damage"
  | "heal"
  | "sp-recovered"
  | "evasion-up-started"
  | "evasion-up-duration-refreshed"
  | "evasion-up-expired"
  | "stat-stage-changed"
  | "stat-stage-duration-refreshed"
  | "stat-stage-expired"
  | "guard-started"
  | "rest-started"
  | "rest-recovered"
  | "miss"
  | "evaded"
  | "no-effect"
  | "critical"
  | "super-effective"
  | "not-very-effective"
  | "battle-start"
  | "turn-start"
  | "turn-end"
  | "victory"
  | "defeat"
  | "surrendered";

export type BattleLogEntry =
  | {
      type: "attack-started";
      actorId: FoodInstanceId;
      targetId: FoodInstanceId;
    }
  | {
      type: "move-used";
      actorId: FoodInstanceId;
      moveId: MoveId;
      targetIds: FoodInstanceId[];
    }
  | {
      type: "damage";
      targetId: FoodInstanceId;
      value: number;
    }
  | {
      type: "heal";
      targetId: FoodInstanceId;
      value: number;
    }
  | {
      type: "sp-recovered";
      targetId: FoodInstanceId;
      value: number;
    }
  | {
      type: "evasion-up-started";
      targetId: FoodInstanceId;
      remainingTurns: number;
    }
  | {
      type: "evasion-up-duration-refreshed";
      targetId: FoodInstanceId;
      previousRemainingTurns: number;
      nextRemainingTurns: number;
    }
  | {
      type: "evasion-up-expired";
      targetId: FoodInstanceId;
    }
  | {
      type: "stat-stage-changed";
      targetId: FoodInstanceId;
      stat: StatStageTarget;
      previousStage: BattleStatStage;
      nextStage: BattleStatStage;
      stagesApplied: number;
    }
  | {
      type: "stat-stage-duration-refreshed";
      targetId: FoodInstanceId;
      stat: StatStageTarget;
      stage: BattleStatStage;
      previousRemainingTurns: number;
      nextRemainingTurns: number;
    }
  | {
      type: "stat-stage-expired";
      targetId: FoodInstanceId;
      stat: StatStageTarget;
      previousStage: BattleStatStage;
    }
  | {
      type: "guard-started";
      actorId: FoodInstanceId;
    }
  | {
      type: "rest-started";
      targetId: FoodInstanceId;
    }
  | {
      type: "rest-recovered";
      targetId: FoodInstanceId;
      recoveredHp: number;
    }
  | {
      type: "miss";
      actorId: FoodInstanceId;
      targetId: FoodInstanceId;
    }
  | {
      type: "evaded";
      actorId: FoodInstanceId;
      targetId: FoodInstanceId;
    }
  | {
      type: "no-effect";
      targetId?: FoodInstanceId;
    }
  | {
      type: "critical";
      targetId: FoodInstanceId;
    }
  | {
      type: "super-effective";
      targetId: FoodInstanceId;
    }
  | {
      type: "not-very-effective";
      targetId: FoodInstanceId;
    }
  | {
      type: "battle-start";
    }
  | {
      type: "turn-start";
      turnNumber: number;
    }
  | {
      type: "turn-end";
      turnNumber: number;
    }
  | {
      type: "victory";
    }
  | {
      type: "defeat";
    }
  | {
      type: "surrendered";
    };

export type BattleResultState =
  | {
      status: "ongoing";
    }
  | {
      status: "victory";
    }
  | {
      status: "defeat";
    }
  | {
      status: "surrendered";
    };

export type BattleRewardDefinition = {
  partyExperience: number;
  earnedFe: number;
};

export type BattleRewardSummary = {
  partyExperience: number;
  earnedFe: number;
};

export type BattleGrowthResultViewModel = {
  instanceId: FoodInstanceId;
  foodName: string;
  experienceGained: {
    label: string;
    value: number;
    displayValue: string;
  };
  level: {
    previous: number;
    next: number;
    leveledUp: boolean;
    displayValue: string | null;
  };
  statIncreases: {
    hp: number;
    attack: number;
    defense: number;
    sp: number;
  };
  learnedMoveNames: readonly string[];
};

export type BattleRewardViewModel = {
  experience: {
    label: string;
    value: number;
    displayValue: string;
  };
  fe: {
    label: string;
    value: number;
    displayValue: string;
  };
  growthResults: readonly BattleGrowthResultViewModel[];
};

export type BattleDefeatPenaltyResult = {
  previousFe: number;
  lostFe: number;
  nextFe: number;
};

export type BattleDefeatPenaltyViewModel = {
  lostFe: {
    label: string;
    value: number;
    displayValue: string;
  };
};

export type BattleState = {
  battleId: BattleId;
  battleType: BattleType;
  phase: BattlePhase;
  turnNumber: number;
  firstSide: BattleSide;
  currentSide: BattleSide;
  playerCombatants: BattleCombatantState[];
  enemyCombatants: BattleCombatantState[];
  selectedActions: BattleActionSelection[];
  logs: BattleLogEntry[];
  result: BattleResultState;
};

export type BattleEnemyInput = {
  instanceId: FoodInstanceId;
  foodId: FoodId;
  experience: number;
  inheritedStatBonuses: FoodStats;
  knownMoveIds: MoveId[];
};

export type BattleCombatantViewModel = {
  instanceId: FoodInstanceId;
  side: BattleSide;
  partyIndex: BattlePartyIndex;
  name: string;
  spritePath: string;
  level: number;
  hp: {
    current: number;
    max: number;
    ratio: number;
  };
  sp: {
    current: number;
    max: number;
    ratio: number;
  };
  isResting: boolean;
  remainingRestTurns: number;
  isGuarding: boolean;
  attackStage: BattleStatStage;
  defenseStage: BattleStatStage;
  attackStageRemainingTurns: number;
  defenseStageRemainingTurns: number;
  hasEvasionUp: boolean;
  evasionUpRemainingTurns: number;
  knownMoves: BattleMoveViewModel[];
  reservedActionLabel: string | null;
  isCurrentCommandActor: boolean;
};

export type BattleMoveViewModel = {
  id: MoveId;
  name: string;
  attribute: MoveAttribute;
  role: MoveRole;
  target: MoveTarget;
  spCost: number;
  accuracy: number;
  powerLabel?: string;
};

export type BattleTargetSelectionIntent =
  | {
      command: "attack";
      actorId: FoodInstanceId;
    }
  | {
      command: "move";
      actorId: FoodInstanceId;
      moveId: MoveId;
    };

export type BattleSelectableTargetMode = "single" | "all" | "self" | "none";

export type BattleSelectableTargetsResult = {
  targetIds: FoodInstanceId[];
  mode: BattleSelectableTargetMode;
  requiresTargetSelection: boolean;
};

export type BattleViewModel = {
  phase: BattlePhase;
  turnNumber: number;
  currentSide: BattleSide;
  playerCombatants: BattleCombatantViewModel[];
  enemyCombatants: BattleCombatantViewModel[];
  playerActionReservations: {
    actorId: FoodInstanceId;
    label: string;
  }[];
  canSurrender: boolean;
  logs: BattleLogViewModelEntry[];
  result: BattleResultState;
  isResolving: boolean;
};

export type BattleLogViewModelEntry = {
  key: string;
  type: BattleLogType;
  label: string;
  tokens: BattleLogViewModelToken[];
  plainText: string;
  presentation: BattleLogPresentationCue;
  entry: BattleLogEntry;
};

export type BattleLogPresentationCue =
  | {
      kind: "none";
    }
  | {
      kind: "focus-actor";
      actorId: FoodInstanceId;
      moveId?: MoveId;
    }
  | {
      kind: "damage";
      targetId: FoodInstanceId;
      value: number;
    }
  | {
      kind: "heal";
      targetId: FoodInstanceId;
      value: number;
    }
  | {
      kind: "sp-recovery";
      targetId: FoodInstanceId;
      value: number;
    }
  | {
      kind: "status-change";
      targetId: FoodInstanceId;
      status: "attack" | "defense" | "evasion" | "guard" | "rest";
      change: "started" | "increased" | "decreased" | "refreshed" | "expired" | "recovered";
    }
  | {
      kind: "miss";
      targetId?: FoodInstanceId;
    }
  | {
      kind: "evaded";
      targetId: FoodInstanceId;
    }
  | {
      kind: "no-effect";
      targetId?: FoodInstanceId;
    }
  | {
      kind: "critical";
      targetId: FoodInstanceId;
    }
  | {
      kind: "effectiveness";
      effectiveness: "super-effective" | "not-very-effective";
    }
  | {
      kind: "battle-result";
      result: "victory" | "defeat";
    };

export type BattleLogViewModelToken =
  | {
      type: "text";
      text: string;
    }
  | {
      type: "combatant-name";
      combatantId: FoodInstanceId;
      text: string;
    }
  | {
      type: "move-name";
      moveId: MoveId;
      text: string;
    }
  | {
      type: "value";
      value: number;
      text: string;
    }
  | {
      type: "emphasis";
      text: string;
      emphasis: "positive" | "negative" | "strong";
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
