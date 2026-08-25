import type { DungeonDefinition, DungeonMapDefinition } from "@/features/dungeon/logic/dungeonDefinition";
import { foodId, recipeId } from "@/features/game/types/ids";
import { DEFAULT_PLAYER_SPEED_UNITS_PER_SECOND } from "@/features/world/logic/worldPlayerMovement";

export const SAKURA_ROAD_IMAGE_DEFINITIONS = {
  background: "/images/sakura-road/backgrounds/sakura-road-street.png",
  ground: "/images/sakura-road/grounds/sakura-road-sand.png",
  lantern: "/images/sakura-road/objects/sakura-road-lantern.png",
} as const;

const SAKURA_ROAD_CAMERA = {
  position: [0, 2.35, 9.5],
  fov: 38,
  near: 0.1,
  far: 120,
  fixedLookAtZ: 0.08,
  fixedZ: 9.5,
  followHeight: 2.35,
  followZStrength: 0,
  lookAtHeight: 1.22,
  trailingZ: 9.5,
} as const;

const SAKURA_ROAD_MAP_WIDTH = 72;
const SAKURA_ROAD_MAP_DEPTH = 12;
const SAKURA_ROAD_BACKGROUND_Z = -5.2;
const SAKURA_ROAD_LEFT_EDGE = -32;
const SAKURA_ROAD_RIGHT_EDGE = 32;
const SAKURA_ROAD_SPAWN_LEFT = [-30, 0, 0] as const;
const SAKURA_ROAD_MOVEMENT_BOUNDS = {
  minX: -32.8,
  maxX: 32.8,
  minZ: -3.8,
  maxZ: 3.8,
} as const;
const SAKURA_ROAD_ENEMY_SPEED_RATIO = 0.62;
const SAKURA_ROAD_ENEMY_RETURN_SPEED_RATIO = 0.6;
const SAKURA_ROAD_ENEMY_CHASE = {
  chaseStartDistance: 9.6,
  chaseStopDistance: 12,
  chaseDurationSeconds: 3,
  chaseSpeed: DEFAULT_PLAYER_SPEED_UNITS_PER_SECOND * SAKURA_ROAD_ENEMY_SPEED_RATIO,
  returnSpeed: DEFAULT_PLAYER_SPEED_UNITS_PER_SECOND * SAKURA_ROAD_ENEMY_SPEED_RATIO * SAKURA_ROAD_ENEMY_RETURN_SPEED_RATIO,
} as const;

const createBackgrounds = (prefix: string): DungeonMapDefinition["illustrations"] => [
  {
    id: `${prefix}-background-left`,
    position: [-24, 4.2, SAKURA_ROAD_BACKGROUND_Z],
    width: 24,
    height: 8.4,
    renderOrder: -6,
    texturePath: SAKURA_ROAD_IMAGE_DEFINITIONS.background,
  },
  {
    id: `${prefix}-background-center`,
    position: [0, 4.2, SAKURA_ROAD_BACKGROUND_Z],
    width: 24,
    height: 8.4,
    renderOrder: -6,
    texturePath: SAKURA_ROAD_IMAGE_DEFINITIONS.background,
  },
  {
    id: `${prefix}-background-right`,
    position: [24, 4.2, SAKURA_ROAD_BACKGROUND_Z],
    width: 24,
    height: 8.4,
    renderOrder: -6,
    texturePath: SAKURA_ROAD_IMAGE_DEFINITIONS.background,
  },
];

const createLanterns = (prefix: string, xs: readonly number[]): DungeonMapDefinition["illustrations"] =>
  xs.map((x, index) => ({
    id: `${prefix}-lantern-${index + 1}`,
    position: [x, 1.25, -1.9],
    width: 1.15,
    height: 2.5,
    renderOrder: 2,
    texturePath: SAKURA_ROAD_IMAGE_DEFINITIONS.lantern,
  }));

const createSakuraRoadMap = ({
  chests = [],
  enemySymbols,
  exits,
  id,
  illustrations = [],
  npcs = [],
  playerSpawn = SAKURA_ROAD_SPAWN_LEFT,
  title,
}: {
  chests?: DungeonMapDefinition["chests"];
  enemySymbols: DungeonMapDefinition["enemySymbols"];
  exits: DungeonMapDefinition["exits"];
  id: string;
  illustrations?: DungeonMapDefinition["illustrations"];
  npcs?: DungeonMapDefinition["npcs"];
  playerSpawn?: DungeonMapDefinition["playerSpawn"];
  title: string;
}): DungeonMapDefinition => ({
  id,
  displayName: title,
  playerSpawn,
  playerRadius: 0.42,
  outerRadius: 38,
  ground: {
    size: [SAKURA_ROAD_MAP_WIDTH, SAKURA_ROAD_MAP_DEPTH],
    color: "#e6c98f",
    roughness: 0.92,
    texturePath: SAKURA_ROAD_IMAGE_DEFINITIONS.ground,
    textureRepeat: [9, 1.5],
  },
  roads: [
    {
      id: "main-road",
      position: [0, 0.018, 0],
      width: SAKURA_ROAD_MAP_WIDTH,
      length: 4.4,
      color: "#b77747",
      roughness: 0.95,
    },
  ],
  colliders: [],
  movementBounds: SAKURA_ROAD_MOVEMENT_BOUNDS,
  enemySymbols,
  exits,
  illustrations,
  npcs,
  chests,
  camera: {
    ...SAKURA_ROAD_CAMERA,
    horizontalClamp: {
      centerX: 0,
      width: SAKURA_ROAD_MAP_WIDTH,
      framingZ: SAKURA_ROAD_BACKGROUND_Z,
    },
  },
  sky: {
    color: "#edc4d1",
    fogNear: 34,
    fogFar: 74,
  },
  lighting: {
    ambientIntensity: 0.82,
    directionalPosition: [5, 9, 6],
    directionalIntensity: 1.12,
  },
});

export const SAKURA_ROAD_DEFINITION: DungeonDefinition = {
  id: "sakura-road",
  displayName: "サクラ街道",
  initialMapId: "sakura-road-1",
  dialogues: [
    {
      id: "sakura-road-map-1-fish-guide",
      speakerName: "おさかな",
      lines: [
        "ここはサクラ街道だよ。",
        "サクラの町へ行くなら、",
        "分かれ道まで引き返した方が近いよ！",
      ],
    },
    {
      id: "sakura-road-map-2-vinegared-rice-warning",
      speakerName: "酢飯",
      lines: [
        "この先には熟練の回転寿司が待っている。",
        "腕試しをするなら覚悟して行くんだ。",
      ],
    },
    {
      id: "sakura-road-midboss-conveyor-sushi",
      speakerName: "回転寿司",
      lines: [
        "ここまで来たなら、",
        "少し手合わせしていくかい？",
      ],
    },
  ],
  maps: [
    createSakuraRoadMap({
      id: "sakura-road-1",
      title: "サクラ街道 1",
      illustrations: [
        ...createBackgrounds("sakura-road-1"),
        ...createLanterns("sakura-road-1", [-24, -10, 6, 21]),
      ],
      npcs: [
        {
          id: "sakura-road-1-guide-fish",
          foodId: foodId("food_fish"),
          displayName: "おさかな",
          position: { x: -27.2, z: 1.8 },
          markerPosition: [-27.2, 1.95, 1.8],
          interactionRadius: 1.25,
          dialogueId: "sakura-road-map-1-fish-guide",
        },
      ],
      enemySymbols: [
        {
          id: "sakura-road-1-enemy-1",
          displayName: "街道の料理",
          position: [-13.2, 0, -1.45],
          radius: 0.9,
          encounterId: "sakura-road-normal-1",
          ...SAKURA_ROAD_ENEMY_CHASE,
        },
        {
          id: "sakura-road-1-enemy-2",
          displayName: "街道の料理",
          position: [13.6, 0, 1.35],
          radius: 0.9,
          encounterId: "sakura-road-normal-1",
          ...SAKURA_ROAD_ENEMY_CHASE,
        },
      ],
      exits: [
        {
          id: "recipe-map-exit",
          label: "レシピマップ",
          position: { x: SAKURA_ROAD_LEFT_EDGE, z: 0 },
          markerPosition: [SAKURA_ROAD_LEFT_EDGE, 1.8, 0],
          interactionRadius: 2.2,
          destination: { type: "world", destinationId: "recipe-map" },
          confirmMessage: "レシピマップへ戻りますか？",
        },
        {
          id: "to-map-2",
          label: "サクラ街道 2",
          position: { x: SAKURA_ROAD_RIGHT_EDGE, z: 0 },
          markerPosition: [SAKURA_ROAD_RIGHT_EDGE, 1.8, 0],
          interactionRadius: 2.2,
          destination: { type: "dungeon-map", mapId: "sakura-road-2" },
          confirmMessage: "サクラ街道 2へ進みますか？",
        },
      ],
    }),
    createSakuraRoadMap({
      id: "sakura-road-2",
      title: "サクラ街道 2",
      illustrations: [
        ...createBackgrounds("sakura-road-2"),
        ...createLanterns("sakura-road-2", [-26, -11, 5, 18, 27]),
      ],
      npcs: [
        {
          id: "sakura-road-2-warning-vinegared-rice",
          foodId: foodId("food_vinegared_rice"),
          displayName: "酢飯",
          position: { x: 26.2, z: -1.75 },
          markerPosition: [26.2, 1.95, -1.75],
          interactionRadius: 1.25,
          dialogueId: "sakura-road-map-2-vinegared-rice-warning",
        },
      ],
      chests: [
        {
          id: "sakura-road-2-white-rice-recipe-chest",
          label: "宝箱",
          position: { x: 2.6, z: 2.15 },
          markerPosition: [2.6, 1.3, 2.15],
          interactionRadius: 1.45,
          rewardRecipeId: recipeId("recipe_food_white-rice"),
          unopenedMessage: "白ご飯のレシピを手に入れました！",
          openedMessage: "宝箱は空っぽです。",
        },
      ],
      enemySymbols: [
        {
          id: "sakura-road-2-enemy-1",
          displayName: "街道の料理",
          position: [-20.5, 0, 1.35],
          radius: 0.9,
          encounterId: "sakura-road-normal-2",
          ...SAKURA_ROAD_ENEMY_CHASE,
        },
        {
          id: "sakura-road-2-enemy-2",
          displayName: "街道の料理",
          position: [-4.4, 0, -1.5],
          radius: 0.9,
          encounterId: "sakura-road-normal-2",
          ...SAKURA_ROAD_ENEMY_CHASE,
        },
        {
          id: "sakura-road-2-enemy-3",
          displayName: "街道の料理",
          position: [15.8, 0, 1.45],
          radius: 0.9,
          encounterId: "sakura-road-normal-2",
          ...SAKURA_ROAD_ENEMY_CHASE,
        },
      ],
      exits: [
        {
          id: "to-map-1",
          label: "サクラ街道 1",
          position: { x: SAKURA_ROAD_LEFT_EDGE, z: 0 },
          markerPosition: [SAKURA_ROAD_LEFT_EDGE, 1.8, 0],
          interactionRadius: 2.2,
          destination: { type: "dungeon-map", mapId: "sakura-road-1" },
          confirmMessage: "サクラ街道 1へ戻りますか？",
        },
        {
          id: "to-map-3",
          label: "サクラ街道 3",
          position: { x: SAKURA_ROAD_RIGHT_EDGE, z: 0 },
          markerPosition: [SAKURA_ROAD_RIGHT_EDGE, 1.8, 0],
          interactionRadius: 2.2,
          destination: { type: "dungeon-map", mapId: "sakura-road-3" },
          confirmMessage: "サクラ街道 3へ進みますか？",
        },
      ],
    }),
    createSakuraRoadMap({
      id: "sakura-road-3",
      title: "サクラ街道 3",
      playerSpawn: SAKURA_ROAD_SPAWN_LEFT,
      illustrations: [
        ...createBackgrounds("sakura-road-3"),
        ...createLanterns("sakura-road-3", [-22, -6, 11, 25]),
      ],
      npcs: [
        {
          id: "sakura-road-midboss-conveyor-sushi",
          foodId: foodId("food_conveyor_belt_sushi"),
          displayName: "回転寿司",
          position: { x: 14, z: 0 },
          markerPosition: [14, 2, 0],
          interactionRadius: 1.6,
          dialogueId: "sakura-road-midboss-conveyor-sushi",
          battleEncounterId: "sakura-road-midboss-conveyor-sushi",
          battleConfirmMessage: "手合わせしたいのか？",
          declineDestination: { type: "warp", mapId: "sakura-road-1" },
          width: 1.9,
          height: 2.45,
        },
      ],
      enemySymbols: [],
      exits: [
        {
          id: "to-map-2",
          label: "サクラ街道 2",
          position: { x: SAKURA_ROAD_LEFT_EDGE, z: 0 },
          markerPosition: [SAKURA_ROAD_LEFT_EDGE, 1.8, 0],
          interactionRadius: 2.2,
          destination: { type: "dungeon-map", mapId: "sakura-road-2" },
          confirmMessage: "サクラ街道 2へ戻りますか？",
        },
      ],
    }),
  ],
} as const;
