import type { BattleCombatantState, MoveDefinition } from "@/features/battle/types";
import type { MoveId } from "@/features/game/types/ids";

export type MoveRuntimeState = NonNullable<BattleCombatantState["moveRuntime"]>[MoveId];

const DEFAULT_MOVE_RUNTIME_STATE = {
  useCount: 0,
  cooldownRemainingTurns: 0,
  cooldownStartedThisTurn: false,
  usedThisBattle: false,
} satisfies NonNullable<MoveRuntimeState>;

export const getMoveRuntimeState = (
  combatant: BattleCombatantState,
  moveId: MoveId,
): NonNullable<MoveRuntimeState> => ({
  ...DEFAULT_MOVE_RUNTIME_STATE,
  ...(combatant.moveRuntime?.[moveId] ?? {}),
});

export const getMoveUnavailableReason = (
  combatant: BattleCombatantState,
  move: MoveDefinition,
): "sp" | "oncePerBattle" | "cooldown" | null => {
  if (combatant.currentSp < move.spCost) return "sp";

  const runtime = getMoveRuntimeState(combatant, move.id);
  if (move.oncePerBattle === true && runtime.usedThisBattle) return "oncePerBattle";
  if (runtime.cooldownRemainingTurns > 0) return "cooldown";

  return null;
};

export const canUseMove = (combatant: BattleCombatantState, move: MoveDefinition) =>
  getMoveUnavailableReason(combatant, move) === null;

export const getUsageScaledDamageMultiplier = (
  combatant: BattleCombatantState,
  move: MoveDefinition,
  baseMultiplier: number,
) => {
  const scaling = move.usageScaling;
  if (!scaling) return baseMultiplier;
  if (scaling.property !== "damageMultiplier") {
    throw new RangeError(`Unsupported usageScaling property: ${String(scaling.property)}.`);
  }
  if (!Number.isFinite(scaling.perUse) || scaling.perUse <= 0) {
    throw new RangeError("usageScaling.perUse must be a positive finite number.");
  }
  if (!Number.isFinite(scaling.max) || scaling.max < baseMultiplier) {
    throw new RangeError("usageScaling.max must be greater than or equal to the base multiplier.");
  }

  const runtime = getMoveRuntimeState(combatant, move.id);
  return Math.min(scaling.max, baseMultiplier + runtime.useCount * scaling.perUse);
};

export const recordMoveUse = (
  combatant: BattleCombatantState,
  move: MoveDefinition,
): BattleCombatantState => {
  const runtime = getMoveRuntimeState(combatant, move.id);
  return {
    ...combatant,
    moveRuntime: {
      ...(combatant.moveRuntime ?? {}),
      [move.id]: {
        useCount: runtime.useCount + 1,
        cooldownRemainingTurns: move.cooldownTurns ?? runtime.cooldownRemainingTurns,
        cooldownStartedThisTurn: move.cooldownTurns === undefined ? runtime.cooldownStartedThisTurn : true,
        usedThisBattle: true,
      },
    },
  };
};

export const decrementMoveCooldowns = (combatant: BattleCombatantState): BattleCombatantState => {
  const entries = Object.entries(combatant.moveRuntime ?? {});
  if (entries.length < 1) return combatant;

  let changed = false;
  const nextRuntime: NonNullable<BattleCombatantState["moveRuntime"]> = {};
  for (const [moveId, runtime] of entries) {
    const cooldownStartedThisTurn = runtime?.cooldownStartedThisTurn === true;
    const nextCooldown = cooldownStartedThisTurn
      ? (runtime?.cooldownRemainingTurns ?? 0)
      : Math.max(0, (runtime?.cooldownRemainingTurns ?? 0) - 1);
    changed ||= nextCooldown !== (runtime?.cooldownRemainingTurns ?? 0);
    changed ||= cooldownStartedThisTurn;
    nextRuntime[moveId as MoveId] = {
      useCount: runtime?.useCount ?? 0,
      cooldownRemainingTurns: nextCooldown,
      cooldownStartedThisTurn: false,
      usedThisBattle: runtime?.usedThisBattle ?? false,
    };
  }

  return changed
    ? {
        ...combatant,
        moveRuntime: nextRuntime,
      }
    : combatant;
};
