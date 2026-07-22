export type WorldDestinationId =
  | "recipe-map"
  | "food-town"
  | "sakura-road"
  | "sakura-stage";

export type WorldSceneRoute =
  | { type: "recipe-map" }
  | { type: "food-town" }
  | { type: "sakura-road" }
  | { type: "sakura-stage" };

export const getWorldSceneRoute = (destinationId: WorldDestinationId): WorldSceneRoute => {
  switch (destinationId) {
    case "recipe-map":
      return { type: "recipe-map" };
    case "food-town":
      return { type: "food-town" };
    case "sakura-road":
      return { type: "sakura-road" };
    case "sakura-stage":
      return { type: "sakura-stage" };
  }
};
