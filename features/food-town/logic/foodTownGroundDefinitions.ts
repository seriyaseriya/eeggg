import { FOOD_TOWN_OUTER_RADIUS } from "@/features/food-town/logic/foodTownMovement";

export type FoodTownGroundTextureDefinition = {
  texturePath: string;
  fallbackColor: string;
  repeat: readonly [number, number];
};

export type FoodTownGroundDefinition = {
  outsideGrass: FoodTownGroundTextureDefinition & {
    size: readonly [number, number];
    positionY: number;
  };
  townSand: FoodTownGroundTextureDefinition & {
    radius: number;
    positionY: number;
  };
  edgeRing: {
    innerRadius: number;
    outerRadius: number;
    positionY: number;
    color: string;
  };
  entranceBlend: {
    position: readonly [number, number, number];
    width: number;
    length: number;
    color: string;
  };
};

export const FOOD_TOWN_GROUND_DEFINITION = {
  outsideGrass: {
    texturePath: "/images/food-town/ground/outside-grass.png",
    fallbackColor: "#6f9d58",
    repeat: [4, 4],
    size: [72, 72],
    positionY: -0.08,
  },
  townSand: {
    texturePath: "/images/food-town/ground/food-town-sand.png",
    fallbackColor: "#e4bd72",
    repeat: [2, 2],
    radius: FOOD_TOWN_OUTER_RADIUS + 0.5,
    positionY: -0.04,
  },
  edgeRing: {
    innerRadius: FOOD_TOWN_OUTER_RADIUS - 0.15,
    outerRadius: FOOD_TOWN_OUTER_RADIUS + 0.15,
    positionY: -0.015,
    color: "#6b4424",
  },
  entranceBlend: {
    position: [0, -0.012, 12.6],
    width: 2.4,
    length: 5.4,
    color: "#c89550",
  },
} as const satisfies FoodTownGroundDefinition;
