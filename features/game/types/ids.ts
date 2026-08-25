declare const brandSymbol: unique symbol;

export type Brand<T, Name extends string> = T & {
  readonly [brandSymbol]: Name;
};

export type FoodId = Brand<string, "FoodId">;
export type FoodInstanceId = Brand<string, "FoodInstanceId">;
export type MoveId = Brand<string, "MoveId">;
export type SkillId = MoveId;
export type ModifierId = Brand<string, "ModifierId">;
export type RecipeId = Brand<string, "RecipeId">;
export type EvolutionRuleId = Brand<string, "EvolutionRuleId">;
export type NormalCookingRuleId = Brand<string, "NormalCookingRuleId">;
export type SpecialCookingRuleId = Brand<string, "SpecialCookingRuleId">;
export type GoldenCookingRuleId = Brand<string, "GoldenCookingRuleId">;
export type ExperienceTableId = Brand<string, "ExperienceTableId">;
export type GrowthCurveId = Brand<string, "GrowthCurveId">;
export type SaveId = Brand<string, "SaveId">;
export type BossId = Brand<string, "BossId">;

export const foodId = (value: string) => value as FoodId;
export const foodInstanceId = (value: string) => value as FoodInstanceId;
export const moveId = (value: string) => value as MoveId;
export const skillId = moveId;
export const modifierId = (value: string) => value as ModifierId;
export const recipeId = (value: string) => value as RecipeId;
export const evolutionRuleId = (value: string) => value as EvolutionRuleId;
export const normalCookingRuleId = (value: string) => value as NormalCookingRuleId;
export const specialCookingRuleId = (value: string) => value as SpecialCookingRuleId;
export const goldenCookingRuleId = (value: string) => value as GoldenCookingRuleId;
export const experienceTableId = (value: string) => value as ExperienceTableId;
export const growthCurveId = (value: string) => value as GrowthCurveId;
export const saveId = (value: string) => value as SaveId;
export const bossId = (value: string) => value as BossId;
