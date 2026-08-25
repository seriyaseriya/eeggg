import type { FoodAttribute, FoodId, FoodStats, FoodSystem } from "@/features/food/types";
import type { BattleVfxAnchor } from "@/features/battle-vfx/types";
import type { BossId, FoodInstanceId, ModifierId, MoveId, SkillId } from "@/features/game/types/ids";

export type BattleId = string;
export type { MoveId } from "@/features/game/types/ids";

export type BattleCommand = "attack" | "guard" | "move" | "surrender";
export type BattleType = "normal" | "boss";
export type BattleEngine = "legacy" | "realtime";
export type BattleContractKind =
  | "normal-encounter"
  | "dungeon-first-victory-recipe"
  | "stage-enemy-symbol"
  | "stage-sparring"
  | "stage-boss-gate";
export type BattleContract = {
  kind: BattleContractKind;
  normalReward: "victory-only";
  specialReward: "none" | "first-victory-recipe" | "stage-completion" | "story-victory";
  victoryProgression: "none" | "mark-enemy-defeated" | "mark-sparring-victory" | "mark-boss-gate-defeated";
  defeatProgression: "none" | "story-result";
  surrenderProgression: "none" | "story-result";
  returnPolicy: "dungeon" | "stage";
};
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
  | "selectedEnemy"
  | "singleEnemy"
  | "allEnemies"
  | "selectedAlly"
  | "singleAlly"
  | "allAllies"
  | "self";

export type MoveRole = "attack" | "heal" | "buff" | "debuff" | "support";
export type MoveVisualEffectTrigger = "moveUsed" | "hit" | "heal" | "buff" | "debuff" | "barrier" | "revive";

export type MoveVisualEffectBinding = {
  visualEffectId: string;
  trigger: MoveVisualEffectTrigger;
  anchor?: BattleVfxAnchor;
};

export type MoveAttribute = FoodAttribute | "none";
export type EffectDurationTurns = 3 | 4 | 5 | 6;
export type StatStageTarget = "attack" | "defense";
export type MoveEffectTrigger = "onMove" | "beforeMove" | "beforeDamage" | "afterDamage" | "afterMove";
export type ReactiveMoveEffectTrigger = "afterEvade";

export type MoveHealEffect = {
  valueType: "flat" | "maxHpRatio" | "attackRatio";
  amount: number;
};

export type BattleStatus =
  | {
      id: string;
      type: "barrier";
      remainingValue: number;
    }
  | {
      id: string;
      type: "damageReduction";
      ratio: number;
      remainingTurns?: number;
      remainingHits?: number;
    }
  | {
      id: string;
      type: "regeneration";
      hpRatio: number;
      remainingTurns: number;
    }
  | {
      id: string;
      type: "nextAttackBoost";
      multiplier: number;
      remainingTurns?: number;
      untilUsed?: true;
    }
  | {
      id: string;
      type: "nextAccuracyBoost";
      accuracy: number;
      remainingTurns?: number;
      untilUsed?: true;
    }
  | {
      id: string;
      type: "accuracyModifier";
      accuracyDelta: number;
      remainingTurns: number;
    }
  | {
      id: string;
      type: "evasionModifier";
      evasionChanceDelta: number;
      remainingTurns: number;
    }
  | {
      id: string;
      type: "reactiveMoveEffect";
      trigger: ReactiveMoveEffectTrigger;
      moveId: MoveId;
      effects: MoveEffect[];
      remainingTurns: number;
    }
  | {
      id: string;
      type: "attributeChange";
      attribute: FoodAttribute;
      remainingTurns: number;
    };

export type MoveUsageScaling = {
  property: "damageMultiplier";
  perUse: number;
  max: number;
};

export type MoveEffectBase = {
  target?: MoveTarget;
  chance?: number;
  trigger?: MoveEffectTrigger;
};

export type MoveEffectCondition =
  | {
      type: "selfHpAtMost";
      ratio: number;
    }
  | {
      type: "targetHpAtMost";
      ratio: number;
    }
  | {
      type: "actedBeforeTarget";
    }
  | {
      type: "targetAttribute";
      attribute: FoodAttribute;
    }
  | {
      type: "selfRankLowerThanTarget";
      stat: StatStageTarget;
    }
  | {
      type: "notHitThisTurn";
    };

export type MoveDamageEffect = MoveEffectBase & {
  type: "damage";
  multiplier: number;
  defenseIgnoreRatio?: number;
  ignorePositiveDefenseStages?: number;
  ignoreAllPositiveDefenseStages?: boolean;
};

export type MoveEffect =
  | MoveDamageEffect
  | (MoveEffectBase & {
      type: "healHp";
      heal: MoveHealEffect;
    })
  | (MoveEffectBase & {
      type: "healSp";
      valueType: "flat" | "maxSpRatio";
      amount: number;
    })
  | (MoveEffectBase & {
      type: "statStage";
      stat: StatStageTarget;
      mode?: "add" | "setToMax";
      stages: -2 | -1 | 1 | 2;
      /** Usually 3 to 6 turns, depending on the move. */
      durationTurns: EffectDurationTurns;
    })
  | (MoveEffectBase & {
      type: "evasionModifier";
      evasionChance: number;
      /** Usually 3 to 6 turns, depending on the move. */
      durationTurns: EffectDurationTurns;
    })
  | (MoveEffectBase & {
      type: "barrier";
      hpRatio: number;
      bonusWhenBarrierRatioAtLeast?: number;
      bonusCurrentBarrierRatio?: number;
    })
  | (MoveEffectBase & {
      type: "damageReduction";
      ratio: number;
      durationTurns?: number;
      hitCount?: number;
    })
  | (MoveEffectBase & {
      type: "drain";
      ratio: number;
    })
  | (MoveEffectBase & {
      type: "recoil";
      valueType: "maxHpRatio" | "damageRatio";
      ratio: number;
    })
  | (MoveEffectBase & {
      type: "cleanse";
      mode: "one" | "all";
    })
  | (MoveEffectBase & {
      type: "removeBuff";
      mode: "one" | "all";
    })
  | (MoveEffectBase & {
      type: "regeneration";
      hpRatio: number;
      durationTurns: number;
    })
  | (MoveEffectBase & {
      type: "nextAttackBoost";
      multiplier: number;
      durationTurns?: number;
      untilUsed?: true;
    })
  | (MoveEffectBase & {
      type: "nextAccuracyBoost";
      accuracy: number;
      durationTurns?: number;
      untilUsed?: true;
    })
  | (MoveEffectBase & {
      type: "accuracyModifier";
      accuracyDelta: number;
      durationTurns: EffectDurationTurns;
    })
  | (MoveEffectBase & {
      type: "revive";
      hpRatio: number;
    })
  | (MoveEffectBase & {
      type: "copyBuffs";
      stats: StatStageTarget[];
    })
  | (MoveEffectBase & {
      type: "changeAttribute";
      attribute?: FoodAttribute;
      selection?: "runtimeChoice";
      durationTurns: number;
    })
  | (MoveEffectBase & {
      type: "reactive";
      reactiveTrigger: ReactiveMoveEffectTrigger;
      effects: MoveEffect[];
      durationTurns: number;
      durationSeconds?: number;
    })
  | (MoveEffectBase & {
      type: "repeatMove";
      repeatCount: number;
      consumeSp?: boolean;
    })
  | (MoveEffectBase & {
      type: "multiHit";
      minHits: number;
      maxHits?: number;
      damage: MoveDamageEffect;
    })
  | (MoveEffectBase & {
      type: "conditional";
      condition: MoveEffectCondition;
      effects?: MoveEffect[];
      whenTrue?: MoveEffect[];
      whenFalse?: MoveEffect[];
    })
  | (MoveEffectBase & {
      type: "randomChoice";
      choices: MoveEffect[][];
    })
  | (MoveEffectBase & {
      type: "randomPick";
      pool: MoveEffect[][];
      count: number;
      replacement?: boolean;
    })
  | (MoveEffectBase & {
      type: "normalAttackEvasion";
      evasionChance: number;
      /** Usually 3 to 6 turns, depending on the move. */
      durationTurns: EffectDurationTurns;
    })
  | (MoveEffectBase & {
      type: "hpRecovery";
      heal: MoveHealEffect;
    })
  | (MoveEffectBase & {
      type: "spRecovery";
      valueType: "flat" | "maxSpRatio";
      amount: number;
    })
  | (MoveEffectBase & {
      type: "temperature";
      delta: number;
    })
  | (MoveEffectBase & {
      type: "seed";
      count: number;
    })
  | (MoveEffectBase & {
      type: "gauge";
      gauge: "normalAttack" | "move";
      amount: number;
    })
  | (MoveEffectBase & {
      type: "statModifier";
      stat: "attack" | "defense" | "damage" | "normalAttackDamage";
      ratio: number;
      durationSeconds?: number;
    })
  | (MoveEffectBase & {
      type: "cooldownModifier";
      cooldown: "normalAttack" | "move";
      amountSeconds: number;
      durationSeconds?: number;
    });

export type MoveDefinitionBase = {
  id: MoveId;
  name: string;
  system: FoodSystem;
  rank?: "D" | "C" | "B" | "A" | "S";
  attribute: MoveAttribute;
  target: MoveTarget;
  /** Integer 0 or greater. */
  spCost: number;
  /** 0 to 100. */
  accuracy: number;
  guaranteedHit?: boolean;
  /** Higher priority actions resolve earlier. Default is 0. */
  priority?: number;
  oncePerBattle?: boolean;
  cooldownTurns?: number;
  usageScaling?: MoveUsageScaling;
  visualEffectId?: string;
  visualEffects?: MoveVisualEffectBinding[];
  effects: MoveEffect[];
  isExclusive: boolean;
  uniqueFoodId?: FoodId;
  uniqueFoodName?: string;
  uniqueTier?: "normal" | "lv1" | "highLevel";
  description: string;
};

export type AttackMoveDefinition = MoveDefinitionBase & {
  role: "attack";
  /** Legacy multiplier. New data should use effects: [{ type: "damage", multiplier }]. */
  damageMultiplier?: number;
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
  statuses?: BattleStatus[];
  moveRuntime?: Partial<Record<MoveId, {
    useCount: number;
    cooldownRemainingTurns: number;
    cooldownStartedThisTurn?: boolean;
    usedThisBattle: boolean;
  }>>;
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
  | "barrier-started"
  | "barrier-absorbed"
  | "hp-drained"
  | "recoil-damage"
  | "cleansed"
  | "regeneration-heal"
  | "revived"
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
      type: "barrier-started";
      targetId: FoodInstanceId;
      value: number;
    }
  | {
      type: "barrier-absorbed";
      targetId: FoodInstanceId;
      value: number;
    }
  | {
      type: "hp-drained";
      actorId: FoodInstanceId;
      targetId: FoodInstanceId;
      value: number;
    }
  | {
      type: "recoil-damage";
      targetId: FoodInstanceId;
      value: number;
    }
  | {
      type: "cleansed";
      targetId: FoodInstanceId;
    }
  | {
      type: "regeneration-heal";
      targetId: FoodInstanceId;
      value: number;
    }
  | {
      type: "revived";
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
  foodId: FoodId;
  foodName: string;
  portraitSrc: string;
  spritePath: string;
  experienceGained: {
    label: string;
    value: number;
    displayValue: string;
  };
  experience: {
    previous: number;
    next: number;
    levelStart: number;
    levelEnd: number;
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
  recipeRewards?: readonly {
    name: string;
  }[];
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

export type EnemyBattleScaling = {
  maxHpMultiplier?: number;
  attackMultiplier?: number;
  defenseMultiplier?: number;
  maxSpMultiplier?: number;
};

export type BattleEnemyInput = {
  instanceId: FoodInstanceId;
  foodId: FoodId;
  experience: number;
  progressionStatBonuses?: FoodStats;
  inheritedStatBonuses: FoodStats;
  foodSystemStatBonuses?: FoodStats;
  battleScaling?: EnemyBattleScaling;
  miracleCookingCount?: number;
  modifierIds?: ModifierId[];
  knownMoveIds: MoveId[];
  equippedSkillIds?: readonly SkillId[];
};

export type BattleCombatantViewModel = {
  instanceId: FoodInstanceId;
  foodId: FoodId;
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
  isUsable: boolean;
  disabledReason?: "sp" | "oncePerBattle" | "cooldown";
  cooldownRemainingTurns?: number;
  visualEffectId?: string;
  visualEffects?: MoveVisualEffectBinding[];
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
