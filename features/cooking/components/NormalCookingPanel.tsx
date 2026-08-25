import Image from "next/image";
import type { RecipeDefinition } from "@/features/cooking/types";
import type { FoodDefinition } from "@/features/food/types";
import { getFoodRankLabel, getFoodSystemLabel } from "@/features/food/logic/foodDisplayLabels";
import type { RecipeId } from "@/features/game/types/ids";
import { resolveFoodPortrait } from "@/features/portraits/logic/resolveFoodPortrait";
import { MAX_OWNED_FOOD_COUNT } from "@/features/save/logic/cookRecipe";
import type { PlayerSaveData } from "@/features/save/types";

export type NormalCookingPanelProps = {
  foodDefinitions: readonly Pick<FoodDefinition, "id" | "name" | "rank" | "system">[];
  isExecuting: boolean;
  onSelectRecipe: (recipeId: RecipeId) => void;
  playerSaveData: PlayerSaveData;
  recipeDefinitions: readonly RecipeDefinition[];
  selectedRecipeId: RecipeId | null;
};

const getFoodDefinition = (
  foodDefinitions: readonly Pick<FoodDefinition, "id" | "name" | "rank" | "system">[],
  recipeDefinition: RecipeDefinition,
) => foodDefinitions.find((food) => food.id === recipeDefinition.resultFoodId) ?? null;

const getCookDisabledReason = ({
  playerSaveData,
  recipeDefinition,
}: {
  playerSaveData: PlayerSaveData;
  recipeDefinition: RecipeDefinition;
}) => {
  if (playerSaveData.ownedFoods.length >= MAX_OWNED_FOOD_COUNT) return "所持上限です";
  if (playerSaveData.fe < recipeDefinition.feCost) return "FE不足";
  return null;
};

export const NormalCookingPanel = ({
  foodDefinitions,
  isExecuting,
  onSelectRecipe,
  playerSaveData,
  recipeDefinitions,
  selectedRecipeId,
}: NormalCookingPanelProps) => {
  const ownedRecipeDefinitions = recipeDefinitions.filter((recipe) =>
    playerSaveData.learnedRecipeIds.includes(recipe.id),
  );

  if (ownedRecipeDefinitions.length === 0) {
    return (
      <div className="grid place-items-center p-6 text-center">
        <p className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] px-6 py-5 text-xl font-black">
          まだ調理できるレシピを持っていません。
        </p>
      </div>
    );
  }

  return (
    <div className="grid min-h-0 grid-rows-[auto_1fr] gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] px-4 py-3">
        <div>
          <h3 className="text-xl font-black">通常調理</h3>
          <p className="mt-1 text-sm font-bold text-[#7a4a25]">
            所持レシピから新しいフードを調理します。
          </p>
        </div>
        <p className="rounded-full border-2 border-[#6b4424] bg-[#fff0b9] px-4 py-2 text-sm font-black">
          現在FE {playerSaveData.fe}
        </p>
      </div>

      <div className="min-h-0 overflow-y-auto pr-1">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {ownedRecipeDefinitions.map((recipeDefinition) => {
            const foodDefinition = getFoodDefinition(foodDefinitions, recipeDefinition);
            const disabledReason = getCookDisabledReason({ playerSaveData, recipeDefinition });
            const selected = selectedRecipeId === recipeDefinition.id;
            const portrait = foodDefinition ? resolveFoodPortrait(foodDefinition.id, foodDefinition.name) : null;

            return (
              <article
                key={recipeDefinition.id}
                className={`grid gap-3 rounded-[22px] border-2 p-3 ${
                  selected ? "border-[#31582f] bg-[#dff0c5]" : "border-[#d0a263] bg-[#fff9e6]"
                }`}
              >
                <div className="grid grid-cols-[6rem_1fr] gap-3">
                  <div className="grid h-24 w-24 place-items-center rounded-[18px] border-2 border-[#d0a263] bg-[#fff4d4]">
                    {portrait ? (
                      <Image
                        src={portrait.portraitSrc}
                        alt={foodDefinition?.name ?? recipeDefinition.name}
                        width={128}
                        height={128}
                        className="h-20 w-20 object-contain"
                      />
                    ) : (
                      <span className="text-xs font-black">?</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-lg font-black">{foodDefinition?.name ?? recipeDefinition.name}</p>
                    {foodDefinition ? (
                      <p className="mt-1 text-xs font-bold text-[#7a4a25]">
                        {getFoodRankLabel(foodDefinition.rank)} / {getFoodSystemLabel(foodDefinition.system)}
                      </p>
                    ) : null}
                    <p className="mt-2 rounded-full bg-[#fff4d4] px-3 py-1 text-sm font-black">
                      必要FE {recipeDefinition.feCost}
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#7a4a25]">レシピ: {recipeDefinition.name}</p>
                  </div>
                </div>

                {disabledReason ? (
                  <p className="rounded-[14px] bg-[#ffd8c9] px-3 py-2 text-sm font-black text-[#8d2d1f]">
                    {disabledReason}
                  </p>
                ) : null}

                <button
                  type="button"
                  disabled={disabledReason !== null || isExecuting}
                  className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-5 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f] disabled:opacity-60"
                  onClick={() => onSelectRecipe(recipeDefinition.id)}
                >
                  調理する
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
