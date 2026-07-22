import type { DungeonDefinition, DungeonMapDefinition } from "@/features/dungeon/logic/dungeonDefinition";

const SAKURA_ROAD_CAMERA = {
  position: [0, 4.4, 5.2],
  fov: 42,
  near: 0.1,
  far: 90,
  followHeight: 4.4,
  trailingZ: 5.2,
} as const;

const createSakuraRoadMap = ({
  enemySymbols,
  exits,
  id,
  title,
}: {
  id: string;
  title: string;
  exits: DungeonMapDefinition["exits"];
  enemySymbols: DungeonMapDefinition["enemySymbols"];
}): DungeonMapDefinition => ({
  id,
  displayName: title,
  playerSpawn: [0, 0, 0],
  playerRadius: 0.42,
  outerRadius: 18,
  ground: {
    size: [26, 32],
    color: "#e6c98f",
    roughness: 0.92,
  },
  roads: [
    {
      id: "main-road",
      position: [0, 0.012, 0],
      width: 4,
      length: 26,
      color: "#b77747",
      roughness: 0.95,
    },
  ],
  colliders: [],
  enemySymbols,
  exits,
  camera: SAKURA_ROAD_CAMERA,
  sky: {
    color: "#edc4d1",
    fogNear: 22,
    fogFar: 46,
  },
  lighting: {
    ambientIntensity: 0.78,
    directionalPosition: [5, 9, 6],
    directionalIntensity: 1.15,
  },
});

export const SAKURA_ROAD_DEFINITION: DungeonDefinition = {
  id: "sakura-road",
  displayName: "サクラ街道",
  initialMapId: "sakura-road-1",
  maps: [
    createSakuraRoadMap({
      id: "sakura-road-1",
      title: "サクラ街道 1",
      enemySymbols: [
        {
          id: "sakura-road-1-enemy-1",
          position: [-3.2, 0, -2.4],
          radius: 0.9,
          encounterId: "sakura-road-normal-1",
        },
      ],
      exits: [
        {
          id: "recipe-map-exit",
          label: "レシピマップ",
          position: { x: 0, z: 8.2 },
          markerPosition: [0, 1.8, 8.2],
          interactionRadius: 2.2,
          destination: { type: "world", destinationId: "recipe-map" },
          confirmMessage: "レシピマップへ戻りますか？",
        },
        {
          id: "to-map-2",
          label: "サクラ街道 2",
          position: { x: 0, z: -8.2 },
          markerPosition: [0, 1.8, -8.2],
          interactionRadius: 2.2,
          destination: { type: "dungeon-map", mapId: "sakura-road-2" },
          confirmMessage: "サクラ街道 2へ進みますか？",
        },
      ],
    }),
    createSakuraRoadMap({
      id: "sakura-road-2",
      title: "サクラ街道 2",
      enemySymbols: [
        {
          id: "sakura-road-2-enemy-1",
          position: [3.4, 0, 2.8],
          radius: 0.9,
          encounterId: "sakura-road-normal-2",
        },
        {
          id: "sakura-road-2-enemy-2",
          position: [-3.6, 0, -3.4],
          radius: 0.9,
          encounterId: "sakura-road-normal-2",
        },
      ],
      exits: [
        {
          id: "to-map-1",
          label: "サクラ街道 1",
          position: { x: 0, z: 8.2 },
          markerPosition: [0, 1.8, 8.2],
          interactionRadius: 2.2,
          destination: { type: "dungeon-map", mapId: "sakura-road-1" },
          confirmMessage: "サクラ街道 1へ戻りますか？",
        },
        {
          id: "to-map-3",
          label: "サクラ街道 3",
          position: { x: 0, z: -8.2 },
          markerPosition: [0, 1.8, -8.2],
          interactionRadius: 2.2,
          destination: { type: "dungeon-map", mapId: "sakura-road-3" },
          confirmMessage: "サクラ街道 3へ進みますか？",
        },
      ],
    }),
    createSakuraRoadMap({
      id: "sakura-road-3",
      title: "サクラ街道 3",
      enemySymbols: [
        {
          id: "sakura-road-3-enemy-1",
          position: [3.2, 0, -1.8],
          radius: 0.95,
          encounterId: "sakura-road-normal-3",
        },
      ],
      exits: [
        {
          id: "to-map-2",
          label: "サクラ街道 2",
          position: { x: 0, z: 8.2 },
          markerPosition: [0, 1.8, 8.2],
          interactionRadius: 2.2,
          destination: { type: "dungeon-map", mapId: "sakura-road-2" },
          confirmMessage: "サクラ街道 2へ戻りますか？",
        },
        {
          id: "deepest-point",
          label: "サクラの町",
          position: { x: 0, z: -8.2 },
          markerPosition: [0, 1.8, -8.2],
          interactionRadius: 2.2,
          destination: { type: "world", destinationId: "sakura-stage" },
          confirmMessage: "サクラの町へ進みますか？",
        },
      ],
    }),
  ],
} as const;
