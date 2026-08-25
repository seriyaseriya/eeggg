export type RecipeMapNodeId =
  | "food-town"
  | "exploration-area-1"
  | "sakura-branch"
  | "sakura-road"
  | "exploration-area-2"
  | "sakura-town"
  | "exploration-area-3"
  | "port"
  | "mozzarella-town";

export type RecipeMapNodeType =
  | "town"
  | "exploration"
  | "branch"
  | "side-dungeon"
  | "port";

export type RecipeMapNodeState = "locked" | "unlocked" | "visited" | "current";

export type RecipeMapNodeDefinition = {
  id: RecipeMapNodeId;
  name: string;
  description: string;
  nodeType: RecipeMapNodeType;
  position: {
    xPercent: number;
    yPercent: number;
  };
  imagePath?: string;
  connectedNodeIds: readonly RecipeMapNodeId[];
  warpAllowed: boolean;
};

export type RecipeMapRouteDefinition = {
  id: string;
  fromNodeId: RecipeMapNodeId;
  toNodeId: RecipeMapNodeId;
  routeType: "main" | "side";
};

export type RecipeMapDefinition = {
  id: string;
  chapter: number;
  currentNodeId: RecipeMapNodeId;
  mainRouteNodeIds: readonly RecipeMapNodeId[];
  nodes: readonly RecipeMapNodeDefinition[];
  routes: readonly RecipeMapRouteDefinition[];
};

export type RecipeMapProgressSnapshot = {
  currentNodeId: RecipeMapNodeId;
  visitedNodeIds: readonly RecipeMapNodeId[];
  unlockedNodeIds: readonly RecipeMapNodeId[];
};

export type RecipeMapNodeViewModel = {
  id: RecipeMapNodeId;
  displayName: string;
  description: string;
  nodeType: RecipeMapNodeType;
  nodeTypeLabel: string;
  state: RecipeMapNodeState;
  stateLabel: string;
  isSelectable: boolean;
  isTravelable: boolean;
  showCurrentMarker: boolean;
  position: {
    xPercent: number;
    yPercent: number;
  };
  imagePath?: string;
  warpAllowed: boolean;
};

export type RecipeMapRouteViewModel = {
  id: string;
  fromNodeId: RecipeMapNodeId;
  toNodeId: RecipeMapNodeId;
  routeType: "main" | "side";
  state: "locked" | "available" | "visited";
  from: { xPercent: number; yPercent: number };
  to: { xPercent: number; yPercent: number };
};

export type RecipeMapViewModel = {
  chapter: number;
  nodes: readonly RecipeMapNodeViewModel[];
  routes: readonly RecipeMapRouteViewModel[];
  selectedNode: RecipeMapNodeViewModel;
  currentNode: RecipeMapNodeViewModel;
  warpNodeIds: readonly RecipeMapNodeId[];
};

export type RecipeMapTravelRequest = {
  fromNodeId: RecipeMapNodeId;
  destinationNodeId: RecipeMapNodeId;
  destinationKind: "exploration" | "town-warp" | "side-dungeon";
};
