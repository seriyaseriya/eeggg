import type {
  BattleCombatantState,
  BattleLogEntry,
  BattleState,
  MoveEffect,
  MoveDefinition,
  MoveTarget,
} from "@/features/battle/types";
import { applyMoveDamageResult } from "@/features/battle/logic/applyMoveDamageResult";
import { applyMoveHealResult } from "@/features/battle/logic/applyMoveHealResult";
import { applyMoveStatStageResult } from "@/features/battle/logic/applyMoveStatStageResult";
import { applyMoveSupportResult } from "@/features/battle/logic/applyMoveSupportResult";
import {
  cleanseBattleCombatant,
  consumeNextAccuracyBoostStatuses,
  consumeNextAttackBoostStatuses,
  createAccuracyModifierStatus,
  createBarrierStatus,
  createAttributeChangeStatus,
  createDamageReductionStatus,
  createEvasionModifierStatus,
  createNextAccuracyBoostStatus,
  createNextAttackBoostStatus,
  createRegenerationStatus,
  createReactiveMoveEffectStatus,
  getEffectiveAttributes,
  getReactiveStatuses,
  removeBattleCombatantBuffs,
  reviveCombatant,
  upsertBattleStatus,
} from "@/features/battle/logic/battleStatuses";
import {
  createMoveDamageBattleLogEntries,
  createMoveEvasionUpBattleLogEntries,
  createMoveHealBattleLogEntries,
  createMoveSpRecoveryBattleLogEntries,
  createMoveStatStageBattleLogEntries,
  createMoveUsedBattleLogEntry,
  createBarrierStartedBattleLogEntry,
  createCleansedBattleLogEntry,
  createHpDrainedBattleLogEntry,
  createRecoilDamageBattleLogEntry,
  createRestStartedBattleLogEntry,
  createRevivedBattleLogEntry,
} from "@/features/battle/logic/battleLog";
import { BATTLE_REST_DURATION_TURNS } from "@/features/battle/logic/battleRest";
import { calculateMoveDamage } from "@/features/battle/logic/calculateMoveDamage";
import { calculateMoveHeal } from "@/features/battle/logic/calculateMoveHeal";
import { calculateMoveStatStage } from "@/features/battle/logic/calculateMoveStatStage";
import { calculateMoveSupport } from "@/features/battle/logic/calculateMoveSupport";
import { getTypeEffectivenessAgainstAttributes } from "@/features/battle/logic/getTypeEffectivenessAgainstAttributes";
import {
  normalizeMoveEffects,
  shouldApplyMoveEffect,
  type NormalizedMoveEffect,
} from "@/features/battle/logic/moveEffects";
import {
  getUsageScaledDamageMultiplier,
  recordMoveUse,
} from "@/features/battle/logic/moveRuntime";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type ResolveMoveEffectsInput = {
  state: BattleState;
  actorId: FoodInstanceId;
  targetId: FoodInstanceId;
  targetIds?: readonly FoodInstanceId[];
  move: MoveDefinition;
  hitRoll?: number;
  damageRoll?: number;
  damageRolls?: readonly number[];
  effectChanceRolls?: readonly number[];
  randomRolls?: readonly number[];
  actedBeforeTarget?: boolean;
  shouldRecordMoveUse?: boolean;
};

export type ResolveMoveEffectsResult = {
  state: BattleState;
  logEntries: BattleLogEntry[];
};

const findCombatant = (state: BattleState, instanceId: FoodInstanceId) =>
  [...state.playerCombatants, ...state.enemyCombatants].find(
    (combatant) => combatant.instanceId === instanceId,
  );

const requireCombatant = (state: BattleState, instanceId: FoodInstanceId, label: string) => {
  const combatant = findCombatant(state, instanceId);
  if (!combatant) throw new RangeError(`${label} not found: ${String(instanceId)}.`);
  return combatant;
};

const updateCombatantById = (
  state: BattleState,
  instanceId: FoodInstanceId,
  update: (combatant: BattleCombatantState) => BattleCombatantState,
): BattleState => ({
  ...state,
  playerCombatants: state.playerCombatants.map((combatant) =>
    combatant.instanceId === instanceId ? update(combatant) : combatant,
  ),
  enemyCombatants: state.enemyCombatants.map((combatant) =>
    combatant.instanceId === instanceId ? update(combatant) : combatant,
  ),
});

const damageCombatant = (
  combatant: BattleCombatantState,
  damage: number,
): BattleCombatantState => {
  if (!Number.isInteger(damage) || damage < 0) {
    throw new RangeError("damage must be a non-negative integer.");
  }
  if (damage === 0) return combatant;

  const nextHp = Math.max(0, combatant.currentHp - damage);
  return {
    ...combatant,
    currentHp: nextHp,
    rest: nextHp === 0
      ? {
          isResting: true,
          remainingTurns: BATTLE_REST_DURATION_TURNS,
        }
      : combatant.rest,
  };
};

const healCombatant = (
  combatant: BattleCombatantState,
  value: number,
): BattleCombatantState => {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError("heal value must be a non-negative integer.");
  }
  if (combatant.rest.isResting || value === 0) return combatant;
  return {
    ...combatant,
    currentHp: Math.min(combatant.maxHp, combatant.currentHp + value),
  };
};

const copyPositiveBuffs = (
  actor: BattleCombatantState,
  target: BattleCombatantState,
  stats: readonly ("attack" | "defense")[],
): BattleCombatantState => {
  let changed = false;
  const nextStatStages = { ...actor.statStages };
  for (const stat of stats) {
    const targetStage = target.statStages[stat];
    if (targetStage.stage <= 0) continue;
    if (actor.statStages[stat].stage >= targetStage.stage) continue;
    nextStatStages[stat] = { ...targetStage };
    changed = true;
  }
  return changed ? { ...actor, statStages: nextStatStages } : actor;
};

const requireRoll = (value: number | undefined, label: string) => {
  if (value === undefined) throw new RangeError(`${label} is required for damage MoveEffects.`);
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError(`${label} must be 0 or greater and less than 1.`);
  }
  return value;
};

const getEffectTargets = ({
  state,
  actor,
  targetId,
  targetIds,
  moveTarget,
  effect,
}: {
  state: BattleState;
  actor: BattleCombatantState;
  targetId: FoodInstanceId;
  targetIds: readonly FoodInstanceId[];
  moveTarget: MoveTarget;
  effect: NormalizedMoveEffect;
}): BattleCombatantState[] => {
  const effectTarget = effect.target ?? moveTarget;
  if (effectTarget === "self") {
    return [actor];
  }

  if (effectTarget === "allAllies") {
    return [...state.playerCombatants, ...state.enemyCombatants].filter(
      (combatant) => combatant.side === actor.side,
    );
  }

  if (effectTarget === "allEnemies") {
    return [...state.playerCombatants, ...state.enemyCombatants].filter(
      (combatant) => combatant.side !== actor.side,
    );
  }

  if (
    effectTarget !== "singleEnemy" &&
    effectTarget !== "selectedEnemy" &&
    effectTarget !== "singleAlly" &&
    effectTarget !== "selectedAlly"
  ) {
    throw new RangeError(`MoveEffect target is not supported yet: ${effectTarget}.`);
  }

  const selectedTargetId = targetIds[0] ?? targetId;
  const target = requireCombatant(state, selectedTargetId, "Battle move target");
  const expectsEnemy = effectTarget === "singleEnemy" || effectTarget === "selectedEnemy";
  if (expectsEnemy && target.side === actor.side) {
    throw new RangeError("Enemy MoveEffect target must be on the opposing side.");
  }
  if (!expectsEnemy && target.side !== actor.side) {
    throw new RangeError("Ally MoveEffect target must be on the same side.");
  }
  return [target];
};

const logsWithoutRepeatedMoveUsed = (
  logs: readonly BattleLogEntry[],
  shouldKeepMoveUsed: boolean,
): BattleLogEntry[] =>
  shouldKeepMoveUsed ? [...logs] : logs.filter((entry) => entry.type !== "move-used");

const getEffectTrigger = (effect: NormalizedMoveEffect) => effect.trigger ?? "onMove";

const createMoveUsedLogIfNeeded = ({
  actorId,
  move,
  targets,
  alreadyLogged,
}: {
  actorId: FoodInstanceId;
  move: MoveDefinition;
  targets: readonly BattleCombatantState[];
  alreadyLogged: boolean;
}) =>
  alreadyLogged
    ? []
    : [
        createMoveUsedBattleLogEntry({
          actorId,
          moveId: move.id,
          targetIds: targets.map((target) => target.instanceId),
        }),
      ];

const createMoveForEffect = (
  move: MoveDefinition,
  effect: NormalizedMoveEffect,
  target: MoveTarget,
  actor?: BattleCombatantState,
): MoveDefinition => {
  const singleTarget =
    target === "allEnemies" || target === "selectedEnemy"
      ? "singleEnemy"
      : target === "allAllies" || target === "selectedAlly"
        ? "singleAlly"
        : target;
  const base = {
    ...move,
    target: singleTarget,
    effects: [effect],
  };

  if (effect.type === "damage") {
    const scaledEffect = actor
      ? {
          ...effect,
          multiplier: getUsageScaledDamageMultiplier(actor, move, effect.multiplier),
        }
      : effect;
    return {
      ...base,
      role: "attack",
      damageMultiplier: undefined,
      effects: [scaledEffect],
    } as MoveDefinition;
  }

  if (effect.type === "healHp") {
    return {
      ...base,
      role: "heal",
      heal: undefined,
    } as unknown as MoveDefinition;
  }

  if (effect.type === "statStage") {
    return {
      ...base,
      role: effect.mode === "setToMax" || effect.stages > 0 ? "buff" : "debuff",
    } as MoveDefinition;
  }

  return {
    ...base,
    role: "support",
  } as MoveDefinition;
};

const orderEffectsByTrigger = (effects: readonly NormalizedMoveEffect[]) => {
  const beforeMoveEffects = effects.filter((effect) => getEffectTrigger(effect) === "beforeMove");
  const beforeDamageEffects = effects.filter((effect) => getEffectTrigger(effect) === "beforeDamage");
  const defaultEffects = effects.filter((effect) => getEffectTrigger(effect) === "onMove");
  const afterDamageEffects = effects.filter((effect) => getEffectTrigger(effect) === "afterDamage");
  const afterMoveEffects = effects.filter((effect) => getEffectTrigger(effect) === "afterMove");
  return [
    ...beforeMoveEffects,
    ...beforeDamageEffects,
    ...defaultEffects,
    ...afterDamageEffects,
    ...afterMoveEffects,
  ];
};

const assertSupportedTrigger = (effect: NormalizedMoveEffect) => {
  const trigger = getEffectTrigger(effect);
  if (
    trigger !== "onMove" &&
    trigger !== "afterDamage" &&
    trigger !== "afterMove" &&
    trigger !== "beforeMove" &&
    trigger !== "beforeDamage"
  ) {
    throw new RangeError(`Unsupported MoveEffect trigger: ${String(trigger)}.`);
  }
};

const createSyntheticMove = (effects: readonly MoveEffect[]): MoveDefinition => ({
  role: "support",
  id: "__nested_move_effects__",
  name: "__nested_move_effects__",
  system: "common",
  attribute: "none",
  target: "self",
  spCost: 0,
  accuracy: 100,
  effects: [...effects],
  isExclusive: false,
  description: "",
} as unknown as MoveDefinition);

const normalizeNestedEffects = (effects: readonly MoveEffect[] = []): NormalizedMoveEffect[] =>
  effects.length > 0 ? normalizeMoveEffects(createSyntheticMove(effects)) : [];

const inheritEffectTarget = (
  effects: readonly NormalizedMoveEffect[],
  target: MoveTarget | undefined,
): NormalizedMoveEffect[] =>
  target === undefined
    ? [...effects]
    : effects.map((effect) => ({
        ...effect,
        target: effect.target ?? target,
      }) as NormalizedMoveEffect);

const pickIndex = (roll: number, length: number) => {
  if (!Number.isInteger(length) || length <= 0) {
    throw new RangeError("random selection pool must not be empty.");
  }
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) {
    throw new RangeError("random roll must be 0 or greater and less than 1.");
  }
  return Math.min(length - 1, Math.floor(roll * length));
};

const getHitCount = (effect: Extract<NormalizedMoveEffect, { type: "multiHit" }>, roll: number | undefined) => {
  const maxHits = effect.maxHits ?? effect.minHits;
  if (!Number.isInteger(effect.minHits) || effect.minHits <= 0) {
    throw new RangeError("multiHit minHits must be a positive integer.");
  }
  if (!Number.isInteger(maxHits) || maxHits < effect.minHits) {
    throw new RangeError("multiHit maxHits must be an integer greater than or equal to minHits.");
  }
  if (maxHits === effect.minHits) return effect.minHits;
  return effect.minHits + pickIndex(requireRoll(roll, "multiHitRoll"), maxHits - effect.minHits + 1);
};

const isConditionMet = ({
  condition,
  actor,
  target,
  actedBeforeTarget,
  totalHpDamage,
}: {
  condition: Extract<NormalizedMoveEffect, { type: "conditional" }>["condition"];
  actor: BattleCombatantState;
  target: BattleCombatantState;
  actedBeforeTarget: boolean;
  totalHpDamage: number;
}) => {
  if (condition.type === "selfHpAtMost") return actor.currentHp / actor.maxHp <= condition.ratio;
  if (condition.type === "targetHpAtMost") return target.currentHp / target.maxHp <= condition.ratio;
  if (condition.type === "actedBeforeTarget") return actedBeforeTarget;
  if (condition.type === "targetAttribute") return getEffectiveAttributes(target).includes(condition.attribute);
  if (condition.type === "selfRankLowerThanTarget") {
    return actor.statStages[condition.stat].stage < target.statStages[condition.stat].stage;
  }
  if (condition.type === "notHitThisTurn") return totalHpDamage === 0;
  throw new RangeError(`Unsupported MoveEffect condition: ${String((condition as { type?: unknown }).type)}.`);
};

export const resolveMoveEffects = ({
  state,
  actorId,
  targetId,
  targetIds,
  move,
  hitRoll,
  damageRoll,
  damageRolls,
  effectChanceRolls = [],
  randomRolls = [],
  actedBeforeTarget = false,
  shouldRecordMoveUse = true,
}: ResolveMoveEffectsInput): ResolveMoveEffectsResult => {
  let currentState = state;
  const logEntries: BattleLogEntry[] = [];
  let hasLoggedMoveUsed = false;
  let lastHpDamage = 0;
  let totalHpDamage = 0;
  let damageRollIndex = 0;
  let randomRollIndex = 0;
  let chanceRollIndex = 0;

  const selectedTargetIds = targetIds ?? [targetId];

  const runReactiveEffects = (reactiveActorId: FoodInstanceId) => {
    const reactiveActor = requireCombatant(currentState, reactiveActorId, "Reactive actor");
    for (const status of getReactiveStatuses(reactiveActor, "afterEvade")) {
      const resolvedReactive = resolveMoveEffects({
        state: currentState,
        actorId: reactiveActor.instanceId,
        targetId: reactiveActor.instanceId,
        targetIds: [reactiveActor.instanceId],
        move: {
          id: status.moveId,
          name: "reactive",
          system: "none",
          attribute: "none",
          target: "self",
          role: "support",
          spCost: 0,
          accuracy: 100,
          effects: status.effects,
          isExclusive: false,
          description: "",
        },
        shouldRecordMoveUse: false,
      });
      currentState = resolvedReactive.state;
      logEntries.push(...resolvedReactive.logEntries);
    }
  };

  const nextDamageRoll = () => {
    const roll = damageRolls?.[damageRollIndex] ?? damageRoll;
    damageRollIndex += 1;
    return requireRoll(roll, "damageRoll");
  };

  const nextRandomRoll = (label: string) => {
    const roll = randomRolls[randomRollIndex];
    randomRollIndex += 1;
    return requireRoll(roll, label);
  };

  const nextChanceRoll = () => {
    const roll = effectChanceRolls[chanceRollIndex];
    chanceRollIndex += 1;
    return roll;
  };

  const getTargetsForEffect = (effect: NormalizedMoveEffect) => {
    const actor = requireCombatant(currentState, actorId, "Battle action actor");
    const targets = getEffectTargets({
      state: currentState,
      actor,
      targetId,
      targetIds: selectedTargetIds,
      moveTarget: move.target,
      effect,
    });
    if (targets.length < 1) throw new RangeError("MoveEffect must resolve at least one target.");
    return { actor, targets };
  };

  const runSimpleEffect = (effect: NormalizedMoveEffect, effectIndex: number) => {
    assertSupportedTrigger(effect);

    if (!shouldApplyMoveEffect(effect, effect.chance === undefined ? undefined : nextChanceRoll())) return;

    const { actor, targets } = getTargetsForEffect(effect);
    const target = targets[0];
    const effectTarget = effect.target ?? move.target;
    const effectMove = createMoveForEffect(move, effect, effectTarget, actor);

    if (effect.type === "damage") {
      for (const damageTarget of targets) {
        const currentActor = requireCombatant(currentState, actorId, "Battle action actor");
        const currentTarget = requireCombatant(currentState, damageTarget.instanceId, "Battle move target");
        const typeEffectiveness = getTypeEffectivenessAgainstAttributes(move.attribute, getEffectiveAttributes(currentTarget));
        const result = calculateMoveDamage({
          attacker: currentActor,
          defender: currentTarget,
          move: effectMove,
          typeEffectiveness,
          hitRoll: requireRoll(hitRoll, "hitRoll"),
          damageRoll: nextDamageRoll(),
        });
        currentState = applyMoveDamageResult({ state: currentState, result });
        currentState = updateCombatantById(currentState, currentActor.instanceId, consumeNextAccuracyBoostStatuses);
        if (result.hit) {
          currentState = updateCombatantById(currentState, currentActor.instanceId, consumeNextAttackBoostStatuses);
        }
        lastHpDamage = result.damage;
        totalHpDamage += result.damage;
        logEntries.push(
          ...logsWithoutRepeatedMoveUsed(createMoveDamageBattleLogEntries(result), !hasLoggedMoveUsed),
        );
        hasLoggedMoveUsed = true;
        if (result.evaded) {
          runReactiveEffects(currentTarget.instanceId);
        }
      }
      return;
    }

    if (effect.type === "multiHit") {
      const hitCount = getHitCount(effect, effect.maxHits === undefined ? undefined : nextRandomRoll("multiHitRoll"));
      const damageEffect: NormalizedMoveEffect = {
        ...effect.damage,
        target: effect.target ?? effect.damage.target,
        chance: undefined,
        trigger: undefined,
      };
      for (let hitIndex = 0; hitIndex < hitCount; hitIndex += 1) {
        runSimpleEffect(damageEffect, effectIndex);
      }
      return;
    }

    if (effect.type === "conditional") {
      const branchTarget = target;
      const branchEffects = isConditionMet({
        condition: effect.condition,
        actor,
        target: branchTarget,
        actedBeforeTarget,
        totalHpDamage,
      })
        ? (effect.whenTrue ?? effect.effects ?? [])
        : (effect.whenFalse ?? []);
      runEffects(inheritEffectTarget(normalizeNestedEffects(branchEffects), effect.target));
      return;
    }

    if (effect.type === "randomChoice") {
      if (effect.choices.length < 1) throw new RangeError("randomChoice choices must not be empty.");
      const choice = effect.choices[pickIndex(nextRandomRoll("randomChoiceRoll"), effect.choices.length)];
      runEffects(inheritEffectTarget(normalizeNestedEffects(choice), effect.target));
      return;
    }

    if (effect.type === "randomPick") {
      if (effect.pool.length < 1) throw new RangeError("randomPick pool must not be empty.");
      if (!Number.isInteger(effect.count) || effect.count <= 0) {
        throw new RangeError("randomPick count must be a positive integer.");
      }
      if (effect.replacement !== true && effect.count > effect.pool.length) {
        throw new RangeError("randomPick count must not exceed pool size without replacement.");
      }
      const available = effect.pool.map((effects) => [...effects]);
      for (let pickCount = 0; pickCount < effect.count; pickCount += 1) {
        const index = pickIndex(nextRandomRoll("randomPickRoll"), available.length);
        const picked = effect.replacement === true ? available[index] : available.splice(index, 1)[0];
        runEffects(inheritEffectTarget(normalizeNestedEffects(picked ?? []), effect.target));
      }
      return;
    }

    if (effect.type === "repeatMove") {
      if (!Number.isInteger(effect.repeatCount) || effect.repeatCount <= 0) {
        throw new RangeError("repeatMove repeatCount must be a positive integer.");
      }
      if (effect.consumeSp === true) {
        throw new RangeError("repeatMove consumeSp=true is not supported for the no-extra-SP repeat mechanic.");
      }

      const repeatedEffects = normalizeMoveEffects(move).filter((moveEffect) => moveEffect.type !== "repeatMove");
      if (repeatedEffects.length < 1) {
        throw new RangeError("repeatMove requires at least one non-repeat effect.");
      }
      for (let repeatIndex = 0; repeatIndex < effect.repeatCount; repeatIndex += 1) {
        runEffects(repeatedEffects);
      }
      return;
    }

    if (effect.type === "barrier") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      for (const barrierTarget of targets) {
        const status = createBarrierStatus({
          sourceId: `${move.id}:${effectIndex}`,
          target: barrierTarget,
          hpRatio: effect.hpRatio,
        });
        currentState = updateCombatantById(currentState, barrierTarget.instanceId, (combatant) =>
          upsertBattleStatus(combatant, status),
        );
        logEntries.push(createBarrierStartedBattleLogEntry(barrierTarget.instanceId, status.remainingValue));
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "damageReduction") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      for (const reductionTarget of targets) {
        const status = createDamageReductionStatus({
          sourceId: `${move.id}:${effectIndex}`,
          ratio: effect.ratio,
          durationTurns: effect.durationTurns,
          hitCount: effect.hitCount,
        });
        currentState = updateCombatantById(currentState, reductionTarget.instanceId, (combatant) =>
          upsertBattleStatus(combatant, status),
        );
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "drain") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      if (!Number.isFinite(effect.ratio) || effect.ratio <= 0 || effect.ratio > 1) {
        throw new RangeError("drain ratio must be greater than 0 and at most 1.");
      }
      const drainValue = Math.floor(lastHpDamage * effect.ratio);
      const previousHp = actor.currentHp;
      currentState = updateCombatantById(currentState, actor.instanceId, (combatant) =>
        healCombatant(combatant, drainValue),
      );
      const healedActor = requireCombatant(currentState, actor.instanceId, "Drain actor");
      const actualDrain = healedActor.currentHp - previousHp;
      if (actualDrain > 0) {
        logEntries.push(
          createHpDrainedBattleLogEntry({
            actorId: actor.instanceId,
            targetId: target.instanceId,
            value: actualDrain,
          }),
        );
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "recoil") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      if (!Number.isFinite(effect.ratio) || effect.ratio <= 0 || effect.ratio > 1) {
        throw new RangeError("recoil ratio must be greater than 0 and at most 1.");
      }
      const recoilDamage = effect.valueType === "maxHpRatio"
        ? Math.floor(actor.maxHp * effect.ratio)
        : Math.floor(lastHpDamage * effect.ratio);
      currentState = updateCombatantById(currentState, actor.instanceId, (combatant) =>
        damageCombatant(combatant, recoilDamage),
      );
      if (recoilDamage > 0) {
        logEntries.push(createRecoilDamageBattleLogEntry(actor.instanceId, recoilDamage));
        if (requireCombatant(currentState, actor.instanceId, "Recoil actor").rest.isResting) {
          logEntries.push(createRestStartedBattleLogEntry(actor.instanceId));
        }
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "cleanse") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      for (const cleanseTarget of targets) {
        const before = JSON.stringify(cleanseTarget.statStages);
        currentState = updateCombatantById(currentState, cleanseTarget.instanceId, (combatant) =>
          cleanseBattleCombatant(combatant, effect.mode),
        );
        const after = JSON.stringify(requireCombatant(currentState, cleanseTarget.instanceId, "Cleanse target").statStages);
        if (before !== after) logEntries.push(createCleansedBattleLogEntry(cleanseTarget.instanceId));
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "removeBuff") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      for (const removeBuffTarget of targets) {
        currentState = updateCombatantById(currentState, removeBuffTarget.instanceId, (combatant) =>
          removeBattleCombatantBuffs(combatant, effect.mode),
        );
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "regeneration") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      for (const regenerationTarget of targets) {
        const status = createRegenerationStatus({
          sourceId: `${move.id}:${effectIndex}`,
          hpRatio: effect.hpRatio,
          durationTurns: effect.durationTurns,
        });
        currentState = updateCombatantById(currentState, regenerationTarget.instanceId, (combatant) =>
          upsertBattleStatus(combatant, status),
        );
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "nextAttackBoost") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      for (const boostTarget of targets) {
        const status = createNextAttackBoostStatus({
          sourceId: `${move.id}:${effectIndex}`,
          multiplier: effect.multiplier,
          durationTurns: effect.durationTurns,
          untilUsed: effect.untilUsed,
        });
        currentState = updateCombatantById(currentState, boostTarget.instanceId, (combatant) =>
          upsertBattleStatus(combatant, status),
        );
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "nextAccuracyBoost") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      for (const boostTarget of targets) {
        const status = createNextAccuracyBoostStatus({
          sourceId: `${move.id}:${effectIndex}`,
          accuracy: effect.accuracy,
          durationTurns: effect.durationTurns,
          untilUsed: effect.untilUsed,
        });
        currentState = updateCombatantById(currentState, boostTarget.instanceId, (combatant) =>
          upsertBattleStatus(combatant, status),
        );
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "accuracyModifier") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      for (const modifierTarget of targets) {
        const status = createAccuracyModifierStatus({
          sourceId: `${move.id}:${effectIndex}`,
          accuracyDelta: effect.accuracyDelta,
          durationTurns: effect.durationTurns,
        });
        currentState = updateCombatantById(currentState, modifierTarget.instanceId, (combatant) =>
          upsertBattleStatus(combatant, status),
        );
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "revive") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      for (const reviveTarget of targets) {
        const beforeHp = reviveTarget.currentHp;
        currentState = updateCombatantById(currentState, reviveTarget.instanceId, (combatant) =>
          reviveCombatant(combatant, effect.hpRatio),
        );
        const after = requireCombatant(currentState, reviveTarget.instanceId, "Revive target");
        if (after.currentHp !== beforeHp || !after.rest.isResting) {
          logEntries.push(createRevivedBattleLogEntry(reviveTarget.instanceId, after.currentHp));
        }
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "copyBuffs") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      for (const buffSource of targets) {
        currentState = updateCombatantById(currentState, actor.instanceId, (combatant) =>
          copyPositiveBuffs(combatant, buffSource, effect.stats),
        );
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "changeAttribute") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      if (effect.selection === "runtimeChoice" && effect.attribute === undefined) {
        hasLoggedMoveUsed = true;
        return;
      }
      if (effect.attribute === undefined) {
        throw new RangeError("changeAttribute requires attribute unless selection is runtimeChoice.");
      }
      for (const attributeTarget of targets) {
        const status = createAttributeChangeStatus({
          sourceId: `${move.id}:${effectIndex}`,
          attribute: effect.attribute,
          durationTurns: effect.durationTurns,
        });
        currentState = updateCombatantById(currentState, attributeTarget.instanceId, (combatant) =>
          upsertBattleStatus(combatant, status),
        );
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "evasionModifier" && effect.evasionChance < 0) {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      for (const modifierTarget of targets) {
        const status = createEvasionModifierStatus({
          sourceId: `${move.id}:${effectIndex}`,
          evasionChanceDelta: effect.evasionChance,
          durationTurns: effect.durationTurns,
        });
        currentState = updateCombatantById(currentState, modifierTarget.instanceId, (combatant) =>
          upsertBattleStatus(combatant, status),
        );
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "reactive") {
      logEntries.push(...createMoveUsedLogIfNeeded({ actorId: actor.instanceId, move, targets, alreadyLogged: hasLoggedMoveUsed }));
      for (const reactiveTarget of targets) {
        const status = createReactiveMoveEffectStatus({
          sourceId: `${move.id}:${effectIndex}`,
          moveId: move.id,
          trigger: effect.reactiveTrigger,
          effects: effect.effects,
          durationTurns: effect.durationTurns,
        });
        currentState = updateCombatantById(currentState, reactiveTarget.instanceId, (combatant) =>
          upsertBattleStatus(combatant, status),
        );
      }
      hasLoggedMoveUsed = true;
      return;
    }

    if (effect.type === "healHp") {
      for (const healTarget of targets) {
        const result = calculateMoveHeal({
          actor: requireCombatant(currentState, actor.instanceId, "Battle action actor"),
          target: requireCombatant(currentState, healTarget.instanceId, "Battle move target"),
          move: effectMove,
        });
        currentState = applyMoveHealResult({ state: currentState, result });
        logEntries.push(
          ...logsWithoutRepeatedMoveUsed(createMoveHealBattleLogEntries(result), !hasLoggedMoveUsed),
        );
        hasLoggedMoveUsed = true;
      }
      return;
    }

    if (effect.type === "statStage") {
      for (const stageTarget of targets) {
        const result = calculateMoveStatStage({
          actor: requireCombatant(currentState, actor.instanceId, "Battle action actor"),
          target: requireCombatant(currentState, stageTarget.instanceId, "Battle move target"),
          move: effectMove,
        });
        currentState = applyMoveStatStageResult({ state: currentState, result });
        logEntries.push(
          ...logsWithoutRepeatedMoveUsed(createMoveStatStageBattleLogEntries(result), !hasLoggedMoveUsed),
        );
        hasLoggedMoveUsed = true;
      }
      return;
    }

    for (const supportTarget of targets) {
      const result = calculateMoveSupport({
        actor: requireCombatant(currentState, actor.instanceId, "Battle action actor"),
        target: requireCombatant(currentState, supportTarget.instanceId, "Battle move target"),
        move: effectMove,
      });
      currentState = applyMoveSupportResult({ state: currentState, result });
      logEntries.push(
        ...logsWithoutRepeatedMoveUsed(
          result.kind === "spRecovery"
            ? createMoveSpRecoveryBattleLogEntries(result)
            : createMoveEvasionUpBattleLogEntries(result),
          !hasLoggedMoveUsed,
        ),
      );
      hasLoggedMoveUsed = true;
    }
  };

  const runEffects = (effects: readonly NormalizedMoveEffect[]) => {
    orderEffectsByTrigger(effects).forEach(runSimpleEffect);
  };

  runEffects(normalizeMoveEffects(move));
  if (shouldRecordMoveUse) {
    currentState = updateCombatantById(currentState, actorId, (combatant) => recordMoveUse(combatant, move));
  }

  return {
    state: currentState,
    logEntries,
  };
};
