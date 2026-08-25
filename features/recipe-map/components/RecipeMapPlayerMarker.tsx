import { HERO_PLAYER_SPRITE_SRC } from "@/features/player/logic/heroPlayerSprite";

export const RecipeMapPlayerMarker = () => (
  <div
    aria-label="現在地"
    className="pointer-events-none absolute -right-4 -top-8 z-20 h-12 w-12 animate-[recipe-map-marker_1.8s_ease-in-out_infinite] rounded-full border-[3px] border-[#6b4424] bg-[#fff4d4] bg-contain bg-center bg-no-repeat p-1 shadow-[0_4px_0_rgba(107,68,36,0.35)]"
    style={{ backgroundImage: `url(${HERO_PLAYER_SPRITE_SRC})` }}
  >
    <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border-2 border-[#6b4424] bg-[#f2cf83] px-2 text-[10px] font-black text-[#4b2b15]">
      今
    </span>
  </div>
);
