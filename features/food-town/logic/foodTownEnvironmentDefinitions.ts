import type { DialogueCharacterId } from "@/features/dialogue/logic/dialogueTypes";
import type { FoodId } from "@/features/food/types";
import type { FoodTownDialogueId } from "@/features/food-town/logic/foodTownDialogues";
import { foodId } from "@/features/game/types/ids";

export type FoodTownRoadDefinition =
  | {
      id: string;
      kind: "circle";
      position: readonly [number, number, number];
      radius: number;
      color: string;
    }
  | {
      id: string;
      kind: "rect";
      position: readonly [number, number, number];
      width: number;
      length: number;
      rotationY?: number;
      color: string;
    };

export type FoodTownNpcDefinition = {
  id: string;
  name: string;
  role: string;
  isInitiallyHidden?: boolean;
  position: readonly [number, number, number];
  color: string;
  accentColor: string;
  width?: number;
  height?: number;
  rotationY?: number;
  characterId: DialogueCharacterId;
  foodId: FoodId;
  dialogueId: FoodTownDialogueId;
  visualOffsetY?: number;
  visualScale: number;
  colliderSize: readonly [number, number];
  interactionRadius: number;
  labelRadius: number;
  walk?: {
    waypoints: readonly (readonly [number, number])[];
    moveSpeed: number;
    waitDuration: number;
    initialWait: number;
  };
};

export type FoodTownDecorationKind =
  | "large-tree"
  | "tree"
  | "fruit-tree"
  | "bush"
  | "grass"
  | "flower"
  | "herb-bed"
  | "crate"
  | "barrel"
  | "bench"
  | "street-lamp"
  | "sign"
  | "fence"
  | "gate"
  | "clock-tower"
  | "steam";

export type FoodTownDecorationDefinition = {
  id: string;
  kind: FoodTownDecorationKind;
  position: readonly [number, number, number];
  rotationY?: number;
  scale?: number;
  color?: string;
  accentColor?: string;
};

const createForestRing = (): readonly FoodTownDecorationDefinition[] => {
  const forestSeeds = [
    [-159, 11.95, 0.62, "bush"],
    [-132, 13.1, 0.55, "grass"],
    [-116, 12.85, 0.72, "bush"],
    [-95, 13.0, 0.68, "grass"],
    [-73, 12.7, 0.62, "flower"],
    [-53, 13.05, 0.7, "bush"],
    [-22, 12.2, 0.58, "grass"],
    [-12, 12.92, 0.76, "bush"],
    [12, 12.9, 0.72, "bush"],
    [23, 12.18, 0.58, "grass"],
    [56, 13.08, 0.66, "bush"],
    [80, 12.95, 0.62, "flower"],
    [102, 12.7, 0.68, "grass"],
    [124, 13.02, 0.68, "bush"],
    [156, 12.25, 0.65, "bush"],
  ] as const;

  return forestSeeds.map(([degrees, radius, scale, kind], index) => {
    const angle = (degrees / 180) * Math.PI;
    return {
      id: `forest-${index + 1}`,
      kind,
      position: [Math.sin(angle) * radius, 0, Math.cos(angle) * radius],
      rotationY: angle + Math.PI,
      scale,
    };
  });
};

const createOutsideGrassGrove = (): readonly FoodTownDecorationDefinition[] =>
  [
    { id: "outside-grove-left-bush", kind: "bush", position: [-15.1, 0, -0.9], rotationY: 0.2, scale: 0.78 },
    { id: "outside-grove-right-bush", kind: "bush", position: [18.9, 0, -7.3], rotationY: -0.18, scale: 0.82 },
  ] as const satisfies readonly FoodTownDecorationDefinition[];

export const FOOD_TOWN_ROAD_DEFINITIONS = [
  { id: "central-plaza", kind: "circle", position: [0, 0.012, 1.05], radius: 4.6, color: "#d7a45b" },
  { id: "mayor-path", kind: "rect", position: [0, 0.014, -4.4], width: 2.1, length: 5.9, rotationY: 0, color: "#c89550" },
  { id: "home-to-plaza-path", kind: "rect", position: [-3.15, 0.013, 5.6], width: 1.9, length: 6.5, rotationY: -0.72, color: "#d2a15b" },
  { id: "inn-to-plaza-path", kind: "rect", position: [3.3, 0.013, 5.5], width: 1.9, length: 6.7, rotationY: 0.74, color: "#d2a15b" },
  { id: "shop-street-path", kind: "rect", position: [0, 0.015, -2.25], width: 1.8, length: 10.8, rotationY: Math.PI / 2, color: "#c89550" },
  { id: "south-gate-path", kind: "rect", position: [0, 0.014, 8.55], width: 2.2, length: 4.8, rotationY: 0, color: "#c89550" },
] as const satisfies readonly FoodTownRoadDefinition[];

export const FOOD_TOWN_NPC_DEFINITIONS = [
  {
    id: "postman-fried-chicken",
    isInitiallyHidden: true,
    name: "唐揚げ",
    role: "配達中",
    position: [4.95, 0, -5.25],
    color: "#d78945",
    accentColor: "#7b3420",
    characterId: "fried-chicken",
    foodId: foodId("food_fried_chicken"),
    dialogueId: "food-town-postman-fried-chicken",
    visualOffsetY: -0.1,
    visualScale: 2.55,
    colliderSize: [0.48, 0.36],
    interactionRadius: 1.05,
    labelRadius: 1.55,
    walk: { waypoints: [[4.95, -5.25], [4.2, -4.55], [5.35, -4.15]], moveSpeed: 0.55, waitDuration: 1.4, initialWait: 0.2 },
  },
  {
    id: "resident-white-rice",
    name: "白ご飯",
    role: "住民",
    position: [-2.8, 0, 3.6],
    color: "#fff8df",
    accentColor: "#d5c49b",
    characterId: "white-rice",
    foodId: foodId("food_white_rice"),
    dialogueId: "food-town-resident-white-rice",
    visualOffsetY: -0.08,
    visualScale: 2.35,
    colliderSize: [0.46, 0.34],
    interactionRadius: 1,
    labelRadius: 1.45,
    walk: { waypoints: [[-2.8, 3.6], [-3.45, 3.05], [-2.35, 2.85]], moveSpeed: 0.45, waitDuration: 1.8, initialWait: 0.8 },
  },
  {
    id: "resident-pudding",
    isInitiallyHidden: true,
    name: "プリン",
    role: "住民",
    position: [2.75, 0, 3.45],
    color: "#f5c96e",
    accentColor: "#8b5a24",
    characterId: "pudding",
    foodId: foodId("food_pudding"),
    dialogueId: "food-town-resident-pudding",
    visualOffsetY: -0.08,
    visualScale: 2.42,
    colliderSize: [0.46, 0.34],
    interactionRadius: 1,
    labelRadius: 1.45,
    walk: { waypoints: [[2.75, 3.45], [3.4, 3], [2.25, 2.75]], moveSpeed: 0.42, waitDuration: 2, initialWait: 1.3 },
  },
  {
    id: "resident-milk",
    isInitiallyHidden: true,
    name: "牛乳",
    role: "住民",
    position: [-3.65, 0, -1.45],
    color: "#f7fbff",
    accentColor: "#7aa3bf",
    characterId: "milk",
    foodId: foodId("food_milk"),
    dialogueId: "food-town-resident-milk",
    visualOffsetY: -0.1,
    visualScale: 2.68,
    colliderSize: [0.48, 0.36],
    interactionRadius: 1,
    labelRadius: 1.4,
    walk: { waypoints: [[-3.65, -1.45], [-4.15, -0.75], [-3.15, -0.6]], moveSpeed: 0.44, waitDuration: 1.7, initialWait: 1 },
  },
  {
    id: "resident-cheese",
    name: "チーズ",
    role: "住民",
    position: [3.7, 0, -1.55],
    color: "#ffd65f",
    accentColor: "#b7821e",
    characterId: "cheese",
    foodId: foodId("food_cheese"),
    dialogueId: "food-town-resident-cheese",
    visualOffsetY: -0.09,
    visualScale: 2.46,
    colliderSize: [0.46, 0.34],
    interactionRadius: 1,
    labelRadius: 1.4,
    walk: { waypoints: [[3.7, -1.55], [4.25, -0.85], [3.2, -0.7]], moveSpeed: 0.46, waitDuration: 1.6, initialWait: 1.5 },
  },
  {
    id: "resident-tomato",
    name: "トマト",
    role: "住民",
    position: [-1.9, 0, 7.1],
    color: "#e44e3f",
    accentColor: "#497a3b",
    characterId: "tomato",
    foodId: foodId("food_tomato"),
    dialogueId: "food-town-resident-tomato",
    visualOffsetY: -0.08,
    visualScale: 2.32,
    colliderSize: [0.46, 0.34],
    interactionRadius: 1,
    labelRadius: 1.45,
    walk: { waypoints: [[-1.9, 7.1], [-2.65, 6.55], [-1.35, 6.45]], moveSpeed: 0.48, waitDuration: 1.7, initialWait: 0.5 },
  },
  {
    id: "resident-ramen",
    isInitiallyHidden: true,
    name: "ラーメン",
    role: "住民",
    position: [1.9, 0, 7],
    color: "#e0a44f",
    accentColor: "#8c4f26",
    characterId: "ramen",
    foodId: foodId("food_ramen"),
    dialogueId: "food-town-resident-ramen",
    visualOffsetY: -0.1,
    visualScale: 2.72,
    colliderSize: [0.48, 0.36],
    interactionRadius: 1,
    labelRadius: 1.45,
    walk: { waypoints: [[1.9, 7], [2.65, 6.45], [1.25, 6.35]], moveSpeed: 0.44, waitDuration: 1.9, initialWait: 1.1 },
  },
  {
    id: "resident-fried-egg",
    name: "目玉焼き",
    role: "住民",
    position: [-6.9, 0, 2.75],
    color: "#fff6d8",
    accentColor: "#f3c442",
    characterId: "fried-egg",
    foodId: foodId("food_fried_egg"),
    dialogueId: "food-town-resident-fried-egg",
    visualOffsetY: -0.08,
    visualScale: 2.36,
    colliderSize: [0.46, 0.34],
    interactionRadius: 1,
    labelRadius: 1.4,
    walk: { waypoints: [[-6.9, 2.75], [-6.25, 2.05], [-7.35, 1.75]], moveSpeed: 0.4, waitDuration: 2.2, initialWait: 1.7 },
  },
  {
    id: "resident-jelly",
    name: "ゼリー",
    role: "住民",
    position: [6.95, 0, 2.7],
    color: "#9fd1f4",
    accentColor: "#4a8ab2",
    characterId: "jelly",
    foodId: foodId("food_jelly"),
    dialogueId: "food-town-resident-jelly",
    visualOffsetY: -0.07,
    visualScale: 2.22,
    colliderSize: [0.44, 0.32],
    interactionRadius: 1,
    labelRadius: 1.4,
    walk: { waypoints: [[6.95, 2.7], [6.3, 2.05], [7.45, 1.85]], moveSpeed: 0.38, waitDuration: 2.1, initialWait: 0.4 },
  },
] as const satisfies readonly FoodTownNpcDefinition[];

export const FOOD_TOWN_VISIBLE_NPC_DEFINITIONS = FOOD_TOWN_NPC_DEFINITIONS.filter(
  (npc) => !("isInitiallyHidden" in npc && npc.isInitiallyHidden),
);

export const FOOD_TOWN_DECORATION_DEFINITIONS = [
  ...createForestRing(),
  ...createOutsideGrassGrove(),
  { id: "south-gate-left", kind: "gate", position: [-1.75, 0, 10.95], rotationY: 0, scale: 1.05 },
  { id: "south-gate-right", kind: "gate", position: [1.75, 0, 10.95], rotationY: 0, scale: 1.05 },
  { id: "south-gate-crossbeam", kind: "gate", position: [0, 0, 10.95], rotationY: Math.PI / 2, scale: 0.78 },
  { id: "exit-sign", kind: "sign", position: [-1.08, 0, 9.35], rotationY: -0.24, scale: 1.08 },
  { id: "exit-fence-left-1", kind: "fence", position: [-3.45, 0, 10.45], rotationY: 0.08, scale: 1.25 },
  { id: "exit-fence-left-2", kind: "fence", position: [-4.95, 0, 10.05], rotationY: 0.28, scale: 1.15 },
  { id: "exit-fence-left-3", kind: "fence", position: [-6.15, 0, 9.25], rotationY: 0.58, scale: 0.95 },
  { id: "exit-fence-right-1", kind: "fence", position: [3.45, 0, 10.45], rotationY: -0.08, scale: 1.25 },
  { id: "exit-fence-right-2", kind: "fence", position: [4.95, 0, 10.05], rotationY: -0.28, scale: 1.15 },
  { id: "exit-fence-right-3", kind: "fence", position: [6.15, 0, 9.25], rotationY: -0.58, scale: 0.95 },
  { id: "exit-gate-flower-left", kind: "flower", position: [-2.45, 0, 9.6], scale: 0.7, color: "#f39ac0" },
  { id: "exit-gate-flower-right", kind: "flower", position: [2.45, 0, 9.6], scale: 0.7, color: "#f6dd77" },
  { id: "clock-tower", kind: "clock-tower", position: [0, 0, -10.9], scale: 0.95 },
  { id: "plaza-bench-left", kind: "bench", position: [-2.9, 0, 1.15], rotationY: Math.PI / 2, scale: 1 },
  { id: "plaza-bench-right", kind: "bench", position: [2.9, 0, 1.15], rotationY: -Math.PI / 2, scale: 1 },
  { id: "bakery-crates", kind: "crate", position: [-5.35, 0, -4.3], rotationY: 0.2, scale: 0.9 },
  { id: "bakery-barrel", kind: "barrel", position: [-6.65, 0, -0.75], scale: 0.82 },
  { id: "inn-barrel", kind: "barrel", position: [6.55, 0, 5.05], scale: 0.9 },
  { id: "researcher-crate", kind: "crate", position: [6.0, 0, -4.55], rotationY: -0.25, scale: 0.85 },
  { id: "herb-bed-left", kind: "herb-bed", position: [-7.2, 0, 4.0], rotationY: 0.18, scale: 1.05 },
  { id: "herb-bed-right", kind: "herb-bed", position: [-8.4, 0, 3.3], rotationY: -0.12, scale: 0.9 },
  { id: "lamp-mayor-left", kind: "street-lamp", position: [-2.75, 0, -5.05], scale: 0.9 },
  { id: "lamp-mayor-right", kind: "street-lamp", position: [2.75, 0, -5.05], scale: 0.9 },
  { id: "lamp-plaza-left", kind: "street-lamp", position: [-3.95, 0, 2.75], scale: 0.82 },
  { id: "lamp-plaza-right", kind: "street-lamp", position: [3.95, 0, 2.75], scale: 0.82 },
  { id: "flower-home-1", kind: "flower", position: [-9.55, 0, 4.9], scale: 0.75, color: "#f39ac0" },
  { id: "flower-home-2", kind: "flower", position: [-8.75, 0, 4.75], scale: 0.68, color: "#f6dd77" },
  { id: "flower-inn-1", kind: "flower", position: [8.35, 0, 5.05], scale: 0.72, color: "#f39ac0" },
  { id: "flower-inn-2", kind: "flower", position: [9.15, 0, 4.85], scale: 0.68, color: "#f6dd77" },
  { id: "plaza-bush-left", kind: "bush", position: [-4.35, 0, -0.2], scale: 0.55 },
  { id: "plaza-bush-right", kind: "bush", position: [4.35, 0, -0.2], scale: 0.55 },
  { id: "pot-steam-1", kind: "steam", position: [-0.25, 2.3, -0.15], scale: 0.8 },
  { id: "pot-steam-2", kind: "steam", position: [0.35, 2.65, -0.05], scale: 0.65 },
] as const satisfies readonly FoodTownDecorationDefinition[];
