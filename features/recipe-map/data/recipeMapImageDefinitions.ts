import type { RecipeMapNodeId } from "@/features/recipe-map/logic/recipeMapTypes";
import { HERO_PLAYER_SPRITE_SRC } from "@/features/player/logic/heroPlayerSprite";

export const RECIPE_MAP_IMAGE_DEFINITIONS = {
  bookTexturePath: "/images/recipe-map/book-spread.png",
  tableTexturePath: "/images/recipe-map/wood-table.png",
  playerMarkerPath: HERO_PLAYER_SPRITE_SRC,
  fallbackNodePattern: "paper-cutout",
  nodeImages: {
    "food-town": "/images/world/recipe-map/food-town.png",
    "exploration-area-1": "/images/recipe-map/nodes/exploration-area-1.png",
    "sakura-branch": "/images/recipe-map/nodes/sakura-branch.png",
    "sakura-road": "/images/world/recipe-map/sakura-town.png",
    "exploration-area-2": "/images/recipe-map/nodes/exploration-area-2.png",
    "sakura-town": "/images/recipe-map/nodes/sakura-town.png",
    "exploration-area-3": "/images/recipe-map/nodes/exploration-area-3.png",
    port: "/images/recipe-map/nodes/port.png",
    "mozzarella-town": "/images/recipe-map/nodes/mozzarella-town.png",
  },
} as const satisfies {
  bookTexturePath: string;
  tableTexturePath: string;
  playerMarkerPath: string;
  fallbackNodePattern: string;
  nodeImages: Record<RecipeMapNodeId, string>;
};
