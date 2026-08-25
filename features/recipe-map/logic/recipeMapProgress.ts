import type {
  RecipeMapDefinition,
  RecipeMapNodeDefinition,
  RecipeMapNodeId,
  RecipeMapNodeState,
  RecipeMapProgressSnapshot,
} from "@/features/recipe-map/logic/recipeMapTypes";

export const resolveRecipeMapNodeState = (
  nodeId: RecipeMapNodeId,
  progress: RecipeMapProgressSnapshot,
): RecipeMapNodeState => {
  if (nodeId === progress.currentNodeId) return "current";
  if (progress.visitedNodeIds.includes(nodeId)) return "visited";
  if (progress.unlockedNodeIds.includes(nodeId)) return "unlocked";
  return "locked";
};

export const canSelectRecipeMapNode = (
  nodeId: RecipeMapNodeId,
  progress: RecipeMapProgressSnapshot,
): boolean => resolveRecipeMapNodeState(nodeId, progress) !== "locked";

export const canTravelToRecipeMapNode = ({
  definition,
  fromNodeId,
  progress,
  toNodeId,
}: {
  definition: RecipeMapDefinition;
  fromNodeId: RecipeMapNodeId;
  progress: RecipeMapProgressSnapshot;
  toNodeId: RecipeMapNodeId;
}): boolean => {
  if (toNodeId === fromNodeId) return false;
  if (resolveRecipeMapNodeState(toNodeId, progress) === "locked") return false;
  const fromNode = definition.nodes.find((node) => node.id === fromNodeId);
  return fromNode?.connectedNodeIds.includes(toNodeId) ?? false;
};

export const canWarpToRecipeMapNode = (
  node: Pick<RecipeMapNodeDefinition, "id" | "nodeType" | "warpAllowed">,
  progress: RecipeMapProgressSnapshot,
): boolean =>
  node.warpAllowed &&
  (node.nodeType === "town" || node.nodeType === "port") &&
  progress.visitedNodeIds.includes(node.id);

export const getUnlockedWarpNodeIds = (
  definition: RecipeMapDefinition,
  progress: RecipeMapProgressSnapshot,
): readonly RecipeMapNodeId[] =>
  definition.nodes
    .filter((node) => canWarpToRecipeMapNode(node, progress))
    .map((node) => node.id);

export const resolveAvailableRecipeMapDestinations = ({
  definition,
  progress,
}: {
  definition: RecipeMapDefinition;
  progress: RecipeMapProgressSnapshot;
}): readonly RecipeMapNodeId[] => {
  const currentNode = definition.nodes.find((node) => node.id === progress.currentNodeId);
  if (!currentNode) return [];
  return currentNode.connectedNodeIds.filter((nodeId) =>
    canTravelToRecipeMapNode({
      definition,
      fromNodeId: currentNode.id,
      progress,
      toNodeId: nodeId,
    }),
  );
};

export const createInitialRecipeBookMapProgress = ({
  canDepartFoodTown,
}: {
  canDepartFoodTown: boolean;
}): RecipeMapProgressSnapshot => ({
  currentNodeId: "food-town",
  visitedNodeIds: ["food-town"],
  unlockedNodeIds: canDepartFoodTown ? ["food-town", "exploration-area-1"] : ["food-town"],
});
