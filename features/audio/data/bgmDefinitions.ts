import type { BgmDefinition, BgmId } from "@/features/audio/logic/bgmTypes";

export const bgmDefinitions = [
  { id: "title", src: "/audio/bgm/title.mp3", loop: true, volume: 0.5 },
  { id: "opening", src: "/audio/bgm/opening.mp3", loop: true, volume: 0.3 },
  { id: "foodTown", src: "/audio/bgm/food-town.mp3", loop: true, volume: 0.5 },
  { id: "worldMap", src: "/audio/bgm/world-map.mp3", loop: true, volume: 0.5 },
  { id: "miracleCooking", src: "/audio/bgm/miracle-cooking.mp3", loop: true, volume: 0.5 },
  { id: "sakuraRoad", src: "/audio/bgm/sakura-road.mp3", loop: true, volume: 0.5 },
  { id: "sakuraTown", src: "/audio/bgm/sakura-town.mp3", loop: true, volume: 0.5 },
  { id: "battle", src: "/audio/bgm/battle.mp3", loop: true, volume: 0.5 },
] as const satisfies readonly BgmDefinition[];

export const getBgmDefinition = (bgmId: BgmId): BgmDefinition => {
  const definition = bgmDefinitions.find((candidate) => candidate.id === bgmId);
  if (!definition) throw new RangeError(`BgmDefinition not found: ${bgmId}.`);
  return definition;
};
