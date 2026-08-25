import realtimeMoveDefinitionsMaster from "@/features/battle-realtime/data/generated/realtimeMoveDefinitions.json";
import realtimeMoveOverridesSource from "@/features/battle-realtime/data/realtimeMoveOverrides.json";
import type { MoveDefinition } from "@/features/battle/types";
import {
  applyRealtimeMoveOverrides,
  parseRealtimeMoveOverrides,
  type RealtimeMoveDefinition,
} from "@/features/battle-realtime/logic/realtimeMoveOverrides";
import type { SkillId } from "@/features/game/types/ids";
import { benefitDefinitions } from "@/features/skills/data/benefitDefinitions";
import {
  commonActiveMoveSkillDefinitions,
  commonPassiveBenefitSkillDefinitions,
  commonRealtimeSkillDefinitions,
  getCommonRealtimeSkillDefinition,
} from "@/features/skills/data/commonSkills";
import {
  getUniqueRealtimeSkillDefinition,
  uniqueActiveMoveSkillDefinitions,
  uniqueActiveSkillIds,
  uniquePassiveBenefitSkillDefinitions,
  uniqueRealtimeSkillDefinitions,
} from "@/features/skills/data/uniqueSkills";
import type {
  ActiveMoveSkillDefinition,
  PassiveBenefitSkillDefinition,
  SkillDefinition,
} from "@/features/skills/types";

type RealtimeMoveMaster = {
  summary: {
    formalTotal: number;
    common: number;
    unique: number;
    unsupportedCount: number;
  };
  moves: RealtimeMoveDefinition[];
};

const realtimeMoveMaster = realtimeMoveDefinitionsMaster as unknown as RealtimeMoveMaster;
const realtimeMoveOverrides = parseRealtimeMoveOverrides(
  realtimeMoveOverridesSource as unknown,
  realtimeMoveMaster.moves,
);

const toActiveMoveSkillDefinition = (move: MoveDefinition): ActiveMoveSkillDefinition => ({
  ...move,
  skillKind: "move",
});

export const realtimeBaseMoveDefinitions = realtimeMoveMaster.moves;

export const realtimeMoveDefinitions = applyRealtimeMoveOverrides(
  realtimeBaseMoveDefinitions,
  realtimeMoveOverrides,
);

export const realtimeActiveMoveSkillDefinitions =
  realtimeMoveDefinitions.map(toActiveMoveSkillDefinition);

const realtimeCompatibilityActiveMoveSkillDefinitions = realtimeActiveMoveSkillDefinitions
  .filter((move) => !uniqueActiveSkillIds.has(move.id as SkillId));

export const realtimeActiveMoveSkillDefinitionsById = new Map(
  realtimeActiveMoveSkillDefinitions.map((move) => [move.id as SkillId, move]),
);

export const realtimeSkillDefinitions = [
  ...realtimeCompatibilityActiveMoveSkillDefinitions,
  ...benefitDefinitions,
  ...commonRealtimeSkillDefinitions,
  ...uniqueRealtimeSkillDefinitions,
] satisfies SkillDefinition[];

export const realtimeSkillDefinitionsById = new Map(
  realtimeSkillDefinitions.map((skill) => [skill.id, skill]),
);

export const getRealtimeSkillDefinition = (skillId: SkillId): SkillDefinition | undefined =>
  getUniqueRealtimeSkillDefinition(skillId) ??
  getCommonRealtimeSkillDefinition(skillId) ??
  realtimeSkillDefinitionsById.get(skillId);

export const getAllRealtimeSkillDefinitions = (): readonly SkillDefinition[] => realtimeSkillDefinitions;

export const getAllRealtimeActiveMoveSkillDefinitions = (): readonly ActiveMoveSkillDefinition[] =>
  [
    ...realtimeCompatibilityActiveMoveSkillDefinitions,
    ...commonActiveMoveSkillDefinitions,
    ...uniqueActiveMoveSkillDefinitions,
  ];

export const getAllRealtimeBenefitSkillDefinitions = (): readonly PassiveBenefitSkillDefinition[] =>
  [
    ...benefitDefinitions,
    ...commonPassiveBenefitSkillDefinitions,
    ...uniquePassiveBenefitSkillDefinitions,
  ];

export const realtimeMoveSummary = realtimeMoveMaster.summary;

export const getRealtimeMoveDefinition = (moveId: SkillId): RealtimeMoveDefinition | undefined =>
  realtimeMoveDefinitions.find((move) => move.id === moveId);

export const getRealtimeBaseMoveDefinition = (moveId: SkillId): RealtimeMoveDefinition | undefined =>
  realtimeBaseMoveDefinitions.find((move) => move.id === moveId);

export const isActiveMoveSkillDefinition = (
  skill: SkillDefinition,
): skill is ActiveMoveSkillDefinition => skill.skillKind === "move";

export const isPassiveBenefitSkillDefinition = (
  skill: SkillDefinition,
): skill is PassiveBenefitSkillDefinition => skill.skillKind === "benefit";
