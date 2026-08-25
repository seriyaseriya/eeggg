import type {
  ExperienceTableDefinition,
  FoodInstance,
  FoodMasterSkeleton,
  FoodStats,
  GrowthCurveDefinition,
} from "@/features/food/types";
import { getCurrentFoodStats } from "@/features/food/logic/growth";
import { calculateParentFoodSystemStatBonuses } from "@/features/food/logic/statBonusMasters";
import type { MoveId, SkillId } from "@/features/game/types/ids";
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

const getRequired = <Key, Value>(
  map: ReadonlyMap<Key, Value>,
  key: Key,
  label: string,
): Value => {
  const value = map.get(key);
  if (!value) throw new RangeError(`${label} not found: ${String(key)}.`);
  return value;
};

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

const appendUniqueSkillIds = (
  currentSkillIds: readonly SkillId[],
  nextSkillIds: readonly SkillId[],
): SkillId[] => {
  const seen = new Set<SkillId>(currentSkillIds);
  const result = [...currentSkillIds];

  for (const skillId of nextSkillIds) {
    if (seen.has(skillId)) continue;
    seen.add(skillId);
    result.push(skillId);
  }

  return result;
};

export type MiracleCookingInheritance = {
  hero: ReturnType<typeof createMiracleCookingHeroInheritanceResult>;
  stats: {
    inheritedBonuses: FoodStats;
    foodSystemBonuses: FoodStats;
  };
  skills: {
    inheritedSkillIds: readonly MoveId[];
    inheritedBenefitIds: readonly SkillId[];
  };
};

export const createMiracleCookingStatInheritance = ({
  experienceTables,
  foodDefinitions,
  growthCurves,
  parentInstances,
}: {
  foodDefinitions: readonly Pick<
    FoodMasterSkeleton,
    "baseStats" | "experienceTableId" | "growthCurveId" | "id" | "maxStats" | "system"
  >[];
  experienceTables: readonly ExperienceTableDefinition[];
  growthCurves: readonly GrowthCurveDefinition[];
  parentInstances: readonly FoodInstance[];
}): FoodStats => {
  if (parentInstances.length < 2) {
    throw new RangeError("Miracle cooking stat inheritance requires at least two parents.");
  }

  const foodDefinitionsById = new Map(foodDefinitions.map((foodDefinition) => [foodDefinition.id, foodDefinition]));
  const experienceTablesById = new Map(experienceTables.map((experienceTable) => [experienceTable.id, experienceTable]));
  const growthCurvesById = new Map(growthCurves.map((growthCurve) => [growthCurve.id, growthCurve]));
  const parentCurrentStats = parentInstances.map((parentInstance) => {
    const foodDefinition = getRequired(foodDefinitionsById, parentInstance.foodId, "FoodDefinition");
    const experienceTable = getRequired(
      experienceTablesById,
      foodDefinition.experienceTableId,
      "ExperienceTableDefinition",
    );
    const growthCurve = getRequired(growthCurvesById, foodDefinition.growthCurveId, "GrowthCurveDefinition");

    return getCurrentFoodStats(foodDefinition, parentInstance, experienceTable, growthCurve);
  });
  const inheritedBonuses = zeroFoodStats();

  for (const stat of statKeys) {
    const parentTotal = parentCurrentStats.reduce(
      (total, currentStats) => total + currentStats[stat],
      0,
    );

    inheritedBonuses[stat] = Math.floor(Math.floor(parentTotal / parentCurrentStats.length) / 3);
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

export const createMiracleCookingBenefitInheritance = ({
  parentInstances,
}: {
  parentInstances: readonly FoodInstance[];
}): readonly SkillId[] => {
  if (parentInstances.length < 2) {
    throw new RangeError("Miracle cooking benefit inheritance requires at least two parents.");
  }

  return parentInstances.reduce<SkillId[]>(
    (benefitIds, parentInstance) => appendUniqueSkillIds(benefitIds, parentInstance.knownBenefitIds ?? []),
    [],
  );
};

export const createMiracleCookingInheritance = ({
  experienceTables,
  foodDefinitions,
  growthCurves,
  parentInstances,
}: {
  foodDefinitions: readonly Pick<
    FoodMasterSkeleton,
    "baseStats" | "experienceTableId" | "growthCurveId" | "id" | "maxStats" | "system"
  >[];
  experienceTables: readonly ExperienceTableDefinition[];
  growthCurves: readonly GrowthCurveDefinition[];
  parentInstances: readonly FoodInstance[];
}): MiracleCookingInheritance => ({
  hero: createMiracleCookingHeroInheritanceResult({
    parentInstances,
  }),
  stats: {
    inheritedBonuses: createMiracleCookingStatInheritance({
      experienceTables,
      foodDefinitions,
      growthCurves,
      parentInstances,
    }),
    foodSystemBonuses: calculateParentFoodSystemStatBonuses({
      foodDefinitions,
      parentInstances,
    }),
  },
  skills: {
    inheritedSkillIds: createMiracleCookingSkillInheritance({
      parentInstances,
    }),
    inheritedBenefitIds: createMiracleCookingBenefitInheritance({
      parentInstances,
    }),
  },
});

export const applyMiracleCookingStatInheritance = ({
  childFoodInstance,
  foodSystemBonuses = zeroFoodStats(),
  inheritedBonuses,
}: {
  childFoodInstance: FoodInstance;
  foodSystemBonuses?: FoodStats;
  inheritedBonuses: FoodStats;
}): FoodInstance => ({
  ...childFoodInstance,
  inheritedStatBonuses: addFoodStats(
    childFoodInstance.inheritedStatBonuses ?? zeroFoodStats(),
    inheritedBonuses,
  ),
  foodSystemStatBonuses: addFoodStats(
    childFoodInstance.foodSystemStatBonuses ?? zeroFoodStats(),
    foodSystemBonuses,
  ),
});

export const applyMiracleCookingSkillInheritance = ({
  childFoodInstance,
  inheritedBenefitIds = [],
  inheritedSkillIds,
}: {
  childFoodInstance: FoodInstance;
  inheritedBenefitIds?: readonly SkillId[];
  inheritedSkillIds: readonly MoveId[];
}): FoodInstance => ({
  ...childFoodInstance,
  knownMoveIds: appendUniqueMoveIds(childFoodInstance.knownMoveIds, inheritedSkillIds),
  knownBenefitIds: appendUniqueSkillIds(childFoodInstance.knownBenefitIds ?? [], inheritedBenefitIds),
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
    foodSystemBonuses: inheritance.stats.foodSystemBonuses,
    inheritedBonuses: inheritance.stats.inheritedBonuses,
  });
  const childWithInheritedSkills = applyMiracleCookingSkillInheritance({
    childFoodInstance: childWithInheritedStats,
    inheritedBenefitIds: inheritance.skills.inheritedBenefitIds,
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
