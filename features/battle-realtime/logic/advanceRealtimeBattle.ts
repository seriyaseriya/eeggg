import type {
  BattleLogEntry,
  BattleStatStage,
  MoveDefinition,
  MoveEffect,
  MoveHealEffect,
  MoveTarget,
} from "@/features/battle/types";
import { calculateBattleDamage } from "@/features/battle/logic/calculateNormalAttack";
import {
  createAttackStartedBattleLogEntry,
  createBarrierAbsorbedBattleLogEntry,
  createBarrierStartedBattleLogEntry,
  createCleansedBattleLogEntry,
  createDamageBattleLogEntry,
  createHealBattleLogEntry,
  createHpDrainedBattleLogEntry,
  createMoveUsedBattleLogEntry,
  createRecoilDamageBattleLogEntry,
  createRevivedBattleLogEntry,
  createSpRecoveredBattleLogEntry,
  createStatStageChangedBattleLogEntry,
} from "@/features/battle/logic/battleLog";
import {
  applyRealtimeBuildModifiers,
  applyRealtimeBuildTargetFilter,
  evaluateRealtimeAutoUseConditions,
  getBarrierValue,
  incrementBuildCounter,
  resolveRealtimeTargetQuery,
  resetBuildCounter,
} from "@/features/battle-realtime/logic/realtimeBuildRuntime";
import {
  getEffectiveMoveCooldownSeconds,
  getEffectiveNormalAttackCooldownSeconds,
} from "@/features/battle-realtime/logic/realtimeCooldown";
import {
  convertLegacyDurationTurnsToMs,
  convertProvisionalCooldownTurnsToMs,
  getEffectiveDamageReductionRatio,
  shouldTickIndividualMoveCooldownWhileKnockedOut,
} from "@/features/battle-realtime/logic/realtimePolicies";
import {
  processRealtimePassiveTriggers,
  processRealtimePeriodicTriggers,
} from "@/features/battle-realtime/logic/realtimePassiveTriggers";
import {
  addSeed,
  applyTemperatureChange,
  createOverhealEvent,
  getColdLevel,
  getOvertimeDamageTakenMultiplier,
  isFrozen,
  tickRealtimeResourceTimers,
  HEAT_TICK_INTERVAL_MS,
} from "@/features/battle-realtime/logic/realtimeResources";
import {
  toLegacyBattleCombatantState,
} from "@/features/battle-realtime/logic/realtimeBattleState";
import {
  clearTemporaryRealtimeStatusesOnKnockout,
  getEffectiveAttack,
  getEffectiveAttributes,
  getEffectiveDefense,
  getAccuracyModifier,
  getCopyableRealtimeBuffs,
  getEvasionModifier,
  hasRealtimeBuff,
  hasRealtimeDebuff,
  getMoveCooldownModifierSeconds,
  getEffectiveSpCost,
  getNormalAttackCooldownModifierSeconds,
  getNormalAttackDamageMultiplier,
  removeRealtimeBuffs,
  removeRealtimeDebuffs,
  tickRealtimeStatuses,
  upsertRealtimeStatus,
} from "@/features/battle-realtime/logic/realtimeStatuses";
import type {
  AdvanceRealtimeBattleOptions,
  RealtimeBattleEvent,
  RealtimeBattleState,
  RealtimeCombatantState,
  RealtimeRng,
  RealtimeSkillDefinition,
  RealtimeSkillRuntimeMetadata,
  RealtimeStatus,
  RealtimeTargetFilter,
  RealtimeTargetPriority,
  RealtimeTargetRule,
  RealtimeAutoUseCondition,
} from "@/features/battle-realtime/types";
import type { FoodInstanceId, MoveId, SkillId } from "@/features/game/types/ids";

const DEFAULT_MAX_DELTA_MS = 250;

const clampDeltaMs = (deltaMs: number, maxDeltaMs: number) => {
  if (!Number.isFinite(deltaMs) || deltaMs < 0) {
    throw new RangeError("deltaMs must be a non-negative finite number.");
  }
  if (!Number.isFinite(maxDeltaMs) || maxDeltaMs <= 0) {
    throw new RangeError("maxDeltaMs must be positive.");
  }
  return Math.min(deltaMs, maxDeltaMs);
};

const assertRngRoll = (value: number) => {
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError("Realtime battle RNG must return 0 or greater and less than 1.");
  }
};

const randomItem = <T>(items: readonly T[], rng: RealtimeRng): T | undefined => {
  if (items.length < 1) return undefined;
  const roll = rng();
  assertRngRoll(roll);
  return items[Math.floor(roll * items.length)];
};

const isActiveMoveSkill = (skill: RealtimeSkillDefinition): skill is MoveDefinition =>
  !("skillKind" in skill) || skill.skillKind !== "benefit";

const isAlive = (combatant: RealtimeCombatantState) =>
  !combatant.knockedOut && combatant.currentHp > 0;

const DEFAULT_REGENERATION_TICK_INTERVAL_MS = 1000;

const optionalDurationToMs = (effect: { durationSeconds?: number; durationTurns?: number }) => {
  if (effect.durationSeconds !== undefined) {
    if (!Number.isFinite(effect.durationSeconds) || effect.durationSeconds <= 0) {
      throw new RangeError(`Invalid realtime durationSeconds: ${effect.durationSeconds}.`);
    }
    return effect.durationSeconds * 1000;
  }
  return convertLegacyDurationTurnsToMs(effect.durationTurns ?? 1);
};

const getMoveCooldownMs = (move: MoveDefinition & { cooldownSeconds?: number }) => {
  if (move.cooldownSeconds !== undefined) {
    if (!Number.isFinite(move.cooldownSeconds) || move.cooldownSeconds <= 0) {
      throw new RangeError(`Invalid realtime cooldownSeconds: ${move.cooldownSeconds}.`);
    }
    return move.cooldownSeconds * 1000;
  }
  return move.cooldownTurns === undefined
    ? undefined
    : convertProvisionalCooldownTurnsToMs(move.cooldownTurns);
};

const createStatusId = ({
  sourceSkillId,
  effectKind,
  effectIndex,
}: {
  sourceSkillId: SkillId;
  effectKind: RealtimeStatus["effectKind"];
  effectIndex: number;
}) => [sourceSkillId, effectKind, effectIndex].join(":");

const getOpponents = (
  combatants: readonly RealtimeCombatantState[],
  actor: RealtimeCombatantState,
) => combatants.filter((combatant) => combatant.side !== actor.side);

const getAllies = (
  combatants: readonly RealtimeCombatantState[],
  actor: RealtimeCombatantState,
) => combatants.filter((combatant) => combatant.side === actor.side);

const hpRatio = (combatant: RealtimeCombatantState) =>
  combatant.maxHp <= 0 ? 0 : combatant.currentHp / combatant.maxHp;

const pickByHpRatio = (
  combatants: readonly RealtimeCombatantState[],
  mode: "lowest" | "highest",
  rng: RealtimeRng,
) => {
  if (combatants.length < 1) return undefined;
  const sorted = [...combatants].sort((left, right) =>
    mode === "lowest" ? hpRatio(left) - hpRatio(right) : hpRatio(right) - hpRatio(left),
  );
  const bestRatio = hpRatio(sorted[0]);
  const tied = sorted.filter((combatant) => hpRatio(combatant) === bestRatio);
  return randomItem(tied, rng);
};

const applyTargetFilter = (
  targets: readonly RealtimeCombatantState[],
  actor: RealtimeCombatantState,
  filter: RealtimeTargetFilter | undefined,
) => applyRealtimeBuildTargetFilter(targets, actor, filter);

export const resolveRealtimeTargetIds = ({
  actor,
  combatants,
  filter,
  priority,
  rng,
  rule,
  selection,
}: {
  actor: RealtimeCombatantState;
  combatants: readonly RealtimeCombatantState[];
  filter?: RealtimeTargetFilter;
  priority?: RealtimeTargetPriority;
  rng: RealtimeRng;
  rule: RealtimeTargetRule;
  selection?: "random" | "first";
}): FoodInstanceId[] => {
  if (priority || selection) {
    return resolveRealtimeTargetQuery({
      actor,
      combatants,
      query: { rule, filter, priority, selection },
      rng,
    });
  }
  const enemies = applyTargetFilter(getOpponents(combatants, actor), actor, filter);
  const allies = applyTargetFilter(getAllies(combatants, actor), actor, filter);
  const livingEnemies = enemies.filter(isAlive);
  const livingAllies = allies.filter(isAlive);
  const knockedOutAllies = allies.filter((combatant) => combatant.knockedOut || combatant.currentHp <= 0);

  if (rule === "self") return applyTargetFilter([actor], actor, filter).map((combatant) => combatant.instanceId);
  if (rule === "allEnemies") return livingEnemies.map((combatant) => combatant.instanceId);
  if (rule === "allAllies") {
    return filter?.knockedOut
      ? knockedOutAllies.map((combatant) => combatant.instanceId)
      : livingAllies.map((combatant) => combatant.instanceId);
  }
  if (rule === "randomEnemy") {
    const target = randomItem(livingEnemies, rng);
    return target ? [target.instanceId] : [];
  }
  if (rule === "randomAlly") {
    const target = randomItem(livingAllies, rng);
    return target ? [target.instanceId] : [];
  }
  if (rule === "randomOtherAlly") {
    const target = randomItem(livingAllies.filter((combatant) => combatant.instanceId !== actor.instanceId), rng);
    return target ? [target.instanceId] : [];
  }
  if (rule === "randomKnockedOutAlly") {
    const target = randomItem(knockedOutAllies, rng);
    return target ? [target.instanceId] : [];
  }
  if (rule === "lowestHpRatioEnemy") {
    const target = pickByHpRatio(livingEnemies, "lowest", rng);
    return target ? [target.instanceId] : [];
  }
  if (rule === "lowestHpRatioAlly") {
    const target = pickByHpRatio(livingAllies, "lowest", rng);
    return target ? [target.instanceId] : [];
  }
  const target = pickByHpRatio(livingEnemies, "highest", rng);
  return target ? [target.instanceId] : [];
};

const hasReviveEffect = (effects: readonly MoveEffect[]): boolean =>
  effects.some((effect) => {
    if (effect.type === "revive") return true;
    if (effect.type === "conditional") {
      return hasReviveEffect(effect.effects ?? []) ||
        hasReviveEffect(effect.whenTrue ?? []) ||
        hasReviveEffect(effect.whenFalse ?? []);
    }
    if (effect.type === "randomChoice") return effect.choices.some(hasReviveEffect);
    if (effect.type === "randomPick") return effect.pool.some(hasReviveEffect);
    return false;
  });

const moveTargetToRealtimeRule = (
  target: MoveTarget,
  revive = false,
): RealtimeTargetRule => {
  if (target === "self") return "self";
  if (target === "allEnemies") return "allEnemies";
  if (target === "allAllies") return revive ? "randomKnockedOutAlly" : "allAllies";
  if (target === "selectedEnemy" || target === "singleEnemy") return "randomEnemy";
  if (revive) return "randomKnockedOutAlly";
  return "randomAlly";
};

type RealtimeMoveTargetMetadata = {
  realtimeTargetRule?: RealtimeTargetRule;
  targetFilter?: RealtimeTargetFilter;
  targetPriority?: RealtimeTargetPriority;
  targetSelection?: "random" | "first";
  spCostMode?: "fixed" | "allCurrent";
  realtimeAutoUseConditions?: readonly RealtimeAutoUseCondition[];
  realtimeAfterMove?: {
    moveGaugeGain?: number;
  };
} & RealtimeSkillRuntimeMetadata;

const getRealtimeMoveTargetMetadata = (
  move: MoveDefinition | undefined,
): RealtimeMoveTargetMetadata | undefined =>
  move as (MoveDefinition & RealtimeMoveTargetMetadata) | undefined;

const applyRealtimeAfterMoveEffects = (
  state: RealtimeBattleState,
  actorId: FoodInstanceId,
  move: MoveDefinition,
) => {
  const moveGaugeGain = getRealtimeMoveTargetMetadata(move)?.realtimeAfterMove?.moveGaugeGain;
  if (moveGaugeGain === undefined) return state;
  if (!Number.isFinite(moveGaugeGain)) {
    throw new RangeError(`Invalid realtime moveGaugeGain: ${moveGaugeGain}.`);
  }
  return updateCombatant(state, actorId, (combatant) => ({
    ...combatant,
    moveGauge: Math.max(0, combatant.moveGauge + moveGaugeGain),
  }));
};

const hasLivingTargets = (
  combatants: readonly RealtimeCombatantState[],
  actor: RealtimeCombatantState,
  move: MoveDefinition,
  options: {
    revive?: boolean;
  } = {},
) => {
  const metadata = getRealtimeMoveTargetMetadata(move);
  return resolveRealtimeTargetIds({
    actor,
    combatants,
    filter: metadata?.targetFilter,
    priority: metadata?.targetPriority,
    rng: () => 0,
    rule: metadata?.realtimeTargetRule ?? moveTargetToRealtimeRule(move.target, options.revive),
    selection: metadata?.targetSelection,
  }).length > 0;
};

const resolveTargets = ({
  combatants,
  actor,
  target,
  move,
  rng,
  revive,
}: {
  combatants: readonly RealtimeCombatantState[];
  actor: RealtimeCombatantState;
  target: MoveTarget;
  move?: MoveDefinition;
  rng: RealtimeRng;
  revive?: boolean;
}): FoodInstanceId[] => {
  const metadata = getRealtimeMoveTargetMetadata(move);
  if (revive && target === "allAllies") {
    return resolveRealtimeTargetIds({
      actor,
      combatants,
      filter: { ...metadata?.targetFilter, knockedOut: true },
      priority: metadata?.targetPriority,
      rng,
      rule: metadata?.realtimeTargetRule ?? "allAllies",
      selection: metadata?.targetSelection,
    });
  }
  return resolveRealtimeTargetIds({
    actor,
    combatants,
    filter: metadata?.targetFilter,
    priority: metadata?.targetPriority,
    rng,
    rule: metadata?.realtimeTargetRule ?? moveTargetToRealtimeRule(target, revive),
    selection: metadata?.targetSelection,
  });
};

const findCombatant = (state: RealtimeBattleState, instanceId: FoodInstanceId) =>
  state.combatants.find((combatant) => combatant.instanceId === instanceId);

const updateCombatant = (
  state: RealtimeBattleState,
  instanceId: FoodInstanceId,
  update: (combatant: RealtimeCombatantState) => RealtimeCombatantState,
): RealtimeBattleState => ({
  ...state,
  combatants: state.combatants.map((combatant) =>
    combatant.instanceId === instanceId ? update(combatant) : combatant,
  ),
});

const appendLogs = (
  state: RealtimeBattleState,
  logs: readonly BattleLogEntry[],
): RealtimeBattleState => logs.length < 1
  ? state
  : {
      ...state,
      battleLogs: [...state.battleLogs, ...logs],
    };

const getEventSourceCombatantId = (event: RealtimeBattleEvent) => {
  if ("actorId" in event) return event.actorId;
  if ("sourceCombatantId" in event) return event.sourceCombatantId;
  if (event.type === "realtimeOverheal") return event.event.sourceCombatantId;
  return undefined;
};

const getEventTargetCombatantId = (event: RealtimeBattleEvent) => {
  if ("targetId" in event) return event.targetId;
  if (event.type === "activeMove") return event.targetIds[0];
  if (event.type === "realtimeOverheal") return event.event.targetCombatantId;
  return undefined;
};

const withRootChain = (
  state: RealtimeBattleState,
  event: RealtimeBattleEvent,
): RealtimeBattleEvent => {
  if (event.chain) return event;
  const eventId = `action:${state.elapsedMs}:${state.actionEvents.length + 1}`;
  return {
    ...event,
    chain: {
      eventId,
      effectChainId: eventId,
      rootActionId: eventId,
      depth: 0,
      sourceCombatantId: getEventSourceCombatantId(event),
      sourceSkillId: "moveId" in event ? event.moveId : "sourceSkillId" in event ? event.sourceSkillId : undefined,
      targetCombatantId: getEventTargetCombatantId(event),
      passiveAncestorIds: [],
    },
  };
};

const appendActionEvent = (
  state: RealtimeBattleState,
  event: RealtimeBattleEvent,
): RealtimeBattleState => {
  const eventWithChain = withRootChain(state, event);
  return {
    ...state,
    actionEvents: [...state.actionEvents, eventWithChain],
    events: [...state.events, eventWithChain],
  };
};

type RealtimeTriggerPhase = Extract<
  RealtimeBattleEvent,
  { type: "realtimeTriggerPhase" }
>["phase"];

const realtimeTriggerPhaseOrder = [
  "beforeMove",
  "beforeDamage",
  "damage",
  "afterDamage",
  "afterMove",
] as const satisfies readonly RealtimeTriggerPhase[];

const getRealtimeEffectPhase = (effect: MoveEffect): RealtimeTriggerPhase => {
  const trigger = effect.trigger ?? "onMove";
  return trigger === "onMove" ? "damage" : trigger;
};

const appendTriggerPhaseEvent = (
  state: RealtimeBattleState,
  actorId: FoodInstanceId,
  moveId: MoveId,
  phase: RealtimeTriggerPhase,
) => appendActionEvent(state, {
  type: "realtimeTriggerPhase",
  actorId,
  moveId,
  phase,
});

const knockOutIfNeeded = (combatant: RealtimeCombatantState): RealtimeCombatantState => {
  if (combatant.currentHp > 0) return combatant;
  return clearTemporaryRealtimeStatusesOnKnockout({
    ...combatant,
    currentHp: 0,
    knockedOut: true,
  });
};

const applyDamageToCombatant = (
  combatant: RealtimeCombatantState,
  rawDamage: number,
  damageTakenMultiplier = 1,
): {
  combatant: RealtimeCombatantState;
  hpDamage: number;
  barrierAbsorbedDamage: number;
  damageReductionAmount: number;
} => {
  const reductionRatio = getEffectiveDamageReductionRatio(combatant);
  const overtimeDamage = Math.max(0, Math.round(rawDamage * damageTakenMultiplier));
  const reducedDamage = Math.max(0, Math.round(overtimeDamage * (1 - reductionRatio)));
  const damageReductionAmount = Math.max(0, overtimeDamage - reducedDamage);
  let remainingDamage = reducedDamage;
  let barrierAbsorbedDamage = 0;
  const nextStatuses: RealtimeStatus[] = [];

  for (const status of combatant.statuses) {
    if (status.effectKind !== "barrier" || remainingDamage <= 0) {
      nextStatuses.push(status);
      continue;
    }
    const remainingValue = Math.max(0, status.remainingValue ?? 0);
    const absorbed = Math.min(remainingValue, remainingDamage);
    barrierAbsorbedDamage += absorbed;
    remainingDamage -= absorbed;
    const nextRemainingValue = remainingValue - absorbed;
    if (nextRemainingValue > 0) {
      nextStatuses.push({
        ...status,
        remainingValue: nextRemainingValue,
      });
    }
  }

  const nextHp = Math.max(0, combatant.currentHp - remainingDamage);
  return {
    combatant: knockOutIfNeeded({
      ...combatant,
      currentHp: nextHp,
      statuses: nextStatuses.map((status) => {
        if (status.effectKind !== "damageReduction" || status.remainingHits === undefined) return status;
        return {
          ...status,
          remainingHits: Math.max(0, status.remainingHits - 1),
        };
      }).filter((status) => status.effectKind !== "damageReduction" || status.remainingHits === undefined || status.remainingHits > 0),
    }),
    hpDamage: combatant.currentHp - nextHp,
    barrierAbsorbedDamage,
    damageReductionAmount,
  };
};

const applyHealToCombatant = (
  combatant: RealtimeCombatantState,
  heal: number,
): {
  combatant: RealtimeCombatantState;
  requestedHeal: number;
  actualHeal: number;
  overheal: number;
} => {
  const requestedHeal = Math.max(0, heal);
  if (combatant.knockedOut || requestedHeal <= 0) {
    return { combatant, requestedHeal, actualHeal: 0, overheal: requestedHeal };
  }
  const missingHp = Math.max(0, combatant.maxHp - combatant.currentHp);
  const actualHeal = Math.min(requestedHeal, missingHp);
  return {
    combatant: {
      ...combatant,
      currentHp: combatant.currentHp + actualHeal,
    },
    requestedHeal,
    actualHeal,
    overheal: Math.max(0, requestedHeal - actualHeal),
  };
};

const recoverSpCombatant = (
  combatant: RealtimeCombatantState,
  value: number,
): RealtimeCombatantState => {
  if (combatant.knockedOut || value <= 0) return combatant;
  return {
    ...combatant,
    currentSp: Math.min(combatant.maxSp, combatant.currentSp + value),
  };
};

const reviveCombatant = (
  combatant: RealtimeCombatantState,
  hpRatio: number,
): {
  combatant: RealtimeCombatantState;
  recoveredHp: number;
} => {
  if (!combatant.knockedOut && combatant.currentHp > 0) {
    return { combatant, recoveredHp: 0 };
  }

  const recoveredHp = Math.max(1, Math.round(combatant.maxHp * hpRatio));
  return {
    combatant: {
      ...combatant,
      currentHp: Math.min(combatant.maxHp, recoveredHp),
      knockedOut: false,
      normalAttackGauge: 0,
      moveGauge: 0,
    },
    recoveredHp,
  };
};

const calculateHealValue = (
  target: RealtimeCombatantState,
  heal: MoveHealEffect,
) => {
  if (heal.valueType === "flat") return heal.amount;
  return Math.max(1, Math.round(target.maxHp * heal.amount));
};

const calculateModifiedHealValue = (
  actor: RealtimeCombatantState,
  target: RealtimeCombatantState,
  move: MoveDefinition,
  heal: MoveHealEffect,
) => Math.max(0, Math.round(applyRealtimeBuildModifiers({
  baseValue: calculateHealValue(target, heal),
  combatant: actor,
  kind: "healAmount",
  skill: move as RealtimeSkillRuntimeMetadata,
})));

const calculateSpRecoveryValue = (
  target: RealtimeCombatantState,
  effect: Extract<MoveEffect, { type: "healSp" }>,
) => {
  if (effect.valueType === "flat") return effect.amount;
  return Math.max(1, Math.round(target.maxSp * effect.amount));
};

const appendOverhealEventIfNeeded = ({
  actualHeal,
  effectIndex,
  requestedHeal,
  sourceCombatantId,
  sourceSkillId,
  state,
  targetCombatantId,
}: {
  actualHeal: number;
  effectIndex?: number;
  requestedHeal: number;
  sourceCombatantId: FoodInstanceId;
  sourceSkillId: SkillId;
  state: RealtimeBattleState;
  targetCombatantId: FoodInstanceId;
}) => {
  const event = createOverhealEvent({
    actualHeal,
    effectIndex,
    requestedHeal,
    sourceCombatantId,
    sourceSkillId,
    targetCombatantId,
  });
  return event.overheal > 0
    ? appendActionEvent(state, { type: "realtimeOverheal", event })
    : state;
};

const applyHealWithOverhealEvent = ({
  actorId,
  effectIndex,
  log,
  moveId,
  state,
  target,
  value,
}: {
  actorId: FoodInstanceId;
  effectIndex?: number;
  log: (actualHeal: number) => BattleLogEntry;
  moveId: MoveId;
  state: RealtimeBattleState;
  target: RealtimeCombatantState;
  value: number;
}) => {
  const result = applyHealToCombatant(target, value);
  const nextState = appendLogs(
    updateCombatant(state, target.instanceId, () => result.combatant),
    result.actualHeal > 0 ? [log(result.actualHeal)] : [],
  );
  return appendOverhealEventIfNeeded({
    actualHeal: result.actualHeal,
    effectIndex,
    requestedHeal: result.requestedHeal,
    sourceCombatantId: actorId,
    sourceSkillId: moveId,
    state: nextState,
    targetCombatantId: target.instanceId,
  });
};

const clampBattleStatStage = (value: number): BattleStatStage =>
  Math.max(-2, Math.min(2, value)) as BattleStatStage;

const applyStatStage = (
  combatant: RealtimeCombatantState,
  effect: Extract<MoveEffect, { type: "statStage" }>,
): {
  combatant: RealtimeCombatantState;
  log: BattleLogEntry | undefined;
} => {
  const previousStage = combatant.statStages[effect.stat].stage;
  const nextStage = effect.mode === "setToMax"
    ? 2
    : clampBattleStatStage(previousStage + effect.stages);
  if (previousStage === nextStage) {
    return {
      combatant,
      log: undefined,
    };
  }

  return {
    combatant: {
      ...combatant,
      statStages: {
        ...combatant.statStages,
        [effect.stat]: {
          stage: nextStage,
        },
      },
    },
    log: createStatStageChangedBattleLogEntry({
      targetId: combatant.instanceId,
      stat: effect.stat,
      previousStage,
      nextStage,
      stagesApplied: nextStage - previousStage,
    }),
  };
};

const tickHeatDamage = (
  state: RealtimeBattleState,
  deltaMs: number,
): RealtimeBattleState => {
  if (deltaMs <= 0) return state;
  let nextState = state;
  for (const combatant of state.combatants) {
    const currentTarget = findCombatant(nextState, combatant.instanceId);
    if (!currentTarget || !isAlive(currentTarget) || currentTarget.temperature.value <= 0) continue;
    const heatSource = currentTarget.temperature.latestHeatSource;
    if (!heatSource) continue;
    let accumulator = currentTarget.temperature.heatTickAccumulatorMs + deltaMs;
    let tickCount = 0;
    let totalDamage = 0;
    while (accumulator >= HEAT_TICK_INTERVAL_MS && tickCount < 20) {
      tickCount += 1;
      accumulator -= HEAT_TICK_INTERVAL_MS;
      const targetAtTick = findCombatant(nextState, combatant.instanceId);
      if (!targetAtTick || !isAlive(targetAtTick) || targetAtTick.temperature.value <= 0) break;
      const sourceCombatant = findCombatant(nextState, heatSource.sourceCombatantId);
      const heatAttacker = {
        ...toEffectiveLegacyCombatantState(sourceCombatant ?? targetAtTick),
        instanceId: heatSource.sourceCombatantId,
        attack: heatSource.attack,
      };
      const rawDamage = calculateBattleDamage(
        heatAttacker,
        toEffectiveLegacyCombatantState(targetAtTick),
        0.5,
        0.1 * targetAtTick.temperature.value,
      );
      const damageResult = applyDamageToCombatant(
        targetAtTick,
        rawDamage,
        getOvertimeDamageTakenMultiplier(nextState),
      );
      totalDamage += damageResult.hpDamage;
      nextState = appendLogs(
        updateCombatant(nextState, targetAtTick.instanceId, () => ({
          ...damageResult.combatant,
          temperature: {
            ...damageResult.combatant.temperature,
            heatTickAccumulatorMs: accumulator,
          },
        })),
        [createDamageBattleLogEntry(targetAtTick.instanceId, damageResult.hpDamage)],
      );
      nextState = appendActionEvent(nextState, {
        type: "realtimeHeatTick",
        targetId: targetAtTick.instanceId,
        sourceCombatantId: heatSource.sourceCombatantId,
        sourceSkillId: heatSource.sourceSkillId,
        heatLevel: targetAtTick.temperature.value,
        damage: damageResult.hpDamage,
      });
    }
    if (tickCount === 0) {
      nextState = updateCombatant(nextState, combatant.instanceId, (target) => ({
        ...target,
        temperature: {
          ...target.temperature,
          heatTickAccumulatorMs: accumulator,
        },
      }));
    }
    if (totalDamage > 0) {
      const maybeKoTarget = findCombatant(nextState, combatant.instanceId);
      if (maybeKoTarget?.knockedOut) {
        nextState = updateCombatant(nextState, combatant.instanceId, (target) => ({
          ...target,
          temperature: {
            ...target.temperature,
            heatTickAccumulatorMs: 0,
          },
        }));
      }
    }
  }
  return nextState;
};

const createRealtimeStatusFromEffect = ({
  actor,
  effect,
  effectIndex,
  move,
  target,
}: {
  actor: RealtimeCombatantState;
  effect: MoveEffect;
  effectIndex: number;
  move: MoveDefinition;
  target: RealtimeCombatantState;
}): RealtimeStatus | undefined => {
  const base = {
    sourceSkillId: move.id as SkillId,
    sourceCombatantId: actor.instanceId,
    durationMode: "temporary" as const,
    effectIndex,
  };

  if (effect.type === "barrier") {
    const remainingValue = Math.max(1, Math.round(applyRealtimeBuildModifiers({
      baseValue: Math.round(target.maxHp * effect.hpRatio),
      combatant: actor,
      kind: "barrierGain",
      skill: move as RealtimeSkillRuntimeMetadata,
    })));
    return {
      ...base,
      id: createStatusId({ sourceSkillId: move.id as SkillId, effectKind: "barrier", effectIndex }),
      effectKind: "barrier",
      classification: "buff",
      remainingValue,
    };
  }
  if (effect.type === "damageReduction") {
    return {
      ...base,
      id: createStatusId({ sourceSkillId: move.id as SkillId, effectKind: "damageReduction", effectIndex }),
      effectKind: "damageReduction",
      classification: "buff",
      value: { valueType: "ratio", value: effect.ratio },
      remainingMs: effect.durationTurns === undefined && (effect as { durationSeconds?: number }).durationSeconds === undefined
        ? undefined
        : optionalDurationToMs(effect),
      remainingHits: effect.hitCount,
    };
  }
  if (effect.type === "evasionModifier") {
    return {
      ...base,
      id: createStatusId({ sourceSkillId: move.id as SkillId, effectKind: "evasionModifier", effectIndex }),
      effectKind: "evasionModifier",
      classification: effect.evasionChance >= 0 ? "buff" : "debuff",
      value: { valueType: "ratio", value: effect.evasionChance / 100 },
      remainingMs: optionalDurationToMs(effect),
    };
  }
  if (effect.type === "normalAttackEvasion") {
    return {
      ...base,
      id: createStatusId({ sourceSkillId: move.id as SkillId, effectKind: "evasionModifier", effectIndex }),
      effectKind: "evasionModifier",
      classification: "buff",
      value: { valueType: "ratio", value: effect.evasionChance / 100 },
      remainingMs: optionalDurationToMs(effect),
    };
  }
  if (effect.type === "accuracyModifier") {
    return {
      ...base,
      id: createStatusId({ sourceSkillId: move.id as SkillId, effectKind: "accuracyModifier", effectIndex }),
      effectKind: "accuracyModifier",
      classification: effect.accuracyDelta >= 0 ? "buff" : "debuff",
      value: { valueType: "flat", value: effect.accuracyDelta },
      remainingMs: optionalDurationToMs(effect),
    };
  }
  if (effect.type === "regeneration") {
    return {
      ...base,
      id: createStatusId({ sourceSkillId: move.id as SkillId, effectKind: "regeneration", effectIndex }),
      effectKind: "regeneration",
      classification: "buff",
      remainingMs: optionalDurationToMs(effect),
      tickIntervalMs: DEFAULT_REGENERATION_TICK_INTERVAL_MS,
      tickAccumulatorMs: 0,
      hpRatio: effect.hpRatio,
    };
  }
  if (effect.type === "nextAttackBoost") {
    return {
      ...base,
      id: createStatusId({ sourceSkillId: move.id as SkillId, effectKind: "nextAttackBoost", effectIndex }),
      effectKind: "nextAttackBoost",
      classification: "buff",
      multiplier: effect.multiplier,
      remainingMs: effect.durationTurns === undefined && (effect as { durationSeconds?: number }).durationSeconds === undefined
        ? undefined
        : optionalDurationToMs(effect),
    };
  }
  if (effect.type === "nextAccuracyBoost") {
    return {
      ...base,
      id: createStatusId({ sourceSkillId: move.id as SkillId, effectKind: "nextAccuracyBoost", effectIndex }),
      effectKind: "nextAccuracyBoost",
      classification: "buff",
      accuracy: effect.accuracy,
      remainingMs: effect.durationTurns === undefined && (effect as { durationSeconds?: number }).durationSeconds === undefined
        ? undefined
        : optionalDurationToMs(effect),
    };
  }
  if (effect.type === "changeAttribute" && effect.attribute !== undefined) {
    return {
      ...base,
      id: createStatusId({ sourceSkillId: move.id as SkillId, effectKind: "attributeChange", effectIndex }),
      effectKind: "attributeChange",
      classification: "neutral",
      attribute: effect.attribute,
      remainingMs: optionalDurationToMs(effect),
    };
  }
  if (effect.type === "reactive") {
    return {
      ...base,
      id: createStatusId({ sourceSkillId: move.id as SkillId, effectKind: "reactiveMoveEffect", effectIndex }),
      effectKind: "reactiveMoveEffect",
      classification: "buff",
      reactiveTrigger: effect.reactiveTrigger,
      reactiveEffects: effect.effects,
      remainingMs: optionalDurationToMs(effect),
    };
  }
  if (effect.type === "statModifier") {
    const effectKind = effect.stat === "normalAttackDamage"
      ? "normalAttackDamageModifier"
      : effect.stat === "defense"
        ? "defenseModifier"
        : "attackModifier";
    return {
      ...base,
      id: createStatusId({ sourceSkillId: move.id as SkillId, effectKind, effectIndex }),
      effectKind,
      classification: effect.ratio >= 0 ? "buff" : "debuff",
      value: { valueType: "ratio", value: effect.ratio },
      remainingMs: optionalDurationToMs(effect),
    };
  }
  if (effect.type === "cooldownModifier") {
    const effectKind = effect.cooldown === "normalAttack"
      ? "normalAttackCooldownModifier"
      : "moveCooldownModifier";
    return {
      ...base,
      id: createStatusId({ sourceSkillId: move.id as SkillId, effectKind, effectIndex }),
      effectKind,
      classification: effect.amountSeconds <= 0 ? "buff" : "debuff",
      value: { valueType: "flat", value: effect.amountSeconds },
      remainingMs: optionalDurationToMs(effect),
    };
  }
  return undefined;
};

const applyRealtimeStatusEffect = ({
  state,
  actor,
  target,
  move,
  effect,
  effectIndex,
}: {
  state: RealtimeBattleState;
  actor: RealtimeCombatantState;
  target: RealtimeCombatantState;
  move: MoveDefinition;
  effect: MoveEffect;
  effectIndex: number;
}) => {
  const status = createRealtimeStatusFromEffect({ actor, effect, effectIndex, move, target });
  if (!status) return state;
  const result = upsertRealtimeStatus({ combatant: target, status });
  let combatantAfterStatus = result.combatant;
  if (
    effect.type === "barrier" &&
    effect.bonusWhenBarrierRatioAtLeast !== undefined &&
    effect.bonusCurrentBarrierRatio !== undefined
  ) {
    const currentBarrier = getBarrierValue(combatantAfterStatus);
    if (currentBarrier / combatantAfterStatus.maxHp >= effect.bonusWhenBarrierRatioAtLeast) {
      const bonus = Math.max(1, Math.round(currentBarrier * effect.bonusCurrentBarrierRatio));
      combatantAfterStatus = {
        ...combatantAfterStatus,
        statuses: combatantAfterStatus.statuses.map((candidate) =>
          candidate.id === status.id && candidate.effectKind === "barrier"
            ? { ...candidate, remainingValue: (candidate.remainingValue ?? 0) + bonus }
            : candidate,
        ),
      };
    }
  }
  let nextState = updateCombatant(state, target.instanceId, () => combatantAfterStatus);
  nextState = appendActionEvent(nextState, result.event.type === "applied"
    ? { type: "realtimeStatusApplied", targetId: target.instanceId, statusId: result.event.statusId }
    : {
        type: "realtimeStatusExtended",
        targetId: target.instanceId,
        statusId: result.event.statusId,
        previousRemainingMs: result.event.previousRemainingMs,
        nextRemainingMs: result.event.nextRemainingMs,
      });
  if (effect.type === "barrier" && status.remainingValue !== undefined) {
    nextState = appendLogs(nextState, [createBarrierStartedBattleLogEntry(target.instanceId, status.remainingValue)]);
  }
  return nextState;
};

const spendMoveSp = (
  state: RealtimeBattleState,
  actorId: FoodInstanceId,
  move: MoveDefinition,
) => updateCombatant(state, actorId, (combatant) => ({
  ...combatant,
  currentSp: Math.max(0, combatant.currentSp - getRealtimeMoveSpCost(combatant, move)),
}));

const recordMoveUse = (
  state: RealtimeBattleState,
  actorId: FoodInstanceId,
  move: MoveDefinition,
) => updateCombatant(state, actorId, (combatant) => {
  const previousRuntime = combatant.moveRuntime[move.id] ?? {
    useCount: 0,
    usedThisBattle: false,
    cooldownRemainingMs: 0,
  };
  const cooldownMs = getMoveCooldownMs(move);
  const resetCounterIds = Object.values(combatant.buildRuntime.counters)
    .filter((counter) => counter.scope === "sinceSkillUse")
    .map((counter) => counter.id);
  const withCounters = resetCounterIds.reduce(
    (nextCombatant, counterId) => resetBuildCounter(nextCombatant, counterId),
    incrementBuildCounter(combatant, "skillUseCount"),
  );
  return {
    ...withCounters,
    moveRuntime: {
      ...withCounters.moveRuntime,
      [move.id]: {
        useCount: previousRuntime.useCount + 1,
        usedThisBattle: true,
        cooldownRemainingMs: cooldownMs ?? previousRuntime.cooldownRemainingMs,
      },
    },
  };
});

const hasEffectType = (
  effects: readonly MoveEffect[],
  predicate: (effect: MoveEffect) => boolean,
): boolean => effects.some((effect) => {
  if (predicate(effect)) return true;
  if (effect.type === "conditional") {
    return hasEffectType(effect.effects ?? [], predicate) ||
      hasEffectType(effect.whenTrue ?? [], predicate) ||
      hasEffectType(effect.whenFalse ?? [], predicate);
  }
  if (effect.type === "randomChoice") return effect.choices.some((choice) => hasEffectType(choice, predicate));
  if (effect.type === "randomPick") return effect.pool.some((choice) => hasEffectType(choice, predicate));
  if (effect.type === "multiHit") return predicate(effect.damage);
  return false;
});

const hasAutoUseEffectTarget = (
  combatants: readonly RealtimeCombatantState[],
  actor: RealtimeCombatantState,
  move: MoveDefinition,
  effectPredicate: (effect: MoveEffect) => boolean,
  targetPredicate: (target: RealtimeCombatantState) => boolean,
) => {
  let found = false;
  const visit = (effects: readonly MoveEffect[]) => {
    for (const effect of effects) {
      if (found) return;
      if (effectPredicate(effect)) {
        found = resolveTargets({
          combatants,
          actor,
          target: effect.target ?? move.target,
          move,
          rng: () => 0,
          revive: effect.type === "revive",
        }).map((targetId) => combatants.find((combatant) => combatant.instanceId === targetId))
          .some((target) => target !== undefined && targetPredicate(target));
      }
      if (effect.type === "conditional") {
        visit([...(effect.effects ?? []), ...(effect.whenTrue ?? []), ...(effect.whenFalse ?? [])]);
      }
      if (effect.type === "randomChoice") {
        for (const choice of effect.choices) visit(choice);
      }
      if (effect.type === "randomPick") {
        for (const choice of effect.pool) visit(choice);
      }
    }
  };
  visit(move.effects);
  return found;
};

export const canAutoUseRealtimeSkill = (
  actor: RealtimeCombatantState,
  move: MoveDefinition,
  combatants: readonly RealtimeCombatantState[],
) => {
  if (!isAlive(actor)) return false;
  if (actor.currentSp < getRealtimeMoveSpCost(actor, move)) return false;
  const runtime = actor.moveRuntime[move.id];
  if (move.oncePerBattle && runtime?.usedThisBattle === true) return false;
  if ((runtime?.cooldownRemainingMs ?? 0) > 0) return false;
  if (!hasLivingTargets(combatants, actor, move, { revive: hasReviveEffect(move.effects) })) return false;
  const metadata = getRealtimeMoveTargetMetadata(move);
  if (
    metadata?.realtimeAutoUseConditions &&
    !evaluateRealtimeAutoUseConditions({
      actor,
      combatants,
      conditions: metadata.realtimeAutoUseConditions,
      targetQuery: {
        rule: metadata.realtimeTargetRule ?? moveTargetToRealtimeRule(move.target, hasReviveEffect(move.effects)),
        filter: metadata.targetFilter,
        priority: metadata.targetPriority,
        selection: metadata.targetSelection,
      },
      rng: () => 0,
    })
  ) return false;

  if (hasEffectType(move.effects, (effect) => effect.type === "healHp" || effect.type === "hpRecovery")) {
    return hasAutoUseEffectTarget(
      combatants,
      actor,
      move,
      (effect) => effect.type === "healHp" || effect.type === "hpRecovery",
      (target) => isAlive(target) && target.currentHp < target.maxHp,
    );
  }
  if (hasEffectType(move.effects, (effect) => effect.type === "healSp" || effect.type === "spRecovery")) {
    return hasAutoUseEffectTarget(
      combatants,
      actor,
      move,
      (effect) => effect.type === "healSp" || effect.type === "spRecovery",
      (target) => isAlive(target) && target.currentSp < target.maxSp,
    );
  }
  if (hasEffectType(move.effects, (effect) => effect.type === "revive")) {
    return getAllies(combatants, actor).some((target) => target.knockedOut || target.currentHp <= 0);
  }
  if (hasEffectType(move.effects, (effect) => effect.type === "cleanse")) {
    return hasAutoUseEffectTarget(
      combatants,
      actor,
      move,
      (effect) => effect.type === "cleanse",
      hasRealtimeDebuff,
    );
  }
  if (hasEffectType(move.effects, (effect) => effect.type === "removeBuff")) {
    return getOpponents(combatants, actor).some((target) => isAlive(target) && hasRealtimeBuff(target));
  }
  if (hasEffectType(move.effects, (effect) => effect.type === "copyBuffs")) {
    return getOpponents(combatants, actor).some((target) =>
      isAlive(target) &&
      (target.statStages.attack.stage > 0 || target.statStages.defense.stage > 0 || getCopyableRealtimeBuffs(target).length > 0),
    );
  }
  return true;
};

const canUseMove = (
  actor: RealtimeCombatantState,
  move: MoveDefinition,
  combatants: readonly RealtimeCombatantState[],
) => {
  return canAutoUseRealtimeSkill(actor, move, combatants);
};

const getUsageScaledDamageMultiplier = (
  actor: RealtimeCombatantState,
  move: MoveDefinition,
  multiplier: number,
) => {
  if (!move.usageScaling || move.usageScaling.property !== "damageMultiplier") return multiplier;
  const useCount = actor.moveRuntime[move.id]?.useCount ?? 0;
  return Math.min(move.usageScaling.max, multiplier + move.usageScaling.perUse * useCount);
};

const consumeNextAttackBoosts = (
  combatant: RealtimeCombatantState,
) => combatant.statuses.filter((status) => status.effectKind === "nextAttackBoost").length < 1
  ? combatant
  : {
      ...combatant,
      statuses: combatant.statuses.filter((status) => status.effectKind !== "nextAttackBoost"),
    };

const getNextAttackBoostMultiplier = (combatant: RealtimeCombatantState) =>
  combatant.statuses
    .filter((status) => status.effectKind === "nextAttackBoost")
    .reduce((multiplier, status) => multiplier * (status.multiplier ?? 1), 1);

const getNextAccuracyValue = (combatant: RealtimeCombatantState) => {
  const status = combatant.statuses.find((candidate) => candidate.effectKind === "nextAccuracyBoost");
  return status?.accuracy;
};

const consumeNextAccuracyBoosts = (
  combatant: RealtimeCombatantState,
) => combatant.statuses.filter((status) => status.effectKind === "nextAccuracyBoost").length < 1
  ? combatant
  : {
      ...combatant,
      statuses: combatant.statuses.filter((status) => status.effectKind !== "nextAccuracyBoost"),
    };

const rollMoveHit = ({
  actor,
  move,
  rng,
  target,
}: {
  actor: RealtimeCombatantState;
  move: MoveDefinition;
  rng: RealtimeRng;
  target: RealtimeCombatantState;
}): "hit" | "miss" | "evaded" => {
  if (move.guaranteedHit === true) return "hit";
  const accuracyRoll = rng();
  assertRngRoll(accuracyRoll);
  const nextAccuracy = getNextAccuracyValue(actor);
  const effectiveAccuracy = Math.max(
    0,
    Math.min(100, (nextAccuracy ?? move.accuracy) + getAccuracyModifier(actor)),
  );
  if (accuracyRoll >= effectiveAccuracy / 100) return "miss";
  const evasionRoll = rng();
  assertRngRoll(evasionRoll);
  return evasionRoll < Math.max(0, getEvasionModifier(target)) ? "evaded" : "hit";
};

const toEffectiveLegacyCombatantState = (combatant: RealtimeCombatantState) => ({
  ...toLegacyBattleCombatantState(combatant),
  attack: getEffectiveAttack(combatant),
  defense: getEffectiveDefense(combatant),
});

const resolveDamageEffect = ({
  state,
  actor,
  target,
  move,
  effect,
  rng,
}: {
  state: RealtimeBattleState;
  actor: RealtimeCombatantState;
  target: RealtimeCombatantState;
  move: MoveDefinition;
  effect: Extract<MoveEffect, { type: "damage" }>;
  rng: RealtimeRng;
}): {
  state: RealtimeBattleState;
  hpDamage: number;
} => {
  const damageRoll = rng();
  assertRngRoll(damageRoll);
  const damage = calculateBattleDamage(
    toEffectiveLegacyCombatantState(actor),
    toEffectiveLegacyCombatantState(target),
    damageRoll,
    getRealtimeMoveDamageMultiplier(
      actor,
      move,
      getUsageScaledDamageMultiplier(actor, move, effect.multiplier),
    ) * getNextAttackBoostMultiplier(actor),
    1,
    {
      defenseIgnoreRatio: effect.defenseIgnoreRatio,
      ignorePositiveDefenseStages: effect.ignorePositiveDefenseStages,
      ignoreAllPositiveDefenseStages: effect.ignoreAllPositiveDefenseStages,
    },
  );

  const result = applyDamageToCombatant(target, damage, getOvertimeDamageTakenMultiplier(state));
  const barrierBefore = getBarrierValue(target);
  const barrierAfter = getBarrierValue(result.combatant);
  const logs: BattleLogEntry[] = [];
  if (result.barrierAbsorbedDamage > 0) {
    logs.push(createBarrierAbsorbedBattleLogEntry(target.instanceId, result.barrierAbsorbedDamage));
  }
  logs.push(createDamageBattleLogEntry(target.instanceId, result.hpDamage));
  let eventState = appendActionEvent(
    updateCombatant(
      updateCombatant(state, target.instanceId, () => result.combatant),
      actor.instanceId,
      consumeNextAttackBoosts,
    ),
    {
      type: "realtimeDamage",
      sourceCombatantId: actor.instanceId,
      sourceSkillId: move.id as SkillId,
      targetId: target.instanceId,
      requestedDamage: damage,
      hpDamage: result.hpDamage,
      barrierAbsorbedDamage: result.barrierAbsorbedDamage,
      damageReductionAmount: result.damageReductionAmount,
      secondary: false,
    },
  );
  if (barrierBefore > 0 && barrierAfter <= 0 && result.barrierAbsorbedDamage > 0) {
    eventState = appendActionEvent(eventState, {
      type: "realtimeBarrierEvent",
      eventKind: "break",
      sourceCombatantId: actor.instanceId,
      sourceSkillId: move.id as SkillId,
      targetId: target.instanceId,
      amount: barrierBefore,
    });
  }
  return {
    state: appendLogs(
      eventState,
      logs,
    ),
    hpDamage: result.hpDamage,
  };
};

const getRealtimeMoveSpCost = (
  combatant: RealtimeCombatantState,
  move: MoveDefinition,
) => {
  const metadata = getRealtimeMoveTargetMetadata(move);
  if (metadata?.spCostMode === "allCurrent") return Math.max(0, combatant.currentSp);
  return Math.max(0, Math.round(applyRealtimeBuildModifiers({
    baseValue: getEffectiveSpCost(combatant, move.spCost),
    combatant,
    kind: "spCost",
    skill: move as RealtimeSkillRuntimeMetadata,
  })));
};

const getRealtimeMoveDamageMultiplier = (
  combatant: RealtimeCombatantState,
  move: MoveDefinition,
  baseMultiplier: number,
) => {
  const skill = move as RealtimeSkillRuntimeMetadata;
  const withGlobal = applyRealtimeBuildModifiers({
    baseValue: baseMultiplier,
    combatant,
    kind: "damage",
    skill,
  });
  const withMove = applyRealtimeBuildModifiers({
    baseValue: withGlobal,
    combatant,
    kind: "moveDamage",
    skill,
  });
  return applyRealtimeBuildModifiers({
    baseValue: withMove,
    combatant,
    kind: "tagDamage",
    skill,
  });
};

const getRealtimeNormalAttackCooldownModifierSeconds = (
  combatant: RealtimeCombatantState,
) => applyRealtimeBuildModifiers({
  baseValue: 0,
  combatant,
  kind: "normalAttackCooldown",
  skill: { primaryCategory: "normalAttack", tags: ["normalAttack"] },
});

const getRealtimeMoveCooldownModifierSeconds = (
  combatant: RealtimeCombatantState,
) => applyRealtimeBuildModifiers({
  baseValue: 0,
  combatant,
  kind: "moveCooldown",
});

const applyMoveEffectToTarget = ({
  state,
  actor,
  target,
  move,
  effect,
  effectIndex,
  rng,
  recursionDepth = 0,
}: {
  state: RealtimeBattleState;
  actor: RealtimeCombatantState;
  target: RealtimeCombatantState;
  move: MoveDefinition;
  effect: MoveEffect;
  effectIndex: number;
  rng: RealtimeRng;
  recursionDepth?: number;
}): {
  state: RealtimeBattleState;
  hpDamage: number;
} => {
  if (recursionDepth > 5) return { state, hpDamage: 0 };
  if (effect.chance !== undefined) {
    const chanceRoll = rng();
    assertRngRoll(chanceRoll);
    if (chanceRoll >= effect.chance) return { state, hpDamage: 0 };
  }

  if (effect.type === "damage") {
    if (!isAlive(target)) return { state, hpDamage: 0 };
    return resolveDamageEffect({ state, actor, target, move, effect, rng });
  }

  if (effect.type === "healHp") {
    const value = calculateModifiedHealValue(actor, target, move, effect.heal);
    return {
      state: applyHealWithOverhealEvent({
        actorId: actor.instanceId,
        effectIndex,
        log: (actualHeal) => createHealBattleLogEntry(target.instanceId, actualHeal),
        moveId: move.id,
        state,
        target,
        value,
      }),
      hpDamage: 0,
    };
  }

  if (effect.type === "hpRecovery") {
    const value = calculateModifiedHealValue(actor, target, move, effect.heal);
    return {
      state: applyHealWithOverhealEvent({
        actorId: actor.instanceId,
        effectIndex,
        log: (actualHeal) => createHealBattleLogEntry(target.instanceId, actualHeal),
        moveId: move.id,
        state,
        target,
        value,
      }),
      hpDamage: 0,
    };
  }

  if (effect.type === "healSp") {
    const value = calculateSpRecoveryValue(target, effect);
    const actual = Math.min(value, Math.max(0, target.maxSp - target.currentSp));
    return {
      state: appendLogs(
      actual > 0
        ? appendActionEvent(
            updateCombatant(state, target.instanceId, (combatant) => recoverSpCombatant(combatant, value)),
            {
              type: "realtimeSpRecovered",
              sourceCombatantId: actor.instanceId,
              sourceSkillId: move.id as SkillId,
              targetId: target.instanceId,
              requestedSp: value,
              actualSpRecovered: actual,
            },
          )
        : state,
      actual > 0 ? [createSpRecoveredBattleLogEntry(target.instanceId, actual)] : [],
      ),
      hpDamage: 0,
    };
  }

  if (effect.type === "spRecovery") {
    const value = effect.valueType === "flat"
      ? effect.amount
      : Math.max(1, Math.round(target.maxSp * effect.amount));
    const actual = Math.min(value, Math.max(0, target.maxSp - target.currentSp));
    return {
      state: appendLogs(
        actual > 0
          ? appendActionEvent(
              updateCombatant(state, target.instanceId, (combatant) => recoverSpCombatant(combatant, value)),
              {
                type: "realtimeSpRecovered",
                sourceCombatantId: actor.instanceId,
                sourceSkillId: move.id as SkillId,
                targetId: target.instanceId,
                requestedSp: value,
                actualSpRecovered: actual,
              },
            )
          : state,
        actual > 0 ? [createSpRecoveredBattleLogEntry(target.instanceId, actual)] : [],
      ),
      hpDamage: 0,
    };
  }

  if (effect.type === "statStage") {
    const result = applyStatStage(target, effect);
    return {
      state: appendLogs(
      updateCombatant(state, target.instanceId, () => result.combatant),
      result.log ? [result.log] : [],
      ),
      hpDamage: 0,
    };
  }

  if (effect.type === "revive") {
    const result = reviveCombatant(target, effect.hpRatio);
    return {
      state: appendLogs(
      updateCombatant(state, target.instanceId, () => result.combatant),
      result.recoveredHp > 0 ? [createRevivedBattleLogEntry(target.instanceId, result.recoveredHp)] : [],
      ),
      hpDamage: 0,
    };
  }

  if (
    effect.type === "barrier" ||
    effect.type === "damageReduction" ||
    effect.type === "evasionModifier" ||
    effect.type === "accuracyModifier" ||
    effect.type === "normalAttackEvasion" ||
    effect.type === "regeneration" ||
    effect.type === "nextAttackBoost" ||
    effect.type === "nextAccuracyBoost" ||
    effect.type === "changeAttribute" ||
    effect.type === "reactive" ||
    effect.type === "statModifier" ||
    effect.type === "cooldownModifier"
  ) {
    return {
      state: applyRealtimeStatusEffect({ state, actor, target, move, effect, effectIndex }),
      hpDamage: 0,
    };
  }

  if (effect.type === "temperature") {
    const delta = Math.trunc(applyRealtimeBuildModifiers({
      baseValue: effect.delta,
      combatant: actor,
      kind: "temperatureApplyAmount",
      skill: move as RealtimeSkillRuntimeMetadata,
    }));
    if (delta === 0) return { state, hpDamage: 0 };
    const result = applyTemperatureChange({
      combatant: target,
      delta,
      nowMs: state.elapsedMs,
      sourceAttack: getEffectiveAttack(actor),
      sourceCombatantId: actor.instanceId,
      sourceSkillId: move.id as SkillId,
    });
    let nextState = appendActionEvent(
      updateCombatant(state, target.instanceId, () => result.combatant),
      result.event,
    );
    let hpDamage = 0;
    if (result.shockMultiplier !== undefined) {
      const currentTarget = findCombatant(nextState, target.instanceId);
      const currentActor = findCombatant(nextState, actor.instanceId);
      if (currentTarget && currentActor && isAlive(currentTarget)) {
        const shock = resolveDamageEffect({
          state: nextState,
          actor: currentActor,
          target: currentTarget,
          move,
          effect: { type: "damage", multiplier: result.shockMultiplier, guaranteedHit: true } as Extract<MoveEffect, { type: "damage" }>,
          rng,
        });
        nextState = shock.state;
        hpDamage = shock.hpDamage;
      }
    }
    return { state: nextState, hpDamage };
  }

  if (effect.type === "seed") {
    const result = addSeed({
      combatant: target,
      count: effect.count,
      nowMs: state.elapsedMs,
      sourceCombatantId: actor.instanceId,
      sourceSkillId: move.id as SkillId,
    });
    return {
      state: appendActionEvent(
        updateCombatant(state, target.instanceId, () => result.combatant),
        result.event,
      ),
      hpDamage: 0,
    };
  }

  if (effect.type === "gauge") {
    return {
      state: updateCombatant(state, target.instanceId, (combatant) => ({
        ...combatant,
        normalAttackGauge: effect.gauge === "normalAttack"
          ? Math.max(0, combatant.normalAttackGauge + effect.amount)
          : combatant.normalAttackGauge,
        moveGauge: effect.gauge === "move"
          ? Math.max(0, combatant.moveGauge + effect.amount)
          : combatant.moveGauge,
      })),
      hpDamage: 0,
    };
  }

  if (effect.type === "drain") {
    return { state, hpDamage: 0 };
  }

  if (effect.type === "recoil") {
    const value = effect.valueType === "maxHpRatio"
      ? Math.max(1, Math.round(actor.maxHp * effect.ratio))
      : 0;
    if (value <= 0) return { state, hpDamage: 0 };
    const result = applyDamageToCombatant(actor, value, getOvertimeDamageTakenMultiplier(state));
    return {
      state: appendLogs(
        updateCombatant(state, actor.instanceId, () => result.combatant),
        [createRecoilDamageBattleLogEntry(actor.instanceId, result.hpDamage)],
      ),
      hpDamage: 0,
    };
  }

  if (effect.type === "cleanse") {
    const result = removeRealtimeDebuffs(target, effect.mode);
    return {
      state: result.changed
        ? appendLogs(
            updateCombatant(state, target.instanceId, () => result.combatant),
            [createCleansedBattleLogEntry(target.instanceId)],
          )
        : state,
      hpDamage: 0,
    };
  }

  if (effect.type === "removeBuff") {
    const result = removeRealtimeBuffs(target, effect.mode);
    return {
      state: result.changed
        ? appendLogs(
            updateCombatant(state, target.instanceId, () => result.combatant),
            [createCleansedBattleLogEntry(target.instanceId)],
          )
        : state,
      hpDamage: 0,
    };
  }

  if (effect.type === "copyBuffs") {
    const copyableStatuses = getCopyableRealtimeBuffs(target);
    const copiedStatStages = { ...actor.statStages };
    for (const stat of effect.stats) {
      if (target.statStages[stat].stage > copiedStatStages[stat].stage) {
        copiedStatStages[stat] = { stage: target.statStages[stat].stage };
      }
    }
    const copiedStatuses = copyableStatuses.map((status, index) => ({
      ...status,
      id: `${move.id}:copied:${status.id}:${index}`,
      sourceSkillId: move.id as SkillId,
      sourceCombatantId: actor.instanceId,
    }));
    return {
      state: updateCombatant(state, actor.instanceId, (combatant) => ({
        ...combatant,
        statStages: copiedStatStages,
        statuses: [...combatant.statuses, ...copiedStatuses],
      })),
      hpDamage: 0,
    };
  }

  if (effect.type === "multiHit") {
    let nextState = state;
    let totalHpDamage = 0;
    const maxHits = effect.maxHits ?? effect.minHits;
    const hitCount = effect.minHits === maxHits
      ? effect.minHits
      : effect.minHits + Math.floor(rng() * (maxHits - effect.minHits + 1));
    for (let hitIndex = 0; hitIndex < hitCount; hitIndex += 1) {
      const currentTarget = findCombatant(nextState, target.instanceId);
      const currentActor = findCombatant(nextState, actor.instanceId);
      if (!currentTarget || !currentActor || !isAlive(currentTarget)) break;
      nextState = appendTriggerPhaseEvent(nextState, currentActor.instanceId, move.id, "beforeDamage");
      nextState = appendTriggerPhaseEvent(nextState, currentActor.instanceId, move.id, "damage");
      const result = applyMoveEffectToTarget({
        state: nextState,
        actor: currentActor,
        target: currentTarget,
        move,
        effect: effect.damage,
        effectIndex,
        rng,
        recursionDepth: recursionDepth + 1,
      });
      nextState = result.state;
      totalHpDamage += result.hpDamage;
      nextState = appendTriggerPhaseEvent(nextState, currentActor.instanceId, move.id, "afterDamage");
    }
    return { state: nextState, hpDamage: totalHpDamage };
  }

  if (effect.type === "conditional") {
    const hpDamageSoFar = 0;
    const conditionMet = evaluateRealtimeCondition({
      actor,
      target,
      condition: effect.condition,
      totalHpDamage: hpDamageSoFar,
    });
    const branchEffects = effect.effects ?? (conditionMet ? effect.whenTrue : effect.whenFalse) ?? [];
    return applyEffectsToTarget({
      state,
      actor,
      target,
      move,
      effects: branchEffects,
      rng,
      recursionDepth: recursionDepth + 1,
    });
  }

  if (effect.type === "randomChoice") {
    const choice = randomItem(effect.choices, rng) ?? [];
    return applyEffectsToTarget({ state, actor, target, move, effects: choice, rng, recursionDepth: recursionDepth + 1 });
  }

  if (effect.type === "randomPick") {
    let nextState = state;
    let totalHpDamage = 0;
    const pool = [...effect.pool];
    for (let pickIndex = 0; pickIndex < effect.count && pool.length > 0; pickIndex += 1) {
      const selectedIndex = Math.floor(rng() * pool.length);
      const choice = pool[selectedIndex] ?? [];
      if (!effect.replacement) pool.splice(selectedIndex, 1);
      const result = applyEffectsToTarget({ state: nextState, actor, target, move, effects: choice, rng, recursionDepth: recursionDepth + 1 });
      nextState = result.state;
      totalHpDamage += result.hpDamage;
    }
    return { state: nextState, hpDamage: totalHpDamage };
  }

  if (effect.type === "repeatMove") {
    return { state, hpDamage: 0 };
  }

  return { state, hpDamage: 0 };
};

const evaluateRealtimeCondition = ({
  actor,
  condition,
  target,
  totalHpDamage,
}: {
  actor: RealtimeCombatantState;
  condition: Extract<MoveEffect, { type: "conditional" }>["condition"];
  target: RealtimeCombatantState;
  totalHpDamage: number;
}) => {
  if (condition.type === "selfHpAtMost") return hpRatio(actor) <= condition.ratio;
  if (condition.type === "targetHpAtMost") return hpRatio(target) <= condition.ratio;
  if (condition.type === "targetAttribute") return getEffectiveAttributes(target).includes(condition.attribute);
  if (condition.type === "selfRankLowerThanTarget") {
    return actor.statStages[condition.stat].stage < target.statStages[condition.stat].stage;
  }
  if (condition.type === "notHitThisTurn") return totalHpDamage === 0;
  return false;
};

const applyEffectsToTarget = ({
  state,
  actor,
  target,
  move,
  effects,
  rng,
  recursionDepth = 0,
}: {
  state: RealtimeBattleState;
  actor: RealtimeCombatantState;
  target: RealtimeCombatantState;
  move: MoveDefinition;
  effects: readonly MoveEffect[];
  rng: RealtimeRng;
  recursionDepth?: number;
}): {
  state: RealtimeBattleState;
  hpDamage: number;
} => {
  let nextState = state;
  let totalHpDamage = 0;

  effects.forEach((effect, effectIndex) => {
    const currentActor = findCombatant(nextState, actor.instanceId);
    const currentTarget = findCombatant(nextState, target.instanceId);
    if (!currentActor || !currentTarget) return;

    if (effect.type === "drain") {
      const value = Math.max(0, Math.round(applyRealtimeBuildModifiers({
        baseValue: totalHpDamage * effect.ratio,
        combatant: currentActor,
        kind: "drainAmount",
        skill: move as RealtimeSkillRuntimeMetadata,
      })));
      if (value > 0) {
        nextState = applyHealWithOverhealEvent({
          actorId: currentActor.instanceId,
          effectIndex,
          log: (actualHeal) => createHpDrainedBattleLogEntry({ actorId: currentActor.instanceId, targetId: currentTarget.instanceId, value: actualHeal }),
          moveId: move.id,
          state: nextState,
          target: currentActor,
          value,
        });
      }
      return;
    }

    if (effect.type === "recoil" && effect.valueType === "damageRatio") {
      const value = Math.max(0, Math.round(totalHpDamage * effect.ratio));
      if (value > 0) {
        const result = applyDamageToCombatant(currentActor, value, getOvertimeDamageTakenMultiplier(nextState));
        nextState = appendLogs(
          updateCombatant(nextState, currentActor.instanceId, () => result.combatant),
          [createRecoilDamageBattleLogEntry(currentActor.instanceId, result.hpDamage)],
        );
      }
      return;
    }

    if (effect.type === "repeatMove") {
      for (let repeatIndex = 0; repeatIndex < effect.repeatCount; repeatIndex += 1) {
        const repeatedActor = findCombatant(nextState, actor.instanceId);
        const repeatedTarget = findCombatant(nextState, target.instanceId);
        if (!repeatedActor || !repeatedTarget || !isAlive(repeatedActor)) break;
        const result = applyEffectsToTarget({
          state: nextState,
          actor: repeatedActor,
          target: repeatedTarget,
          move,
          effects: move.effects.filter((nestedEffect) => nestedEffect.type !== "repeatMove"),
          rng,
          recursionDepth: recursionDepth + 1,
        });
        nextState = result.state;
        totalHpDamage += result.hpDamage;
      }
      return;
    }

    const result = applyMoveEffectToTarget({
      state: nextState,
      actor: currentActor,
      target: currentTarget,
      move,
      effect,
      effectIndex,
      rng,
      recursionDepth,
    });
    nextState = result.state;
    totalHpDamage += result.hpDamage;
  });

  return { state: nextState, hpDamage: totalHpDamage };
};

const resolveMoveEffectTargets = ({
  combatants,
  actor,
  effect,
  move,
  rng,
}: {
  combatants: readonly RealtimeCombatantState[];
  actor: RealtimeCombatantState;
  effect: MoveEffect;
  move: MoveDefinition;
  rng: RealtimeRng;
}) => resolveTargets({
  combatants,
  actor,
  target: effect.target ?? move.target,
  move,
  rng,
  revive: effect.type === "revive",
});

const triggerAfterEvade = ({
  state,
  evaderId,
  rng,
}: {
  state: RealtimeBattleState;
  evaderId: FoodInstanceId;
  rng: RealtimeRng;
}) => {
  const evader = findCombatant(state, evaderId);
  if (!evader) return state;
  let nextState = state;
  for (const status of evader.statuses) {
    if (status.effectKind !== "reactiveMoveEffect" || status.reactiveTrigger !== "afterEvade") continue;
    nextState = appendActionEvent(nextState, {
      type: "realtimeEvadeTriggered",
      actorId: evaderId,
      sourceStatusId: status.id,
    });
    const currentEvader = findCombatant(nextState, evaderId);
    if (!currentEvader) continue;
    nextState = applyEffectsToTarget({
      state: nextState,
      actor: currentEvader,
      target: currentEvader,
      move: {
        id: status.sourceSkillId as MoveId,
        name: status.sourceSkillId,
        system: "none",
        attribute: "none",
        target: "self",
        spCost: 0,
        accuracy: 100,
        effects: status.reactiveEffects ?? [],
        isExclusive: false,
        role: "support",
        description: "Realtime reactive effect.",
      },
      effects: status.reactiveEffects ?? [],
      rng,
      recursionDepth: 1,
    }).state;
  }
  return nextState;
};

const executeMove = ({
  state,
  actorId,
  move,
  rng,
}: {
  state: RealtimeBattleState;
  actorId: FoodInstanceId;
  move: MoveDefinition;
  rng: RealtimeRng;
}) => {
  const actor = findCombatant(state, actorId);
  if (!actor || !isAlive(actor)) return state;

  const initialTargets = resolveTargets({
    combatants: state.combatants,
    actor,
    target: move.target,
    move,
    rng,
    revive: hasReviveEffect(move.effects),
  });
  if (initialTargets.length < 1) {
    return appendLogs(
      appendActionEvent(state, {
        type: "activeMove",
        actorId,
        moveId: move.id,
        targetIds: [],
        skippedReason: "noValidTarget",
      }),
      [{ type: "no-effect" }],
    );
  }

  const requestedSp = getRealtimeMoveSpCost(actor, move);
  const actualSpSpent = Math.min(actor.currentSp, requestedSp);
  let nextState = recordMoveUse(
    appendActionEvent(
      spendMoveSp(
        appendLogs(
          appendActionEvent(state, {
            type: "activeMove",
            actorId,
            moveId: move.id,
            targetIds: initialTargets,
          }),
          [createMoveUsedBattleLogEntry({ actorId, moveId: move.id, targetIds: initialTargets })],
        ),
        actorId,
        move,
      ),
      {
        type: "realtimeSpSpent",
        sourceCombatantId: actorId,
        sourceSkillId: move.id as SkillId,
        requestedSp,
        actualSpSpent,
      },
    ),
    actorId,
    move,
  );

  let totalHpDamage = 0;
  const hasDamagePhase = move.effects.some((moveEffect) => moveEffect.type === "damage" || moveEffect.type === "multiHit");
  let damageHitChecked = !hasDamagePhase;
  for (const phase of realtimeTriggerPhaseOrder) {
    if (phase === "beforeDamage" && !damageHitChecked) {
      const currentActor = findCombatant(nextState, actorId);
      if (!currentActor || !isAlive(currentActor)) return nextState;
      const currentTargets = resolveTargets({
        combatants: nextState.combatants,
        actor: currentActor,
        target: move.target,
        move,
        rng,
        revive: hasReviveEffect(move.effects),
      });
      if (currentTargets.length < 1) {
        return appendLogs(nextState, [{ type: "no-effect" }]);
      }
      const firstTarget = findCombatant(nextState, currentTargets[0]);
      const hitResult = firstTarget ? rollMoveHit({ actor: currentActor, move, rng, target: firstTarget }) : "miss";
      nextState = updateCombatant(nextState, actorId, consumeNextAccuracyBoosts);
      damageHitChecked = true;
      if (hitResult !== "hit") {
        const loggedState = appendLogs(nextState, [{ type: hitResult, actorId, targetId: currentTargets[0] }]);
        return hitResult === "evaded"
          ? triggerAfterEvade({ state: loggedState, evaderId: currentTargets[0], rng })
          : loggedState;
      }
    }
    const phaseEffects = move.effects
      .map((effect, effectIndex) => ({ effect, effectIndex }))
      .filter(({ effect }) => getRealtimeEffectPhase(effect) === phase);
    if (phaseEffects.length < 1) continue;
    if (phase !== "damage" || hasDamagePhase) {
      nextState = appendTriggerPhaseEvent(nextState, actorId, move.id, phase);
    }
    for (const { effect, effectIndex } of phaseEffects) {
      const currentActor = findCombatant(nextState, actorId);
      if (!currentActor) break;
      if (
        (phase === "beforeDamage" || phase === "afterDamage") &&
        !hasDamagePhase
      ) {
        continue;
      }
      const targetIds = resolveMoveEffectTargets({
        combatants: nextState.combatants,
        actor: currentActor,
        effect,
        move,
        rng,
      });
      for (const targetId of targetIds) {
        const target = findCombatant(nextState, targetId);
        if (!target) continue;
        if (effect.type === "drain") {
          const value = Math.max(0, Math.round(applyRealtimeBuildModifiers({
            baseValue: totalHpDamage * effect.ratio,
            combatant: currentActor,
            kind: "drainAmount",
            skill: move as RealtimeSkillRuntimeMetadata,
          })));
          if (value > 0) {
            nextState = applyHealWithOverhealEvent({
              actorId: currentActor.instanceId,
              effectIndex,
              log: (actualHeal) => createHpDrainedBattleLogEntry({ actorId: currentActor.instanceId, targetId: target.instanceId, value: actualHeal }),
              moveId: move.id,
              state: nextState,
              target: currentActor,
              value,
            });
          }
          continue;
        }
        if (effect.type === "recoil" && effect.valueType === "damageRatio") {
          const value = Math.max(0, Math.round(totalHpDamage * effect.ratio));
          if (value > 0) {
            const result = applyDamageToCombatant(currentActor, value, getOvertimeDamageTakenMultiplier(nextState));
            nextState = appendLogs(
              updateCombatant(nextState, currentActor.instanceId, () => result.combatant),
              [createRecoilDamageBattleLogEntry(currentActor.instanceId, result.hpDamage)],
            );
          }
          continue;
        }
        const result = applyMoveEffectToTarget({
          state: nextState,
          actor: currentActor,
          target,
          move,
          effect,
          effectIndex,
          rng,
        });
        nextState = result.state;
        totalHpDamage += result.hpDamage;
      }
    }
  }

  return applyRealtimeAfterMoveEffects(nextState, actorId, move);
};

const executeNormalAttack = ({
  state,
  actorId,
  rng,
}: {
  state: RealtimeBattleState;
  actorId: FoodInstanceId;
  rng: RealtimeRng;
}) => {
  const actor = findCombatant(state, actorId);
  if (!actor || !isAlive(actor)) return state;
  const target = randomItem(getOpponents(state.combatants, actor).filter(isAlive), rng);
  if (!target) {
    return appendActionEvent(state, {
      type: "normalAttack",
      actorId,
      hit: false,
      evaded: false,
    });
  }

  const evasionRoll = rng();
  assertRngRoll(evasionRoll);
  if (evasionRoll < Math.max(0, getEvasionModifier(target))) {
    return triggerAfterEvade({
      state: appendLogs(
        appendActionEvent(state, {
          type: "normalAttack",
          actorId,
          targetId: target.instanceId,
          hit: false,
          evaded: true,
        }),
        [
          createAttackStartedBattleLogEntry(actorId, target.instanceId),
          { type: "evaded", actorId, targetId: target.instanceId },
        ],
      ),
      evaderId: target.instanceId,
      rng,
    });
  }

  const damageRoll = rng();
  assertRngRoll(damageRoll);
  const damage = calculateBattleDamage(
    toEffectiveLegacyCombatantState(actor),
    toEffectiveLegacyCombatantState(target),
    damageRoll,
    applyRealtimeBuildModifiers({
      baseValue: getNormalAttackDamageMultiplier(actor),
      combatant: actor,
      kind: "normalAttackDamage",
      skill: { primaryCategory: "normalAttack", tags: ["normalAttack"] },
    }),
  );
  const result = applyDamageToCombatant(target, damage, getOvertimeDamageTakenMultiplier(state));
  const logs: BattleLogEntry[] = [createAttackStartedBattleLogEntry(actorId, target.instanceId)];
  if (result.barrierAbsorbedDamage > 0) {
    logs.push(createBarrierAbsorbedBattleLogEntry(target.instanceId, result.barrierAbsorbedDamage));
  }
  logs.push(createDamageBattleLogEntry(target.instanceId, result.hpDamage));

  const damagedState = appendLogs(
    appendActionEvent(
      appendActionEvent(
        updateCombatant(state, target.instanceId, () => result.combatant),
        {
          type: "normalAttack",
          actorId,
          targetId: target.instanceId,
          hit: true,
          evaded: false,
        },
      ),
      {
        type: "realtimeDamage",
        sourceCombatantId: actorId,
        targetId: target.instanceId,
        requestedDamage: damage,
        hpDamage: result.hpDamage,
        barrierAbsorbedDamage: result.barrierAbsorbedDamage,
        damageReductionAmount: result.damageReductionAmount,
        secondary: false,
      },
    ),
    logs,
  );
  return updateCombatant(damagedState, actorId, (combatant) =>
    incrementBuildCounter(
      incrementBuildCounter(combatant, "normalAttackActionCount"),
      "normalAttackHitCount",
    ),
  );
};

const getActiveMoveDefinitions = (
  skillDefinitions: readonly RealtimeSkillDefinition[],
) => skillDefinitions.filter(isActiveMoveSkill);

const pickUsableMove = ({
  actor,
  combatants,
  skillDefinitions,
  rng,
}: {
  actor: RealtimeCombatantState;
  combatants: readonly RealtimeCombatantState[];
  skillDefinitions: readonly RealtimeSkillDefinition[];
  rng: RealtimeRng;
}) => {
  const moveDefinitionsById = new Map(getActiveMoveDefinitions(skillDefinitions).map((move) => [move.id, move]));
  const candidates = actor.equippedSkillIds
    .map((skillId) => moveDefinitionsById.get(skillId))
    .filter((move): move is MoveDefinition => Boolean(move))
    .filter((move) => canUseMove(actor, move, combatants));
  return randomItem(candidates, rng);
};

const evaluateRealtimeBattleResult = (state: RealtimeBattleState): RealtimeBattleState => {
  if (state.result.status !== "ongoing") return state;
  const hasActivePlayer = state.combatants.some((combatant) => combatant.side === "player" && isAlive(combatant));
  const hasActiveEnemy = state.combatants.some((combatant) => combatant.side === "enemy" && isAlive(combatant));

  if (!hasActiveEnemy) {
    return appendLogs(
      {
        ...state,
        phase: "victory",
        result: { status: "victory" },
      },
      [{ type: "victory" }],
    );
  }
  if (!hasActivePlayer) {
    const interceptor = state.combatants.find((combatant) =>
      combatant.side === "player" &&
      (combatant.buildRuntime.specialFlags ?? []).includes("defeatInterception") &&
      !combatant.buildRuntime.counters.defeatInterceptionUsed,
    );
    if (interceptor) {
      const revivedTargetIds = state.combatants
        .filter((combatant) => combatant.side === "player")
        .map((combatant) => combatant.instanceId);
      return appendActionEvent({
        ...state,
        combatants: state.combatants.map((combatant) => {
          if (combatant.side !== "player") return combatant;
          const revived = {
            ...combatant,
            currentHp: combatant.maxHp,
            currentSp: combatant.maxSp,
            knockedOut: false,
            normalAttackGauge: Math.max(combatant.normalAttackGauge, 0.5),
            moveGauge: Math.max(combatant.moveGauge, 0.5),
          };
          return combatant.instanceId === interceptor.instanceId
            ? incrementBuildCounter(revived, "defeatInterceptionUsed")
            : revived;
        }),
      }, {
        type: "realtimeDefeatIntercepted",
        sourceCombatantId: interceptor.instanceId,
        sourceSkillId: interceptor.equippedSkillIds[0],
        targetIds: revivedTargetIds,
      });
    }
    return appendLogs(
      {
        ...state,
        phase: "defeat",
        result: { status: "defeat" },
      },
      [{ type: "defeat" }],
    );
  }
  return state;
};

const consumeReadyGauge = (gauge: number) => gauge >= 1 ? gauge - 1 : gauge;

const progressGauges = (
  state: RealtimeBattleState,
  deltaSeconds: number,
): RealtimeBattleState => ({
  ...state,
  combatants: state.combatants.map((combatant) => {
    const shouldProgressGauges = isAlive(combatant) && !isFrozen(combatant);
    const shouldProgressMoveCooldown = isAlive(combatant) || shouldTickIndividualMoveCooldownWhileKnockedOut();
    const coldLevel = getColdLevel(combatant);
    if (!shouldProgressGauges && !shouldProgressMoveCooldown) return combatant;
    const moveRuntime = Object.fromEntries(
      Object.entries(combatant.moveRuntime).map(([moveId, runtime]) => [
        moveId,
        runtime && shouldProgressMoveCooldown
          ? {
              ...runtime,
              cooldownRemainingMs: Math.max(0, runtime.cooldownRemainingMs - deltaSeconds * 1000),
            }
          : runtime,
      ]),
    );
    return {
      ...combatant,
      moveRuntime,
      normalAttackGauge:
        shouldProgressGauges
          ? combatant.normalAttackGauge +
            deltaSeconds /
              getEffectiveNormalAttackCooldownSeconds([
                getNormalAttackCooldownModifierSeconds(combatant),
                getRealtimeNormalAttackCooldownModifierSeconds(combatant),
                coldLevel * 0.05,
              ])
          : combatant.normalAttackGauge,
      moveGauge:
        shouldProgressGauges
          ? combatant.moveGauge +
            deltaSeconds /
              getEffectiveMoveCooldownSeconds([
                getMoveCooldownModifierSeconds(combatant),
                getRealtimeMoveCooldownModifierSeconds(combatant),
                coldLevel * 0.15,
              ])
          : combatant.moveGauge,
    };
  }),
});

const defaultTieBreakPolicy = (
  left: RealtimeCombatantState,
  right: RealtimeCombatantState,
) => left.partyIndex - right.partyIndex ||
  (left.side === right.side ? 0 : left.side === "player" ? -1 : 1);

const createReadyActionSets = (
  state: RealtimeBattleState,
  tieBreakPolicy: NonNullable<AdvanceRealtimeBattleOptions["tieBreakPolicy"]>,
) =>
  state.combatants
    .filter(isAlive)
    .map((combatant) => ({
      actorId: combatant.instanceId,
      normalReady: combatant.normalAttackGauge >= 1,
      moveReady: combatant.moveGauge >= 1,
      combatant,
    }))
    .filter((actionSet) => actionSet.normalReady || actionSet.moveReady)
    .sort((left, right) => tieBreakPolicy(left.combatant, right.combatant));

const consumeActionSetGauges = (
  state: RealtimeBattleState,
  actorId: FoodInstanceId,
  actionSet: {
    normalReady: boolean;
    moveReady: boolean;
  },
) => updateCombatant(state, actorId, (combatant) => ({
  ...combatant,
  normalAttackGauge: actionSet.normalReady
    ? consumeReadyGauge(combatant.normalAttackGauge)
    : combatant.normalAttackGauge,
  moveGauge: actionSet.moveReady
    ? consumeReadyGauge(combatant.moveGauge)
    : combatant.moveGauge,
}));

const makeActionSetKey = (actionSet: { actorId: FoodInstanceId }) => actionSet.actorId;

const processEventsFrom = ({
  eventStartIndex,
  rng,
  skillDefinitions,
  state,
}: {
  eventStartIndex: number;
  rng: RealtimeRng;
  skillDefinitions: readonly RealtimeSkillDefinition[];
  state: RealtimeBattleState;
}) => {
  const events = state.actionEvents.slice(eventStartIndex);
  if (events.length < 1) return state;
  return processRealtimePassiveTriggers({
    state,
    events,
    skillDefinitions,
    rng,
  });
};

export const advanceRealtimeBattle = ({
  state,
  deltaMs,
  rng,
  skillDefinitions,
  options = {},
}: {
  state: RealtimeBattleState;
  deltaMs: number;
  rng: RealtimeRng;
  skillDefinitions: readonly RealtimeSkillDefinition[];
  options?: AdvanceRealtimeBattleOptions;
}): RealtimeBattleState => {
  if (state.result.status !== "ongoing" || state.phase !== "running") return state;

  const maxDeltaMs = options.maxDeltaMs ?? DEFAULT_MAX_DELTA_MS;
  const effectiveDeltaMs = clampDeltaMs(deltaMs, maxDeltaMs);
  const tieBreakPolicy = options.tieBreakPolicy ?? defaultTieBreakPolicy;
  let nextState: RealtimeBattleState = {
    ...state,
    elapsedMs: state.elapsedMs + effectiveDeltaMs,
  };
  nextState = tickRealtimeStatuses(nextState, effectiveDeltaMs);
  nextState = tickRealtimeResourceTimers(nextState, effectiveDeltaMs);
  nextState = tickHeatDamage(nextState, effectiveDeltaMs);
  nextState = processEventsFrom({
    state: nextState,
    eventStartIndex: state.actionEvents.length,
    skillDefinitions,
    rng,
  });
  nextState = processRealtimePeriodicTriggers({
    state: nextState,
    skillDefinitions,
    rng,
  });
  nextState = progressGauges(nextState, effectiveDeltaMs / 1000);

  const processedActionSetCounts = new Map<string, number>();
  const queuedActionSetKeys = new Set<string>();
  const actionSets = createReadyActionSets(nextState, tieBreakPolicy);
  for (const actionSet of actionSets) queuedActionSetKeys.add(makeActionSetKey(actionSet));
  let actionSetGuard = 0;
  while (actionSets.length > 0 && actionSetGuard < nextState.combatants.length * 2 + 8) {
    actionSetGuard += 1;
    const actionSet = actionSets.shift();
    if (!actionSet) continue;
    const actionSetKey = makeActionSetKey(actionSet);
    queuedActionSetKeys.delete(actionSetKey);
    processedActionSetCounts.set(actionSetKey, (processedActionSetCounts.get(actionSetKey) ?? 0) + 1);
    const actor = findCombatant(nextState, actionSet.actorId);
    if (!actor || !isAlive(actor)) continue;
    const eventStartIndex = nextState.actionEvents.length;
    const selectedMove = actionSet.moveReady
      ? pickUsableMove({
          actor,
          combatants: nextState.combatants,
          skillDefinitions,
          rng,
        })
      : undefined;

    nextState = consumeActionSetGauges(nextState, actionSet.actorId, actionSet);

    if (actionSet.normalReady) {
      nextState = executeNormalAttack({
        state: nextState,
        actorId: actionSet.actorId,
        rng,
      });
    }

    if (actionSet.moveReady) {
      const currentActor = findCombatant(nextState, actionSet.actorId);
      if (currentActor && isAlive(currentActor)) {
        if (selectedMove) {
          nextState = executeMove({
            state: nextState,
            actorId: actionSet.actorId,
            move: selectedMove,
            rng,
          });
        } else {
          nextState = appendActionEvent(nextState, {
            type: "activeMove",
            actorId: actionSet.actorId,
            targetIds: [],
            skippedReason: "noCandidates",
          });
        }
      }
    }

    nextState = processEventsFrom({
      state: nextState,
      eventStartIndex,
      skillDefinitions,
      rng,
    });

    nextState = evaluateRealtimeBattleResult(nextState);
    if (nextState.result.status !== "ongoing") return nextState;

    const newlyReadyActionSets = createReadyActionSets(nextState, tieBreakPolicy)
      .filter((readyActionSet) =>
        (processedActionSetCounts.get(makeActionSetKey(readyActionSet)) ?? 0) < 2 &&
        !queuedActionSetKeys.has(makeActionSetKey(readyActionSet)),
      );
    for (const readyActionSet of newlyReadyActionSets) {
      actionSets.push(readyActionSet);
      queuedActionSetKeys.add(makeActionSetKey(readyActionSet));
    }
  }

  return evaluateRealtimeBattleResult(nextState);
};

export const surrenderRealtimeBattle = (state: RealtimeBattleState): RealtimeBattleState => {
  if (state.result.status !== "ongoing") return state;
  return appendLogs(
    {
      ...state,
      phase: "surrendered",
      result: { status: "surrendered" },
    },
    [{ type: "surrendered" }],
  );
};
