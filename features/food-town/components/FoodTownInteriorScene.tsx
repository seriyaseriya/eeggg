"use client";

import { Stage2DScene } from "@/features/stage-2d/components/Stage2DScene";
import { getFoodTownInterior2DMapDefinition } from "@/features/food-town/logic/foodTownInterior2DMapDefinitions";
import { FOOD_TOWN_INTERIOR_2D_STAGE_DEFINITION } from "@/features/food-town/logic/foodTownInterior2DStageDefinition";
import type { FoodTownInteriorId } from "@/features/food-town/logic/foodTownInteriorDefinitions";
import type { FoodTownStoryEventId, FoodTownStoryProgress } from "@/features/food-town/logic/foodTownStory";

export const FoodTownInteriorScene = ({
  facilityId,
  isInteractionLocked,
  onExit,
  onStoryEventComplete,
  storyObjective,
  storyProgress,
}: {
  facilityId: FoodTownInteriorId;
  isInteractionLocked: boolean;
  onExit: () => void;
  onStoryEventComplete: (eventId: FoodTownStoryEventId) => void;
  storyObjective: string;
  storyProgress: FoodTownStoryProgress;
}) => {
  const definition = getFoodTownInterior2DMapDefinition(facilityId);

  return (
    <section className="absolute inset-0 z-30 h-full w-full overflow-hidden bg-[#23160d]">
      <Stage2DScene
        definition={definition}
        isInteractionLocked={isInteractionLocked}
        onNavigateWorld={() => onExit()}
        onStageMapChange={(mapId) => {
          if (mapId === "food-town-outdoor") onExit();
        }}
        onStoryEventComplete={(eventId) => onStoryEventComplete(eventId as FoodTownStoryEventId)}
        stageDefinition={FOOD_TOWN_INTERIOR_2D_STAGE_DEFINITION}
        stageId={FOOD_TOWN_INTERIOR_2D_STAGE_DEFINITION.id}
        storyObjective={storyObjective}
        storyProgress={storyProgress}
      />
    </section>
  );
};
