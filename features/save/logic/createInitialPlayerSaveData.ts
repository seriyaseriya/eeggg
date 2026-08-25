import { foodCatalog } from "@/features/food/data/foods";
import { createInitialAdventureDiaryProgress } from "@/features/adventure-diary/logic/adventureDiary";
import type { FoodDefinition, FoodInstance, FoodStats } from "@/features/food/types";
import { foodId } from "@/features/game/types/ids";
import type { FoodInstanceId, SaveId } from "@/features/game/types/ids";
import type { PlayerSaveData } from "@/features/save/types";
import { addOwnedFoodInstanceToPlayerSaveData } from "@/features/save/logic/addOwnedFoodInstanceToPlayerSaveData";
import { SUPPORTED_PLAYER_SAVE_VERSION } from "@/features/save/logic/playerSaveSerialization";
import { createInitialRecipeMapProgress } from "@/features/save/logic/recipeMapProgress";

export const INITIAL_HERO_FOOD_ID = foodId("food_egg");
export const INITIAL_HERO_LEVEL = 1;
export const INITIAL_HERO_EXPERIENCE = 0;
export const INITIAL_FE = 0;

export type CreateInitialPlayerSaveDataInput = {
  saveId: SaveId;
  heroName: string;
  createdAt: PlayerSaveData["createdAt"];
  heroInstanceId: FoodInstanceId;
};

const isoUtcDateTimePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const zeroFoodStats = (): FoodStats => ({
  hp: 0,
  attack: 0,
  defense: 0,
  sp: 0,
});

const assertNonBlankString = (value: string, label: string) => {
  if (value.trim() === "") {
    throw new RangeError(`${label} must not be blank.`);
  }
};

const assertIsoUtcTimestamp = (value: string, label: string) => {
  const parsedDate = new Date(value);

  if (
    !isoUtcDateTimePattern.test(value) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString() !== value
  ) {
    throw new RangeError(`${label} must be an ISO 8601 UTC timestamp string.`);
  }
};

const getInitialHeroFoodDefinition = () => {
  const foodDefinition = foodCatalog.find((food) => food.id === INITIAL_HERO_FOOD_ID);

  if (!foodDefinition) {
    throw new RangeError(`Initial hero food definition not found: ${INITIAL_HERO_FOOD_ID}.`);
  }

  return foodDefinition;
};

const getInitialKnownMoveIds = (foodDefinition: Pick<FoodDefinition, "levelRewards">) =>
  foodDefinition.levelRewards.flatMap((reward) =>
    reward.level === INITIAL_HERO_LEVEL && reward.kind === "move" ? [reward.moveId] : [],
  );

const createInitialHeroFoodInstance = (
  foodDefinition: Pick<FoodDefinition, "baseStats" | "id" | "levelRewards">,
  heroInstanceId: FoodInstanceId,
  heroName: string,
  createdAt: string,
): FoodInstance => ({
  instanceId: heroInstanceId,
  foodId: foodDefinition.id,
  level: INITIAL_HERO_LEVEL,
  experience: INITIAL_HERO_EXPERIENCE,
  stats: foodDefinition.baseStats,
  progressionStatBonuses: zeroFoodStats(),
  inheritedStatBonuses: zeroFoodStats(),
  foodSystemStatBonuses: zeroFoodStats(),
  knownMoveIds: getInitialKnownMoveIds(foodDefinition),
  knownBenefitIds: [],
  equippedSkillIds: [],
  modifierIds: [],
  miracleCookingCount: 0,
  parentInstanceIds: [],
  createdAt,
  isHero: true,
  heroName,
  heroBonus: {},
});

export const createInitialPlayerSaveData = ({
  saveId,
  heroName,
  createdAt,
  heroInstanceId,
}: CreateInitialPlayerSaveDataInput): PlayerSaveData => {
  assertNonBlankString(String(saveId), "saveId");
  assertNonBlankString(heroName, "heroName");
  assertNonBlankString(String(heroInstanceId), "heroInstanceId");
  assertIsoUtcTimestamp(createdAt, "createdAt");

  const initialHeroFoodDefinition = getInitialHeroFoodDefinition();
  const heroFoodInstance = createInitialHeroFoodInstance(
    initialHeroFoodDefinition,
    heroInstanceId,
    heroName,
    createdAt,
  );

  const baseSaveData: PlayerSaveData = {
    id: saveId,
    saveVersion: SUPPORTED_PLAYER_SAVE_VERSION,
    heroInstanceId,
    fe: INITIAL_FE,
    partyInstanceIds: [heroInstanceId],
    ownedFoods: [],
    discoveredFoodIds: [],
    learnedRecipeIds: [],
    defeatedBossIds: [],
    storyProgress: {
      currentChapter: "opening",
      unlockedAreas: [],
      flags: {},
    },
    recipeMapProgress: createInitialRecipeMapProgress(),
    currentWorldLocation: {
      destination: "food-town",
      position: { x: 0, y: 0, z: 4.8 },
    },
    stageExplorationStates: [],
    foodTownStoryProgress: "talk-to-mother",
    tutorialProgress: {
      completedIds: [],
    },
    presentationProgress: {
      completedAreaIntroIds: [],
      completedOpeningIds: [],
    },
    adventureDiaryProgress: createInitialAdventureDiaryProgress(),
    createdAt,
    updatedAt: createdAt,
  };

  return addOwnedFoodInstanceToPlayerSaveData({
    saveData: baseSaveData,
    foodInstance: heroFoodInstance,
  });
};
