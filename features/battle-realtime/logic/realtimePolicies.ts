import type { RealtimeCombatantState } from "@/features/battle-realtime/types";

const LEGACY_DURATION_SECONDS_BY_TURNS = new Map<number, number>([
  [1, 3],
  [3, 10],
]);

export const convertLegacyDurationTurnsToSeconds = (durationTurns: number): number => {
  const seconds = LEGACY_DURATION_SECONDS_BY_TURNS.get(durationTurns);
  if (seconds === undefined) {
    throw new RangeError(`Unsupported legacy durationTurns for realtime conversion: ${durationTurns}.`);
  }
  return seconds;
};

export const convertLegacyDurationTurnsToMs = (durationTurns: number): number =>
  convertLegacyDurationTurnsToSeconds(durationTurns) * 1000;

export const convertProvisionalCooldownTurnsToMs = (cooldownTurns: number): number => {
  if (!Number.isInteger(cooldownTurns) || cooldownTurns <= 0) {
    throw new RangeError(`Invalid provisional cooldownTurns: ${cooldownTurns}.`);
  }
  return cooldownTurns * 3000;
};

export const shouldTickIndividualMoveCooldownWhileKnockedOut = () => false;

export const extendSameSourceRealtimeStatusDuration = ({
  currentRemainingMs,
  addedDurationMs,
}: {
  currentRemainingMs: number;
  addedDurationMs: number;
}) => currentRemainingMs + addedDurationMs;

export const getEffectiveDamageReductionRatio = (
  combatant: RealtimeCombatantState,
) => {
  const remainingDamageRatio = combatant.statuses
    .filter((status) => status.effectKind === "damageReduction")
    .reduce((product, status) => {
      const ratio = status.value?.value ?? 0;
      if (!Number.isFinite(ratio) || ratio < 0 || ratio > 1) {
        throw new RangeError(`Invalid realtime damageReduction ratio: ${ratio}.`);
      }
      return product * (1 - ratio);
    }, 1);
  return 1 - remainingDamageRatio;
};
