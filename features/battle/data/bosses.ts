import type { BossDefinition } from "@/features/battle/types";
import { bossId, foodId } from "@/features/game/types/ids";

export const sampleBossDefinitions = [
  {
    id: bossId("boss_egg_royale"),
    foodId: foodId("food_egg_royale"),
    name: "エッグロワイヤル",
    battlePartyFoodIds: [foodId("food_egg_royale")],
    actionPatternId: "boss_pattern_golden_egg",
  },
] satisfies BossDefinition[];
