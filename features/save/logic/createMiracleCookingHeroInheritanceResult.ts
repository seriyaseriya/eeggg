import type { FoodInstance } from "@/features/food/types";

type HeroFoodInstance = Extract<FoodInstance, { isHero: true }>;

export type MiracleCookingHeroInheritanceResult =
  | {
      willInheritHeroIdentity: false;
    }
  | {
      willInheritHeroIdentity: true;
      heroParentInstanceId: HeroFoodInstance["instanceId"];
      heroName: HeroFoodInstance["heroName"];
      heroBonus: HeroFoodInstance["heroBonus"];
    };

const copyHeroBonus = (
  heroBonus: HeroFoodInstance["heroBonus"],
): HeroFoodInstance["heroBonus"] => ({
  multiplier: heroBonus.multiplier ? { ...heroBonus.multiplier } : undefined,
  flatBonus: heroBonus.flatBonus ? { ...heroBonus.flatBonus } : undefined,
});

export const createMiracleCookingHeroInheritanceResult = ({
  parentInstances,
}: {
  parentInstances: readonly FoodInstance[];
}): MiracleCookingHeroInheritanceResult => {
  const heroParents = parentInstances.filter((parent): parent is HeroFoodInstance => parent.isHero === true);

  if (heroParents.length > 1) {
    throw new RangeError("Miracle cooking cannot consume multiple hero FoodInstances.");
  }

  const heroParent = heroParents[0];
  if (!heroParent) {
    return {
      willInheritHeroIdentity: false,
    };
  }

  return {
    willInheritHeroIdentity: true,
    heroParentInstanceId: heroParent.instanceId,
    heroName: heroParent.heroName,
    heroBonus: copyHeroBonus(heroParent.heroBonus),
  };
};
