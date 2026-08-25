import commonMovesMasterSource from "@/features/battle/data/generated/commonMoves.json";
import commonSkillsMasterSource from "@/features/skills/data/generated/commonSkills.json";
import type { SkillId } from "@/features/game/types/ids";
import { skillId } from "@/features/game/types/ids";

type CommonMovesMaster = {
  moves: Array<{
    id: string;
    name: string;
  }>;
};

type CommonSkillsMaster = {
  skills: Array<{
    id: string;
    name: string;
  }>;
};

const commonMovesMaster = commonMovesMasterSource as CommonMovesMaster;
const commonSkillsMaster = commonSkillsMasterSource as CommonSkillsMaster;

const commonSkillIdByName = new Map(
  commonSkillsMaster.skills.map((skill) => [skill.name, skill.id]),
);

const legacyCommonSkillIdAliases = new Map<SkillId, SkillId>(
  commonMovesMaster.moves.flatMap((move) => {
    const mappedSkillId = commonSkillIdByName.get(move.name);
    return mappedSkillId ? [[skillId(move.id), skillId(mappedSkillId)] as const] : [];
  }),
);

export const resolveLegacySkillIdAlias = (candidate: SkillId): SkillId =>
  legacyCommonSkillIdAliases.get(candidate) ?? candidate;

export const legacyCommonSkillAliasCount = legacyCommonSkillIdAliases.size;
