import type { FoodInstance } from "@/features/food/types";
import type { SkillId } from "@/features/game/types/ids";
import { resolveLegacySkillIdAlias } from "@/features/skills/logic/legacySkillIdMapping";
import { getSkillDefinition } from "@/features/skills/logic/skillDefinitions";

export const MAX_EQUIPPED_SKILL_COUNT = 4;

export type SkillEquipmentValidationIssue =
  | { type: "tooMany"; count: number; max: number }
  | { type: "duplicate"; skillId: SkillId }
  | { type: "unknown"; skillId: SkillId }
  | { type: "unlearned"; skillId: SkillId };

const appendUniqueSkillId = (result: SkillId[], skillId: SkillId) => {
  if (!result.includes(skillId)) result.push(skillId);
};

export const getKnownSkillIds = (foodInstance: Pick<FoodInstance, "knownMoveIds" | "knownBenefitIds">): SkillId[] => {
  const result: SkillId[] = [];
  for (const knownMoveId of foodInstance.knownMoveIds as SkillId[]) {
    appendUniqueSkillId(result, resolveLegacySkillIdAlias(knownMoveId));
  }
  for (const knownBenefitId of foodInstance.knownBenefitIds) {
    appendUniqueSkillId(result, resolveLegacySkillIdAlias(knownBenefitId));
  }
  return result;
};

export const getSkillEquipmentValidationIssues = ({
  equippedSkillIds,
  knownSkillIds,
}: {
  equippedSkillIds: readonly SkillId[];
  knownSkillIds: readonly SkillId[];
}): SkillEquipmentValidationIssue[] => {
  const issues: SkillEquipmentValidationIssue[] = [];
  const known = new Set(knownSkillIds);
  const seen = new Set<SkillId>();

  if (equippedSkillIds.length > MAX_EQUIPPED_SKILL_COUNT) {
    issues.push({
      type: "tooMany",
      count: equippedSkillIds.length,
      max: MAX_EQUIPPED_SKILL_COUNT,
    });
  }

  for (const rawSkillId of equippedSkillIds) {
    const skillId = resolveLegacySkillIdAlias(rawSkillId);
    if (seen.has(skillId)) {
      issues.push({ type: "duplicate", skillId });
      continue;
    }
    seen.add(skillId);

    if (!getSkillDefinition(skillId)) {
      issues.push({ type: "unknown", skillId });
      continue;
    }
    if (!known.has(skillId)) {
      issues.push({ type: "unlearned", skillId });
    }
  }

  return issues;
};

export const assertValidSkillEquipment = ({
  equippedSkillIds,
  knownSkillIds,
}: {
  equippedSkillIds: readonly SkillId[];
  knownSkillIds: readonly SkillId[];
}) => {
  const issues = getSkillEquipmentValidationIssues({ equippedSkillIds, knownSkillIds });
  if (issues.length > 0) {
    throw new RangeError(`Invalid equippedSkillIds: ${issues.map((issue) => issue.type).join(", ")}.`);
  }
};

export const getValidEquippedSkillIds = (
  foodInstance: Pick<FoodInstance, "knownMoveIds" | "knownBenefitIds" | "equippedSkillIds">,
): SkillId[] => {
  const known = new Set(getKnownSkillIds(foodInstance));
  const seen = new Set<SkillId>();
  const result: SkillId[] = [];

  for (const rawSkillId of foodInstance.equippedSkillIds) {
    const skillId = resolveLegacySkillIdAlias(rawSkillId);
    if (result.length >= MAX_EQUIPPED_SKILL_COUNT) break;
    if (seen.has(skillId)) continue;
    seen.add(skillId);
    if (!known.has(skillId)) continue;
    if (!getSkillDefinition(skillId)) continue;
    result.push(skillId);
  }

  return result;
};

export const equipSkillInSlot = ({
  currentEquippedSkillIds,
  knownSkillIds,
  skillId,
  slotIndex,
}: {
  currentEquippedSkillIds: readonly SkillId[];
  knownSkillIds: readonly SkillId[];
  skillId: SkillId;
  slotIndex: number;
}): SkillId[] => {
  if (slotIndex < 0 || slotIndex >= MAX_EQUIPPED_SKILL_COUNT) {
    throw new RangeError(`slotIndex must be between 0 and ${MAX_EQUIPPED_SKILL_COUNT - 1}.`);
  }
  const normalizedSkillId = resolveLegacySkillIdAlias(skillId);
  const normalizedCurrentEquippedSkillIds = currentEquippedSkillIds.map(resolveLegacySkillIdAlias);
  if (normalizedCurrentEquippedSkillIds.includes(normalizedSkillId)) {
    throw new RangeError(`Skill is already equipped: ${normalizedSkillId}.`);
  }
  assertValidSkillEquipment({
    equippedSkillIds: [normalizedSkillId],
    knownSkillIds,
  });

  const nextEquippedSkillIds = [...normalizedCurrentEquippedSkillIds];
  nextEquippedSkillIds[slotIndex] = normalizedSkillId;
  const compacted = nextEquippedSkillIds.filter(Boolean).slice(0, MAX_EQUIPPED_SKILL_COUNT);
  assertValidSkillEquipment({ equippedSkillIds: compacted, knownSkillIds });
  return compacted;
};

export const unequipSkill = ({
  currentEquippedSkillIds,
  skillId,
}: {
  currentEquippedSkillIds: readonly SkillId[];
  skillId: SkillId;
}): SkillId[] => {
  const normalizedSkillId = resolveLegacySkillIdAlias(skillId);
  return currentEquippedSkillIds
    .map(resolveLegacySkillIdAlias)
    .filter((equippedSkillId) => equippedSkillId !== normalizedSkillId);
};

export const getPreferredEquipSlotIndex = (equippedSkillIds: readonly SkillId[]): number => {
  if (equippedSkillIds.length < MAX_EQUIPPED_SKILL_COUNT) return equippedSkillIds.length;
  return 0;
};
