import type { BattleLogEntry } from "@/features/battle/types";
import { createBarrierStartedBattleLogEntry, createHealBattleLogEntry, createSpRecoveredBattleLogEntry } from "@/features/battle/logic/battleLog";
import {
  addSeed,
  applyTemperatureChange,
  createOverhealEvent,
} from "@/features/battle-realtime/logic/realtimeResources";
import {
  upsertRealtimeStatus,
} from "@/features/battle-realtime/logic/realtimeStatuses";
import type {
  RealtimeBattleEvent,
  RealtimeBattleState,
  RealtimeCombatantState,
  RealtimeEffectChainContext,
  RealtimePassiveInstance,
  RealtimeRng,
  RealtimeSkillDefinition,
  RealtimeStatus,
} from "@/features/battle-realtime/types";
import type {
  PassiveBenefitSkillDefinition,
  RealtimePassiveSecondaryEffect,
  RealtimePassiveTriggerCondition,
  RealtimePassiveTriggerDefinition,
} from "@/features/skills/types";
import type { FoodInstanceId } from "@/features/game/types/ids";

export const MAX_REALTIME_EFFECT_CHAIN_DEPTH = 32;
export const MAX_REALTIME_SECONDARY_EVENTS_PER_ROOT_ACTION = 512;

const isBenefitSkill = (
  skill: RealtimeSkillDefinition,
): skill is PassiveBenefitSkillDefinition =>
  "skillKind" in skill && skill.skillKind === "benefit";

const findCombatant = (state: RealtimeBattleState, instanceId: FoodInstanceId) =>
  state.combatants.find((combatant) => combatant.instanceId === instanceId);

const updateCombatant = (
  state: RealtimeBattleState,
  instanceId: FoodInstanceId,
  update: (combatant: RealtimeCombatantState) => RealtimeCombatantState,
): RealtimeBattleState => ({
  ...state,
  combatants: state.combatants.map((combatant) => combatant.instanceId === instanceId ? update(combatant) : combatant),
});

const appendEvent = (
  state: RealtimeBattleState,
  event: RealtimeBattleEvent,
) => ({
  ...state,
  events: [...state.events, event],
  actionEvents: [...state.actionEvents, event],
});

const appendLogs = (
  state: RealtimeBattleState,
  logs: readonly BattleLogEntry[],
) => logs.length < 1 ? state : { ...state, battleLogs: [...state.battleLogs, ...logs] };

const eventId = (() => {
  let sequence = 0;
  return (prefix: string) => `${prefix}:${sequence += 1}`;
})();

const makeSecondaryChain = (
  parent: RealtimeBattleEvent,
  targetCombatantId?: FoodInstanceId,
): RealtimeEffectChainContext | undefined => {
  if (!parent.chain) return undefined;
  return {
    ...parent.chain,
    eventId: eventId("secondary"),
    parentEventId: parent.chain.eventId,
    depth: parent.chain.depth + 1,
    targetCombatantId,
  };
};

const eventSourceId = (event: RealtimeBattleEvent): FoodInstanceId | undefined => {
  if ("actorId" in event) return event.actorId;
  if ("sourceCombatantId" in event) return event.sourceCombatantId;
  if (event.type === "realtimeOverheal") return event.event.sourceCombatantId;
  return undefined;
};

const eventTargetId = (event: RealtimeBattleEvent): FoodInstanceId | undefined => {
  if ("targetId" in event) return event.targetId;
  if (event.type === "activeMove") return event.targetIds[0];
  if (event.type === "realtimeOverheal") return event.event.targetCombatantId;
  if (event.type === "realtimeSecondaryEffect") return event.targetCombatantId;
  return undefined;
};

const triggerMatchesEvent = (
  trigger: RealtimePassiveTriggerDefinition,
  event: RealtimeBattleEvent,
) => {
  if (trigger.trigger === "periodic") return event.type === "realtimePassiveTriggered" && event.trigger === "periodic";
  if (trigger.trigger === "everyNEvents") {
    if (!trigger.eventType) return true;
    return triggerMatchesEvent({ ...trigger, trigger: trigger.eventType }, event);
  }
  if (trigger.trigger === "onNormalAttack") return event.type === "normalAttack";
  if (trigger.trigger === "onNormalAttackHit") return event.type === "normalAttack" && event.hit === true;
  if (trigger.trigger === "onHit") return event.type === "normalAttack" ? event.hit === true : event.type === "realtimeDamage" && event.hpDamage > 0;
  if (trigger.trigger === "onSkillUsed") return event.type === "activeMove" && event.moveId !== undefined;
  if (trigger.trigger === "onDamageTaken") return event.type === "realtimeHeatTick" || event.type === "realtimeDamage" && event.hpDamage > 0 || event.type === "realtimeSecondaryEffect" && event.effectType === "damage";
  if (trigger.trigger === "onHeal") return event.type === "realtimeOverheal" && event.event.actualHeal > 0;
  if (trigger.trigger === "onOverheal") return event.type === "realtimeOverheal";
  if (trigger.trigger === "onSpSpent") return event.type === "realtimeSpSpent" && event.actualSpSpent > 0;
  if (trigger.trigger === "onSpRecovered") return event.type === "realtimeRegenerationTick" && event.recoveredSp > 0 || event.type === "realtimeSpRecovered" && event.actualSpRecovered > 0;
  if (trigger.trigger === "onBarrierGained") return event.type === "realtimeStatusApplied";
  if (trigger.trigger === "onBarrierBroken") return event.type === "realtimeBarrierEvent" && event.eventKind === "break";
  if (trigger.trigger === "onBuffApplied") return event.type === "realtimeStatusApplied";
  if (trigger.trigger === "onDebuffApplied") return event.type === "realtimeStatusApplied";
  if (trigger.trigger === "onEvade") return event.type === "realtimeEvadeTriggered";
  if (trigger.trigger === "onTemperatureChanged") return event.type === "realtimeTemperatureChanged";
  if (trigger.trigger === "onFreeze") return event.type === "realtimeFreezeStarted" || (event.type === "realtimeTemperatureChanged" && event.freezeTriggered);
  if (trigger.trigger === "onTemperatureShock") return event.type === "realtimeTemperatureChanged" && event.shockTriggered;
  if (trigger.trigger === "onSeedConsumed") return event.type === "realtimeSeedConsumed";
  if (trigger.trigger === "onKnockout") return event.type === "realtimeSecondaryEffect" && event.effectType === "knockout";
  if (trigger.trigger === "onRevive") return event.type === "activeMove";
  return false;
};

const rollProbability = (
  condition: RealtimePassiveTriggerCondition | undefined,
  rng: RealtimeRng,
) => {
  const probability = condition?.probability;
  if (probability === undefined) return true;
  if (!Number.isFinite(probability) || probability < 0 || probability > 1) {
    throw new RangeError(`Invalid realtime passive probability: ${probability}.`);
  }
  const roll = rng();
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) {
    throw new RangeError("Realtime passive RNG must return 0 or greater and less than 1.");
  }
  return roll < probability;
};

const conditionMatches = ({
  event,
  instance,
  rng,
  state,
  trigger,
}: {
  event: RealtimeBattleEvent;
  instance: RealtimePassiveInstance;
  rng: RealtimeRng;
  state: RealtimeBattleState;
  trigger: RealtimePassiveTriggerDefinition;
}) => {
  const condition = trigger.condition;
  if (!condition) return rollProbability(condition, rng);
  const owner = findCombatant(state, instance.ownerCombatantId);
  const sourceId = eventSourceId(event);
  const targetId = eventTargetId(event);
  const source = sourceId ? findCombatant(state, sourceId) : undefined;
  const target = targetId ? findCombatant(state, targetId) : undefined;
  if (condition.ownerMustBeAlive !== false && (!owner || owner.knockedOut || owner.currentHp <= 0)) return false;
  if (condition.sourceIsOwner && sourceId !== instance.ownerCombatantId) return false;
  if (condition.targetIsOwner && targetId !== instance.ownerCombatantId) return false;
  if (condition.ownerOnly && sourceId !== instance.ownerCombatantId && targetId !== instance.ownerCombatantId) return false;
  if (condition.allyOnly && source && owner && source.side !== owner.side) return false;
  if (condition.enemyOnly && source && owner && source.side === owner.side) return false;
  if (condition.actualHealGreaterThan !== undefined && (event.type !== "realtimeOverheal" || event.event.actualHeal <= condition.actualHealGreaterThan)) return false;
  if (condition.overhealGreaterThan !== undefined && (event.type !== "realtimeOverheal" || event.event.overheal <= condition.overhealGreaterThan)) return false;
  if (
    condition.actualSpRecoveredGreaterThan !== undefined &&
    !(
      event.type === "realtimeRegenerationTick" && event.recoveredSp > condition.actualSpRecoveredGreaterThan ||
      event.type === "realtimeSpRecovered" && event.actualSpRecovered > condition.actualSpRecoveredGreaterThan
    )
  ) return false;
  if (condition.actualTemperatureChangeNonZero && (event.type !== "realtimeTemperatureChanged" || event.actualChange === 0)) return false;
  if (condition.actualSeedConsumedGreaterThan !== undefined && (event.type !== "realtimeSeedConsumed" || event.actualConsumed <= condition.actualSeedConsumedGreaterThan)) return false;
  if (condition.ownerHpRatioAtMost !== undefined && owner && owner.currentHp / owner.maxHp > condition.ownerHpRatioAtMost) return false;
  if (condition.targetFoodSystems && target && !condition.targetFoodSystems.includes(target.foodSystem)) return false;
  return rollProbability(condition, rng);
};

const passiveIcdKey = (instance: RealtimePassiveInstance, trigger: RealtimePassiveTriggerDefinition, targetId?: FoodInstanceId) =>
  trigger.internalCooldown?.scope === "target"
    ? `${instance.instanceId}:${trigger.id ?? trigger.trigger}:target:${targetId ?? "none"}`
    : `${instance.instanceId}:${trigger.id ?? trigger.trigger}:passive`;

const canPassIcd = (
  state: RealtimeBattleState,
  instance: RealtimePassiveInstance,
  trigger: RealtimePassiveTriggerDefinition,
  targetId?: FoodInstanceId,
) => {
  if (!trigger.internalCooldown) return true;
  return (state.passiveRuntime.internalCooldowns[passiveIcdKey(instance, trigger, targetId)] ?? 0) <= state.elapsedMs;
};

const setIcd = (
  state: RealtimeBattleState,
  instance: RealtimePassiveInstance,
  trigger: RealtimePassiveTriggerDefinition,
  targetId?: FoodInstanceId,
) => {
  if (!trigger.internalCooldown) return state;
  return {
    ...state,
    passiveRuntime: {
      ...state.passiveRuntime,
      internalCooldowns: {
        ...state.passiveRuntime.internalCooldowns,
        [passiveIcdKey(instance, trigger, targetId)]: state.elapsedMs + trigger.internalCooldown.seconds * 1000,
      },
    },
  };
};

export const registerRealtimePassiveInstances = ({
  skillDefinitions,
  state,
}: {
  skillDefinitions: readonly RealtimeSkillDefinition[];
  state: RealtimeBattleState;
}) => {
  const benefitsById = new Map(skillDefinitions.filter(isBenefitSkill).map((skill) => [skill.id, skill]));
  const instances: RealtimePassiveInstance[] = [];
  for (const combatant of state.combatants) {
    combatant.equippedSkillIds.forEach((skillId, equippedSlot) => {
      const benefit = benefitsById.get(skillId);
      if (!benefit?.passiveTriggers?.length) return;
      instances.push({
        instanceId: `${combatant.instanceId}:${skillId}:${equippedSlot}`,
        ownerCombatantId: combatant.instanceId,
        skillId,
        equippedSlot,
      });
    });
  }
  return {
    ...state,
    passiveRuntime: {
      ...state.passiveRuntime,
      instances,
    },
  };
};

const getTargets = (
  state: RealtimeBattleState,
  owner: RealtimeCombatantState,
  effect: RealtimePassiveSecondaryEffect,
  event: RealtimeBattleEvent,
) => {
  if (effect.target === "self") return [owner];
  if (effect.target === "allAllies") return state.combatants.filter((combatant) => combatant.side === owner.side);
  const targetId = eventTargetId(event);
  const target = targetId ? findCombatant(state, targetId) : undefined;
  return target ? [target] : [owner];
};

const applySecondaryEffect = ({
  effect,
  event,
  instance,
  state,
  trigger,
}: {
  effect: RealtimePassiveSecondaryEffect;
  event: RealtimeBattleEvent;
  instance: RealtimePassiveInstance;
  state: RealtimeBattleState;
  trigger: RealtimePassiveTriggerDefinition;
}) => {
  const owner = findCombatant(state, instance.ownerCombatantId);
  if (!owner) return state;
  let nextState = state;
  const targets = getTargets(state, owner, effect, event);
  for (const target of targets) {
    const currentTarget = findCombatant(nextState, target.instanceId);
    if (!currentTarget) continue;
    if (effect.type === "healHp") {
      const requestedHeal = effect.valueType === "flat"
        ? effect.amount
        : effect.valueType === "maxHpRatio"
          ? Math.round(currentTarget.maxHp * effect.amount)
          : Math.round((event.type === "realtimeOverheal" ? event.event.overheal : 0) * effect.amount);
      const missingHp = Math.max(0, currentTarget.maxHp - currentTarget.currentHp);
      const actualHeal = Math.min(requestedHeal, missingHp);
      nextState = updateCombatant(nextState, currentTarget.instanceId, (combatant) => ({
        ...combatant,
        currentHp: combatant.currentHp + actualHeal,
      }));
      nextState = appendLogs(nextState, actualHeal > 0 ? [createHealBattleLogEntry(currentTarget.instanceId, actualHeal)] : []);
      const overheal = createOverhealEvent({
        sourceCombatantId: owner.instanceId,
        sourceSkillId: instance.skillId,
        targetCombatantId: currentTarget.instanceId,
        requestedHeal,
        actualHeal,
      });
      if (overheal.overheal > 0) nextState = appendEvent(nextState, {
        type: "realtimeOverheal",
        event: overheal,
        chain: makeSecondaryChain(event, currentTarget.instanceId),
      });
    }
    if (effect.type === "healSp") {
      const requested = effect.valueType === "flat" ? effect.amount : Math.round(currentTarget.maxSp * effect.amount);
      const actual = Math.min(requested, Math.max(0, currentTarget.maxSp - currentTarget.currentSp));
      nextState = updateCombatant(nextState, currentTarget.instanceId, (combatant) => ({
        ...combatant,
        currentSp: combatant.currentSp + actual,
      }));
      nextState = appendLogs(nextState, actual > 0 ? [createSpRecoveredBattleLogEntry(currentTarget.instanceId, actual)] : []);
      if (actual > 0) {
        nextState = appendEvent(nextState, {
          type: "realtimeSpRecovered",
          sourceCombatantId: owner.instanceId,
          sourceSkillId: instance.skillId,
          targetId: currentTarget.instanceId,
          requestedSp: requested,
          actualSpRecovered: actual,
          chain: makeSecondaryChain(event, currentTarget.instanceId),
        });
      }
    }
    if (effect.type === "barrier") {
      const amount = effect.valueType === "flat"
        ? effect.amount
        : effect.valueType === "maxHpRatio"
          ? Math.round(currentTarget.maxHp * effect.amount)
          : Math.round((event.type === "realtimeOverheal" ? event.event.overheal : 0) * effect.amount);
      const status: RealtimeStatus = {
        id: `${instance.instanceId}:barrier:${trigger.id ?? trigger.trigger}`,
        effectKind: "barrier",
        sourceSkillId: instance.skillId,
        sourceCombatantId: owner.instanceId,
        classification: "buff",
        durationMode: "temporary",
        remainingMs: 10000,
        remainingValue: Math.max(0, amount),
      };
      const result = upsertRealtimeStatus({ combatant: currentTarget, status });
      nextState = updateCombatant(nextState, currentTarget.instanceId, () => result.combatant);
      nextState = appendLogs(nextState, amount > 0 ? [createBarrierStartedBattleLogEntry(currentTarget.instanceId, amount)] : []);
      nextState = appendEvent(nextState, result.event.type === "applied"
        ? {
            type: "realtimeStatusApplied",
            targetId: currentTarget.instanceId,
            statusId: result.event.statusId,
            chain: makeSecondaryChain(event, currentTarget.instanceId),
          }
        : {
            type: "realtimeStatusExtended",
            targetId: currentTarget.instanceId,
            statusId: result.event.statusId,
            previousRemainingMs: result.event.previousRemainingMs,
            nextRemainingMs: result.event.nextRemainingMs,
            chain: makeSecondaryChain(event, currentTarget.instanceId),
          });
    }
    if (effect.type === "gauge") {
      nextState = updateCombatant(nextState, currentTarget.instanceId, (combatant) => ({
        ...combatant,
        normalAttackGauge: effect.gauge === "normalAttack" ? combatant.normalAttackGauge + effect.amount : combatant.normalAttackGauge,
        moveGauge: effect.gauge === "move" ? combatant.moveGauge + effect.amount : combatant.moveGauge,
      }));
    }
    if (effect.type === "temperature") {
      const result = applyTemperatureChange({
        combatant: currentTarget,
        delta: effect.delta,
        nowMs: state.elapsedMs,
        sourceAttack: owner.attack,
        sourceCombatantId: owner.instanceId,
        sourceSkillId: instance.skillId,
      });
      nextState = updateCombatant(nextState, currentTarget.instanceId, () => result.combatant);
      nextState = appendEvent(nextState, {
        ...result.event,
        chain: makeSecondaryChain(event, currentTarget.instanceId),
      });
    }
    if (effect.type === "seed") {
      const result = addSeed({
        combatant: currentTarget,
        count: effect.count,
        nowMs: state.elapsedMs,
        sourceCombatantId: owner.instanceId,
        sourceSkillId: instance.skillId,
      });
      nextState = updateCombatant(nextState, currentTarget.instanceId, () => result.combatant);
      nextState = appendEvent(nextState, {
        ...result.event,
        chain: makeSecondaryChain(event, currentTarget.instanceId),
      });
    }
    nextState = appendEvent(nextState, {
      type: "realtimeSecondaryEffect",
      passiveInstanceId: instance.instanceId,
      sourceSkillId: instance.skillId,
      targetCombatantId: currentTarget.instanceId,
      effectType: effect.type,
      chain: makeSecondaryChain(event, currentTarget.instanceId),
    });
  }
  return nextState;
};

const hasPassiveAncestor = (event: RealtimeBattleEvent, passiveInstanceId: string) => {
  const ancestors = event.chain?.passiveAncestorIds ?? [];
  return event.chain?.passiveInstanceId === passiveInstanceId || ancestors.includes(passiveInstanceId);
};

const withChain = (
  event: RealtimeBattleEvent,
  instance: RealtimePassiveInstance,
): RealtimeEffectChainContext => {
  const parent = event.chain;
  const rootActionId = parent?.rootActionId ?? parent?.eventId ?? event.chain?.effectChainId ?? eventId("root");
  return {
    eventId: eventId("passive"),
    effectChainId: parent?.effectChainId ?? rootActionId,
    parentEventId: parent?.eventId,
    rootActionId,
    depth: (parent?.depth ?? 0) + 1,
    sourceCombatantId: instance.ownerCombatantId,
    sourceSkillId: instance.skillId,
    targetCombatantId: eventTargetId(event),
    passiveInstanceId: instance.instanceId,
    passiveAncestorIds: [...(parent?.passiveAncestorIds ?? []), instance.instanceId],
  };
};

export const processRealtimePassiveTriggers = ({
  events,
  rng,
  skillDefinitions,
  state,
}: {
  events: readonly RealtimeBattleEvent[];
  rng: RealtimeRng;
  skillDefinitions: readonly RealtimeSkillDefinition[];
  state: RealtimeBattleState;
}) => {
  const benefitsById = new Map(skillDefinitions.filter(isBenefitSkill).map((skill) => [skill.id, skill]));
  let nextState = state;
  const queue = [...events];

  while (queue.length > 0) {
    const event = queue.shift();
    if (!event) continue;
    for (const instance of nextState.passiveRuntime.instances) {
      const benefit = benefitsById.get(instance.skillId);
      if (!benefit?.passiveTriggers) continue;
      for (const trigger of benefit.passiveTriggers) {
        if (
          trigger.trigger === "periodic" &&
          event.type === "realtimePassiveTriggered" &&
          event.passiveInstanceId !== instance.instanceId
        ) continue;
        if (!triggerMatchesEvent(trigger, event)) continue;
        const targetId = eventTargetId(event);
        const triggerEventId = event.chain?.eventId;
        const block = (reason: Extract<RealtimeBattleEvent, { type: "realtimePassiveBlocked" }>["reason"]) => {
          nextState = {
            ...appendEvent(nextState, {
              type: "realtimePassiveBlocked",
              passiveInstanceId: instance.instanceId,
              ownerCombatantId: instance.ownerCombatantId,
              skillId: instance.skillId,
              trigger: trigger.trigger,
              reason,
              triggerEventId,
            }),
            passiveRuntime: {
              ...nextState.passiveRuntime,
              blockedTriggerCount: nextState.passiveRuntime.blockedTriggerCount + 1,
            },
          };
        };
        if (hasPassiveAncestor(event, instance.instanceId)) {
          block("ancestorLoop");
          continue;
        }
        const depth = (event.chain?.depth ?? 0) + 1;
        if (depth > MAX_REALTIME_EFFECT_CHAIN_DEPTH) {
          block("chainDepth");
          continue;
        }
        const rootActionId = event.chain?.rootActionId ?? event.chain?.eventId ?? "root";
        const secondaryCount = nextState.passiveRuntime.secondaryEventsThisRootAction[rootActionId] ?? 0;
        if (secondaryCount >= MAX_REALTIME_SECONDARY_EVENTS_PER_ROOT_ACTION) {
          block("secondaryLimit");
          continue;
        }
        if (!canPassIcd(nextState, instance, trigger, targetId)) {
          block("internalCooldown");
          continue;
        }
        if (!conditionMatches({ event, instance, rng, state: nextState, trigger })) {
          block("condition");
          continue;
        }
        if (trigger.trigger === "everyNEvents") {
          const key = `${instance.instanceId}:${trigger.id ?? trigger.trigger}`;
          const count = (nextState.passiveRuntime.counters[key] ?? 0) + 1;
          nextState = {
            ...nextState,
            passiveRuntime: {
              ...nextState.passiveRuntime,
              counters: {
                ...nextState.passiveRuntime.counters,
                [key]: count,
              },
            },
          };
          if (count % Math.max(1, trigger.eventCount ?? 1) !== 0) continue;
        }
        const chain = withChain(event, instance);
        nextState = setIcd(nextState, instance, trigger, targetId);
        nextState = {
          ...appendEvent(nextState, {
            type: "realtimePassiveTriggered",
            passiveInstanceId: instance.instanceId,
            ownerCombatantId: instance.ownerCombatantId,
            skillId: instance.skillId,
            trigger: trigger.trigger,
            triggerEventId,
            chain,
          }),
          passiveRuntime: {
            ...nextState.passiveRuntime,
            secondaryEventsThisRootAction: {
              ...nextState.passiveRuntime.secondaryEventsThisRootAction,
              [rootActionId]: secondaryCount + trigger.effects.length,
            },
          },
        };
        const previousEventCount = nextState.events.length;
        for (const effect of trigger.effects) {
          nextState = applySecondaryEffect({ effect, event: { ...event, chain }, instance, state: nextState, trigger });
        }
        queue.push(...nextState.events.slice(previousEventCount));
      }
    }
  }

  return nextState;
};

export const processRealtimePeriodicTriggers = ({
  rng,
  skillDefinitions,
  state,
}: {
  rng: RealtimeRng;
  skillDefinitions: readonly RealtimeSkillDefinition[];
  state: RealtimeBattleState;
}) => {
  const benefitsById = new Map(skillDefinitions.filter(isBenefitSkill).map((skill) => [skill.id, skill]));
  const periodicEvents: RealtimeBattleEvent[] = [];
  let nextState = state;
  for (const instance of state.passiveRuntime.instances) {
    const benefit = benefitsById.get(instance.skillId);
    for (const trigger of benefit?.passiveTriggers ?? []) {
      if (trigger.trigger !== "periodic" || !trigger.intervalSeconds) continue;
      const key = `${instance.instanceId}:${trigger.id ?? trigger.trigger}`;
      const previous = nextState.passiveRuntime.periodicLastTriggeredAtMs[key] ?? 0;
      if (nextState.elapsedMs - previous < trigger.intervalSeconds * 1000) continue;
      const event: RealtimeBattleEvent = {
        type: "realtimePassiveTriggered",
        passiveInstanceId: instance.instanceId,
        ownerCombatantId: instance.ownerCombatantId,
        skillId: instance.skillId,
        trigger: "periodic",
        chain: {
          eventId: eventId("periodic"),
          effectChainId: eventId("periodicChain"),
          rootActionId: "periodic",
          depth: 0,
          sourceCombatantId: instance.ownerCombatantId,
          sourceSkillId: instance.skillId,
          passiveAncestorIds: [],
        },
      };
      periodicEvents.push(event);
      nextState = {
        ...nextState,
        passiveRuntime: {
          ...nextState.passiveRuntime,
          periodicLastTriggeredAtMs: {
            ...nextState.passiveRuntime.periodicLastTriggeredAtMs,
            [key]: nextState.elapsedMs,
          },
        },
      };
    }
  }
  return processRealtimePassiveTriggers({
    state: appendPeriodicEvents(nextState, periodicEvents),
    events: periodicEvents,
    skillDefinitions,
    rng,
  });
};

const appendPeriodicEvents = (
  state: RealtimeBattleState,
  events: readonly RealtimeBattleEvent[],
) => events.reduce((nextState, event) => appendEvent(nextState, event), state);
