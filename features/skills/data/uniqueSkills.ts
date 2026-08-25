import uniqueSkillsMasterSource from "@/features/skills/data/generated/uniqueSkills.json";
import { moveId, skillId, type SkillId } from "@/features/game/types/ids";
import type {
  ActiveMoveSkillDefinition,
  RealtimeBenefitEffect,
  PassiveBenefitSkillDefinition,
  SkillDefinition,
  UniqueSkillDefinition,
} from "@/features/skills/types";

type UniqueSkillMaster = {
  summary: {
    total: number;
    active: number;
    passive: number;
    foods: number;
    ranks: Record<string, number>;
    foodGroups: Record<string, number>;
    unsupported: number;
    unreachable: number;
  };
  skills: UniqueSkillDefinition[];
};

const uniqueSkillsMaster = uniqueSkillsMasterSource as unknown as UniqueSkillMaster;

const toActiveUniqueSkillDefinition = (skill: UniqueSkillDefinition): ActiveMoveSkillDefinition => ({
  id: moveId(skill.id),
  name: skill.name,
  skillKind: "move",
  system: skill.foodGroup,
  attribute: "none",
  target: skill.target ?? "singleEnemy",
  spCost: skill.spCostMode === "allCurrent" ? 0 : skill.spCost ?? 0,
  accuracy: skill.accuracy ?? 100,
  effects: skill.moveEffects ?? [],
  isExclusive: true,
  role: skill.role ?? "attack",
  description: skill.description ?? skill.raw.effect,
  cooldownSeconds: skill.individualCooldownSeconds,
  realtimeTargetRule: skill.targetQuery?.rule,
  targetFilter: skill.targetQuery?.filter,
  targetPriority: skill.targetQuery?.priority,
  targetSelection: skill.targetQuery?.selection,
  realtimeAutoUseConditions: skill.autoUseCondition ?? [],
  primaryCategory: skill.primaryCategory,
  tags: skill.tags,
  source: "unique",
  foodId: skill.foodId,
  foodName: skill.foodName,
  learnTiming: skill.learnTiming,
  uniqueRank: skill.rank,
  rankLabel: skill.rankLabel,
  foodGroup: skill.foodGroup,
  foodGroupLabel: skill.foodGroupLabel,
  spCostMode: skill.spCostMode,
  passiveNodes: skill.passiveNodes,
  resourceConsumption: skill.resourceConsumption,
  specialFlags: skill.specialFlags,
  repeatRule: skill.repeatRule,
  uniqueFoodId: skill.uniqueFoodId,
  uniqueFoodName: skill.uniqueFoodName,
  uniqueTier: skill.uniqueTier,
}) as unknown as ActiveMoveSkillDefinition;

const toBenefitEffect = (
  modifier: NonNullable<UniqueSkillDefinition["modifiers"]>[number],
): RealtimeBenefitEffect | undefined => {
  const effectKind = modifier.kind === "normalAttackDamage"
    ? "normalAttackDamageModifier"
    : modifier.kind === "normalAttackCooldown"
      ? "normalAttackCooldownModifier"
      : modifier.kind === "moveCooldown"
        ? "moveCooldownModifier"
        : modifier.kind === "spCost"
          ? "spCostModifier"
          : modifier.kind === "defenseModifier"
            ? "defenseModifier"
            : undefined;
  if (!effectKind) return undefined;
  return {
    type: "status",
    target: "self",
    effectKind,
    value: {
      valueType: modifier.valueType,
      value: modifier.value,
    },
  };
};

const toPassiveUniqueSkillDefinition = (skill: UniqueSkillDefinition): PassiveBenefitSkillDefinition => ({
  id: skillId(skill.id),
  name: skill.name,
  skillKind: "benefit",
  description: skill.raw.effect,
  effects: (skill.modifiers ?? []).flatMap((modifier) => {
    const effect = toBenefitEffect(modifier);
    return effect ? [effect] : [];
  }),
  passiveTriggers: skill.passiveTriggers ?? [],
  primaryCategory: skill.primaryCategory,
  tags: skill.tags,
  source: "unique",
  foodId: skill.foodId,
  foodName: skill.foodName,
  learnTiming: skill.learnTiming,
  uniqueRank: skill.rank,
  rankLabel: skill.rankLabel,
  foodGroup: skill.foodGroup,
  foodGroupLabel: skill.foodGroupLabel,
  passiveNodes: skill.passiveNodes,
  specialFlags: skill.specialFlags,
}) as PassiveBenefitSkillDefinition;

export const uniqueSkillDefinitions = uniqueSkillsMaster.skills;

export const uniqueSkillDefinitionsById = new Map(
  uniqueSkillDefinitions.map((skill) => [skill.id as SkillId, skill]),
);

export const uniqueActiveMoveSkillDefinitions = uniqueSkillDefinitions
  .filter((skill) => skill.skillType === "active")
  .map(toActiveUniqueSkillDefinition);

export const uniquePassiveBenefitSkillDefinitions = uniqueSkillDefinitions
  .filter((skill) => skill.skillType === "passive")
  .map(toPassiveUniqueSkillDefinition);

export const uniqueRealtimeSkillDefinitions = [
  ...uniqueActiveMoveSkillDefinitions,
  ...uniquePassiveBenefitSkillDefinitions,
] satisfies SkillDefinition[];

export const uniqueRealtimeSkillDefinitionsById = new Map(
  uniqueRealtimeSkillDefinitions.map((skill) => [skill.id, skill]),
);

export const uniqueActiveSkillIds = new Set(
  uniqueActiveMoveSkillDefinitions.map((skill) => skill.id as SkillId),
);

export const getUniqueSkillDefinition = (skillIdValue: SkillId): UniqueSkillDefinition | undefined =>
  uniqueSkillDefinitionsById.get(skillIdValue);

export const getUniqueRealtimeSkillDefinition = (skillIdValue: SkillId): SkillDefinition | undefined =>
  uniqueRealtimeSkillDefinitionsById.get(skillIdValue);

export const getAllUniqueSkillDefinitions = (): readonly UniqueSkillDefinition[] => uniqueSkillDefinitions;

export const getAllUniqueRealtimeSkillDefinitions = (): readonly SkillDefinition[] => uniqueRealtimeSkillDefinitions;

export const uniqueSkillSummary = uniqueSkillsMaster.summary;
