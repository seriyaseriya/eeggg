import type { MoveDefinition } from "@/features/battle/types";
import { getFoodRankLabel, getFoodSystemLabel } from "@/features/food/logic/foodDisplayLabels";
import type { FoodMasterSkeleton, FoodStats, ModifierDefinition } from "@/features/food/types";
import type { FoodId, MoveId } from "@/features/game/types/ids";
import { resolveFoodPortrait } from "@/features/portraits/logic/resolveFoodPortrait";

const UNKNOWN_TEXT = "？？？";

type EncyclopediaFoodDefinition = FoodMasterSkeleton & {
  encyclopediaText?: string;
};

export type EncyclopediaListItemViewModel = {
  foodId: FoodId;
  encyclopediaNo: number;
  name: string;
  portraitSrc: string;
  portraitAlt: string;
  isSilhouette: boolean;
  isCursor: boolean;
};

export type EncyclopediaDetailViewModel = {
  foodId: FoodId;
  encyclopediaNo: number;
  name: string;
  portraitSrc: string;
  portraitAlt: string;
  isSilhouette: boolean;
  rank: string;
  system: string;
  description: string;
  stats: FoodStats | typeof UNKNOWN_TEXT;
  moveNames: readonly string[] | typeof UNKNOWN_TEXT;
  modifierNames: readonly string[] | typeof UNKNOWN_TEXT;
};

export type EncyclopediaPageViewModel = {
  foods: readonly EncyclopediaListItemViewModel[];
  detail: EncyclopediaDetailViewModel | null;
  discoveredCount: number;
  totalCount: number;
  completionRate: number;
};

export type CreateEncyclopediaPageViewModelInput = {
  foodDefinitions: readonly EncyclopediaFoodDefinition[];
  discoveredFoodIds: readonly FoodId[];
  selectedFoodId: FoodId | null;
  cursorIndex: number;
  moveDefinitions: readonly Pick<MoveDefinition, "id" | "name">[];
  modifierDefinitions: readonly Pick<ModifierDefinition, "id" | "name">[];
};

const sortByEncyclopediaNo = (foodDefinitions: readonly EncyclopediaFoodDefinition[]) =>
  [...foodDefinitions].sort((a, b) => a.encyclopediaNo - b.encyclopediaNo);

const createDiscoveredFoodIdSet = (
  foodDefinitions: readonly Pick<EncyclopediaFoodDefinition, "id">[],
  discoveredFoodIds: readonly FoodId[],
) => {
  const validFoodIds = new Set(foodDefinitions.map((foodDefinition) => foodDefinition.id));
  return new Set(discoveredFoodIds.filter((foodId) => validFoodIds.has(foodId)));
};

const getMoveName = (
  moveDefinitions: readonly Pick<MoveDefinition, "id" | "name">[],
  moveId: MoveId,
) => {
  const moveDefinition = moveDefinitions.find((definition) => definition.id === moveId);
  if (!moveDefinition) throw new RangeError(`MoveDefinition not found: ${moveId}.`);
  return moveDefinition.name;
};

const getFoodMoveNames = (
  foodDefinition: Pick<EncyclopediaFoodDefinition, "levelRewards">,
  moveDefinitions: readonly Pick<MoveDefinition, "id" | "name">[],
) =>
  foodDefinition.levelRewards
    .filter((reward) => reward.kind === "move")
    .map((reward) => getMoveName(moveDefinitions, reward.moveId));

const createListItemViewModel = ({
  cursorIndex,
  foodDefinition,
  index,
  isDiscovered,
}: {
  cursorIndex: number;
  foodDefinition: EncyclopediaFoodDefinition;
  index: number;
  isDiscovered: boolean;
}): EncyclopediaListItemViewModel => {
  const portrait = resolveFoodPortrait(foodDefinition.id, foodDefinition.name);
  return {
    foodId: foodDefinition.id,
    encyclopediaNo: foodDefinition.encyclopediaNo,
    name: isDiscovered ? foodDefinition.name : UNKNOWN_TEXT,
    portraitSrc: portrait.portraitSrc,
    portraitAlt: isDiscovered ? foodDefinition.name : UNKNOWN_TEXT,
    isSilhouette: !isDiscovered,
    isCursor: cursorIndex === index,
  };
};

const createDetailViewModel = ({
  discoveredFoodIds,
  foodDefinition,
  modifierDefinitions,
  moveDefinitions,
}: {
  discoveredFoodIds: ReadonlySet<FoodId>;
  foodDefinition: EncyclopediaFoodDefinition;
  modifierDefinitions: readonly Pick<ModifierDefinition, "id" | "name">[];
  moveDefinitions: readonly Pick<MoveDefinition, "id" | "name">[];
}): EncyclopediaDetailViewModel => {
  const isDiscovered = discoveredFoodIds.has(foodDefinition.id);
  const portrait = resolveFoodPortrait(foodDefinition.id, foodDefinition.name);
  if (!isDiscovered) {
    return {
      foodId: foodDefinition.id,
      encyclopediaNo: foodDefinition.encyclopediaNo,
      name: UNKNOWN_TEXT,
      portraitSrc: portrait.portraitSrc,
      portraitAlt: UNKNOWN_TEXT,
      isSilhouette: true,
      rank: UNKNOWN_TEXT,
      system: UNKNOWN_TEXT,
      description: UNKNOWN_TEXT,
      stats: UNKNOWN_TEXT,
      moveNames: UNKNOWN_TEXT,
      modifierNames: UNKNOWN_TEXT,
    };
  }

  return {
    foodId: foodDefinition.id,
    encyclopediaNo: foodDefinition.encyclopediaNo,
    name: foodDefinition.name,
    portraitSrc: portrait.portraitSrc,
    portraitAlt: foodDefinition.name,
    isSilhouette: false,
    rank: getFoodRankLabel(foodDefinition.rank),
    system: getFoodSystemLabel(foodDefinition.system),
    description:
      foodDefinition.encyclopediaText ??
      `${foodDefinition.name}は${getFoodSystemLabel(foodDefinition.system)}系統の${getFoodRankLabel(foodDefinition.rank)}ランクフードです。`,
    stats: { ...foodDefinition.baseStats },
    moveNames: getFoodMoveNames(foodDefinition, moveDefinitions),
    modifierNames: modifierDefinitions.map((modifierDefinition) => modifierDefinition.name),
  };
};

export const createEncyclopediaPageViewModel = ({
  cursorIndex,
  discoveredFoodIds,
  foodDefinitions,
  modifierDefinitions,
  moveDefinitions,
  selectedFoodId,
}: CreateEncyclopediaPageViewModelInput): EncyclopediaPageViewModel => {
  const sortedFoodDefinitions = sortByEncyclopediaNo(foodDefinitions);
  const discoveredFoodIdSet = createDiscoveredFoodIdSet(sortedFoodDefinitions, discoveredFoodIds);
  const totalCount = sortedFoodDefinitions.length;
  const discoveredCount = discoveredFoodIdSet.size;
  const selectedFoodDefinition = selectedFoodId
    ? sortedFoodDefinitions.find((foodDefinition) => foodDefinition.id === selectedFoodId) ?? null
    : null;

  return {
    foods: sortedFoodDefinitions.map((foodDefinition, index) =>
      createListItemViewModel({
        cursorIndex,
        foodDefinition,
        index,
        isDiscovered: discoveredFoodIdSet.has(foodDefinition.id),
      }),
    ),
    detail: selectedFoodDefinition
      ? createDetailViewModel({
          discoveredFoodIds: discoveredFoodIdSet,
          foodDefinition: selectedFoodDefinition,
          modifierDefinitions,
          moveDefinitions,
        })
      : null,
    discoveredCount,
    totalCount,
    completionRate: totalCount === 0 ? 0 : discoveredCount / totalCount,
  };
};
