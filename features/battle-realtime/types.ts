import type {
  BattleLogEntry,
  BattlePartyIndex,
  BattleSide,
  BattleStatStage,
  MoveDefinition,
  MoveEffect,
  StatStageTarget,
} from "@/features/battle/types";
import type { FoodAttribute, FoodRank, FoodSystem } from "@/features/food/types";
import type { FoodId, FoodInstanceId, MoveId, SkillId } from "@/features/game/types/ids";
import type {
  RealtimeBenefitEffect,
  RealtimeBenefitTarget,
  SkillDefinition,
} from "@/features/skills/types";

export type RealtimeBattlePhase = "ready" | "running" | "victory" | "defeat" | "surrendered";
export type RealtimeBattleType = "normal" | "boss";

export type RealtimeBattleResult =
  | { status: "ongoing" }
  | { status: "victory" }
  | { status: "defeat" }
  | { status: "surrendered" };

export type RealtimeStatusClassification = "buff" | "debuff" | "neutral";

export type RealtimeStatusDurationMode = "temporary" | "battlePersistent";

export type RealtimeStatusEffectKind =
  | "attackModifier"
  | "defenseModifier"
  | "accuracyModifier"
  | "evasionModifier"
  | "normalAttackDamageModifier"
  | "normalAttackCooldownModifier"
  | "moveCooldownModifier"
  | "spCostModifier"
  | "maxHpModifier"
  | "barrier"
  | "damageReduction"
  | "regeneration"
  | "nextAttackBoost"
  | "nextAccuracyBoost"
  | "attributeChange"
  | "reactiveMoveEffect";

export type RealtimeStatusValue =
  | {
      valueType: "ratio";
      value: number;
    }
  | {
      valueType: "flat";
      value: number;
    };

export type RealtimeStatus = {
  id: string;
  effectKind: RealtimeStatusEffectKind;
  value?: RealtimeStatusValue;
  sourceSkillId: SkillId;
  sourceCombatantId: FoodInstanceId;
  classification: RealtimeStatusClassification;
  durationMode: RealtimeStatusDurationMode;
  remainingMs?: number;
  effectIndex?: number;
  remainingValue?: number;
  remainingHits?: number;
  tickIntervalMs?: number;
  tickAccumulatorMs?: number;
  hpRatio?: number;
  spRatio?: number;
  multiplier?: number;
  accuracy?: number;
  attribute?: FoodAttribute;
  reactiveTrigger?: "afterEvade";
  reactiveEffects?: MoveEffect[];
};

export type { RealtimeBenefitEffect, RealtimeBenefitTarget };

export type RealtimeSkillDefinition = SkillDefinition | MoveDefinition;

export type RealtimeMoveRuntimeState = {
  useCount: number;
  usedThisBattle: boolean;
  cooldownRemainingMs: number;
};

export type RealtimeSkillRuntimeTag =
  | "normalAttack"
  | "heavy"
  | "finisher"
  | "heal"
  | "barrier"
  | "buff"
  | "debuff"
  | "temperature"
  | "seed"
  | "multiHit"
  | "risk";

export type RealtimeSkillRuntimeMetadata = {
  primaryCategory?: RealtimeSkillRuntimeTag;
  tags?: readonly RealtimeSkillRuntimeTag[];
};

export type RealtimeBuildModifierKind =
  | "damage"
  | "normalAttackDamage"
  | "moveDamage"
  | "tagDamage"
  | "normalAttackCooldown"
  | "moveCooldown"
  | "spCost"
  | "healAmount"
  | "drainAmount"
  | "barrierGain"
  | "buffEffectAmount"
  | "buffDuration"
  | "debuffEffectAmount"
  | "debuffDuration"
  | "temperatureApplyAmount"
  | "defenseModifier"
  | "reward";

export type RealtimeBuildModifierScope =
  | { type: "all" }
  | { type: "tag"; tag: RealtimeSkillRuntimeTag }
  | { type: "primaryCategory"; tag: RealtimeSkillRuntimeTag };

export type RealtimeBuildModifier = {
  id: string;
  kind: RealtimeBuildModifierKind;
  sourceSkillId: SkillId;
  valueType: "ratio" | "flat";
  value: number;
  scope?: RealtimeBuildModifierScope;
  consumed?: boolean;
};

export type RealtimeBuildCounterScope = "battle" | "sinceSkillUse";

export type RealtimeBuildCounter = {
  id: string;
  value: number;
  scope: RealtimeBuildCounterScope;
  sourceSkillId?: SkillId;
};

export type RealtimeBuildOneShotCharge = {
  id: string;
  sourceSkillId: SkillId;
  remainingCharges: number;
  targetTags?: readonly RealtimeSkillRuntimeTag[];
  modifier: RealtimeBuildModifier;
};

export type RealtimeBuildRuntimeState = {
  persistentModifiers: RealtimeBuildModifier[];
  oneShotCharges: RealtimeBuildOneShotCharge[];
  counters: Record<string, RealtimeBuildCounter>;
  specialFlags?: string[];
  ruleOverrides?: {
    temperatureShockThreshold?: number;
    seedMaxStacks?: number;
  };
};

export type RealtimeTemperatureSource = {
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
  attack: number;
};

export type RealtimeTemperatureState = {
  value: number;
  expiresAtMs?: number;
  heatTickAccumulatorMs: number;
  latestHeatSource?: RealtimeTemperatureSource;
  freezeRemainingMs: number;
  freezeControlDurationMultiplier: number;
  pendingFreezeOnThaw: boolean;
};

export type RealtimeSeedStack = {
  stackId: string;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
  appliedOrder: number;
};

export type RealtimeSeedState = {
  stacks: RealtimeSeedStack[];
  expiresAtMs?: number;
  nextAppliedOrder: number;
};

export type RealtimeOverhealEvent = {
  eventId: string;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
  targetCombatantId: FoodInstanceId;
  requestedHeal: number;
  actualHeal: number;
  overheal: number;
  actionId?: string;
  effectIndex?: number;
};

export type RealtimeEffectChainContext = {
  eventId: string;
  effectChainId: string;
  parentEventId?: string;
  rootActionId: string;
  depth: number;
  sourceCombatantId?: FoodInstanceId;
  sourceSkillId?: SkillId;
  targetCombatantId?: FoodInstanceId;
  passiveInstanceId?: string;
  passiveAncestorIds?: string[];
};

export type RealtimePassiveInstance = {
  instanceId: string;
  ownerCombatantId: FoodInstanceId;
  skillId: SkillId;
  equippedSlot: number;
};

export type RealtimePassiveRuntimeState = {
  instances: RealtimePassiveInstance[];
  internalCooldowns: Record<string, number>;
  counters: Record<string, number>;
  periodicLastTriggeredAtMs: Record<string, number>;
  secondaryEventsThisRootAction: Record<string, number>;
  blockedTriggerCount: number;
};

export type RealtimeTargetRule =
  | "randomEnemy"
  | "randomAlly"
  | "lowestHpRatioEnemy"
  | "lowestHpRatioAlly"
  | "highestHpRatioEnemy"
  | "self"
  | "randomOtherAlly"
  | "allEnemies"
  | "allAllies"
  | "randomKnockedOutAlly";

export type RealtimeTargetFilter = {
  foodSystems?: readonly FoodSystem[];
  attributes?: readonly FoodAttribute[];
  living?: boolean;
  knockedOut?: boolean;
  excludeSelf?: boolean;
  hasBuff?: boolean;
  hasDebuff?: boolean;
  minHeatLevel?: number;
  minColdLevel?: number;
  frozen?: boolean;
  maxHpRatio?: number;
  minSp?: number;
  hasBarrier?: boolean;
  minBarrierRatio?: number;
  minSeedCount?: number;
};

export type RealtimeTargetPriority =
  | "lowestHpRatio"
  | "highestHpRatio"
  | "lowestBarrierRatio"
  | "highestHeatLevel"
  | "highestAbsTemperature"
  | "highestDebuffCount";

export type RealtimeTargetSelection = "random" | "first";

export type RealtimeTargetQuery = {
  rule: RealtimeTargetRule;
  filter?: RealtimeTargetFilter;
  priority?: RealtimeTargetPriority;
  selection?: RealtimeTargetSelection;
};

export type RealtimeAutoUseCondition =
  | { type: "selfHpRatioAtMost"; ratio: number }
  | { type: "selfSpRatioAtMost"; ratio: number }
  | { type: "validTargetCountAtLeast"; count: number }
  | { type: "woundedAllyCountAtLeast"; count: number }
  | { type: "partyStatusCountAtLeast"; classification: "buff" | "debuff"; count: number }
  | { type: "barrierRatioAtMost"; target: "self"; ratio: number }
  | { type: "temperatureAtLeast"; target: "self"; value: number }
  | { type: "temperatureAtMost"; target: "self"; value: number }
  | { type: "seedCountAtLeast"; target: "self"; count: number }
  | { type: "counterAtLeast"; counterId: string; value: number };

export type RealtimeBuildResourceExpression =
  | { type: "hp" }
  | { type: "hpRatio" }
  | { type: "sp" }
  | { type: "spRatio" }
  | { type: "barrier" }
  | { type: "barrierRatio" }
  | { type: "temperature" }
  | { type: "absTemperature" }
  | { type: "heatLevel" }
  | { type: "coldLevel" }
  | { type: "freeze"; frozenValue?: number; unfrozenValue?: number }
  | { type: "seedCount" }
  | { type: "buffCount" }
  | { type: "debuffCount" }
  | { type: "counter"; counterId: string };

export type RealtimeBuildScalingExpression = {
  resource: RealtimeBuildResourceExpression;
  multiplierPerUnit?: number;
  flatPerUnit?: number;
  base?: number;
  maxUnits?: number;
};

export type RealtimeStatStageState = {
  stage: BattleStatStage;
};

export type RealtimeCombatantState = {
  instanceId: FoodInstanceId;
  foodId: FoodId;
  isHero?: boolean;
  foodSystem: FoodSystem;
  foodRank?: FoodRank;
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
  normalAttackGauge: number;
  moveGauge: number;
  knockedOut: boolean;
  equippedSkillIds: SkillId[];
  statStages: Record<StatStageTarget, RealtimeStatStageState>;
  moveRuntime: Partial<Record<SkillId, RealtimeMoveRuntimeState>>;
  buildRuntime: RealtimeBuildRuntimeState;
  statuses: RealtimeStatus[];
  appliedBenefitSkillIds: SkillId[];
  temperature: RealtimeTemperatureState;
  seeds: RealtimeSeedState;
  controlDurationMultiplier: number;
};

export type RealtimeBattleEventPayload =
  | {
      type: "normalAttack";
      actorId: FoodInstanceId;
      targetId?: FoodInstanceId;
      hit?: boolean;
      evaded?: boolean;
    }
  | {
      type: "activeMove";
      actorId: FoodInstanceId;
      moveId?: MoveId;
      targetIds: FoodInstanceId[];
      skippedReason?: "noCandidates" | "noValidTarget";
    }
  | {
      type: "realtimeDamage";
      sourceCombatantId: FoodInstanceId;
      sourceSkillId?: SkillId;
      targetId: FoodInstanceId;
      requestedDamage: number;
      hpDamage: number;
      barrierAbsorbedDamage: number;
      damageReductionAmount: number;
      secondary: boolean;
    }
  | {
      type: "realtimeBarrierEvent";
      eventKind: "break" | "spend" | "destroy" | "steal";
      sourceCombatantId?: FoodInstanceId;
      sourceSkillId?: SkillId;
      targetId: FoodInstanceId;
      amount: number;
    }
  | {
      type: "realtimeSpSpent";
      sourceCombatantId: FoodInstanceId;
      sourceSkillId: SkillId;
      requestedSp: number;
      actualSpSpent: number;
    }
  | {
      type: "realtimeSpRecovered";
      sourceCombatantId: FoodInstanceId;
      sourceSkillId?: SkillId;
      targetId: FoodInstanceId;
      requestedSp: number;
      actualSpRecovered: number;
    }
  | {
      type: "benefitApplied";
      sourceCombatantId: FoodInstanceId;
      skillId: SkillId;
      targetIds: FoodInstanceId[];
    }
  | {
      type: "realtimeStatusApplied";
      targetId: FoodInstanceId;
      statusId: string;
    }
  | {
      type: "realtimeStatusExtended";
      targetId: FoodInstanceId;
      statusId: string;
      previousRemainingMs: number;
      nextRemainingMs: number;
    }
  | {
      type: "realtimeStatusExpired";
      targetId: FoodInstanceId;
      statusId: string;
    }
  | {
      type: "realtimeRegenerationTick";
      targetId: FoodInstanceId;
      statusId: string;
      recoveredHp: number;
      recoveredSp: number;
    }
  | {
      type: "realtimeEvadeTriggered";
      actorId: FoodInstanceId;
      sourceStatusId: string;
    }
  | {
      type: "realtimeTriggerPhase";
      actorId: FoodInstanceId;
      moveId: MoveId;
      phase: "beforeMove" | "beforeDamage" | "damage" | "afterDamage" | "afterMove";
    }
  | {
      type: "realtimeTemperatureChanged";
      targetId: FoodInstanceId;
      sourceCombatantId: FoodInstanceId;
      sourceSkillId: SkillId;
      before: number;
      after: number;
      requestedDelta: number;
      actualChange: number;
      canceledStacks: number;
      freezeTriggered: boolean;
      shockTriggered: boolean;
    }
  | {
      type: "realtimeTemperatureExpired";
      targetId: FoodInstanceId;
    }
  | {
      type: "realtimeHeatTick";
      targetId: FoodInstanceId;
      sourceCombatantId: FoodInstanceId;
      sourceSkillId: SkillId;
      heatLevel: number;
      damage: number;
    }
  | {
      type: "realtimeFreezeStarted";
      targetId: FoodInstanceId;
      durationMs: number;
    }
  | {
      type: "realtimeFreezeEnded";
      targetId: FoodInstanceId;
    }
  | {
      type: "realtimeSeedAdded";
      targetId: FoodInstanceId;
      sourceCombatantId: FoodInstanceId;
      sourceSkillId: SkillId;
      requested: number;
      actualAdded: number;
      beforeCount: number;
      afterCount: number;
    }
  | {
      type: "realtimeSeedConsumed";
      targetId: FoodInstanceId;
      sourceCombatantId: FoodInstanceId;
      sourceSkillId: SkillId;
      requested: number;
      actualConsumed: number;
      beforeCount: number;
      afterCount: number;
      consumedStacks: RealtimeSeedStack[];
    }
  | {
      type: "realtimeSeedExpired";
      targetId: FoodInstanceId;
      expiredCount: number;
    }
  | {
      type: "realtimeOverheal";
      event: RealtimeOverhealEvent;
    }
  | {
      type: "realtimeOvertimeChanged";
      stacks: number;
      damageTakenMultiplier: number;
    }
  | {
      type: "realtimeDefeatIntercepted";
      sourceCombatantId: FoodInstanceId;
      sourceSkillId: SkillId;
      targetIds: FoodInstanceId[];
    }
  | {
      type: "realtimePassiveTriggered";
      passiveInstanceId: string;
      ownerCombatantId: FoodInstanceId;
      skillId: SkillId;
      trigger: string;
      triggerEventId?: string;
    }
  | {
      type: "realtimePassiveBlocked";
      passiveInstanceId: string;
      ownerCombatantId: FoodInstanceId;
      skillId: SkillId;
      trigger: string;
      reason: "ancestorLoop" | "internalCooldown" | "chainDepth" | "secondaryLimit" | "condition";
      triggerEventId?: string;
    }
  | {
      type: "realtimeSecondaryEffect";
      passiveInstanceId: string;
      sourceSkillId: SkillId;
      targetCombatantId: FoodInstanceId;
      effectType: string;
    };

export type RealtimeBattleEvent = RealtimeBattleEventPayload & {
  chain?: RealtimeEffectChainContext;
};

export type RealtimeBattleState = {
  phase: RealtimeBattlePhase;
  battleType: RealtimeBattleType;
  elapsedMs: number;
  overtimeStartMs: number;
  overtimeStacks: number;
  combatants: RealtimeCombatantState[];
  result: RealtimeBattleResult;
  battleLogs: BattleLogEntry[];
  events: RealtimeBattleEvent[];
  actionEvents: RealtimeBattleEvent[];
  passiveRuntime: RealtimePassiveRuntimeState;
};

export type RealtimeRng = () => number;

export type RealtimeBattleTieBreakPolicy = (
  left: RealtimeCombatantState,
  right: RealtimeCombatantState,
) => number;

export type AdvanceRealtimeBattleOptions = {
  maxDeltaMs?: number;
  tieBreakPolicy?: RealtimeBattleTieBreakPolicy;
};
