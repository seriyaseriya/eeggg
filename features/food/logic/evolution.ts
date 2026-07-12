import type { EvolutionRule } from "@/features/cooking/types";
import type { EvolutionRuleId, FoodId } from "@/features/game/types/ids";

const MIN_EVOLUTION_LEVEL = 1;
const MAX_EVOLUTION_LEVEL = 30;

export type EvolutionCandidate = {
  ruleId: EvolutionRuleId;
  fromFoodId: FoodId;
  toFoodId: FoodId;
  requiredLevel: number;
  canCancel: boolean;
};

export type EvolutionCandidateInput = {
  foodId: FoodId;
  currentLevel: number;
  evolutionRules: readonly EvolutionRule[];
};

export type NewlyUnlockedEvolutionCandidateInput = {
  foodId: FoodId;
  previousLevel: number;
  nextLevel: number;
  evolutionRules: readonly EvolutionRule[];
};

const assertEvolutionLevel = (level: number, label: string) => {
  if (!Number.isInteger(level) || level < MIN_EVOLUTION_LEVEL || level > MAX_EVOLUTION_LEVEL) {
    throw new RangeError(`${label} must be an integer from ${MIN_EVOLUTION_LEVEL} to ${MAX_EVOLUTION_LEVEL}.`);
  }
};

const evolutionCandidateKey = (candidate: Pick<EvolutionCandidate, "fromFoodId" | "toFoodId" | "requiredLevel">) =>
  `${candidate.fromFoodId}:${candidate.toFoodId}:${candidate.requiredLevel}`;

const toEvolutionCandidate = (rule: EvolutionRule): EvolutionCandidate => ({
  ruleId: rule.id,
  fromFoodId: rule.fromFoodId,
  toFoodId: rule.toFoodId,
  requiredLevel: rule.requiredLevel,
  canCancel: rule.canCancel,
});

const sortEvolutionCandidates = (candidates: EvolutionCandidate[]) =>
  [...candidates].sort((left, right) => {
    if (left.requiredLevel !== right.requiredLevel) return left.requiredLevel - right.requiredLevel;
    return String(left.toFoodId).localeCompare(String(right.toFoodId));
  });

const dedupeEvolutionCandidates = (candidates: EvolutionCandidate[]) => {
  const uniqueCandidates = new Map<string, EvolutionCandidate>();

  for (const candidate of candidates) {
    const key = evolutionCandidateKey(candidate);
    if (!uniqueCandidates.has(key)) uniqueCandidates.set(key, candidate);
  }

  return [...uniqueCandidates.values()];
};

export const getAvailableEvolutionCandidates = ({
  foodId,
  currentLevel,
  evolutionRules,
}: EvolutionCandidateInput): EvolutionCandidate[] => {
  assertEvolutionLevel(currentLevel, "currentLevel");

  const candidates = evolutionRules
    .filter((rule) => rule.fromFoodId === foodId && currentLevel >= rule.requiredLevel)
    .map(toEvolutionCandidate);

  return sortEvolutionCandidates(dedupeEvolutionCandidates(candidates));
};

export const getNewlyUnlockedEvolutionCandidates = ({
  foodId,
  previousLevel,
  nextLevel,
  evolutionRules,
}: NewlyUnlockedEvolutionCandidateInput): EvolutionCandidate[] => {
  assertEvolutionLevel(previousLevel, "previousLevel");
  assertEvolutionLevel(nextLevel, "nextLevel");

  if (previousLevel >= nextLevel) return [];

  const candidates = evolutionRules
    .filter(
      (rule) =>
        rule.fromFoodId === foodId && previousLevel < rule.requiredLevel && rule.requiredLevel <= nextLevel,
    )
    .map(toEvolutionCandidate);

  return sortEvolutionCandidates(dedupeEvolutionCandidates(candidates));
};
