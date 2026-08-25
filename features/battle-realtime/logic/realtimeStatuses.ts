import type {
  RealtimeBattleState,
  RealtimeCombatantState,
  RealtimeStatus,
  RealtimeStatusEffectKind,
  RealtimeStatusValue,
} from "@/features/battle-realtime/types";
import { extendSameSourceRealtimeStatusDuration } from "@/features/battle-realtime/logic/realtimePolicies";

const finite = (value: number, label: string) => {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${label} must be a finite number.`);
  }
};

export const createRealtimeStatusId = ({
  sourceSkillId,
  effectKind,
  effectIndex,
}: {
  sourceSkillId: string;
  effectKind: RealtimeStatusEffectKind;
  effectIndex?: number;
}) => [sourceSkillId, effectKind, effectIndex ?? 0].join(":");

export const extendSameSourceStatusDuration = ({
  currentRemainingMs,
  addedDurationMs,
}: {
  currentRemainingMs: number;
  addedDurationMs: number;
}) => {
  finite(currentRemainingMs, "currentRemainingMs");
  finite(addedDurationMs, "addedDurationMs");
  if (currentRemainingMs < 0 || addedDurationMs <= 0) {
    throw new RangeError("Realtime status duration values are out of range.");
  }
  return extendSameSourceRealtimeStatusDuration({ currentRemainingMs, addedDurationMs });
};

export const upsertRealtimeStatus = ({
  combatant,
  status,
}: {
  combatant: RealtimeCombatantState;
  status: RealtimeStatus;
}): {
  combatant: RealtimeCombatantState;
  event:
    | { type: "applied"; statusId: string }
    | {
        type: "extended";
        statusId: string;
        previousRemainingMs: number;
        nextRemainingMs: number;
      };
} => {
  const existing = combatant.statuses.find((candidate) => candidate.id === status.id);
  if (!existing) {
    return {
      combatant: {
        ...combatant,
        statuses: [...combatant.statuses, status],
      },
      event: {
        type: "applied",
        statusId: status.id,
      },
    };
  }

  if (
    existing.durationMode === "battlePersistent" ||
    status.durationMode === "battlePersistent" ||
    existing.remainingMs === undefined ||
    status.remainingMs === undefined
  ) {
    return {
      combatant: {
        ...combatant,
        statuses: combatant.statuses.map((candidate) =>
          candidate.id === status.id ? { ...status, remainingMs: existing.remainingMs } : candidate,
        ),
      },
      event: {
        type: "extended",
        statusId: status.id,
        previousRemainingMs: existing.remainingMs ?? 0,
        nextRemainingMs: existing.remainingMs ?? 0,
      },
    };
  }

  const nextRemainingMs = extendSameSourceStatusDuration({
    currentRemainingMs: existing.remainingMs,
    addedDurationMs: status.remainingMs,
  });

  return {
    combatant: {
      ...combatant,
      statuses: combatant.statuses.map((candidate) =>
        candidate.id === status.id
          ? {
              ...status,
              remainingMs: nextRemainingMs,
            }
          : candidate,
      ),
    },
    event: {
      type: "extended",
      statusId: status.id,
      previousRemainingMs: existing.remainingMs,
      nextRemainingMs,
    },
  };
};

export const clearTemporaryRealtimeStatusesOnKnockout = (
  combatant: RealtimeCombatantState,
): RealtimeCombatantState => ({
  ...combatant,
  statuses: combatant.statuses.filter((status) => status.durationMode === "battlePersistent"),
});

export const tickRealtimeStatuses = (
  state: RealtimeBattleState,
  deltaMs: number,
): RealtimeBattleState => {
  if (deltaMs <= 0) return state;

  const expiredEvents: RealtimeBattleState["events"] = [];
  const tickEvents: RealtimeBattleState["events"] = [];
  const tickLogs: RealtimeBattleState["battleLogs"] = [];
  const combatants = state.combatants.map((combatant) => {
    const nextStatuses: RealtimeStatus[] = [];
    let nextHp = combatant.currentHp;
    let nextSp = combatant.currentSp;

    for (const status of combatant.statuses) {
      let nextStatus = status;
      if (
        status.effectKind === "regeneration" &&
        !combatant.knockedOut &&
        combatant.currentHp > 0 &&
        status.tickIntervalMs !== undefined &&
        status.tickIntervalMs > 0
      ) {
        let accumulator = (status.tickAccumulatorMs ?? 0) + deltaMs;
        let recoveredHp = 0;
        let recoveredSp = 0;
        let tickCount = 0;
        while (accumulator >= status.tickIntervalMs && tickCount < 20) {
          accumulator -= status.tickIntervalMs;
          tickCount += 1;
          const beforeHp = nextHp;
          const beforeSp = nextSp;
          if (status.hpRatio !== undefined) {
            nextHp = Math.min(combatant.maxHp, nextHp + Math.max(1, Math.round(combatant.maxHp * status.hpRatio)));
          }
          if (status.spRatio !== undefined) {
            nextSp = Math.min(combatant.maxSp, nextSp + Math.max(1, Math.round(combatant.maxSp * status.spRatio)));
          }
          recoveredHp += nextHp - beforeHp;
          recoveredSp += nextSp - beforeSp;
        }
        if (recoveredHp > 0 || recoveredSp > 0) {
          tickEvents.push({
            type: "realtimeRegenerationTick",
            targetId: combatant.instanceId,
            statusId: status.id,
            recoveredHp,
            recoveredSp,
          });
          if (recoveredHp > 0) {
            tickLogs.push({
              type: "regeneration-heal",
              targetId: combatant.instanceId,
              value: recoveredHp,
            });
          }
          if (recoveredSp > 0) {
            tickLogs.push({
              type: "sp-recovered",
              targetId: combatant.instanceId,
              value: recoveredSp,
            });
          }
        }
        nextStatus = {
          ...status,
          tickAccumulatorMs: accumulator,
        };
      }

      if (status.durationMode === "battlePersistent" || status.remainingMs === undefined) {
        nextStatuses.push(nextStatus);
        continue;
      }

      const nextRemainingMs = (status.remainingMs ?? 0) - deltaMs;
      if (nextRemainingMs > 0) {
        nextStatuses.push({
          ...nextStatus,
          remainingMs: nextRemainingMs,
        });
        continue;
      }

      expiredEvents.push({
        type: "realtimeStatusExpired",
        targetId: combatant.instanceId,
        statusId: status.id,
      });
    }

    return {
      ...combatant,
      currentHp: nextHp,
      currentSp: nextSp,
      statuses: nextStatuses,
    };
  });

  return {
    ...state,
    combatants,
    battleLogs: [...state.battleLogs, ...tickLogs],
    events: [...state.events, ...tickEvents, ...expiredEvents],
    actionEvents: [...state.actionEvents, ...tickEvents, ...expiredEvents],
  };
};

const statusValueToNumber = (value: RealtimeStatusValue) => value.value;

const sumStatusValues = (
  combatant: RealtimeCombatantState,
  effectKind: RealtimeStatusEffectKind,
) =>
  combatant.statuses
    .filter((status) => status.effectKind === effectKind)
    .reduce((total, status) => total + (status.value ? statusValueToNumber(status.value) : 0), 0);

export const getEffectiveAttack = (combatant: RealtimeCombatantState) =>
  Math.max(1, combatant.attack * (1 + sumStatusValues(combatant, "attackModifier")));

export const getEffectiveDefense = (combatant: RealtimeCombatantState) =>
  Math.max(1, combatant.defense * (1 + sumStatusValues(combatant, "defenseModifier")));

export const getAccuracyModifier = (combatant: RealtimeCombatantState) =>
  sumStatusValues(combatant, "accuracyModifier");

export const getEvasionModifier = (combatant: RealtimeCombatantState) =>
  sumStatusValues(combatant, "evasionModifier");

export const getNormalAttackDamageMultiplier = (combatant: RealtimeCombatantState) =>
  Math.max(0, 1 + sumStatusValues(combatant, "normalAttackDamageModifier"));

export const getNormalAttackCooldownModifierSeconds = (combatant: RealtimeCombatantState) =>
  sumStatusValues(combatant, "normalAttackCooldownModifier");

export const getMoveCooldownModifierSeconds = (combatant: RealtimeCombatantState) =>
  sumStatusValues(combatant, "moveCooldownModifier");

export const getSpCostModifier = (combatant: RealtimeCombatantState) =>
  Math.trunc(sumStatusValues(combatant, "spCostModifier"));

export const getEffectiveSpCost = (
  combatant: RealtimeCombatantState,
  baseSpCost: number,
) => Math.max(0, baseSpCost + getSpCostModifier(combatant));

export const getEffectiveAttributes = (combatant: RealtimeCombatantState) => {
  const attributeStatus = [...combatant.statuses]
    .reverse()
    .find((status) => status.effectKind === "attributeChange" && status.attribute !== undefined);
  return attributeStatus?.attribute ? [attributeStatus.attribute] : combatant.attributes;
};

export const hasRealtimeBuff = (combatant: RealtimeCombatantState) =>
  combatant.statuses.some((status) => status.classification === "buff" && status.durationMode === "temporary") ||
  combatant.statStages.attack.stage > 0 ||
  combatant.statStages.defense.stage > 0;

export const hasRealtimeDebuff = (combatant: RealtimeCombatantState) =>
  combatant.statuses.some((status) => status.classification === "debuff" && status.durationMode === "temporary") ||
  combatant.statStages.attack.stage < 0 ||
  combatant.statStages.defense.stage < 0;

export const removeRealtimeDebuffs = (
  combatant: RealtimeCombatantState,
  mode: "one" | "all",
): {
  combatant: RealtimeCombatantState;
  changed: boolean;
} => {
  let remaining = mode === "all" ? Number.POSITIVE_INFINITY : 1;
  let changed = false;
  const nextStatStages = { ...combatant.statStages };

  for (const stat of ["attack", "defense"] as const) {
    if (remaining <= 0) break;
    if (nextStatStages[stat].stage < 0) {
      nextStatStages[stat] = { stage: 0 };
      remaining -= 1;
      changed = true;
    }
  }

  const nextStatuses = combatant.statuses.filter((status) => {
    if (remaining <= 0) return true;
    if (status.classification !== "debuff" || status.durationMode !== "temporary") return true;
    remaining -= 1;
    changed = true;
    return false;
  });

  return {
    combatant: {
      ...combatant,
      statStages: nextStatStages,
      statuses: nextStatuses,
    },
    changed,
  };
};

export const removeRealtimeBuffs = (
  combatant: RealtimeCombatantState,
  mode: "one" | "all",
): {
  combatant: RealtimeCombatantState;
  changed: boolean;
} => {
  let remaining = mode === "all" ? Number.POSITIVE_INFINITY : 1;
  let changed = false;
  const nextStatStages = { ...combatant.statStages };

  for (const stat of ["attack", "defense"] as const) {
    if (remaining <= 0) break;
    if (nextStatStages[stat].stage > 0) {
      nextStatStages[stat] = { stage: 0 };
      remaining -= 1;
      changed = true;
    }
  }

  const nextStatuses = combatant.statuses.filter((status) => {
    if (remaining <= 0) return true;
    if (status.classification !== "buff" || status.durationMode !== "temporary") return true;
    remaining -= 1;
    changed = true;
    return false;
  });

  return {
    combatant: {
      ...combatant,
      statStages: nextStatStages,
      statuses: nextStatuses,
    },
    changed,
  };
};

export const getCopyableRealtimeBuffs = (combatant: RealtimeCombatantState) =>
  combatant.statuses.filter((status) => status.classification === "buff" && status.durationMode === "temporary");
