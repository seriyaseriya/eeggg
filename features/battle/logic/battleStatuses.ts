import type {
  BattleCombatantState,
  BattleStatus,
  BattleTimedStatStage,
  MoveEffect,
  ReactiveMoveEffectTrigger,
} from "@/features/battle/types";
import type { FoodAttribute } from "@/features/food/types";
import type { MoveId } from "@/features/game/types/ids";

export type DamageMitigationResult = {
  hpDamage: number;
  barrierAbsorbedDamage: number;
  damageReductionAmount: number;
  nextStatuses: BattleStatus[];
};

export type TurnEndStatusResult = {
  combatant: BattleCombatantState;
  regenerationRecoveredHp: number;
};

const STATUS_DURATION_FIELDS = ["remainingTurns", "remainingHits"] as const;

const getStatuses = (combatant: BattleCombatantState): BattleStatus[] => combatant.statuses ?? [];

const assertRatio = (value: number, label: string) => {
  if (!Number.isFinite(value) || value <= 0 || value > 1) {
    throw new RangeError(`${label} must be greater than 0 and at most 1.`);
  }
};

const assertPositiveInteger = (value: number, label: string) => {
  if (!Number.isInteger(value) || value <= 0) {
    throw new RangeError(`${label} must be a positive integer.`);
  }
};

const createStatusId = (type: BattleStatus["type"], sourceId: string) => `${type}:${sourceId}`;

const isActiveDamageReduction = (
  status: BattleStatus,
): status is Extract<BattleStatus, { type: "damageReduction" }> =>
  status.type === "damageReduction" &&
  (status.remainingTurns === undefined || status.remainingTurns > 0) &&
  (status.remainingHits === undefined || status.remainingHits > 0);

export const createBarrierStatus = ({
  sourceId,
  target,
  hpRatio,
}: {
  sourceId: string;
  target: BattleCombatantState;
  hpRatio: number;
}): Extract<BattleStatus, { type: "barrier" }> => {
  assertRatio(hpRatio, "barrier hpRatio");
  return {
    id: createStatusId("barrier", sourceId),
    type: "barrier",
    remainingValue: Math.max(1, Math.floor(target.maxHp * hpRatio)),
  };
};

export const createDamageReductionStatus = ({
  sourceId,
  ratio,
  durationTurns,
  hitCount,
}: {
  sourceId: string;
  ratio: number;
  durationTurns?: number;
  hitCount?: number;
}): BattleStatus => {
  assertRatio(ratio, "damageReduction ratio");
  if (durationTurns !== undefined) assertPositiveInteger(durationTurns, "damageReduction durationTurns");
  if (hitCount !== undefined) assertPositiveInteger(hitCount, "damageReduction hitCount");
  if (durationTurns === undefined && hitCount === undefined) {
    throw new RangeError("damageReduction requires durationTurns or hitCount.");
  }

  return {
    id: createStatusId("damageReduction", sourceId),
    type: "damageReduction",
    ratio,
    remainingTurns: durationTurns,
    remainingHits: hitCount,
  };
};

export const createRegenerationStatus = ({
  sourceId,
  hpRatio,
  durationTurns,
}: {
  sourceId: string;
  hpRatio: number;
  durationTurns: number;
}): BattleStatus => {
  assertRatio(hpRatio, "regeneration hpRatio");
  assertPositiveInteger(durationTurns, "regeneration durationTurns");
  return {
    id: createStatusId("regeneration", sourceId),
    type: "regeneration",
    hpRatio,
    remainingTurns: durationTurns,
  };
};

export const createNextAttackBoostStatus = ({
  sourceId,
  multiplier,
  durationTurns,
  untilUsed,
}: {
  sourceId: string;
  multiplier: number;
  durationTurns?: number;
  untilUsed?: true;
}): BattleStatus => {
  if (!Number.isFinite(multiplier) || multiplier <= 0) {
    throw new RangeError("nextAttackBoost multiplier must be a positive finite number.");
  }
  if (durationTurns !== undefined) assertPositiveInteger(durationTurns, "nextAttackBoost durationTurns");
  if (durationTurns === undefined && !untilUsed) {
    throw new RangeError("nextAttackBoost requires durationTurns or untilUsed.");
  }

  return {
    id: createStatusId("nextAttackBoost", sourceId),
    type: "nextAttackBoost",
    multiplier,
    remainingTurns: durationTurns,
    untilUsed,
  };
};

export const createNextAccuracyBoostStatus = ({
  sourceId,
  accuracy,
  durationTurns,
  untilUsed,
}: {
  sourceId: string;
  accuracy: number;
  durationTurns?: number;
  untilUsed?: true;
}): BattleStatus => {
  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) {
    throw new RangeError("nextAccuracyBoost accuracy must be between 0 and 100.");
  }
  if (durationTurns !== undefined) assertPositiveInteger(durationTurns, "nextAccuracyBoost durationTurns");
  if (durationTurns === undefined && !untilUsed) {
    throw new RangeError("nextAccuracyBoost requires durationTurns or untilUsed.");
  }

  return {
    id: createStatusId("nextAccuracyBoost", sourceId),
    type: "nextAccuracyBoost",
    accuracy,
    remainingTurns: durationTurns,
    untilUsed,
  };
};

export const createAccuracyModifierStatus = ({
  sourceId,
  accuracyDelta,
  durationTurns,
}: {
  sourceId: string;
  accuracyDelta: number;
  durationTurns: number;
}): BattleStatus => {
  if (!Number.isFinite(accuracyDelta) || accuracyDelta === 0) {
    throw new RangeError("accuracyModifier accuracyDelta must be a non-zero finite number.");
  }
  assertPositiveInteger(durationTurns, "accuracyModifier durationTurns");
  return {
    id: createStatusId("accuracyModifier", sourceId),
    type: "accuracyModifier",
    accuracyDelta,
    remainingTurns: durationTurns,
  };
};

export const createEvasionModifierStatus = ({
  sourceId,
  evasionChanceDelta,
  durationTurns,
}: {
  sourceId: string;
  evasionChanceDelta: number;
  durationTurns: number;
}): BattleStatus => {
  if (!Number.isFinite(evasionChanceDelta) || evasionChanceDelta === 0) {
    throw new RangeError("evasionModifier evasionChanceDelta must be a non-zero finite number.");
  }
  assertPositiveInteger(durationTurns, "evasionModifier durationTurns");
  return {
    id: createStatusId("evasionModifier", sourceId),
    type: "evasionModifier",
    evasionChanceDelta,
    remainingTurns: durationTurns,
  };
};

export const createReactiveMoveEffectStatus = ({
  sourceId,
  moveId,
  trigger,
  effects,
  durationTurns,
}: {
  sourceId: string;
  moveId: MoveId;
  trigger: ReactiveMoveEffectTrigger;
  effects: readonly MoveEffect[];
  durationTurns: number;
}): BattleStatus => {
  if (trigger !== "afterEvade") {
    throw new RangeError(`Unsupported reactive trigger: ${String(trigger)}.`);
  }
  if (!Array.isArray(effects) || effects.length < 1) {
    throw new RangeError("Reactive MoveEffect status requires at least one nested effect.");
  }
  assertPositiveInteger(durationTurns, "reactive durationTurns");
  return {
    id: createStatusId("reactiveMoveEffect", `${sourceId}:${trigger}`),
    type: "reactiveMoveEffect",
    trigger,
    moveId,
    effects: [...effects],
    remainingTurns: durationTurns,
  };
};

export const createAttributeChangeStatus = ({
  sourceId,
  attribute,
  durationTurns,
}: {
  sourceId: string;
  attribute: FoodAttribute;
  durationTurns: number;
}): BattleStatus => {
  assertPositiveInteger(durationTurns, "attribute change durationTurns");
  return {
    id: createStatusId("attributeChange", sourceId),
    type: "attributeChange",
    attribute,
    remainingTurns: durationTurns,
  };
};

export const upsertBattleStatus = (
  combatant: BattleCombatantState,
  status: BattleStatus,
): BattleCombatantState => ({
  ...combatant,
  statuses: [...getStatuses(combatant).filter((current) => current.id !== status.id), status],
});

export const updateBattleCombatant = (
  combatant: BattleCombatantState,
  update: (combatant: BattleCombatantState) => BattleCombatantState,
) => update(combatant);

export const applyDamageMitigation = (
  defender: BattleCombatantState,
  rawDamage: number,
): DamageMitigationResult => {
  assertPositiveInteger(rawDamage, "raw damage");

  let damageAfterReduction = rawDamage;
  const statusesAfterHitCount = getStatuses(defender)
    .map((status) => {
      if (!isActiveDamageReduction(status)) return status;
      damageAfterReduction = Math.max(1, Math.round(damageAfterReduction * (1 - status.ratio)));
      if (status.remainingHits === undefined) return status;
      return {
        ...status,
        remainingHits: status.remainingHits - 1,
      };
    })
    .filter((status) => {
      if (status.type !== "damageReduction") return true;
      return (
        (status.remainingTurns === undefined || status.remainingTurns > 0) &&
        (status.remainingHits === undefined || status.remainingHits > 0)
      );
    });

  const damageReductionAmount = rawDamage - damageAfterReduction;
  let remainingDamage = damageAfterReduction;
  let barrierAbsorbedDamage = 0;
  const nextStatuses = statusesAfterHitCount.flatMap((status): BattleStatus[] => {
    if (status.type !== "barrier" || remainingDamage <= 0) return [status];
    const absorbed = Math.min(status.remainingValue, remainingDamage);
    barrierAbsorbedDamage += absorbed;
    remainingDamage -= absorbed;
    const nextRemainingValue = status.remainingValue - absorbed;
    return nextRemainingValue > 0 ? [{ ...status, remainingValue: nextRemainingValue }] : [];
  });

  return {
    hpDamage: remainingDamage,
    barrierAbsorbedDamage,
    damageReductionAmount,
    nextStatuses,
  };
};

export const getNextAttackBoostMultiplier = (attacker: BattleCombatantState) =>
  getStatuses(attacker)
    .filter((status): status is Extract<BattleStatus, { type: "nextAttackBoost" }> =>
      status.type === "nextAttackBoost",
    )
    .reduce((multiplier, status) => multiplier * status.multiplier, 1);

export const consumeNextAttackBoostStatuses = (attacker: BattleCombatantState): BattleCombatantState => ({
  ...attacker,
  statuses: getStatuses(attacker).filter((status) => status.type !== "nextAttackBoost"),
});

export const getNextAccuracyOverride = (attacker: BattleCombatantState) => {
  const accuracies = getStatuses(attacker)
    .filter((status): status is Extract<BattleStatus, { type: "nextAccuracyBoost" }> =>
      status.type === "nextAccuracyBoost",
    )
    .map((status) => status.accuracy);
  if (accuracies.length < 1) return undefined;
  return Math.max(...accuracies);
};

export const getAccuracyDelta = (attacker: BattleCombatantState) =>
  getStatuses(attacker)
    .filter((status): status is Extract<BattleStatus, { type: "accuracyModifier" }> =>
      status.type === "accuracyModifier",
    )
    .reduce((delta, status) => delta + status.accuracyDelta, 0);

export const getEvasionChanceDelta = (defender: BattleCombatantState) =>
  getStatuses(defender)
    .filter((status): status is Extract<BattleStatus, { type: "evasionModifier" }> =>
      status.type === "evasionModifier",
    )
    .reduce((delta, status) => delta + status.evasionChanceDelta, 0);

export const consumeNextAccuracyBoostStatuses = (attacker: BattleCombatantState): BattleCombatantState => ({
  ...attacker,
  statuses: getStatuses(attacker).filter((status) => status.type !== "nextAccuracyBoost"),
});

const isNegativeStage = (stage: BattleTimedStatStage) => stage.stage < 0;
const isPositiveStage = (stage: BattleTimedStatStage) => stage.stage > 0;

export const cleanseBattleCombatant = (
  combatant: BattleCombatantState,
  mode: "one" | "all",
): BattleCombatantState => {
  const cleanseAttack = isNegativeStage(combatant.statStages.attack);
  const cleanseDefense = mode === "all"
    ? isNegativeStage(combatant.statStages.defense)
    : !cleanseAttack && isNegativeStage(combatant.statStages.defense);

  const cleanseStatusTypes = new Set<BattleStatus["type"]>(["accuracyModifier", "evasionModifier"]);
  const negativeStatuses = getStatuses(combatant).filter((status) => cleanseStatusTypes.has(status.type));
  const shouldCleanseStatus = mode === "all" ? negativeStatuses : negativeStatuses.slice(0, cleanseAttack || cleanseDefense ? 0 : 1);

  if (!cleanseAttack && !cleanseDefense && shouldCleanseStatus.length === 0) return combatant;

  return {
    ...combatant,
    statStages: {
      attack: cleanseAttack
        ? {
            stage: 0,
            remainingTurns: 0,
          }
        : combatant.statStages.attack,
      defense: cleanseDefense
        ? {
            stage: 0,
            remainingTurns: 0,
          }
        : combatant.statStages.defense,
    },
    statuses: getStatuses(combatant).filter((status) => !shouldCleanseStatus.some((cleanseStatus) => cleanseStatus.id === status.id)),
  };
};

export const removeBattleCombatantBuffs = (
  combatant: BattleCombatantState,
  mode: "one" | "all",
): BattleCombatantState => {
  const removeAttack = isPositiveStage(combatant.statStages.attack);
  const removeDefense =
    mode === "all"
      ? isPositiveStage(combatant.statStages.defense)
      : !removeAttack && isPositiveStage(combatant.statStages.defense);
  if (!removeAttack && !removeDefense) return combatant;

  return {
    ...combatant,
    statStages: {
      ...combatant.statStages,
      attack: removeAttack ? { stage: 0, remainingTurns: 0 } : combatant.statStages.attack,
      defense: removeDefense ? { stage: 0, remainingTurns: 0 } : combatant.statStages.defense,
    },
  };
};

const decrementTimedStatus = (status: BattleStatus): BattleStatus | null => {
  if (!STATUS_DURATION_FIELDS.some((field) => field in status)) return status;
  if ("remainingTurns" in status && status.remainingTurns !== undefined) {
    const nextRemainingTurns = status.remainingTurns - 1;
    if (nextRemainingTurns <= 0) return null;
    return {
      ...status,
      remainingTurns: nextRemainingTurns,
    } as BattleStatus;
  }
  return status;
};

export const updateCombatantStatusesForTurnEnd = (
  combatant: BattleCombatantState,
): TurnEndStatusResult => {
  const currentStatuses = getStatuses(combatant);
  if (currentStatuses.length === 0) {
    return {
      combatant,
      regenerationRecoveredHp: 0,
    };
  }

  if (combatant.rest.isResting) {
    return {
      combatant: {
        ...combatant,
        statuses: currentStatuses.map(decrementTimedStatus).filter(Boolean) as BattleStatus[],
      },
      regenerationRecoveredHp: 0,
    };
  }

  let regenerationRecoveredHp = 0;
  const statuses = currentStatuses;
  let runningHp = combatant.currentHp;
  for (const status of statuses) {
    if (status.type !== "regeneration") continue;
    const recovery = Math.floor(combatant.maxHp * status.hpRatio);
    const nextHp = Math.min(combatant.maxHp, runningHp + recovery);
    regenerationRecoveredHp += nextHp - runningHp;
    runningHp = nextHp;
  }

  return {
    combatant: {
      ...combatant,
      currentHp: runningHp,
      statuses: statuses.map(decrementTimedStatus).filter(Boolean) as BattleStatus[],
    },
    regenerationRecoveredHp,
  };
};

export const reviveCombatant = (
  combatant: BattleCombatantState,
  hpRatio: number,
): BattleCombatantState => {
  assertRatio(hpRatio, "revive hpRatio");
  if (!combatant.rest.isResting && combatant.currentHp > 0) return combatant;
  return {
    ...combatant,
    currentHp: Math.max(1, Math.floor(combatant.maxHp * hpRatio)),
    rest: {
      isResting: false,
      remainingTurns: 0,
    },
  };
};

export const getCombatantStatuses = getStatuses;

export const getEffectiveAttributes = (combatant: BattleCombatantState) => {
  const attributeChange = [...getStatuses(combatant)]
    .reverse()
    .find((status): status is Extract<BattleStatus, { type: "attributeChange" }> => status.type === "attributeChange");
  return attributeChange ? [attributeChange.attribute] : combatant.attributes;
};

export const getReactiveStatuses = (
  combatant: BattleCombatantState,
  trigger: ReactiveMoveEffectTrigger,
) =>
  getStatuses(combatant).filter(
    (status): status is Extract<BattleStatus, { type: "reactiveMoveEffect" }> =>
      status.type === "reactiveMoveEffect" && status.trigger === trigger,
  );
