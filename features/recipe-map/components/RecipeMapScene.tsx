"use client";

import { RecipeBookMap } from "@/features/recipe-map/components/RecipeBookMap";
import type {
  RecipeMapProgressSnapshot,
  RecipeMapTravelRequest,
} from "@/features/recipe-map/logic/recipeMapTypes";

export const RecipeMapScene = ({
  isInteractionLocked = false,
  onBack,
  onStartTravel,
  progress,
}: {
  isInteractionLocked?: boolean;
  onBack: () => void;
  onStartTravel: (request: RecipeMapTravelRequest) => void;
  progress: RecipeMapProgressSnapshot;
}) => (
  <section className="relative h-full w-full overflow-hidden bg-[#3b2414]" aria-label="レシピマップ">
    <RecipeBookMap
      isInteractionLocked={isInteractionLocked}
      onBack={onBack}
      onStartTravel={onStartTravel}
      progress={progress}
    />
  </section>
);

export type {
  RecipeMapNodeId,
  RecipeMapProgressSnapshot,
  RecipeMapTravelRequest,
} from "@/features/recipe-map/logic/recipeMapTypes";
