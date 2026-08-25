import type { MoveDefinition, MoveEffect, MoveRole, MoveTarget } from "@/features/battle/types";
import type {
  RealtimeAutoUseCondition,
  RealtimeBuildModifier,
  RealtimeBuildScalingExpression,
  RealtimeSkillRuntimeTag,
  RealtimeTargetQuery,
} from "@/features/battle-realtime/types";
import type { FoodSystem } from "@/features/food/types";
import type { SkillId } from "@/features/game/types/ids";

export type SkillKind = "move" | "benefit";

export type CommonSkillTier = "basic" | "popular" | "premium" | "golden";

export type CommonSkillType = "active" | "passive";

export type UniqueSkillRank = "basic" | "popular" | "premium" | "golden" | "goldenUpper";

export type UniqueLearnTiming = "lv1" | "highLevel";

export type RealtimeBenefitTarget = "self" | "allAllies";

export type RealtimeBenefitStatusClassification = "buff" | "debuff" | "neutral";

export type RealtimeBenefitStatusDurationMode = "temporary" | "battlePersistent";

export type RealtimeBenefitStatusEffectKind =
  | "attackModifier"
  | "defenseModifier"
  | "normalAttackDamageModifier"
  | "normalAttackCooldownModifier"
  | "moveCooldownModifier"
  | "spCostModifier"
  | "maxHpModifier";

export type RealtimeBenefitStatusValue =
  | {
      valueType: "ratio";
      value: number;
    }
  | {
      valueType: "flat";
      value: number;
    };

export type RealtimeBenefitEffect =
  | {
      type: "status";
      effectKind: RealtimeBenefitStatusEffectKind;
      value: RealtimeBenefitStatusValue;
      classification?: RealtimeBenefitStatusClassification;
      durationMode?: RealtimeBenefitStatusDurationMode;
      durationMs?: number;
      target: RealtimeBenefitTarget;
    }
  | {
      type: "healHp";
      target: RealtimeBenefitTarget;
      valueType: "flat" | "maxHpRatio";
      amount: number;
    }
  | {
      type: "healSp";
      target: RealtimeBenefitTarget;
      valueType: "flat" | "maxSpRatio";
      amount: number;
    };

export type RealtimePassiveTriggerType =
  | "onNormalAttack"
  | "onNormalAttackHit"
  | "onHit"
  | "onSkillUsed"
  | "onDamageTaken"
  | "onHeal"
  | "onOverheal"
  | "onSpSpent"
  | "onSpRecovered"
  | "onBarrierGained"
  | "onBarrierBroken"
  | "onBuffApplied"
  | "onDebuffApplied"
  | "onEvade"
  | "onTemperatureChanged"
  | "onFreeze"
  | "onTemperatureShock"
  | "onSeedConsumed"
  | "onKnockout"
  | "onRevive"
  | "everyNEvents"
  | "periodic";

export type RealtimePassiveTriggerCondition = {
  ownerOnly?: boolean;
  ownerMustBeAlive?: boolean;
  sourceIsOwner?: boolean;
  targetIsOwner?: boolean;
  allyOnly?: boolean;
  enemyOnly?: boolean;
  actualHealGreaterThan?: number;
  overhealGreaterThan?: number;
  actualSpRecoveredGreaterThan?: number;
  actualTemperatureChangeNonZero?: boolean;
  actualSeedConsumedGreaterThan?: number;
  ownerHpRatioAtMost?: number;
  targetFoodSystems?: string[];
  probability?: number;
};

export type RealtimePassiveInternalCooldown =
  | {
      scope: "passive";
      seconds: number;
    }
  | {
      scope: "target";
      seconds: number;
    };

export type RealtimePassiveSecondaryEffect =
  | {
      type: "healHp";
      target: RealtimeBenefitTarget;
      valueType: "flat" | "maxHpRatio" | "overhealRatio";
      amount: number;
    }
  | {
      type: "healSp";
      target: RealtimeBenefitTarget;
      valueType: "flat" | "maxSpRatio";
      amount: number;
    }
  | {
      type: "barrier";
      target: RealtimeBenefitTarget;
      valueType: "flat" | "maxHpRatio" | "overhealRatio";
      amount: number;
    }
  | {
      type: "gauge";
      target: RealtimeBenefitTarget;
      gauge: "normalAttack" | "move";
      amount: number;
    }
  | {
      type: "temperature";
      target: RealtimeBenefitTarget;
      delta: number;
    }
  | {
      type: "seed";
      target: RealtimeBenefitTarget;
      count: number;
    };

export type RealtimePassiveTriggerDefinition = {
  id?: string;
  trigger: RealtimePassiveTriggerType;
  eventType?: RealtimePassiveTriggerType;
  eventCount?: number;
  intervalSeconds?: number;
  condition?: RealtimePassiveTriggerCondition;
  internalCooldown?: RealtimePassiveInternalCooldown;
  effects: RealtimePassiveSecondaryEffect[];
};

export type SkillDefinitionBase = {
  id: SkillId;
  name: string;
  skillKind: SkillKind;
};

export type CommonSkillRuntimeEffect =
  | { type: "damage"; multiplier: number; scaling?: RealtimeBuildScalingExpression }
  | { type: "multiHitDamage"; multiplier: number; hitCount: number }
  | { type: "healHp"; hpRatio: number; target?: "self" | "target" | "allAllies" }
  | { type: "healSp"; spRatio?: number; flat?: number; target?: "self" | "target" | "allAllies" }
  | { type: "barrier"; hpRatio?: number; overhealRatio?: number; target?: "self" | "target" | "allAllies"; bonusWhenBarrierRatioAtLeast?: number; bonusCurrentBarrierRatio?: number }
  | { type: "damageReduction"; ratio: number; durationSeconds?: number }
  | { type: "statModifier"; stat: "attack" | "defense" | "accuracy" | "evasion" | "damage" | "normalAttackDamage"; ratio: number; durationSeconds?: number }
  | { type: "evasionModifier"; evasionChance: number; durationSeconds?: number }
  | { type: "cooldownModifier"; cooldown: "normalAttack" | "move"; amountSeconds: number; durationSeconds?: number }
  | { type: "temperature"; delta: number }
  | { type: "seed"; count: number }
  | { type: "drain"; ratio: number }
  | { type: "recoil"; valueType: "maxHpRatio" | "damageRatio"; ratio: number }
  | { type: "revive"; hpRatio: number }
  | { type: "guaranteedHit" }
  | { type: "reactive"; reactiveTrigger: "afterEvade"; durationSeconds: number; effects: MoveEffect[] }
  | { type: "gauge"; gauge: "normalAttack" | "move"; amount: number }
  | { type: "regen"; hpRatio: number; durationSeconds: number }
  | { type: "cleanse"; mode: "one" | "all" }
  | { type: "resourceConsume"; resource: "barrier" | "heat" | "seed"; amount?: number; scaling?: RealtimeBuildScalingExpression }
  | { type: "persistentModifier"; modifier: RealtimeBuildModifier }
  | { type: "oneShotModifier"; tag: RealtimeSkillRuntimeTag; modifier: RealtimeBuildModifier }
  | { type: "counter"; counterId: string; operation: "increment" | "reset"; amount?: number }
  | { type: "runtimeText"; text: string };

export type CommonSkillDefinition = SkillDefinitionBase & {
  source: "common";
  skillKind: SkillKind;
  skillType: CommonSkillType;
  tier: CommonSkillTier;
  tierLabel: string;
  foodGroup: FoodSystem;
  foodGroupLabel: string;
  primaryCategory: RealtimeSkillRuntimeTag;
  tags: RealtimeSkillRuntimeTag[];
  spCost?: number;
  accuracy?: number;
  targetQuery?: RealtimeTargetQuery;
  autoUseCondition?: RealtimeAutoUseCondition[];
  effects: CommonSkillRuntimeEffect[];
  individualCooldownSeconds?: number;
  modifiers?: RealtimeBuildModifier[];
  passiveTriggers?: RealtimePassiveTriggerDefinition[];
  raw: {
    rowId: number;
    category: string;
    target: string;
    effect: string;
  };
  supported: boolean;
  unsupportedMechanics: string[];
  target?: MoveTarget;
  system?: "none";
  attribute?: "none";
  role?: MoveRole;
  isExclusive?: false;
  description?: string;
  moveEffects?: MoveEffect[];
};

export type UniquePassiveNode =
  | { type: "partyAura"; modifiers: RealtimeBuildModifier[]; stacking: "sameSkillOnce" }
  | { type: "ownerEffect"; modifiers: RealtimeBuildModifier[] }
  | { type: "ownerTrigger"; triggers: RealtimePassiveTriggerDefinition[] }
  | { type: "ruleOverride"; rule: "temperatureShockThreshold" | "seedMaxStacks"; value: number; stacking: "strongestOnly" };

export type UniqueSkillDefinition = SkillDefinitionBase & {
  source: "unique";
  skillKind: SkillKind;
  skillType: CommonSkillType;
  foodId: string;
  foodName: string;
  learnTiming: UniqueLearnTiming;
  rank: UniqueSkillRank;
  rankLabel: string;
  foodGroup: FoodSystem;
  foodGroupLabel: string;
  primaryCategory: RealtimeSkillRuntimeTag;
  tags: RealtimeSkillRuntimeTag[];
  spCost?: number;
  spCostMode?: "fixed" | "allCurrent";
  accuracy?: number;
  targetQuery?: RealtimeTargetQuery;
  autoUseCondition?: RealtimeAutoUseCondition[];
  effects: CommonSkillRuntimeEffect[];
  passiveNodes: UniquePassiveNode[];
  passiveTriggers?: RealtimePassiveTriggerDefinition[];
  modifiers?: RealtimeBuildModifier[];
  individualCooldownSeconds?: number;
  repeatRule?: {
    secondaryExecution: boolean;
    consumeAdditionalSp: boolean;
    consumeAdditionalGauge: boolean;
    countAsSkillUse: boolean;
    triggerSourcePassive: boolean;
  };
  resourceConsumption?: {
    resource: "sp" | "barrier" | "seed" | "heat";
    mode: "allCurrent" | "fixed" | "snapshot";
    amount?: number;
  };
  specialFlags?: string[];
  raw: {
    foodRowId: number;
    category: string;
    target: string;
    effect: string;
  };
  supported: boolean;
  unsupportedMechanics: string[];
  target?: MoveTarget;
  system?: FoodSystem;
  attribute?: "none";
  role?: MoveRole;
  isExclusive?: true;
  uniqueFoodId?: string;
  uniqueFoodName?: string;
  uniqueTier?: "normal" | "lv1" | "highLevel";
  description?: string;
  moveEffects?: MoveEffect[];
};

export type ActiveMoveSkillDefinition = MoveDefinition & {
  skillKind: "move";
};

export type PassiveBenefitSkillDefinition = SkillDefinitionBase & {
  skillKind: "benefit";
  description: string;
  target?: RealtimeBenefitTarget;
  effects: RealtimeBenefitEffect[];
  passiveTriggers?: RealtimePassiveTriggerDefinition[];
  presentation?: {
    iconId?: string;
  };
};

export type SkillDefinition = ActiveMoveSkillDefinition | PassiveBenefitSkillDefinition | CommonSkillDefinition | UniqueSkillDefinition;
