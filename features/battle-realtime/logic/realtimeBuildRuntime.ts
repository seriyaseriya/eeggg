import type { MoveDefinition, MoveEffect } from "@/features/battle/types";
import {
  getEffectiveAttributes,
  hasRealtimeBuff,
  hasRealtimeDebuff,
} from "@/features/battle-realtime/logic/realtimeStatuses";
import {
  consumeSeeds,
  getColdLevel,
  isFrozen,
} from "@/features/battle-realtime/logic/realtimeResources";
import type {
  RealtimeAutoUseCondition,
  RealtimeBuildModifier,
  RealtimeBuildModifierKind,
  RealtimeBuildResourceExpression,
  RealtimeBuildRuntimeState,
  RealtimeBuildScalingExpression,
  RealtimeCombatantState,
  RealtimeRng,
  RealtimeSkillRuntimeMetadata,
  RealtimeSkillRuntimeTag,
  RealtimeTargetFilter,
  RealtimeTargetPriority,
  RealtimeTargetQuery,
  RealtimeTargetRule,
} from "@/features/battle-realtime/types";
import type { FoodInstanceId, SkillId } from "@/features/game/types/ids";

export const createInitialRealtimeBuildRuntime = (): RealtimeBuildRuntimeState => ({
  persistentModifiers: [],
  oneShotCharges: [],
  counters: {},
  specialFlags: [],
  ruleOverrides: {},
});

const getBuildRuntime = (combatant: RealtimeCombatantState) =>
  combatant.buildRuntime ?? createInitialRealtimeBuildRuntime();

export const getRealtimeRuleOverrides = (combatant: RealtimeCombatantState) =>
  getBuildRuntime(combatant).ruleOverrides ?? {};

export const applyRealtimeRuleOverride = (
  combatant: RealtimeCombatantState,
  rule: "temperatureShockThreshold" | "seedMaxStacks",
  value: number,
) => {
  const buildRuntime = getBuildRuntime(combatant);
  const current = buildRuntime.ruleOverrides?.[rule];
  const nextValue = rule === "temperatureShockThreshold"
    ? Math.min(current ?? value, value)
    : Math.max(current ?? value, value);
  return {
    ...combatant,
    buildRuntime: {
      ...buildRuntime,
      ruleOverrides: {
        ...buildRuntime.ruleOverrides,
        [rule]: nextValue,
      },
    },
  };
};

export const addRealtimePersistentModifiers = (
  combatant: RealtimeCombatantState,
  modifiers: readonly RealtimeBuildModifier[],
) => {
  if (modifiers.length < 1) return combatant;
  const buildRuntime = getBuildRuntime(combatant);
  const existingIds = new Set(buildRuntime.persistentModifiers.map((modifier) => modifier.id));
  return {
    ...combatant,
    buildRuntime: {
      ...buildRuntime,
      persistentModifiers: [
        ...buildRuntime.persistentModifiers,
        ...modifiers.filter((modifier) => !existingIds.has(modifier.id)),
      ],
    },
  };
};

export const addRealtimeSpecialFlags = (
  combatant: RealtimeCombatantState,
  flags: readonly string[],
) => {
  if (flags.length < 1) return combatant;
  const buildRuntime = getBuildRuntime(combatant);
  return {
    ...combatant,
    buildRuntime: {
      ...buildRuntime,
      specialFlags: [...new Set([...(buildRuntime.specialFlags ?? []), ...flags])],
    },
  };
};

export const getBarrierValue = (combatant: RealtimeCombatantState) =>
  combatant.statuses
    .filter((status) => status.effectKind === "barrier")
    .reduce((sum, status) => sum + Math.max(0, status.remainingValue ?? 0), 0);

export const getBuffCount = (combatant: RealtimeCombatantState) =>
  combatant.statuses.filter((status) => status.classification === "buff").length;

export const getDebuffCount = (combatant: RealtimeCombatantState) =>
  combatant.statuses.filter((status) => status.classification === "debuff").length;

const hasEffect = (
  effects: readonly MoveEffect[] | undefined,
  predicate: (effect: MoveEffect) => boolean,
): boolean => (effects ?? []).some((effect) => {
  if (predicate(effect)) return true;
  if (effect.type === "conditional") {
    return hasEffect(effect.effects, predicate) ||
      hasEffect(effect.whenTrue, predicate) ||
      hasEffect(effect.whenFalse, predicate);
  }
  if (effect.type === "randomChoice") return effect.choices.some((choice) => hasEffect(choice, predicate));
  if (effect.type === "randomPick") return effect.pool.some((choice) => hasEffect(choice, predicate));
  if (effect.type === "multiHit") return predicate(effect.damage);
  return false;
});

export const getSkillRuntimeTags = (
  skill: (Partial<MoveDefinition> & RealtimeSkillRuntimeMetadata) | undefined,
): {
  primaryCategory?: RealtimeSkillRuntimeTag;
  tags: RealtimeSkillRuntimeTag[];
} => {
  const tags = new Set<RealtimeSkillRuntimeTag>(skill?.tags ?? []);
  const effects = skill && "effects" in skill ? skill.effects : undefined;
  if (hasEffect(effects, (effect) => effect.type === "healHp" || effect.type === "hpRecovery" || effect.type === "healSp" || effect.type === "spRecovery" || effect.type === "revive")) tags.add("heal");
  if (hasEffect(effects, (effect) => effect.type === "barrier")) tags.add("barrier");
  if (hasEffect(effects, (effect) => effect.type === "statStage" && effect.stages > 0 || effect.type === "nextAttackBoost" || effect.type === "nextAccuracyBoost" || effect.type === "copyBuffs")) tags.add("buff");
  if (hasEffect(effects, (effect) => effect.type === "statStage" && effect.stages < 0 || effect.type === "accuracyModifier" && effect.accuracyDelta < 0 || effect.type === "removeBuff")) tags.add("debuff");
  if (hasEffect(effects, (effect) => effect.type === "multiHit" || effect.type === "repeatMove")) tags.add("multiHit");
  if (hasEffect(effects, (effect) => effect.type === "recoil")) tags.add("risk");
  if (hasEffect(effects, (effect) => effect.type === "damage" && effect.multiplier >= 3.5)) tags.add("heavy");
  const primaryCategory = skill?.primaryCategory ?? tags.values().next().value;
  return { primaryCategory, tags: [...tags] };
};

const modifierAppliesToSkill = (
  modifier: RealtimeBuildModifier,
  skill: RealtimeSkillRuntimeMetadata | undefined,
) => {
  if (!modifier.scope || modifier.scope.type === "all") return true;
  const metadata = getSkillRuntimeTags(skill);
  if (modifier.scope.type === "tag") return metadata.tags.includes(modifier.scope.tag);
  return metadata.primaryCategory === modifier.scope.tag;
};

export const applyRealtimeBuildModifiers = ({
  baseValue,
  combatant,
  kind,
  skill,
}: {
  baseValue: number;
  combatant: RealtimeCombatantState;
  kind: RealtimeBuildModifierKind;
  skill?: RealtimeSkillRuntimeMetadata;
}) => {
  const modifiers = getBuildRuntime(combatant).persistentModifiers
    .filter((modifier) => modifier.kind === kind && modifierAppliesToSkill(modifier, skill));
  const ratio = modifiers
    .filter((modifier) => modifier.valueType === "ratio")
    .reduce((total, modifier) => total + modifier.value, 0);
  const flat = modifiers
    .filter((modifier) => modifier.valueType === "flat")
    .reduce((total, modifier) => total + modifier.value, 0);
  return baseValue * (1 + ratio) + flat;
};

export const consumeMatchingOneShotCharges = ({
  combatant,
  kind,
  skill,
}: {
  combatant: RealtimeCombatantState;
  kind: RealtimeBuildModifierKind;
  skill?: RealtimeSkillRuntimeMetadata;
}): {
  combatant: RealtimeCombatantState;
  modifiers: RealtimeBuildModifier[];
} => {
  const skillTags = getSkillRuntimeTags(skill).tags;
  const modifiers: RealtimeBuildModifier[] = [];
  const buildRuntime = getBuildRuntime(combatant);
  const oneShotCharges = buildRuntime.oneShotCharges.flatMap((charge) => {
    if (charge.modifier.kind !== kind) return [charge];
    if (charge.targetTags && !charge.targetTags.some((tag) => skillTags.includes(tag))) return [charge];
    modifiers.push(charge.modifier);
    const remainingCharges = charge.remainingCharges - 1;
    return remainingCharges > 0 ? [{ ...charge, remainingCharges }] : [];
  });
  return {
    combatant: {
      ...combatant,
      buildRuntime: {
        ...buildRuntime,
        oneShotCharges,
      },
    },
    modifiers,
  };
};

export const incrementBuildCounter = (
  combatant: RealtimeCombatantState,
  counterId: string,
  amount = 1,
  scope: "battle" | "sinceSkillUse" = "battle",
) => ({
    ...combatant,
    buildRuntime: {
      ...getBuildRuntime(combatant),
      counters: {
        ...getBuildRuntime(combatant).counters,
        [counterId]: {
          id: counterId,
          scope,
          value: (getBuildRuntime(combatant).counters[counterId]?.value ?? 0) + amount,
        },
      },
    },
  });

export const resetBuildCounter = (
  combatant: RealtimeCombatantState,
  counterId: string,
) => {
  const buildRuntime = getBuildRuntime(combatant);
  const counters = { ...buildRuntime.counters };
  delete counters[counterId];
  return {
    ...combatant,
    buildRuntime: {
      ...buildRuntime,
      counters,
    },
  };
};

export const resolveBuildResourceValue = ({
  combatant,
  expression,
}: {
  combatant: RealtimeCombatantState;
  expression: RealtimeBuildResourceExpression;
}) => {
  if (expression.type === "hp") return combatant.currentHp;
  if (expression.type === "hpRatio") return combatant.maxHp > 0 ? combatant.currentHp / combatant.maxHp : 0;
  if (expression.type === "sp") return combatant.currentSp;
  if (expression.type === "spRatio") return combatant.maxSp > 0 ? combatant.currentSp / combatant.maxSp : 0;
  if (expression.type === "barrier") return getBarrierValue(combatant);
  if (expression.type === "barrierRatio") return combatant.maxHp > 0 ? getBarrierValue(combatant) / combatant.maxHp : 0;
  if (expression.type === "temperature") return combatant.temperature.value;
  if (expression.type === "absTemperature") return Math.abs(combatant.temperature.value);
  if (expression.type === "heatLevel") return Math.max(0, combatant.temperature.value);
  if (expression.type === "coldLevel") return getColdLevel(combatant);
  if (expression.type === "freeze") return isFrozen(combatant) ? expression.frozenValue ?? 1 : expression.unfrozenValue ?? 0;
  if (expression.type === "seedCount") return combatant.seeds.stacks.length;
  if (expression.type === "buffCount") return getBuffCount(combatant);
  if (expression.type === "debuffCount") return getDebuffCount(combatant);
  return getBuildRuntime(combatant).counters[expression.counterId]?.value ?? 0;
};

export const resolveBuildScalingValue = ({
  combatant,
  expression,
}: {
  combatant: RealtimeCombatantState;
  expression: RealtimeBuildScalingExpression;
}) => {
  const rawUnits = resolveBuildResourceValue({ combatant, expression: expression.resource });
  const units = expression.maxUnits === undefined ? rawUnits : Math.min(rawUnits, expression.maxUnits);
  return (expression.base ?? 0) + units * (expression.multiplierPerUnit ?? expression.flatPerUnit ?? 0);
};

export const consumeBarrier = (
  combatant: RealtimeCombatantState,
  amount: number,
) => {
  let remaining = Math.max(0, amount);
  let actualConsumed = 0;
  const statuses = combatant.statuses.flatMap((status) => {
    if (status.effectKind !== "barrier" || remaining <= 0) return [status];
    const before = Math.max(0, status.remainingValue ?? 0);
    const consumed = Math.min(before, remaining);
    actualConsumed += consumed;
    remaining -= consumed;
    const remainingValue = before - consumed;
    return remainingValue > 0 ? [{ ...status, remainingValue }] : [];
  });
  return {
    combatant: { ...combatant, statuses },
    requested: amount,
    actualConsumed,
  };
};

export const consumeHeat = (
  combatant: RealtimeCombatantState,
  amount: number,
) => {
  const currentHeat = Math.max(0, combatant.temperature.value);
  const actualConsumed = Math.min(currentHeat, Math.max(0, amount));
  return {
    combatant: {
      ...combatant,
      temperature: {
        ...combatant.temperature,
        value: combatant.temperature.value - actualConsumed,
        expiresAtMs: combatant.temperature.value - actualConsumed > 0 ? combatant.temperature.expiresAtMs : undefined,
      },
    },
    requested: amount,
    actualConsumed,
  };
};

export const consumeSeedResource = ({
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
}) => consumeSeeds({
  combatant,
  count,
  nowMs,
  sourceCombatantId,
  sourceSkillId,
});

const hpRatio = (combatant: RealtimeCombatantState) =>
  combatant.maxHp > 0 ? combatant.currentHp / combatant.maxHp : 0;

const barrierRatio = (combatant: RealtimeCombatantState) =>
  combatant.maxHp > 0 ? getBarrierValue(combatant) / combatant.maxHp : 0;

export const applyRealtimeBuildTargetFilter = (
  targets: readonly RealtimeCombatantState[],
  actor: RealtimeCombatantState,
  filter: RealtimeTargetFilter | undefined,
) => targets.filter((target) => {
  if (!filter) return true;
  if (filter.excludeSelf && target.instanceId === actor.instanceId) return false;
  if (filter.living === true && (target.knockedOut || target.currentHp <= 0)) return false;
  if (filter.knockedOut === true && !target.knockedOut && target.currentHp > 0) return false;
  if (filter.foodSystems && filter.foodSystems.length > 0 && !filter.foodSystems.includes(target.foodSystem)) return false;
  if (filter.attributes && filter.attributes.length > 0 && !getEffectiveAttributes(target).some((attribute) => filter.attributes?.includes(attribute))) return false;
  if (filter.hasBuff === true && !hasRealtimeBuff(target)) return false;
  if (filter.hasDebuff === true && !hasRealtimeDebuff(target)) return false;
  if (filter.minHeatLevel !== undefined && Math.max(0, target.temperature.value) < filter.minHeatLevel) return false;
  if (filter.minColdLevel !== undefined && getColdLevel(target) < filter.minColdLevel) return false;
  if (filter.frozen !== undefined && isFrozen(target) !== filter.frozen) return false;
  if (filter.maxHpRatio !== undefined && hpRatio(target) > filter.maxHpRatio) return false;
  if (filter.minSp !== undefined && target.currentSp < filter.minSp) return false;
  if (filter.hasBarrier === true && getBarrierValue(target) <= 0) return false;
  if (filter.minBarrierRatio !== undefined && barrierRatio(target) < filter.minBarrierRatio) return false;
  if (filter.minSeedCount !== undefined && target.seeds.stacks.length < filter.minSeedCount) return false;
  return true;
});

const getBaseTargets = (
  combatants: readonly RealtimeCombatantState[],
  actor: RealtimeCombatantState,
  rule: RealtimeTargetRule,
) => {
  const allies = combatants.filter((combatant) => combatant.side === actor.side);
  const enemies = combatants.filter((combatant) => combatant.side !== actor.side);
  if (rule === "self") return [actor];
  if (rule === "randomOtherAlly") return allies.filter((combatant) => combatant.instanceId !== actor.instanceId);
  if (rule === "randomAlly" || rule === "lowestHpRatioAlly" || rule === "allAllies" || rule === "randomKnockedOutAlly") return allies;
  return enemies;
};

const compareByPriority = (
  priority: RealtimeTargetPriority,
  left: RealtimeCombatantState,
  right: RealtimeCombatantState,
) => {
  if (priority === "lowestHpRatio") return hpRatio(left) - hpRatio(right);
  if (priority === "highestHpRatio") return hpRatio(right) - hpRatio(left);
  if (priority === "lowestBarrierRatio") return barrierRatio(left) - barrierRatio(right);
  if (priority === "highestHeatLevel") return Math.max(0, right.temperature.value) - Math.max(0, left.temperature.value);
  if (priority === "highestAbsTemperature") return Math.abs(right.temperature.value) - Math.abs(left.temperature.value);
  return getDebuffCount(right) - getDebuffCount(left);
};

const pickRandomTie = (
  targets: readonly RealtimeCombatantState[],
  rng: RealtimeRng,
) => targets[Math.floor(rng() * targets.length)];

export const resolveRealtimeTargetQuery = ({
  actor,
  combatants,
  query,
  rng,
}: {
  actor: RealtimeCombatantState;
  combatants: readonly RealtimeCombatantState[];
  query: RealtimeTargetQuery;
  rng: RealtimeRng;
}): FoodInstanceId[] => {
  const baseTargets = getBaseTargets(combatants, actor, query.rule);
  let candidates = applyRealtimeBuildTargetFilter(baseTargets, actor, query.filter);
  const livingDefault = query.filter?.knockedOut === true ? candidates : candidates.filter((target) => target.currentHp > 0 && !target.knockedOut);
  candidates = query.rule === "self" ? candidates : livingDefault;
  if (query.rule === "allEnemies" || query.rule === "allAllies") return candidates.map((target) => target.instanceId);
  if (query.rule === "randomKnockedOutAlly") {
    candidates = applyRealtimeBuildTargetFilter(baseTargets, actor, { ...query.filter, knockedOut: true });
  }
  if (candidates.length < 1) return [];
  if (query.priority) {
    const priority = query.priority;
    const sorted = [...candidates].sort((left, right) => compareByPriority(priority, left, right));
    const bestScore = compareByPriority(priority, sorted[0], sorted[0]);
    const tied = sorted.filter((target) => compareByPriority(priority, sorted[0], target) === bestScore);
    const selected = query.selection === "first" ? tied[0] : pickRandomTie(tied, rng);
    return selected ? [selected.instanceId] : [];
  }
  const selected = query.selection === "first" ? candidates[0] : pickRandomTie(candidates, rng);
  return selected ? [selected.instanceId] : [];
};

export const evaluateRealtimeAutoUseConditions = ({
  actor,
  combatants,
  conditions,
  targetQuery,
  rng,
}: {
  actor: RealtimeCombatantState;
  combatants: readonly RealtimeCombatantState[];
  conditions: readonly RealtimeAutoUseCondition[] | undefined;
  targetQuery: RealtimeTargetQuery;
  rng: RealtimeRng;
}) => (conditions ?? []).every((condition) => {
  if (condition.type === "selfHpRatioAtMost") return hpRatio(actor) <= condition.ratio;
  if (condition.type === "selfSpRatioAtMost") return actor.maxSp > 0 && actor.currentSp / actor.maxSp <= condition.ratio;
  if (condition.type === "validTargetCountAtLeast") return resolveRealtimeTargetQuery({ actor, combatants, query: targetQuery, rng }).length >= condition.count;
  if (condition.type === "woundedAllyCountAtLeast") return combatants.filter((combatant) => combatant.side === actor.side && combatant.currentHp > 0 && combatant.currentHp < combatant.maxHp).length >= condition.count;
  if (condition.type === "partyStatusCountAtLeast") return combatants
    .filter((combatant) => combatant.side === actor.side)
    .reduce((sum, combatant) => sum + combatant.statuses.filter((status) => status.classification === condition.classification).length, 0) >= condition.count;
  if (condition.type === "barrierRatioAtMost") return barrierRatio(actor) <= condition.ratio;
  if (condition.type === "temperatureAtLeast") return actor.temperature.value >= condition.value;
  if (condition.type === "temperatureAtMost") return actor.temperature.value <= condition.value;
  if (condition.type === "seedCountAtLeast") return actor.seeds.stacks.length >= condition.count;
  return (getBuildRuntime(actor).counters[condition.counterId]?.value ?? 0) >= condition.value;
});
