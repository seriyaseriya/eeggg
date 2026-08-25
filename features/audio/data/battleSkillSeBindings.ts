import type { BattleSeId } from "@/features/audio/logic/battleSeTypes";
import type { SkillId } from "@/features/game/types/ids";

export type BattleSkillSeBinding = {
  skillId: SkillId;
  impactSeId: BattleSeId;
};

export const battleSkillSeBindings: readonly BattleSkillSeBinding[] = [];

export const battleSkillSeBindingsBySkillId = new Map<SkillId, BattleSkillSeBinding>(
  battleSkillSeBindings.map((binding) => [binding.skillId, binding]),
);

export const getBattleSkillSeBinding = (skillId: SkillId | undefined) =>
  skillId ? battleSkillSeBindingsBySkillId.get(skillId) : undefined;
