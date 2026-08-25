import commonSkillsMasterSource from "@/features/skills/data/generated/commonSkills.json";
import { moveId, skillId, type SkillId } from "@/features/game/types/ids";
import type {
  ActiveMoveSkillDefinition,
  CommonSkillDefinition,
  RealtimeBenefitEffect,
  PassiveBenefitSkillDefinition,
  SkillDefinition,
} from "@/features/skills/types";

type CommonSkillMaster = {
  summary: {
    total: number;
    active: number;
    passive: number;
    tiers: Record<string, number>;
    foodGroups: Record<string, number>;
    unsupported: number;
  };
  skills: CommonSkillDefinition[];
};

const commonSkillsMaster = commonSkillsMasterSource as unknown as CommonSkillMaster;

const toActiveCommonSkillDefinition = (skill: CommonSkillDefinition): ActiveMoveSkillDefinition => ({
  id: moveId(skill.id),
  name: skill.name,
  skillKind: "move",
  system: "none",
  attribute: "none",
  target: skill.target ?? "singleEnemy",
  spCost: skill.spCost ?? 0,
  accuracy: skill.accuracy ?? 100,
  effects: skill.moveEffects ?? [],
  isExclusive: false,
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
  source: "common",
  tier: skill.tier,
  tierLabel: skill.tierLabel,
  foodGroup: skill.foodGroup,
  foodGroupLabel: skill.foodGroupLabel,
}) as ActiveMoveSkillDefinition;

const toBenefitEffect = (
  modifier: NonNullable<CommonSkillDefinition["modifiers"]>[number],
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

const toPassiveCommonSkillDefinition = (skill: CommonSkillDefinition): PassiveBenefitSkillDefinition => ({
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
  source: "common",
  tier: skill.tier,
  tierLabel: skill.tierLabel,
  foodGroup: skill.foodGroup,
  foodGroupLabel: skill.foodGroupLabel,
}) as PassiveBenefitSkillDefinition;

export const commonSkillDefinitions = commonSkillsMaster.skills;

export const commonSkillDefinitionsById = new Map(
  commonSkillDefinitions.map((skill) => [skill.id as SkillId, skill]),
);

export const commonActiveMoveSkillDefinitions = commonSkillDefinitions
  .filter((skill) => skill.skillType === "active")
  .map(toActiveCommonSkillDefinition);

export const commonPassiveBenefitSkillDefinitions = commonSkillDefinitions
  .filter((skill) => skill.skillType === "passive")
  .map(toPassiveCommonSkillDefinition);

export const commonRealtimeSkillDefinitions = [
  ...commonActiveMoveSkillDefinitions,
  ...commonPassiveBenefitSkillDefinitions,
] satisfies SkillDefinition[];

export const commonRealtimeSkillDefinitionsById = new Map(
  commonRealtimeSkillDefinitions.map((skill) => [skill.id, skill]),
);

export const getCommonSkillDefinition = (skillIdValue: SkillId): CommonSkillDefinition | undefined =>
  commonSkillDefinitionsById.get(skillIdValue);

export const getCommonRealtimeSkillDefinition = (skillIdValue: SkillId): SkillDefinition | undefined =>
  commonRealtimeSkillDefinitionsById.get(skillIdValue);

export const getAllCommonSkillDefinitions = (): readonly CommonSkillDefinition[] => commonSkillDefinitions;

export const getAllCommonRealtimeSkillDefinitions = (): readonly SkillDefinition[] => commonRealtimeSkillDefinitions;

export const commonSkillSummary = commonSkillsMaster.summary;
