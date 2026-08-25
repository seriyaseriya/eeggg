import type { MoveDefinition } from "@/features/battle/types";
import type { FoodDefinition, FoodInstance, FoodStats, ModifierDefinition } from "@/features/food/types";
import { formatFoodInstanceName } from "@/features/food/logic/modifier";
import type { FoodId, FoodInstanceId, ModifierId, MoveId, SkillId } from "@/features/game/types/ids";
import { resolveFoodPortrait } from "@/features/portraits/logic/resolveFoodPortrait";
import type { MiracleCookingResult } from "@/features/save/logic/executeMiracleCooking";
import {
  getSkillDefinition,
  isActiveMoveSkillDefinition,
  isPassiveBenefitSkillDefinition,
} from "@/features/skills/logic/skillDefinitions";

export type MiracleCookingResultViewModel = {
  childFoodInstanceId: FoodInstanceId;
  childFoodId: FoodId;
  childName: string;
  spritePath: string;
  portraitSrc: string;
  parentPortraits: readonly MiracleCookingParentPortraitViewModel[];
  isHeroInherited: boolean;
  inheritedStatBonuses: FoodStats;
  foodSystemStatBonuses: FoodStats;
  miracleGenerationStatBonuses: FoodStats;
  modifierStatBonuses: FoodStats;
  finalStats: FoodStats;
  inheritedMoveNames: readonly string[];
  inheritedBenefitNames: readonly string[];
  inheritedActiveSkills: readonly MiracleCookingInheritedSkillViewModel[];
  inheritedPassiveSkills: readonly MiracleCookingInheritedSkillViewModel[];
  grantedModifierName: string | null;
  isNewDiscovery: boolean;
};

export type MiracleCookingInheritedSkillViewModel = {
  skillId: SkillId;
  name: string;
  kind: "active" | "passive";
};

export type MiracleCookingParentPortraitViewModel = {
  instanceId: FoodInstanceId;
  name: string;
  portraitSrc: string;
};

export type CreateMiracleCookingResultViewModelInput = {
  miracleCookingResult: MiracleCookingResult;
  childFoodInstance: FoodInstance;
  parentFoodInstances?: readonly FoodInstance[];
  foodDefinitions: readonly Pick<FoodDefinition, "id" | "name" | "spritePath">[];
  moveDefinitions: readonly Pick<MoveDefinition, "id" | "name">[];
  modifierDefinitions: readonly Pick<ModifierDefinition, "displayName" | "id" | "name" | "placement">[];
};

const getFoodDefinition = (
  foodDefinitions: readonly Pick<FoodDefinition, "id" | "name" | "spritePath">[],
  foodId: FoodId,
) => {
  const foodDefinition = foodDefinitions.find((definition) => definition.id === foodId);
  if (!foodDefinition) throw new RangeError(`FoodDefinition not found: ${foodId}.`);
  return foodDefinition;
};

const getMoveName = (
  moveDefinitions: readonly Pick<MoveDefinition, "id" | "name">[],
  moveId: MoveId,
) => {
  const moveDefinition = moveDefinitions.find((definition) => definition.id === moveId);
  if (!moveDefinition) throw new RangeError(`MoveDefinition not found: ${moveId}.`);
  return moveDefinition.name;
};

const getModifierName = (
  modifierDefinitions: readonly Pick<ModifierDefinition, "displayName" | "id" | "name">[],
  modifierId: ModifierId,
) => {
  const modifierDefinition = modifierDefinitions.find((definition) => definition.id === modifierId);
  if (!modifierDefinition) throw new RangeError(`ModifierDefinition not found: ${modifierId}.`);
  return modifierDefinition.displayName || modifierDefinition.name;
};

export const createMiracleCookingResultViewModel = ({
  childFoodInstance,
  foodDefinitions,
  miracleCookingResult,
  modifierDefinitions,
  moveDefinitions,
  parentFoodInstances = [],
}: CreateMiracleCookingResultViewModelInput): MiracleCookingResultViewModel => {
  if (childFoodInstance.instanceId !== miracleCookingResult.createdChildFoodInstanceId) {
    throw new RangeError("Miracle cooking result child FoodInstanceId does not match childFoodInstance.");
  }
  if (childFoodInstance.foodId !== miracleCookingResult.createdFoodId) {
    throw new RangeError("Miracle cooking result FoodId does not match childFoodInstance.");
  }

  const childFoodDefinition = getFoodDefinition(foodDefinitions, miracleCookingResult.createdFoodId);
  const grantedModifierId = miracleCookingResult.modifierGrant.grantedModifierId;
  const portrait = resolveFoodPortrait(childFoodDefinition.id, childFoodDefinition.name);
  const parentPortraits = miracleCookingResult.consumedParentFoodInstanceIds
    .map((instanceId) => parentFoodInstances.find((parent) => parent.instanceId === instanceId))
    .filter((parent): parent is FoodInstance => parent !== undefined)
    .map((parent) => {
      const parentDefinition = getFoodDefinition(foodDefinitions, parent.foodId);
      const parentPortrait = resolveFoodPortrait(parentDefinition.id, parentDefinition.name);
      return {
        instanceId: parent.instanceId,
        name: formatFoodInstanceName({
          baseName: parent.isHero ? parent.heroName : parentDefinition.name,
          modifierDefinitions,
          modifierIds: parent.modifierIds,
        }),
        portraitSrc: parentPortrait.portraitSrc,
      };
    });
  const inheritedMoveSkills = miracleCookingResult.inheritance.inheritedMoveIds.map((moveId) => {
    const skill = getSkillDefinition(moveId as SkillId);
    return {
      skillId: moveId as SkillId,
      name: skill && isActiveMoveSkillDefinition(skill) ? skill.name : getMoveName(moveDefinitions, moveId),
      kind: "active" as const,
    };
  });
  const inheritedBenefitSkills = miracleCookingResult.inheritance.inheritedBenefitIds.map((skillId) => {
    const skill = getSkillDefinition(skillId);
    return {
      skillId,
      name: skill?.name ?? skillId,
      kind: skill && isPassiveBenefitSkillDefinition(skill) ? ("passive" as const) : ("passive" as const),
    };
  });

  return {
    childFoodInstanceId: miracleCookingResult.createdChildFoodInstanceId,
    childFoodId: miracleCookingResult.createdFoodId,
    childName: formatFoodInstanceName({
      baseName: childFoodDefinition.name,
      modifierDefinitions,
      modifierIds: childFoodInstance.modifierIds,
    }),
    spritePath: childFoodDefinition.spritePath,
    portraitSrc: portrait.portraitSrc,
    parentPortraits,
    isHeroInherited: miracleCookingResult.heroInheritance.inherited,
    inheritedStatBonuses: { ...miracleCookingResult.inheritance.inheritedStatBonuses },
    foodSystemStatBonuses: { ...miracleCookingResult.inheritance.foodSystemStatBonuses },
    miracleGenerationStatBonuses: { ...miracleCookingResult.inheritance.miracleGenerationStatBonuses },
    modifierStatBonuses: { ...miracleCookingResult.inheritance.modifierStatBonuses },
    finalStats: { ...miracleCookingResult.finalStats },
    inheritedMoveNames: inheritedMoveSkills.map((skill) => skill.name),
    inheritedBenefitNames: inheritedBenefitSkills.map((skill) => skill.name),
    inheritedActiveSkills: inheritedMoveSkills,
    inheritedPassiveSkills: inheritedBenefitSkills,
    grantedModifierName: grantedModifierId ? getModifierName(modifierDefinitions, grantedModifierId) : null,
    isNewDiscovery: miracleCookingResult.discovery.isNewFoodDiscovery,
  };
};
