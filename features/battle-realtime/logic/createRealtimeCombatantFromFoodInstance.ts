import type { BattlePartyIndex, BattleSide } from "@/features/battle/types";
import type { FoodDefinition, FoodInstance } from "@/features/food/types";
import { getValidEquippedSkillIds } from "@/features/skills/logic/skillEquipment";
import type { RealtimeBattleCombatantInput } from "@/features/battle-realtime/logic/realtimeBattleState";

export const createRealtimeCombatantFromFoodInstance = ({
  foodDefinition,
  foodInstance,
  side,
  partyIndex,
}: {
  foodDefinition: Pick<FoodDefinition, "attributes" | "id" | "name" | "spritePath" | "system">;
  foodInstance: FoodInstance;
  side: BattleSide;
  partyIndex: BattlePartyIndex;
}): RealtimeBattleCombatantInput => ({
  instanceId: foodInstance.instanceId,
  foodId: foodInstance.foodId,
  foodSystem: foodDefinition.system,
  attributes: foodDefinition.attributes,
  side,
  partyIndex,
  name: foodInstance.isHero ? foodInstance.heroName : foodDefinition.name,
  spritePath: foodDefinition.spritePath,
  level: foodInstance.level,
  maxHp: foodInstance.stats.hp,
  currentHp: foodInstance.stats.hp,
  maxSp: foodInstance.stats.sp,
  currentSp: foodInstance.stats.sp,
  attack: foodInstance.stats.attack,
  defense: foodInstance.stats.defense,
  equippedSkillIds: getValidEquippedSkillIds(foodInstance),
  statStages: {
    attack: { stage: 0 },
    defense: { stage: 0 },
  },
});
