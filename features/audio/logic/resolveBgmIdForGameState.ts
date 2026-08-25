import type { BgmId } from "@/features/audio/logic/bgmTypes";

export type BgmGameView =
  | { type: "title" }
  | { type: "food-town" }
  | { type: "recipe-map" }
  | { type: "exploration" }
  | { type: "sakura-road" }
  | { type: "sakura-stage" }
  | { type: "dungeon" }
  | { type: "battle" };

export type ResolveBgmIdForGameStateInput = {
  gameView: BgmGameView;
  isMiracleCookingOpen: boolean;
  sakuraStageMapId?: string | null;
};

const bgmByGameViewType = {
  title: "title",
  "food-town": "foodTown",
  "recipe-map": "worldMap",
  exploration: "worldMap",
  "sakura-road": "sakuraRoad",
  "sakura-stage": "sakuraTown",
  dungeon: "worldMap",
  battle: "battle",
} as const satisfies Record<BgmGameView["type"], BgmId>;

export const resolveBgmIdForGameState = ({
  gameView,
  isMiracleCookingOpen,
  sakuraStageMapId = null,
}: ResolveBgmIdForGameStateInput): BgmId | null => {
  if (gameView.type === "food-town" && isMiracleCookingOpen) {
    return "miracleCooking";
  }
  if (gameView.type === "sakura-stage" && sakuraStageMapId === "sakura-bamboo-grove") {
    return null;
  }
  return bgmByGameViewType[gameView.type] ?? null;
};
