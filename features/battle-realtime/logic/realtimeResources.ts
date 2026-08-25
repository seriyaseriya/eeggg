import type {
  RealtimeBattleEvent,
  RealtimeBattleState,
  RealtimeCombatantState,
  RealtimeOverhealEvent,
  RealtimeSeedStack,
  RealtimeTemperatureState,
} from "@/features/battle-realtime/types";
import type { FoodInstanceId, SkillId } from "@/features/game/types/ids";

export const TEMPERATURE_MIN = -5;
export const TEMPERATURE_MAX = 5;
export const TEMPERATURE_EXPIRATION_MS = 10000;
export const HEAT_TICK_INTERVAL_MS = 1000;
export const FREEZE_BASE_DURATION_MS = 1500;
export const SEED_MAX_STACKS = 5;
export const SEED_EXPIRATION_MS = 10000;
export const OVERTIME_INTERVAL_MS = 10000;

export type TemperaturePolicy = {
  refreshExpirationAtMaxSameDirection: boolean;
};

export const defaultTemperaturePolicy: TemperaturePolicy = {
  refreshExpirationAtMaxSameDirection: true,
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const getRuleOverrides = (combatant: RealtimeCombatantState) =>
  combatant.buildRuntime?.ruleOverrides ?? {};

const assertPositiveInteger = (value: number, label: string) => {
  if (!Number.isInteger(value) || value <= 0) {
    throw new RangeError(`${label} must be a positive integer.`);
  }
};

const assertNonNegativeInteger = (value: number, label: string) => {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative integer.`);
  }
};

export const createInitialTemperatureState = (
  controlDurationMultiplier = 1,
): RealtimeTemperatureState => ({
  value: 0,
  heatTickAccumulatorMs: 0,
  freezeRemainingMs: 0,
  freezeControlDurationMultiplier: controlDurationMultiplier,
  pendingFreezeOnThaw: false,
});

export const getColdLevel = (combatant: RealtimeCombatantState) =>
  Math.max(0, -combatant.temperature.value);

export const isFrozen = (combatant: RealtimeCombatantState) =>
  combatant.temperature.freezeRemainingMs > 0;

export const getOvertimeStacks = (state: Pick<RealtimeBattleState, "elapsedMs" | "overtimeStartMs">) =>
  Math.max(0, Math.floor(Math.max(0, state.elapsedMs - state.overtimeStartMs) / OVERTIME_INTERVAL_MS));

export const getOvertimeDamageTakenMultiplier = (
  state: Pick<RealtimeBattleState, "overtimeStacks">,
) => 1 + state.overtimeStacks * 0.1;

const createFreezeState = (temperature: RealtimeTemperatureState, controlDurationMultiplier: number) => ({
  ...temperature,
  value: -2,
  expiresAtMs: undefined,
  heatTickAccumulatorMs: 0,
  freezeRemainingMs: FREEZE_BASE_DURATION_MS * controlDurationMultiplier,
  freezeControlDurationMultiplier: controlDurationMultiplier,
  pendingFreezeOnThaw: false,
});

export const applyTemperatureChange = ({
  combatant,
  delta,
  nowMs,
  sourceAttack,
  sourceCombatantId,
  sourceSkillId,
  policy = defaultTemperaturePolicy,
}: {
  combatant: RealtimeCombatantState;
  delta: number;
  nowMs: number;
  sourceAttack: number;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
  policy?: TemperaturePolicy;
}): {
  combatant: RealtimeCombatantState;
  event: Extract<RealtimeBattleEvent, { type: "realtimeTemperatureChanged" }>;
  shockMultiplier?: number;
} => {
  if (!Number.isInteger(delta) || delta === 0) {
    throw new RangeError("Temperature delta must be a non-zero integer.");
  }

  const before = combatant.temperature.value;
  const canceledStacks = before > 0 && delta < 0
    ? Math.min(before, -delta)
    : before < 0 && delta > 0
      ? Math.min(-before, delta)
      : 0;
  const unclampedAfter = before + delta;
  const after = clamp(unclampedAfter, TEMPERATURE_MIN, TEMPERATURE_MAX);
  const actualChange = after - before;
  const sameDirectionAtMax = before === after && Math.sign(before) === Math.sign(delta) && Math.abs(before) === TEMPERATURE_MAX;
  const shouldRefreshExpiration = actualChange !== 0 || canceledStacks > 0 || (sameDirectionAtMax && policy.refreshExpirationAtMaxSameDirection);

  let nextTemperature: RealtimeTemperatureState = {
    ...combatant.temperature,
    value: after,
    expiresAtMs: shouldRefreshExpiration ? nowMs + TEMPERATURE_EXPIRATION_MS : combatant.temperature.expiresAtMs,
    latestHeatSource: after > 0
      ? {
          sourceCombatantId,
          sourceSkillId,
          attack: sourceAttack,
        }
      : combatant.temperature.latestHeatSource,
    heatTickAccumulatorMs: before <= 0 && after > 0 ? 0 : combatant.temperature.heatTickAccumulatorMs,
  };

  let freezeTriggered = false;
  if (after <= TEMPERATURE_MIN) {
    if (combatant.temperature.freezeRemainingMs > 0) {
      nextTemperature = {
        ...nextTemperature,
        pendingFreezeOnThaw: true,
      };
    } else {
      freezeTriggered = true;
      nextTemperature = createFreezeState(nextTemperature, combatant.controlDurationMultiplier);
    }
  }

  const shockThreshold = getRuleOverrides(combatant).temperatureShockThreshold ?? 3;
  const shockTriggered = canceledStacks >= shockThreshold;
  return {
    combatant: {
      ...combatant,
      temperature: nextTemperature,
    },
    event: {
      type: "realtimeTemperatureChanged",
      targetId: combatant.instanceId,
      sourceCombatantId,
      sourceSkillId,
      before,
      after: nextTemperature.value,
      requestedDelta: delta,
      actualChange,
      canceledStacks,
      freezeTriggered,
      shockTriggered,
    },
    shockMultiplier: shockTriggered ? 0.6 + canceledStacks * 0.35 : undefined,
  };
};

export const addSeed = ({
  combatant,
  count,
  nowMs,
  sourceCombatantId,
  sourceSkillId,
}: {
  combatant: RealtimeCombatantState;
  count: number;
  nowMs: number;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
}): {
  combatant: RealtimeCombatantState;
  event: Extract<RealtimeBattleEvent, { type: "realtimeSeedAdded" }>;
} => {
  assertPositiveInteger(count, "Seed add count");
  const beforeCount = combatant.seeds.stacks.length;
  const seedMaxStacks = combatant.buildRuntime?.ruleOverrides?.seedMaxStacks ?? SEED_MAX_STACKS;
  const actualAdded = Math.max(0, Math.min(count, seedMaxStacks - beforeCount));
  const addedStacks: RealtimeSeedStack[] = Array.from({ length: actualAdded }, (_, index) => {
    const appliedOrder = combatant.seeds.nextAppliedOrder + index;
    return {
      stackId: `${combatant.instanceId}:seed:${appliedOrder}`,
      sourceCombatantId,
      sourceSkillId,
      appliedOrder,
    };
  });
  const nextStacks = [...combatant.seeds.stacks, ...addedStacks];
  return {
    combatant: {
      ...combatant,
      seeds: {
        stacks: nextStacks,
        nextAppliedOrder: combatant.seeds.nextAppliedOrder + actualAdded,
        expiresAtMs: nowMs + SEED_EXPIRATION_MS,
      },
    },
    event: {
      type: "realtimeSeedAdded",
      targetId: combatant.instanceId,
      sourceCombatantId,
      sourceSkillId,
      requested: count,
      actualAdded,
      beforeCount,
      afterCount: nextStacks.length,
    },
  };
};

export const consumeSeeds = ({
  combatant,
  count,
  nowMs,
  sourceCombatantId,
  sourceSkillId,
}: {
  combatant: RealtimeCombatantState;
  count: number;
  nowMs: number;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
}): {
  combatant: RealtimeCombatantState;
  event: Extract<RealtimeBattleEvent, { type: "realtimeSeedConsumed" }>;
} => {
  assertNonNegativeInteger(count, "Seed consume count");
  const beforeCount = combatant.seeds.stacks.length;
  const actualConsumed = Math.min(count, beforeCount);
  const consumedStacks = combatant.seeds.stacks.slice(0, actualConsumed);
  const remainingStacks = combatant.seeds.stacks.slice(actualConsumed);
  return {
    combatant: {
      ...combatant,
      seeds: {
        ...combatant.seeds,
        stacks: remainingStacks,
        expiresAtMs: remainingStacks.length > 0 ? nowMs + SEED_EXPIRATION_MS : undefined,
      },
    },
    event: {
      type: "realtimeSeedConsumed",
      targetId: combatant.instanceId,
      sourceCombatantId,
      sourceSkillId,
      requested: count,
      actualConsumed,
      beforeCount,
      afterCount: remainingStacks.length,
      consumedStacks,
    },
  };
};

export const consumeAllSeeds = ({
  combatant,
  nowMs,
  sourceCombatantId,
  sourceSkillId,
}: {
  combatant: RealtimeCombatantState;
  nowMs: number;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
}) => consumeSeeds({
  combatant,
  count: combatant.seeds.stacks.length,
  nowMs,
  sourceCombatantId,
  sourceSkillId,
});

export const createOverhealEvent = ({
  actionId,
  actualHeal,
  effectIndex,
  requestedHeal,
  sourceCombatantId,
  sourceSkillId,
  targetCombatantId,
}: Omit<RealtimeOverhealEvent, "eventId" | "overheal">): RealtimeOverhealEvent => ({
  eventId: `${sourceSkillId}:${sourceCombatantId}:${targetCombatantId}:${effectIndex ?? 0}:${requestedHeal}:${actualHeal}`,
  sourceCombatantId,
  sourceSkillId,
  targetCombatantId,
  requestedHeal,
  actualHeal,
  overheal: Math.max(0, requestedHeal - actualHeal),
  actionId,
  effectIndex,
});

export const tickRealtimeResourceTimers = (
  state: RealtimeBattleState,
  deltaMs: number,
): RealtimeBattleState => {
  if (deltaMs <= 0) return state;
  const events: RealtimeBattleEvent[] = [];
  const combatants = state.combatants.map((combatant) => {
    let next = combatant;
    const temperature = next.temperature;

    if (temperature.expiresAtMs !== undefined && state.elapsedMs >= temperature.expiresAtMs) {
      events.push({ type: "realtimeTemperatureExpired", targetId: next.instanceId });
      next = {
        ...next,
        temperature: {
          ...temperature,
          value: 0,
          expiresAtMs: undefined,
          heatTickAccumulatorMs: 0,
          latestHeatSource: undefined,
        },
      };
    }

    if (next.temperature.freezeRemainingMs > 0) {
      const remaining = Math.max(0, next.temperature.freezeRemainingMs - deltaMs);
      if (remaining <= 0) {
        events.push({ type: "realtimeFreezeEnded", targetId: next.instanceId });
        const shouldRefreeze = next.temperature.pendingFreezeOnThaw && next.temperature.value <= TEMPERATURE_MIN;
        next = {
          ...next,
          temperature: shouldRefreeze
            ? createFreezeState({ ...next.temperature, pendingFreezeOnThaw: false }, next.controlDurationMultiplier)
            : {
                ...next.temperature,
                freezeRemainingMs: 0,
                pendingFreezeOnThaw: false,
              },
        };
        if (shouldRefreeze) {
          events.push({
            type: "realtimeFreezeStarted",
            targetId: next.instanceId,
            durationMs: next.temperature.freezeRemainingMs,
          });
        }
      } else {
        next = {
          ...next,
          temperature: {
            ...next.temperature,
            freezeRemainingMs: remaining,
          },
        };
      }
    }

    if (next.seeds.expiresAtMs !== undefined && state.elapsedMs >= next.seeds.expiresAtMs) {
      const expiredCount = next.seeds.stacks.length;
      if (expiredCount > 0) events.push({ type: "realtimeSeedExpired", targetId: next.instanceId, expiredCount });
      next = {
        ...next,
        seeds: {
          ...next.seeds,
          stacks: [],
          expiresAtMs: undefined,
        },
      };
    }

    return next;
  });

  const overtimeStacks = getOvertimeStacks(state);
  if (overtimeStacks !== state.overtimeStacks) {
    events.push({
      type: "realtimeOvertimeChanged",
      stacks: overtimeStacks,
      damageTakenMultiplier: 1 + overtimeStacks * 0.1,
    });
  }

  return {
    ...state,
    overtimeStacks,
    combatants,
    events: [...state.events, ...events],
    actionEvents: [...state.actionEvents, ...events],
  };
};
