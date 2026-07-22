import type { BattleLogViewModelEntry } from "@/features/battle/types";

const assertNonNegativeInteger = (label: string, value: number) => {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative integer.`);
  }
};

export const getVisibleBattleLogs = (
  logs: readonly BattleLogViewModelEntry[],
  visibleLogCount: number,
  limit = 3,
): BattleLogViewModelEntry[] => {
  assertNonNegativeInteger("Visible battle log count", visibleLogCount);
  assertNonNegativeInteger("Visible battle log limit", limit);

  if (limit === 0 || visibleLogCount === 0) return [];

  return logs.slice(0, Math.min(visibleLogCount, logs.length)).slice(-limit);
};

export const getCurrentVisibleBattleLog = (
  logs: readonly BattleLogViewModelEntry[],
  visibleLogCount: number,
): BattleLogViewModelEntry | undefined => {
  assertNonNegativeInteger("Visible battle log count", visibleLogCount);

  if (visibleLogCount === 0) return undefined;
  return logs[Math.min(visibleLogCount, logs.length) - 1];
};

export const getNextVisibleLogCount = (currentVisibleLogCount: number, totalLogCount: number): number => {
  assertNonNegativeInteger("Current visible battle log count", currentVisibleLogCount);
  assertNonNegativeInteger("Total battle log count", totalLogCount);

  if (currentVisibleLogCount >= totalLogCount) return totalLogCount;
  return currentVisibleLogCount + 1;
};

export const hasPendingBattleLogs = (visibleLogCount: number, totalLogCount: number): boolean => {
  assertNonNegativeInteger("Visible battle log count", visibleLogCount);
  assertNonNegativeInteger("Total battle log count", totalLogCount);

  return visibleLogCount < totalLogCount;
};

export const normalizeVisibleLogCount = (visibleLogCount: number, totalLogCount: number): number => {
  assertNonNegativeInteger("Visible battle log count", visibleLogCount);
  assertNonNegativeInteger("Total battle log count", totalLogCount);

  return Math.min(visibleLogCount, totalLogCount);
};
