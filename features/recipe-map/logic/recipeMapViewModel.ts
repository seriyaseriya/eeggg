import type {
  RecipeMapDefinition,
  RecipeMapNodeDefinition,
  RecipeMapNodeState,
  RecipeMapNodeType,
  RecipeMapNodeViewModel,
  RecipeMapProgressSnapshot,
  RecipeMapRouteViewModel,
  RecipeMapViewModel,
} from "@/features/recipe-map/logic/recipeMapTypes";
import {
  canSelectRecipeMapNode,
  canTravelToRecipeMapNode,
  getUnlockedWarpNodeIds,
  resolveRecipeMapNodeState,
} from "@/features/recipe-map/logic/recipeMapProgress";

const nodeTypeLabels = {
  town: "町",
  exploration: "探索エリア",
  branch: "分かれ道",
  "side-dungeon": "寄り道",
  port: "港",
} as const satisfies Record<RecipeMapNodeType, string>;

const nodeStateLabels = {
  locked: "未解放",
  unlocked: "出発可能",
  visited: "訪問済み",
  current: "現在地",
} as const satisfies Record<RecipeMapNodeState, string>;

const createLockedDescription = (node: RecipeMapNodeDefinition) =>
  node.nodeType === "town" || node.nodeType === "port"
    ? "まだこの場所へのしおりは挟まれていない。"
    : "まだこの場所への道は描かれていない。";

const createNodeViewModel = ({
  definition,
  node,
  progress,
}: {
  definition: RecipeMapDefinition;
  node: RecipeMapNodeDefinition;
  progress: RecipeMapProgressSnapshot;
}): RecipeMapNodeViewModel => {
  const state = resolveRecipeMapNodeState(node.id, progress);
  const isLocked = state === "locked";

  return {
    id: node.id,
    displayName: isLocked ? "？？？" : node.name,
    description: isLocked ? createLockedDescription(node) : node.description,
    nodeType: node.nodeType,
    nodeTypeLabel: isLocked ? "未記入" : nodeTypeLabels[node.nodeType],
    state,
    stateLabel: nodeStateLabels[state],
    isSelectable: canSelectRecipeMapNode(node.id, progress),
    isTravelable: canTravelToRecipeMapNode({
      definition,
      fromNodeId: progress.currentNodeId,
      progress,
      toNodeId: node.id,
    }),
    showCurrentMarker: state === "current",
    position: node.position,
    imagePath: node.imagePath,
    warpAllowed: node.warpAllowed,
  };
};

const createRouteViewModel = ({
  definition,
  progress,
}: {
  definition: RecipeMapDefinition;
  progress: RecipeMapProgressSnapshot;
}): readonly RecipeMapRouteViewModel[] =>
  definition.routes.map((route) => {
    const from = definition.nodes.find((node) => node.id === route.fromNodeId);
    const to = definition.nodes.find((node) => node.id === route.toNodeId);
    if (!from || !to) throw new RangeError(`RecipeMapRoute references missing node: ${route.id}.`);
    const fromState = resolveRecipeMapNodeState(from.id, progress);
    const toState = resolveRecipeMapNodeState(to.id, progress);
    const state =
      fromState === "locked" || toState === "locked"
        ? "locked"
        : fromState === "visited" || fromState === "current"
          ? "available"
          : "visited";

    return {
      id: route.id,
      fromNodeId: route.fromNodeId,
      toNodeId: route.toNodeId,
      routeType: route.routeType,
      state,
      from: from.position,
      to: to.position,
    };
  });

export const createRecipeMapViewModel = ({
  definition,
  progress,
  selectedNodeId,
}: {
  definition: RecipeMapDefinition;
  progress: RecipeMapProgressSnapshot;
  selectedNodeId: string | null;
}): RecipeMapViewModel => {
  const nodes = definition.nodes.map((node) => createNodeViewModel({ definition, node, progress }));
  const selectedNode =
    nodes.find((node) => node.id === selectedNodeId && node.isSelectable) ??
    nodes.find((node) => node.id === progress.currentNodeId) ??
    nodes[0];
  if (!selectedNode) throw new RangeError("Recipe map has no nodes.");
  const currentNode = nodes.find((node) => node.id === progress.currentNodeId) ?? selectedNode;

  return {
    chapter: definition.chapter,
    nodes,
    routes: createRouteViewModel({ definition, progress }),
    selectedNode,
    currentNode,
    warpNodeIds: getUnlockedWarpNodeIds(definition, progress),
  };
};
