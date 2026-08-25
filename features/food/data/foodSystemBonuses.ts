import type { FoodSystem, FoodSystemBonusDefinition } from "@/features/food/types";

export const foodSystemBonusDefinitions = [
  { system: "bread", statBonuses: { hp: 4, attack: 0, defense: 3, sp: 0 } },
  { system: "rice", statBonuses: { hp: 3, attack: 0, defense: 4, sp: 0 } },
  { system: "noodle", statBonuses: { hp: 3, attack: 1, defense: 1, sp: 2 } },
  { system: "meat", statBonuses: { hp: 0, attack: 4, defense: 0, sp: 3 } },
  { system: "seafood", statBonuses: { hp: 0, attack: 3, defense: 0, sp: 4 } },
  { system: "vegetable", statBonuses: { hp: 2, attack: 2, defense: 1, sp: 2 } },
  { system: "dairy", statBonuses: { hp: 2, attack: 0, defense: 0, sp: 5 } },
  { system: "egg", statBonuses: { hp: 2, attack: 2, defense: 0, sp: 4 } },
  { system: "sweet", statBonuses: { hp: 2, attack: 0, defense: 2, sp: 3 } },
  { system: "none", statBonuses: { hp: 0, attack: 0, defense: 0, sp: 0 } },
] as const satisfies readonly FoodSystemBonusDefinition[];

export const foodSystemBonusBySystem = new Map<FoodSystem, FoodSystemBonusDefinition>(
  foodSystemBonusDefinitions.map((definition) => [definition.system, definition]),
);
