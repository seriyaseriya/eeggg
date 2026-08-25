import type { MiracleGenerationBonusDefinition } from "@/features/food/types";

export const miracleGenerationBonusDefinitions = [
  { minimumMiracleCookingCount: 0, statBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 } },
  { minimumMiracleCookingCount: 5, statBonuses: { hp: 1, attack: 1, defense: 1, sp: 0 } },
  { minimumMiracleCookingCount: 10, statBonuses: { hp: 2, attack: 2, defense: 2, sp: 0 } },
  { minimumMiracleCookingCount: 20, statBonuses: { hp: 4, attack: 3, defense: 3, sp: 0 } },
  { minimumMiracleCookingCount: 40, statBonuses: { hp: 6, attack: 5, defense: 5, sp: 0 } },
] as const satisfies readonly MiracleGenerationBonusDefinition[];
