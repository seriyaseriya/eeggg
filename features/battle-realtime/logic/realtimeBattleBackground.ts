import {
  BATTLE_BACKGROUND_DEFINITION,
  getBattleBackgroundDefinition,
  type BattleBackgroundDefinition,
  type BattleBackgroundId,
} from "@/features/battle/data/battleBackgroundDefinitions";
import type { RealtimeProductionBattleInput } from "@/features/battle-realtime/logic/realtimeProductionAdapter";

export const realtimeBattleBackgroundIds = [
  "area-1-grassland",
  "river-road",
  "sakura-road",
  "sakura-town",
  "sakura-castle",
] as const satisfies readonly BattleBackgroundId[];

export const resolveRealtimeBattleBackground = (
  input: RealtimeProductionBattleInput,
  overrideId?: BattleBackgroundId,
): BattleBackgroundDefinition => {
  if (overrideId) return getBattleBackgroundDefinition(overrideId);
  const battleId = input.battleId.toLowerCase();
  if (battleId.includes("castle") || battleId.includes("premium") || battleId.includes("boss")) {
    return getBattleBackgroundDefinition("sakura-castle");
  }
  if (battleId.includes("sakura-road") || battleId.includes("midboss")) {
    return getBattleBackgroundDefinition("sakura-road");
  }
  if (battleId.includes("sakura") || battleId.includes("sushi") || battleId.includes("prince")) {
    return getBattleBackgroundDefinition("sakura-town");
  }
  if (battleId.includes("river") || battleId.includes("road")) {
    return getBattleBackgroundDefinition("river-road");
  }
  return BATTLE_BACKGROUND_DEFINITION;
};
