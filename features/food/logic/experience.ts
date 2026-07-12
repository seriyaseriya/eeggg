import type { ExperienceTableDefinition, FoodInstance } from "@/features/food/types";

export const MIN_FOOD_LEVEL = 1;
export const MAX_FOOD_LEVEL = 30;

export const clampFoodLevel = (level: number) =>
  Math.min(MAX_FOOD_LEVEL, Math.max(MIN_FOOD_LEVEL, Math.floor(level)));

export const getLevelFromExperience = (
  foodInstance: Pick<FoodInstance, "experience">,
  experienceTable: ExperienceTableDefinition,
) => {
  const cumulativeExperience = experienceTable.cumulativeExperienceByLevel;
  let level = MIN_FOOD_LEVEL;

  for (let index = 0; index < cumulativeExperience.length && index < MAX_FOOD_LEVEL; index += 1) {
    if (foodInstance.experience < cumulativeExperience[index]) break;
    level = index + 1;
  }

  return clampFoodLevel(level);
};
