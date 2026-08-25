import type {
  RecipeMapDefinition,
  RecipeMapNodeId,
  RecipeMapProgressSnapshot,
  RecipeMapTravelRequest,
} from "@/features/recipe-map/logic/recipeMapTypes";
import { canTravelToRecipeMapNode } from "@/features/recipe-map/logic/recipeMapProgress";

export type RecipeMapDirection = "up" | "down" | "left" | "right";

const directionVectors = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
} as const satisfies Record<RecipeMapDirection, { x: number; y: number }>;

export const findNextRecipeMapNodeByDirection = ({
  definition,
  direction,
  fromNodeId,
  selectableNodeIds,
}: {
  definition: RecipeMapDefinition;
  direction: RecipeMapDirection;
  fromNodeId: RecipeMapNodeId;
  selectableNodeIds: readonly RecipeMapNodeId[];
}): RecipeMapNodeId => {
  const currentNode = definition.nodes.find((node) => node.id === fromNodeId);
  if (!currentNode) return fromNodeId;

  const vector = directionVectors[direction];
  const candidates = definition.nodes
    .filter((node) => node.id !== fromNodeId && selectableNodeIds.includes(node.id))
    .map((node) => {
      const deltaX = node.position.xPercent - currentNode.position.xPercent;
      const deltaY = node.position.yPercent - currentNode.position.yPercent;
      const dot = deltaX * vector.x + deltaY * vector.y;
      const distance = Math.hypot(deltaX, deltaY);
      return { node, dot, distance };
    })
    .filter((candidate) => candidate.dot > 0 && candidate.distance > 0)
    .sort((a, b) => {
      const aScore = a.dot / a.distance;
      const bScore = b.dot / b.distance;
      if (bScore !== aScore) return bScore - aScore;
      return a.distance - b.distance;
    });

  return candidates[0]?.node.id ?? fromNodeId;
};

export const startRecipeMapTravel = ({
  definition,
  fromNodeId,
  progress,
  destinationNodeId,
}: {
  definition: RecipeMapDefinition;
  fromNodeId: RecipeMapNodeId;
  progress: RecipeMapProgressSnapshot;
  destinationNodeId: RecipeMapNodeId;
}): RecipeMapTravelRequest | null => {
  if (!canTravelToRecipeMapNode({ definition, fromNodeId, progress, toNodeId: destinationNodeId })) {
    return null;
  }

  const destination = definition.nodes.find((node) => node.id === destinationNodeId);
  if (!destination) return null;

  if (destination.nodeType === "side-dungeon") {
    return { fromNodeId, destinationNodeId, destinationKind: "side-dungeon" };
  }

  if (destination.nodeType === "town" || destination.nodeType === "port") {
    return { fromNodeId, destinationNodeId, destinationKind: "town-warp" };
  }

  return { fromNodeId, destinationNodeId, destinationKind: "exploration" };
};
