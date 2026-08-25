import type {
  RealtimeBattleEvent,
  RealtimeBattleState,
  RealtimeCombatantState,
  RealtimeStatus,
} from "@/features/battle-realtime/types";
import { applyTemperatureChange } from "@/features/battle-realtime/logic/realtimeResources";
import { upsertRealtimeStatus } from "@/features/battle-realtime/logic/realtimeStatuses";
import type { FoodInstanceId, SkillId } from "@/features/game/types/ids";

const getBarrierStatuses = (combatant: RealtimeCombatantState) =>
  combatant.statuses.filter((status) => status.effectKind === "barrier" && (status.remainingValue ?? 0) > 0);

const getBarrierTotal = (combatant: RealtimeCombatantState) =>
  getBarrierStatuses(combatant).reduce((total, status) => total + (status.remainingValue ?? 0), 0);

const consumeBarrier = (
  combatant: RealtimeCombatantState,
  amount: number,
): { combatant: RealtimeCombatantState; consumed: number; before: number; after: number } => {
  const before = getBarrierTotal(combatant);
  let remainingToConsume = Math.max(0, amount);
  let consumed = 0;
  const statuses: RealtimeStatus[] = [];

  for (const status of combatant.statuses) {
    if (status.effectKind !== "barrier" || (status.remainingValue ?? 0) <= 0 || remainingToConsume <= 0) {
      statuses.push(status);
      continue;
    }
    const current = status.remainingValue ?? 0;
    const used = Math.min(current, remainingToConsume);
    consumed += used;
    remainingToConsume -= used;
    const nextValue = current - used;
    if (nextValue > 0) {
      statuses.push({ ...status, remainingValue: nextValue });
    }
  }

  if (remainingToConsume > 0) {
    statuses.push(...combatant.statuses.filter((status) =>
      status.effectKind === "barrier" && (status.remainingValue ?? 0) > 0,
    ).slice(0, 0));
  }

  const after = Math.max(0, before - consumed);
  return {
    combatant: {
      ...combatant,
      statuses: [
        ...statuses,
        ...combatant.statuses.filter((status) => status.effectKind !== "barrier" || (status.remainingValue ?? 0) <= 0),
      ],
    },
    consumed,
    before,
    after,
  };
};

export const grantFormalBarrier = ({
  combatant,
  amount,
  sourceCombatantId,
  sourceSkillId,
  statusId = `${sourceSkillId}:semantic-barrier`,
}: {
  combatant: RealtimeCombatantState;
  amount: number;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
  statusId?: string;
}) => upsertRealtimeStatus({
  combatant,
  status: {
    id: statusId,
    effectKind: "barrier",
    sourceSkillId,
    sourceCombatantId,
    classification: "buff",
    durationMode: "temporary",
    remainingMs: 10000,
    remainingValue: amount,
  },
}).combatant;

export const spendFormalBarrierCost = ({
  target,
  amount,
  sourceCombatantId,
  sourceSkillId,
}: {
  target: RealtimeCombatantState;
  amount: number;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
}): { target: RealtimeCombatantState; events: RealtimeBattleEvent[]; spent: number } => {
  const consumed = consumeBarrier(target, amount);
  return {
    target: consumed.combatant,
    spent: consumed.consumed,
    events: consumed.consumed > 0
      ? [{
          type: "realtimeBarrierEvent",
          eventKind: "spend",
          sourceCombatantId,
          sourceSkillId,
          targetId: target.instanceId,
          amount: consumed.consumed,
        }]
      : [],
  };
};

export const destroyFormalBarrier = ({
  target,
  amount,
  sourceCombatantId,
  sourceSkillId,
}: {
  target: RealtimeCombatantState;
  amount?: number;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
}): { target: RealtimeCombatantState; events: RealtimeBattleEvent[]; destroyed: number } => {
  const consumed = consumeBarrier(target, amount ?? getBarrierTotal(target));
  const events: RealtimeBattleEvent[] = [];
  if (consumed.consumed > 0) {
    events.push({
      type: "realtimeBarrierEvent",
      eventKind: "destroy",
      sourceCombatantId,
      sourceSkillId,
      targetId: target.instanceId,
      amount: consumed.consumed,
    });
  }
  if (consumed.before > 0 && consumed.after === 0) {
    events.push({
      type: "realtimeBarrierEvent",
      eventKind: "break",
      sourceCombatantId,
      sourceSkillId,
      targetId: target.instanceId,
      amount: consumed.consumed,
    });
  }
  return {
    target: consumed.combatant,
    events,
    destroyed: consumed.consumed,
  };
};

export const stealFormalBarrier = ({
  target,
  receiver,
  amount,
  ratio,
  sourceCombatantId,
  sourceSkillId,
}: {
  target: RealtimeCombatantState;
  receiver: RealtimeCombatantState;
  amount?: number;
  ratio: number;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
}): {
  target: RealtimeCombatantState;
  receiver: RealtimeCombatantState;
  events: RealtimeBattleEvent[];
  stolenBarrier: number;
} => {
  const destroyed = destroyFormalBarrier({ target, amount, sourceCombatantId, sourceSkillId });
  const stolenBarrier = Math.max(0, destroyed.destroyed * ratio);
  const nextReceiver = stolenBarrier > 0
    ? grantFormalBarrier({
        combatant: receiver,
        amount: stolenBarrier,
        sourceCombatantId,
        sourceSkillId,
        statusId: `${sourceSkillId}:semantic-stolen-barrier`,
      })
    : receiver;
  return {
    target: destroyed.target,
    receiver: nextReceiver,
    stolenBarrier,
    events: [
      ...destroyed.events,
      ...(stolenBarrier > 0
        ? [{
            type: "realtimeBarrierEvent" as const,
            eventKind: "steal" as const,
            sourceCombatantId,
            sourceSkillId,
            targetId: receiver.instanceId,
            amount: stolenBarrier,
          }]
        : []),
    ],
  };
};

export type FormalScheduledEffect = {
  id: string;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
  targetId: FoodInstanceId;
  delayMs: number;
  elapsedMs: number;
  status: "queued" | "executed" | "skipped";
};

export const advanceFormalScheduledEffects = ({
  state,
  scheduledEffects,
  deltaMs,
}: {
  state: RealtimeBattleState;
  scheduledEffects: readonly FormalScheduledEffect[];
  deltaMs: number;
}): { scheduledEffects: FormalScheduledEffect[]; executed: FormalScheduledEffect[]; skipped: FormalScheduledEffect[] } => {
  const executed: FormalScheduledEffect[] = [];
  const skipped: FormalScheduledEffect[] = [];
  const battleEnded = state.result.status !== "ongoing" || state.phase !== "running";
  const next = scheduledEffects.map((effect) => {
    if (effect.status !== "queued") return effect;
    const elapsedMs = effect.elapsedMs + Math.max(0, deltaMs);
    if (elapsedMs < effect.delayMs) return { ...effect, elapsedMs };
    const target = state.combatants.find((combatant) => combatant.instanceId === effect.targetId);
    if (battleEnded || !target || target.knockedOut || target.currentHp <= 0) {
      const skippedEffect = { ...effect, elapsedMs, status: "skipped" as const };
      skipped.push(skippedEffect);
      return skippedEffect;
    }
    const executedEffect = { ...effect, elapsedMs, status: "executed" as const };
    executed.push(executedEffect);
    return executedEffect;
  });
  return { scheduledEffects: next, executed, skipped };
};

export const resolveFormalAssistSecondary = ({
  assistant,
  primarySkillId,
  targetId,
}: {
  assistant: RealtimeCombatantState;
  primarySkillId: SkillId;
  targetId: FoodInstanceId;
}) => {
  const multiplier = assistant.foodSystem === "meat" ? 1.5 : assistant.foodSystem === "egg" ? 1.25 : 1;
  return {
    multiplier,
    spSpent: 0,
    normalAttackGaugeSpent: 0,
    moveGaugeSpent: 0,
    skillUseCountDelta: 0,
    normalAttackActionCountDelta: 0,
    events: [{
      type: "realtimeSecondaryEffect" as const,
      passiveInstanceId: `${primarySkillId}:assist:${assistant.instanceId}`,
      sourceSkillId: primarySkillId,
      targetCombatantId: targetId,
      effectType: "assistSecondary",
    }],
  };
};

export const applyFormalDeathPrevention = ({
  target,
  sourceCombatantId,
  sourceSkillId,
  damage,
  usedTargetIds,
}: {
  target: RealtimeCombatantState;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
  damage: number;
  usedTargetIds: ReadonlySet<FoodInstanceId>;
}): { target: RealtimeCombatantState; prevented: boolean } => {
  const lethal = target.currentHp - damage <= 0;
  if (!lethal || usedTargetIds.has(target.instanceId)) {
    return {
      target: {
        ...target,
        currentHp: Math.max(0, target.currentHp - damage),
        knockedOut: target.currentHp - damage <= 0,
      },
      prevented: false,
    };
  }
  const hpAfterHeal = Math.min(target.maxHp, 1 + Math.round(target.maxHp * 0.15));
  const spAfterRecover = Math.min(target.maxSp, target.currentSp + Math.round(target.maxSp * 0.1));
  return {
    prevented: true,
    target: upsertRealtimeStatus({
      combatant: {
        ...target,
        currentHp: hpAfterHeal,
        currentSp: spAfterRecover,
        knockedOut: false,
      },
      status: {
        id: `${sourceSkillId}:death-prevention:${target.instanceId}`,
        effectKind: "damageReduction",
        sourceSkillId,
        sourceCombatantId,
        classification: "buff",
        durationMode: "temporary",
        remainingMs: 6000,
        value: { valueType: "ratio", value: 0.2 },
      },
    }).combatant,
  };
};

export const applyFormalImmediateRevive = ({
  target,
  hpRatio,
}: {
  target: RealtimeCombatantState;
  hpRatio: number;
}) => ({
  ...target,
  knockedOut: false,
  currentHp: Math.max(1, Math.round(target.maxHp * hpRatio)),
  normalAttackGauge: 0,
  moveGauge: 0,
});

export const applyFormalDefeatInterception = ({
  state,
  sourceCombatantId,
  sourceSkillId,
}: {
  state: RealtimeBattleState;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
}): RealtimeBattleState => {
  const targetIds = state.combatants
    .filter((combatant) => combatant.side === "player")
    .map((combatant) => combatant.instanceId);
  return {
    ...state,
    phase: "running",
    result: { status: "ongoing" },
    combatants: state.combatants.map((combatant) => {
      if (combatant.side !== "player") return combatant;
      const cleansed = combatant.statuses.filter((status) => status.classification !== "debuff");
      const barrier = grantFormalBarrier({
        combatant: {
          ...combatant,
          statuses: cleansed,
          knockedOut: false,
          currentHp: combatant.maxHp,
          currentSp: combatant.maxSp,
          normalAttackGauge: 0.5,
          moveGauge: 0.5,
        },
        amount: combatant.maxHp * 0.5,
        sourceCombatantId,
        sourceSkillId,
        statusId: `${sourceSkillId}:defeat-interception-barrier:${combatant.instanceId}`,
      });
      return upsertRealtimeStatus({
        combatant: barrier,
        status: {
          id: `${sourceSkillId}:defeat-interception-reduction:${combatant.instanceId}`,
          effectKind: "damageReduction",
          sourceSkillId,
          sourceCombatantId,
          classification: "buff",
          durationMode: "temporary",
          remainingMs: 12000,
          value: { valueType: "ratio", value: 0.25 },
        },
      }).combatant;
    }),
    actionEvents: [
      ...state.actionEvents,
      {
        type: "realtimeDefeatIntercepted",
        sourceCombatantId,
        sourceSkillId,
        targetIds,
      },
    ],
  };
};

export const simulateFormalGoldenEggTemperature = ({
  target,
  source,
  sourceSkillId,
  nowMs,
}: {
  target: RealtimeCombatantState;
  source: RealtimeCombatantState;
  sourceSkillId: SkillId;
  nowMs: number;
}) => {
  const heat = applyTemperatureChange({
    combatant: target,
    delta: 3,
    nowMs,
    sourceAttack: source.attack,
    sourceCombatantId: source.instanceId,
    sourceSkillId,
  });
  const cold = applyTemperatureChange({
    combatant: heat.combatant,
    delta: -3,
    nowMs,
    sourceAttack: source.attack,
    sourceCombatantId: source.instanceId,
    sourceSkillId,
  });
  const shockCount = [heat.event, cold.event].filter((event) => event.shockTriggered).length;
  return {
    target: cold.combatant,
    events: [heat.event, cold.event],
    shockCount: Math.min(1, shockCount),
  };
};

export const applyFormalItadakimasuOpening = ({
  target,
  sourceCombatantId,
  sourceSkillId,
}: {
  target: RealtimeCombatantState;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
}) => {
  const destroyed = destroyFormalBarrier({ target, sourceCombatantId, sourceSkillId });
  return {
    target: {
      ...destroyed.target,
      statuses: destroyed.target.statuses.filter((status) =>
        !(status.classification === "buff" && status.durationMode === "temporary"),
      ),
    },
    events: destroyed.events,
  };
};

export const resolveFormalChotenTargetMultipliers = ({
  targets,
  baseMultiplier,
  lowHpMultiplier,
}: {
  targets: readonly RealtimeCombatantState[];
  baseMultiplier: number;
  lowHpMultiplier: number;
}) => {
  let koBonus = 0;
  return targets.map((target) => {
    const lowHp = target.currentHp / target.maxHp <= 0.3;
    const multiplier = (lowHp ? lowHpMultiplier : baseMultiplier) + koBonus;
    const willKo = multiplier >= target.currentHp / 10;
    if (willKo) koBonus += 1;
    return {
      targetId: target.instanceId,
      multiplier,
      fixedOrder: target.partyIndex,
      koBonusAfter: koBonus,
    };
  });
};

export const snapshotFormalHarvestSeeds = (combatant: RealtimeCombatantState, count: number) =>
  combatant.seeds.stacks.slice(0, Math.max(0, count)).map((stack) => stack.stackId);

export const resolveFormalAllCurrentSpSpend = ({
  combatant,
  hpCostRatio,
}: {
  combatant: RealtimeCombatantState;
  hpCostRatio: number;
}) => {
  const actualSpSpent = combatant.currentSp;
  const hpCost = Math.max(0, Math.floor(combatant.maxHp * hpCostRatio));
  return {
    actualSpSpent,
    combatant: {
      ...combatant,
      currentSp: 0,
      currentHp: Math.max(1, combatant.currentHp - hpCost),
    },
  };
};

export const applyStrongestFormalRuleOverride = ({
  combatant,
  rule,
  value,
}: {
  combatant: RealtimeCombatantState;
  rule: "temperatureShockThreshold" | "seedMaxStacks";
  value: number;
}) => {
  const current = combatant.buildRuntime.ruleOverrides?.[rule];
  const strongest = rule === "temperatureShockThreshold"
    ? current === undefined ? value : Math.min(current, value)
    : current === undefined ? value : Math.max(current, value);
  return {
    ...combatant,
    buildRuntime: {
      ...combatant.buildRuntime,
      ruleOverrides: {
        ...combatant.buildRuntime.ruleOverrides,
        [rule]: strongest,
      },
    },
  };
};

export const applyFormalBarrierDamage = ({
  target,
  damage,
  sourceCombatantId,
  sourceSkillId,
}: {
  target: RealtimeCombatantState;
  damage: number;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
}) => {
  const consumed = consumeBarrier(target, damage);
  const hpDamage = Math.max(0, damage - consumed.consumed);
  const events: RealtimeBattleEvent[] = [];
  if (consumed.before > 0 && consumed.after === 0) {
    events.push({
      type: "realtimeBarrierEvent",
      eventKind: "break",
      sourceCombatantId,
      sourceSkillId,
      targetId: target.instanceId,
      amount: consumed.consumed,
    });
  }
  return {
    target: {
      ...consumed.combatant,
      currentHp: Math.max(0, consumed.combatant.currentHp - hpDamage),
    },
    events,
    barrierAbsorbedDamage: consumed.consumed,
    hpDamage,
  };
};
