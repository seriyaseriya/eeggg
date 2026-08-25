export type RandomSource = () => number;

const validateRandomValue = (randomValue: number) => {
  if (!Number.isFinite(randomValue) || randomValue < 0 || randomValue >= 1) {
    throw new RangeError(`Random value must be 0 <= value < 1: ${randomValue}.`);
  }
};

export const resolveWeightedExplorationEvent = <T extends { weight: number }>({
  entries,
  randomValue,
}: {
  entries: readonly T[];
  randomValue: number;
}): T => {
  validateRandomValue(randomValue);
  const totalWeight = entries.reduce((sum, entry) => {
    if (!Number.isFinite(entry.weight) || entry.weight <= 0) {
      throw new RangeError("Exploration event weight must be positive.");
    }
    return sum + entry.weight;
  }, 0);
  if (totalWeight <= 0) throw new RangeError("Exploration event table has no positive weights.");

  const threshold = randomValue * totalWeight;
  let cursor = 0;
  for (const entry of entries) {
    cursor += entry.weight;
    if (threshold < cursor) return entry;
  }

  const fallbackEntry = entries[entries.length - 1];
  if (!fallbackEntry) throw new RangeError("Exploration event table is empty.");
  return fallbackEntry;
};
