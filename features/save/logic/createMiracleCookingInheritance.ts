import type { FoodInstance, FoodStats } from "@/features/food/types";
import type { MoveId } from "@/features/game/types/ids";
import { createMiracleCookingHeroInheritanceResult } from "@/features/save/logic/createMiracleCookingHeroInheritanceResult";

const statKeys = ["hp", "attack", "defense", "sp"] as const;

const zeroFoodStats = (): FoodStats => ({
  hp: 0,
  attack: 0,
  defense: 0,
  sp: 0,
});

const addFoodStats = (left: FoodStats, right: FoodStats): FoodStats => ({
  hp: left.hp + right.hp,
  attack: left.attack + right.attack,
  defense: left.defense + right.defense,
  sp: left.sp + right.sp,
});

const appendUniqueMoveIds = (
  currentMoveIds: readonly MoveId[],
  nextMoveIds: readonly MoveId[],
): MoveId[] => {
  const seen = new Set<MoveId>(currentMoveIds);
  const result = [...currentMoveIds];

  for (const moveId of nextMoveIds) {
    if (seen.has(moveId)) continue;
    seen.add(moveId);
    result.push(moveId);
  }

  return result;
};

export type MiracleCookingInheritance = {
  hero: ReturnType<typeof createMiracleCookingHeroInheritanceResult>;
  stats: {
    inheritedBonuses: FoodStats;
  };
  skills: {
    inheritedSkillIds: readonly MoveId[];
  };
};

export const createMiracleCookingStatInheritance = ({
  parentInstances,
}: {
  parentInstances: readonly FoodInstance[];
}): FoodStats => {
  if (parentInstances.length < 2) {
    throw new RangeError("Miracle cooking stat inheritance requires at least two parents.");
  }

  const inheritedBonuses = zeroFoodStats();

  for (const stat of statKeys) {
    const parentTotal = parentInstances.reduce(
      (total, parentInstance) => total + parentInstance.progressionStatBonuses[stat],
      0,
    );

    inheritedBonuses[stat] = Math.floor(parentTotal / parentInstances.length / 3);
  }

  return inheritedBonuses;
};

export const createMiracleCookingSkillInheritance = ({
  parentInstances,
}: {
  parentInstances: readonly FoodInstance[];
}): readonly MoveId[] => {
  if (parentInstances.length < 2) {
    throw new RangeError("Miracle cooking skill inheritance requires at least two parents.");
  }

  return parentInstances.reduce<MoveId[]>(
    (moveIds, parentInstance) => appendUniqueMoveIds(moveIds, parentInstance.knownMoveIds),
    [],
  );
};

export const createMiracleCookingInheritance = ({
  parentInstances,
}: {
  parentInstances: readonly FoodInstance[];
}): MiracleCookingInheritance => ({
  hero: createMiracleCookingHeroInheritanceResult({
    parentInstances,
  }),
  stats: {
    inheritedBonuses: createMiracleCookingStatInheritance({
      parentInstances,
    }),
  },
  skills: {
    inheritedSkillIds: createMiracleCookingSkillInheritance({
      parentInstances,
    }),
  },
});

export const applyMiracleCookingStatInheritance = ({
  childFoodInstance,
  inheritedBonuses,
}: {
  childFoodInstance: FoodInstance;
  inheritedBonuses: FoodStats;
}): FoodInstance => ({
  ...childFoodInstance,
  progressionStatBonuses: addFoodStats(
    childFoodInstance.progressionStatBonuses,
    inheritedBonuses,
  ),
});

export const applyMiracleCookingSkillInheritance = ({
  childFoodInstance,
  inheritedSkillIds,
}: {
  childFoodInstance: FoodInstance;
  inheritedSkillIds: readonly MoveId[];
}): FoodInstance => ({
  ...childFoodInstance,
  knownMoveIds: appendUniqueMoveIds(childFoodInstance.knownMoveIds, inheritedSkillIds),
});

export const applyMiracleCookingInheritance = ({
  childFoodInstance,
  inheritance,
}: {
  childFoodInstance: FoodInstance;
  inheritance: MiracleCookingInheritance;
}): FoodInstance => {
  const childWithInheritedStats = applyMiracleCookingStatInheritance({
    childFoodInstance,
    inheritedBonuses: inheritance.stats.inheritedBonuses,
  });
  const childWithInheritedSkills = applyMiracleCookingSkillInheritance({
    childFoodInstance: childWithInheritedStats,
    inheritedSkillIds: inheritance.skills.inheritedSkillIds,
  });

  if (!inheritance.hero.willInheritHeroIdentity) {
    return childWithInheritedSkills;
  }

  return {
    ...childWithInheritedSkills,
    isHero: true,
    heroName: inheritance.hero.heroName,
    heroBonus: {
      multiplier: inheritance.hero.heroBonus.multiplier
        ? { ...inheritance.hero.heroBonus.multiplier }
        : undefined,
      flatBonus: inheritance.hero.heroBonus.flatBonus
        ? { ...inheritance.hero.heroBonus.flatBonus }
        : undefined,
    },
  };
};
