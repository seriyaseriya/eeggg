import type { BattleRewardDefinition, BattleType, EnemyBattleScaling } from "@/features/battle/types";
import { foodId, type FoodId, type RecipeId, type SkillId } from "@/features/game/types/ids";
import type { FoodStats } from "@/features/food/types";

export type DungeonEncounterEnemyDefinition = {
  foodId: FoodId;
  experience: number;
  rewardExperience?: number;
  rewardFe?: number;
  inheritedStatBonuses?: FoodStats;
  battleScaling?: EnemyBattleScaling;
  equippedSkillIds?: readonly SkillId[];
};

export type DungeonEncounterDefinition = {
  id: string;
  battleStateType: BattleType;
  enemies: readonly DungeonEncounterEnemyDefinition[];
  enemyPartyCandidates?: readonly (readonly DungeonEncounterEnemyDefinition[])[];
  rareEnemyPartyCandidate?: {
    rollThreshold: number;
    enemies: readonly DungeonEncounterEnemyDefinition[];
  };
  rewardDefinition: BattleRewardDefinition;
  firstVictoryRecipeId?: RecipeId;
};

const enemyPaceStats = {
  sakuraRoadNormal: { hp: 300, attack: -4, defense: 6, sp: 0 },
  princeRa: { hp: 1350, attack: -10, defense: 20, sp: 8 },
  sushiSparring: { hp: 760, attack: -12, defense: 12, sp: 8 },
  sakuraRoadMidboss: { hp: 980, attack: -14, defense: 18, sp: 8 },
  premiumSushiBoss: { hp: 1200, attack: -28, defense: -15, sp: 12 },
} as const;
const enemyBattleScaling = {
  princeRa: { maxHpMultiplier: 1.8 },
  sushiSparring: { maxHpMultiplier: 1.45, defenseMultiplier: 1.05 },
} as const;
const sakuraRoadNormalEnemyReward = (level: number) => ({
  rewardExperience: 40 + level * 10,
  rewardFe: 35,
});

const sakuraRoadEnemy = (targetFoodId: FoodId, level: 2 | 3 | 4): DungeonEncounterEnemyDefinition => {
  const experienceByLevel = { 2: 18, 3: 42, 4: 72 } as const;
  return {
    foodId: targetFoodId,
    experience: experienceByLevel[level],
    inheritedStatBonuses: enemyPaceStats.sakuraRoadNormal,
    ...sakuraRoadNormalEnemyReward(level),
  };
};

const sakuraRoadEnemyCandidates = [
  sakuraRoadEnemy(foodId("food_white_rice"), 2),
  sakuraRoadEnemy(foodId("food_fish"), 3),
  sakuraRoadEnemy(foodId("food_udon"), 4),
  sakuraRoadEnemy(foodId("food_vegetables"), 2),
] as const;

export const dungeonEncounterDefinitions = [
  {
    id: "sakura-road-normal-1",
    battleStateType: "normal",
    enemies: [sakuraRoadEnemyCandidates[0]],
    enemyPartyCandidates: [
      [sakuraRoadEnemyCandidates[0]],
      [sakuraRoadEnemyCandidates[1]],
      [sakuraRoadEnemyCandidates[2]],
      [sakuraRoadEnemyCandidates[3]],
      [sakuraRoadEnemyCandidates[0], sakuraRoadEnemyCandidates[2]],
      [sakuraRoadEnemyCandidates[1], sakuraRoadEnemyCandidates[3]],
    ],
    rewardDefinition: { partyExperience: 60, earnedFe: 35 },
  },
  {
    id: "sakura-road-normal-2",
    battleStateType: "normal",
    enemies: [sakuraRoadEnemyCandidates[1], sakuraRoadEnemyCandidates[2]],
    enemyPartyCandidates: [
      [sakuraRoadEnemyCandidates[0]],
      [sakuraRoadEnemyCandidates[1], sakuraRoadEnemyCandidates[2]],
      [sakuraRoadEnemyCandidates[0], sakuraRoadEnemyCandidates[2], sakuraRoadEnemyCandidates[3]],
      [sakuraRoadEnemyCandidates[1], sakuraRoadEnemyCandidates[3]],
    ],
    rareEnemyPartyCandidate: {
      rollThreshold: 0.05,
      enemies: [{
        foodId: foodId("food_chikuzenni"),
        experience: 110,
        rewardExperience: 120,
        rewardFe: 50,
      }],
    },
    rewardDefinition: { partyExperience: 130, earnedFe: 70 },
  },
  {
    id: "sakura-road-midboss-conveyor-sushi",
    battleStateType: "boss",
    enemies: [{
      foodId: foodId("food_conveyor_belt_sushi"),
      experience: 398,
      inheritedStatBonuses: enemyPaceStats.sakuraRoadMidboss,
      rewardExperience: 500,
      rewardFe: 300,
    }],
    rewardDefinition: { partyExperience: 500, earnedFe: 300 },
    firstVictoryRecipeId: "recipe_food_vinegared-rice" as RecipeId,
  },
  {
    id: "sakura-town-prince-ra-first-battle",
    battleStateType: "normal",
    enemies: [{
      foodId: foodId("food_ramen"),
      experience: 86,
      inheritedStatBonuses: enemyPaceStats.princeRa,
      battleScaling: enemyBattleScaling.princeRa,
    }],
    rewardDefinition: { partyExperience: 0, earnedFe: 0 },
  },
  {
    id: "sakura-shopping-white-rice",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_white_rice"), experience: 40 }],
    rewardDefinition: { partyExperience: 60, earnedFe: 30 },
  },
  {
    id: "sakura-shopping-egg",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_egg"), experience: 40 }],
    rewardDefinition: { partyExperience: 60, earnedFe: 30 },
  },
  {
    id: "sakura-shopping-vegetables",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_vegetables"), experience: 45 }],
    rewardDefinition: { partyExperience: 65, earnedFe: 35 },
  },
  {
    id: "sakura-shopping-udon",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_udon"), experience: 50 }],
    rewardDefinition: { partyExperience: 70, earnedFe: 40 },
  },
  {
    id: "sakura-shopping-sparring-white-rice",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_white_rice"), experience: 80 }],
    rewardDefinition: { partyExperience: 90, earnedFe: 45 },
  },
  {
    id: "sakura-residential-white-rice",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_white_rice"), experience: 55 }],
    rewardDefinition: { partyExperience: 75, earnedFe: 38 },
  },
  {
    id: "sakura-residential-vegetables",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_vegetables"), experience: 60 }],
    rewardDefinition: { partyExperience: 80, earnedFe: 42 },
  },
  {
    id: "sakura-residential-udon",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_udon"), experience: 65 }],
    rewardDefinition: { partyExperience: 85, earnedFe: 46 },
  },
  {
    id: "sakura-residential-sparring-udon",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_udon"), experience: 95 }],
    rewardDefinition: { partyExperience: 105, earnedFe: 52 },
  },
  {
    id: "sakura-shrine-fish",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_fish"), experience: 75 }],
    rewardDefinition: { partyExperience: 95, earnedFe: 50 },
  },
  {
    id: "sakura-shrine-vegetables",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_vegetables"), experience: 70 }],
    rewardDefinition: { partyExperience: 90, earnedFe: 48 },
  },
  {
    id: "sakura-shrine-udon",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_udon"), experience: 75 }],
    rewardDefinition: { partyExperience: 95, earnedFe: 50 },
  },
  {
    id: "sakura-shrine-sparring-fish",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_fish"), experience: 115 }],
    rewardDefinition: { partyExperience: 120, earnedFe: 60 },
  },
  {
    id: "sakura-bamboo-vegetables",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_vegetables"), experience: 82 }],
    rewardDefinition: { partyExperience: 100, earnedFe: 54 },
  },
  {
    id: "sakura-bamboo-udon",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_udon"), experience: 86 }],
    rewardDefinition: { partyExperience: 104, earnedFe: 56 },
  },
  {
    id: "sakura-bamboo-fish",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_fish"), experience: 86 }],
    rewardDefinition: { partyExperience: 104, earnedFe: 56 },
  },
  {
    id: "sakura-bamboo-white-rice",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_white_rice"), experience: 78 }],
    rewardDefinition: { partyExperience: 98, earnedFe: 52 },
  },
  {
    id: "sakura-bamboo-sparring-vegetables",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_vegetables"), experience: 125 }],
    rewardDefinition: { partyExperience: 128, earnedFe: 64 },
  },
  {
    id: "sakura-castle-town-white-rice",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_white_rice"), experience: 92 }],
    rewardDefinition: { partyExperience: 110, earnedFe: 60 },
  },
  {
    id: "sakura-castle-town-egg-sushi",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_egg_sushi"), experience: 110 }],
    rewardDefinition: { partyExperience: 125, earnedFe: 68 },
  },
  {
    id: "sakura-castle-town-fish",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_fish"), experience: 96 }],
    rewardDefinition: { partyExperience: 114, earnedFe: 62 },
  },
  {
    id: "sakura-castle-town-udon",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_udon"), experience: 98 }],
    rewardDefinition: { partyExperience: 116, earnedFe: 64 },
  },
  {
    id: "sakura-castle-town-vegetables",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_vegetables"), experience: 94 }],
    rewardDefinition: { partyExperience: 112, earnedFe: 62 },
  },
  {
    id: "sakura-castle-town-sparring-egg-sushi",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_egg_sushi"), experience: 140 }],
    rewardDefinition: { partyExperience: 145, earnedFe: 76 },
  },
  {
    id: "sakura-castle-fish",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_fish"), experience: 115 }],
    rewardDefinition: { partyExperience: 130, earnedFe: 70 },
  },
  {
    id: "sakura-castle-egg-sushi",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_egg_sushi"), experience: 130 }],
    rewardDefinition: { partyExperience: 140, earnedFe: 74 },
  },
  {
    id: "sakura-castle-udon",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_udon"), experience: 118 }],
    rewardDefinition: { partyExperience: 132, earnedFe: 70 },
  },
  {
    id: "sakura-castle-sparring-premium-egg-sushi",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_egg_sushi"), experience: 155 }],
    rewardDefinition: { partyExperience: 155, earnedFe: 82 },
  },
  {
    id: "sakura-town-premium-tuna-sushi-battle",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_conveyor_belt_sushi"), experience: 170, inheritedStatBonuses: enemyPaceStats.sushiSparring, battleScaling: enemyBattleScaling.sushiSparring }],
    rewardDefinition: { partyExperience: 160, earnedFe: 80 },
  },
  {
    id: "sakura-town-premium-egg-sushi-battle",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_egg_sushi"), experience: 170, inheritedStatBonuses: enemyPaceStats.sushiSparring, battleScaling: enemyBattleScaling.sushiSparring }],
    rewardDefinition: { partyExperience: 160, earnedFe: 80 },
  },
  {
    id: "sakura-town-premium-salmon-roe-sushi-battle",
    battleStateType: "normal",
    enemies: [{ foodId: foodId("food_salmon_roe_sushi"), experience: 170, inheritedStatBonuses: enemyPaceStats.sushiSparring, battleScaling: enemyBattleScaling.sushiSparring }],
    rewardDefinition: { partyExperience: 160, earnedFe: 80 },
  },
  {
    id: "sakura-stage-boss-premium-sushi",
    battleStateType: "boss",
    enemies: [{ foodId: foodId("food_premium_sushi"), experience: 260, inheritedStatBonuses: enemyPaceStats.premiumSushiBoss }],
    rewardDefinition: { partyExperience: 240, earnedFe: 150 },
  },
] as const satisfies readonly DungeonEncounterDefinition[];

const assertValidEncounterDefinition = (definition: DungeonEncounterDefinition) => {
  if (definition.enemies.length < 1 || definition.enemies.length > 3) {
    throw new RangeError(`DungeonEncounterDefinition must contain 1 to 3 enemies: ${definition.id}.`);
  }

  for (const [index, enemy] of definition.enemies.entries()) {
    if (!Number.isInteger(enemy.experience) || enemy.experience < 0) {
      throw new RangeError(`DungeonEncounterDefinition enemy experience must be a non-negative integer: ${definition.id}[${index}].`);
    }
  }
};

export const getDungeonEncounterDefinition = (
  encounterId: string,
  definitions: readonly DungeonEncounterDefinition[] = dungeonEncounterDefinitions,
): DungeonEncounterDefinition => {
  const seenIds = new Set<string>();

  for (const definition of definitions) {
    if (seenIds.has(definition.id)) {
      throw new RangeError(`Duplicate DungeonEncounterDefinition id: ${definition.id}.`);
    }
    seenIds.add(definition.id);
    assertValidEncounterDefinition(definition);
  }

  const definition = definitions.find((candidate) => candidate.id === encounterId);
  if (!definition) throw new RangeError(`DungeonEncounterDefinition not found: ${encounterId}.`);
  return definition;
};

const assertRandomRoll = (roll: number, label: string) => {
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) {
    throw new RangeError(`${label} must be >= 0 and < 1: ${roll}.`);
  }
};

export const resolveDungeonEncounterEnemies = (
  encounter: DungeonEncounterDefinition,
  randomRolls: readonly number[] = [],
): readonly DungeonEncounterEnemyDefinition[] => {
  const rareRoll = randomRolls[0] ?? 1;
  const partyRoll = randomRolls[1] ?? 0;
  assertRandomRoll(rareRoll, "Dungeon encounter rare roll");
  assertRandomRoll(partyRoll, "Dungeon encounter party roll");

  if (encounter.rareEnemyPartyCandidate && rareRoll < encounter.rareEnemyPartyCandidate.rollThreshold) {
    return encounter.rareEnemyPartyCandidate.enemies;
  }
  if (encounter.enemyPartyCandidates && encounter.enemyPartyCandidates.length > 0) {
    const index = Math.min(encounter.enemyPartyCandidates.length - 1, Math.floor(partyRoll * encounter.enemyPartyCandidates.length));
    return encounter.enemyPartyCandidates[index];
  }
  return encounter.enemies;
};
