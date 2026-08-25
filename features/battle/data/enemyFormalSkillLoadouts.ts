import { foodCatalog } from "@/features/food/data/foods";
import type { FoodSystem } from "@/features/food/types";
import type { FoodId, SkillId } from "@/features/game/types/ids";
import { skillId } from "@/features/game/types/ids";

export type EnemyBattleRole = "normal" | "strong" | "npc" | "boss";

export type EnemyFormalSkillLoadoutContext = {
  battleId?: string;
  battleRole: EnemyBattleRole;
  foodId: FoodId;
};

const commonSkillLoadoutsByFoodSystem = {
  bread: {
    moves: ["common_001", "common_002", "common_003", "common_004"],
    benefits: ["common_005", "common_006"],
  },
  rice: {
    moves: ["common_007", "common_008", "common_009", "common_010"],
    benefits: ["common_011", "common_012"],
  },
  noodle: {
    moves: ["common_013", "common_014", "common_015", "common_016"],
    benefits: ["common_017", "common_018"],
  },
  meat: {
    moves: ["common_019", "common_020", "common_021", "common_022"],
    benefits: ["common_023", "common_024"],
  },
  seafood: {
    moves: ["common_025", "common_026", "common_027", "common_028"],
    benefits: ["common_029", "common_030"],
  },
  vegetable: {
    moves: ["common_031", "common_032", "common_033", "common_034"],
    benefits: ["common_039", "common_040"],
  },
  dairy: {
    moves: ["common_042", "common_043", "common_044", "common_045"],
    benefits: ["common_048", "common_049"],
  },
  egg: {
    moves: ["common_050", "common_051", "common_052", "common_053"],
    benefits: ["common_055", "common_150"],
  },
  sweet: {
    moves: ["common_056", "common_057", "common_058", "common_059"],
    benefits: ["common_060", "common_061"],
  },
  none: {
    moves: [],
    benefits: [],
  },
} as const satisfies Record<FoodSystem, { moves: readonly string[]; benefits: readonly string[] }>;

const uniqueSkillLoadoutsByFoodId: Record<string, readonly string[]> = {
  food_white_rice: ["move_exclusive_food_white_rice_01"],
  food_fish: ["move_exclusive_food_fish_01"],
  food_udon: ["move_exclusive_food_udon_01"],
  food_vegetables: ["move_exclusive_food_vegetables_01"],
  food_egg: ["move_exclusive_food_egg_01"],
  food_ramen: ["move_exclusive_food_ramen_01"],
  food_premium_sushi: ["move_exclusive_food_premium_sushi_01", "move_exclusive_food_premium_sushi_02"],
  food_toast: ["move_exclusive_food_toast_01"],
  food_conveyor_belt_sushi: ["move_exclusive_food_conveyor_belt_sushi_01"],
  food_egg_sushi: ["move_exclusive_food_egg_sushi_01"],
  food_salmon_roe_sushi: ["move_exclusive_food_salmon_roe_sushi_01"],
  food_chikuzenni: ["move_exclusive_food_chikuzenni_01"],
};

const explicitSkillLoadoutsByBattleAndFoodId: Record<string, readonly string[]> = {
  "area1-tutorial-battle:food_fish": [],
  "area1-tutorial-battle:food_udon": [],
  "area1-tutorial-battle:food_vegetables": [],

  "area1-normal-battle:food_white_rice": ["common_007"],
  "area1-normal-battle:food_fish": ["common_025"],
  "area1-normal-battle:food_udon": ["common_013"],
  "area1-normal-battle:food_vegetables": ["common_031"],
  "area1-rare-battle:food_white_rice": ["common_007", "common_011"],
  "area1-rare-battle:food_fish": ["common_025", "common_029"],
  "area1-rare-battle:food_udon": ["common_013", "common_017"],
  "area1-rare-battle:food_vegetables": ["common_031", "common_039"],
  "area1-strong-battle:food_chikuzenni": ["move_exclusive_food_chikuzenni_01", "common_033"],
  "area1-strong-battle:food_fish": ["common_025", "common_026"],

  "sakura-road-normal-1:food_white_rice": ["common_007"],
  "sakura-road-normal-1:food_fish": ["common_025"],
  "sakura-road-normal-1:food_udon": ["common_013"],
  "sakura-road-normal-1:food_vegetables": ["common_031"],
  "sakura-road-normal-2:food_white_rice": ["common_007"],
  "sakura-road-normal-2:food_fish": ["common_025"],
  "sakura-road-normal-2:food_udon": ["common_013"],
  "sakura-road-normal-2:food_vegetables": ["common_031"],
  "sakura-road-normal-2:food_chikuzenni": ["move_exclusive_food_chikuzenni_01", "common_033"],

  "sakura-town-prince-ra-first-battle:food_ramen": ["move_exclusive_food_ramen_01", "common_013"],
  "sakura-town-premium-tuna-sushi-battle:food_conveyor_belt_sushi": ["move_exclusive_food_conveyor_belt_sushi_01", "common_007"],
  "sakura-town-premium-egg-sushi-battle:food_egg_sushi": ["move_exclusive_food_egg_sushi_01", "common_051"],
  "sakura-town-premium-salmon-roe-sushi-battle:food_salmon_roe_sushi": ["move_exclusive_food_salmon_roe_sushi_01", "common_076"],
  "sakura-road-midboss-conveyor-sushi:food_conveyor_belt_sushi": ["move_exclusive_food_conveyor_belt_sushi_01", "common_007", "common_076"],
  "sakura-stage-boss-premium-sushi:food_premium_sushi": [
    "move_exclusive_food_premium_sushi_02",
    "move_exclusive_food_premium_sushi_01",
    "common_077",
    "common_012",
  ],
};

const getFoodSystem = (foodIdValue: FoodId): FoodSystem => {
  const foodDefinition = foodCatalog.find((food) => food.id === foodIdValue);
  return foodDefinition?.system ?? "none";
};

const unique = (values: readonly string[]) => [...new Set(values)].map(skillId).slice(0, 4);

const getExplicitSkillLoadout = (battleId: string | undefined, foodIdValue: FoodId): SkillId[] | null => {
  if (!battleId) return null;
  const explicit = explicitSkillLoadoutsByBattleAndFoodId[`${battleId}:${String(foodIdValue)}`];
  return explicit ? unique(explicit) : null;
};

export const getEnemyFormalSkillLoadout = ({
  battleId,
  battleRole,
  foodId,
}: EnemyFormalSkillLoadoutContext): SkillId[] => {
  const explicitLoadout = getExplicitSkillLoadout(battleId, foodId);
  if (explicitLoadout) return explicitLoadout;

  const systemLoadout = commonSkillLoadoutsByFoodSystem[getFoodSystem(foodId)];
  const uniqueLoadout = uniqueSkillLoadoutsByFoodId[String(foodId)] ?? [];

  if (battleRole === "normal") {
    return unique(systemLoadout.moves.slice(0, 2));
  }

  if (battleRole === "strong") {
    return unique([...systemLoadout.moves.slice(0, 2), ...systemLoadout.benefits.slice(0, 1)]);
  }

  if (battleRole === "npc") {
    return unique([...uniqueLoadout.slice(0, 1), ...systemLoadout.moves.slice(0, 2), ...systemLoadout.benefits.slice(0, 1)]);
  }

  return unique([...uniqueLoadout.slice(0, 2), ...systemLoadout.moves.slice(0, 1), ...systemLoadout.benefits.slice(0, 1)]);
};

export const chapter1ExplicitEnemyFormalSkillLoadouts = explicitSkillLoadoutsByBattleAndFoodId;
