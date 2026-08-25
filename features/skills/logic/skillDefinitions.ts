import { sampleMoveDefinitions } from "@/features/battle/data/moves";
import type { MoveDefinition } from "@/features/battle/types";
import { benefitDefinitions, benefitDefinitionsById } from "@/features/skills/data/benefitDefinitions";
import { commonRealtimeSkillDefinitions } from "@/features/skills/data/commonSkills";
import { uniqueRealtimeSkillDefinitions } from "@/features/skills/data/uniqueSkills";
import type {
  ActiveMoveSkillDefinition,
  PassiveBenefitSkillDefinition,
  SkillDefinition,
} from "@/features/skills/types";
import type { SkillId } from "@/features/game/types/ids";

const toActiveMoveSkillDefinition = (move: MoveDefinition): ActiveMoveSkillDefinition => ({
  ...move,
  skillKind: "move",
});

export const activeMoveSkillDefinitions = sampleMoveDefinitions.map(toActiveMoveSkillDefinition);

export const activeMoveSkillDefinitionsById = new Map(
  activeMoveSkillDefinitions.map((move) => [move.id as SkillId, move]),
);

export const skillDefinitions = [
  ...activeMoveSkillDefinitions,
  ...benefitDefinitions,
  ...commonRealtimeSkillDefinitions,
  ...uniqueRealtimeSkillDefinitions,
] satisfies SkillDefinition[];

export const skillDefinitionsById = new Map(
  skillDefinitions.map((skill) => [skill.id, skill]),
);

export const getSkillDefinition = (skillId: SkillId): SkillDefinition | undefined =>
  skillDefinitionsById.get(skillId);

export const getSkillDefinitions = (skillIds: readonly SkillId[]): SkillDefinition[] =>
  skillIds.flatMap((skillId) => {
    const skill = getSkillDefinition(skillId);
    return skill ? [skill] : [];
  });

export const isActiveMoveSkillDefinition = (
  skill: SkillDefinition,
): skill is ActiveMoveSkillDefinition => skill.skillKind === "move";

export const isPassiveBenefitSkillDefinition = (
  skill: SkillDefinition,
): skill is PassiveBenefitSkillDefinition => skill.skillKind === "benefit";

export const getAllSkillDefinitions = (): readonly SkillDefinition[] => skillDefinitions;

export const getAllActiveMoveSkillDefinitions = (): readonly ActiveMoveSkillDefinition[] =>
  skillDefinitions.filter(isActiveMoveSkillDefinition);

export const getAllBenefitSkillDefinitions = (): readonly PassiveBenefitSkillDefinition[] =>
  skillDefinitions.filter(isPassiveBenefitSkillDefinition);

export { benefitDefinitionsById };
