import { BattleDevClient } from "./BattleDevClient";
import type { BattleState } from "@/features/battle/types";
import { sampleMoveDefinitions } from "@/features/battle/data/moves";
import { createBattleState } from "@/features/battle/logic/createBattleState";
import { beginPlayerCommandSelection } from "@/features/battle/logic/battleActionSelection";
import { foodCatalog } from "@/features/food/data/foods";
import { experienceTables } from "@/features/food/data/experienceTables";
import { growthCurves } from "@/features/food/data/growthCurves";
import type { FoodInstance, FoodStats, FoodMasterSkeleton } from "@/features/food/types";
import type { PlayerSaveData } from "@/features/save/types";
import { foodId, foodInstanceId, moveId, saveId } from "@/features/game/types/ids";
import { SUPPORTED_PLAYER_SAVE_VERSION } from "@/features/save/logic/playerSaveSerialization";
import { createInitialRecipeMapProgress } from "@/features/save/logic/recipeMapProgress";

const zeroStats = (): FoodStats => ({
  hp: 0,
  attack: 0,
  defense: 0,
  sp: 0,
});

const getFoodDefinition = (id: string) => {
  const foodDefinition = foodCatalog.find((food) => food.id === foodId(id));
  if (!foodDefinition) {
    throw new RangeError(`Development battle food not found: ${id}.`);
  }

  return foodDefinition;
};

const getFirstMoveId = (foodDefinition: Pick<FoodMasterSkeleton, "levelRewards">) => {
  const moveReward = foodDefinition.levelRewards.find((reward) => reward.kind === "move");
  if (!moveReward) {
    throw new RangeError("Development battle food has no move reward.");
  }

  return moveReward.moveId;
};

const createFoodInstance = ({
  foodDefinition,
  instanceId,
  experience = 0,
  isHero = false,
}: {
  foodDefinition: FoodMasterSkeleton;
  instanceId: string;
  experience?: number;
  isHero?: boolean;
}): FoodInstance => ({
  instanceId: foodInstanceId(instanceId),
  foodId: foodDefinition.id,
  level: 1,
  experience,
  stats: foodDefinition.baseStats,
  progressionStatBonuses: zeroStats(),
  inheritedStatBonuses: zeroStats(),
  foodSystemStatBonuses: zeroStats(),
  knownMoveIds: [getFirstMoveId(foodDefinition)],
  knownBenefitIds: [],
  equippedSkillIds: [],
  modifierIds: [],
  miracleCookingCount: 0,
  parentInstanceIds: [],
  createdAt: "2026-07-13T00:00:00.000Z",
  ...(isHero
    ? {
        isHero: true,
        heroName: "タマゴゥ！",
        heroBonus: {
          multiplier: {
            hp: 1.1,
            sp: 1.1,
          },
          flatBonus: {
            attack: 1,
            defense: 1,
          },
        },
      }
    : {
        isHero: false,
      }),
});

const createDevelopmentBattleSetup = (): {
  battleState: BattleState;
  playerSaveData: PlayerSaveData;
} => {
  const egg = getFoodDefinition("food_egg");
  const bread = getFoodDefinition("food_bread");
  const jelly = getFoodDefinition("food_jelly");
  const chicken = getFoodDefinition("food_chicken");
  const fish = getFoodDefinition("food_fish");
  const vegetables = getFoodDefinition("food_vegetables");

  const playerParty = [
    createFoodInstance({ foodDefinition: egg, instanceId: "battle_dev_player_egg", isHero: true }),
    createFoodInstance({ foodDefinition: bread, instanceId: "battle_dev_player_bread" }),
    createFoodInstance({ foodDefinition: jelly, instanceId: "battle_dev_player_jelly" }),
  ];

  const initialState = createBattleState({
    battleId: "battle_dev_static_layout",
    battleType: "normal",
    firstSide: "player",
    playerParty,
    enemyParty: [
      {
        instanceId: foodInstanceId("battle_dev_enemy_chicken"),
        foodId: chicken.id,
        experience: 0,
        inheritedStatBonuses: zeroStats(),
        knownMoveIds: [getFirstMoveId(chicken)],
      },
      {
        instanceId: foodInstanceId("battle_dev_enemy_fish"),
        foodId: fish.id,
        experience: 0,
        inheritedStatBonuses: zeroStats(),
        knownMoveIds: [getFirstMoveId(fish)],
      },
      {
        instanceId: foodInstanceId("battle_dev_enemy_vegetables"),
        foodId: vegetables.id,
        experience: 0,
        inheritedStatBonuses: zeroStats(),
        knownMoveIds: [getFirstMoveId(vegetables)],
      },
    ],
    foodDefinitions: foodCatalog,
    moveDefinitions: sampleMoveDefinitions,
    experienceTables,
    growthCurves,
  });

  const battleState = {
    ...beginPlayerCommandSelection(initialState),
    logs: [
      { type: "battle-start" as const },
      { type: "turn-start" as const, turnNumber: 1 },
    ],
    playerCombatants: initialState.playerCombatants.map((combatant, index) => {
      if (index === 0) {
        return {
          ...combatant,
          currentHp: Math.max(1, Math.floor(combatant.maxHp * 0.52)),
          guard: { isActive: true },
          statStages: {
            ...combatant.statStages,
            attack: {
              stage: 1 as const,
              remainingTurns: 3,
            },
          },
        };
      }

      if (index === 1) {
        return {
          ...combatant,
          currentSp: 0,
          statStages: {
            ...combatant.statStages,
            defense: {
              stage: -1 as const,
              remainingTurns: 3,
            },
          },
        };
      }

      return {
        ...combatant,
        currentHp: 0,
        rest: { isResting: true, remainingTurns: 2 },
      };
    }),
    enemyCombatants: initialState.enemyCombatants.map((combatant, index) => {
      if (index === 0) {
        return {
          ...combatant,
          currentHp: Math.max(1, Math.floor(combatant.maxHp * 0.24)),
        };
      }

      if (index === 1) {
        return {
          ...combatant,
          evasionUp: { isActive: true, remainingTurns: 3 },
        };
      }

      return {
        ...combatant,
        knownMoveIds: [...combatant.knownMoveIds, moveId("move_common_vegetable_02")],
      };
    }),
  };
  const playerSaveData: PlayerSaveData = {
    id: saveId("battle_dev_save"),
    saveVersion: SUPPORTED_PLAYER_SAVE_VERSION,
    heroInstanceId: playerParty[0].instanceId,
    fe: 80,
    partyInstanceIds: playerParty.map((food) => food.instanceId),
    ownedFoods: playerParty,
    discoveredFoodIds: playerParty.map((food) => food.foodId),
    learnedRecipeIds: [],
    defeatedBossIds: [],
    storyProgress: {
      currentChapter: "battle-dev",
      unlockedAreas: ["battle-dev"],
      flags: {},
    },
    recipeMapProgress: createInitialRecipeMapProgress(),
    currentWorldLocation: {
      destination: "food-town",
      position: { x: 0, y: 0, z: 4.8 },
    },
    stageExplorationStates: [],
    foodTownStoryProgress: "ready-to-depart",
    tutorialProgress: {
      completedIds: [
        "basic-movement",
        "mayor-travel-preparation",
        "menu",
        "formation",
        "save",
        "first-battle",
        "first-recipe-guidance",
        "normal-cooking",
        "miracle-cooking",
        "first-level-up",
      ],
    },
    presentationProgress: {
      completedAreaIntroIds: [
        "presentation.areaIntro.foodTown",
        "presentation.areaIntro.sakuraRoad",
        "presentation.areaIntro.sakuraTown",
      ],
      completedOpeningIds: [
        "presentation.opening.chapter1",
      ],
    },
    createdAt: "2026-07-13T00:00:00.000Z",
    updatedAt: "2026-07-13T00:00:00.000Z",
  };

  return {
    battleState,
    playerSaveData,
  };
};

export default function BattleDevPage() {
  const { battleState, playerSaveData } = createDevelopmentBattleSetup();

  return <BattleDevClient initialBattleState={battleState} initialPlayerSaveData={playerSaveData} />;
}
