import type {
  Stage2DEnemyDefinition,
  Stage2DPoint,
  Stage2DRect,
} from "@/features/stage-2d/logic/stage2DDefinition";
import type { Stage2DWalkMask } from "@/features/stage-2d/logic/walkMask";

export type Stage2DEnemyState = {
  id: string;
  position: Stage2DPoint;
  mode: "idle" | "chase";
};

const isPointInsideRect = (point: Stage2DPoint, rect: Stage2DRect) =>
  point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;

export const isStage2DPointInsideSafeArea = (
  point: Stage2DPoint,
  safeAreas: readonly { bounds: Stage2DRect }[],
) => safeAreas.some((safeArea) => isPointInsideRect(point, safeArea.bounds));

export const createInitialStage2DEnemyStates = (
  enemies: readonly Stage2DEnemyDefinition[],
  defeatedEnemySymbolIds: readonly string[],
): Stage2DEnemyState[] =>
  enemies
    .filter((enemy) => !defeatedEnemySymbolIds.includes(enemy.id))
    .map((enemy) => ({
      id: enemy.id,
      mode: "idle",
      position: { ...enemy.spawnPosition },
    }));

export const updateStage2DEnemyState = ({
  deltaSeconds,
  enemy,
  playerPosition,
  safeAreas,
  state,
  walkMask,
}: {
  deltaSeconds: number;
  enemy: Stage2DEnemyDefinition;
  playerPosition: Stage2DPoint;
  safeAreas: readonly { bounds: Stage2DRect }[];
  state: Stage2DEnemyState;
  walkMask: Stage2DWalkMask;
}): Stage2DEnemyState => {
  const distanceToPlayer = Math.hypot(playerPosition.x - state.position.x, playerPosition.y - state.position.y);
  if (state.mode === "idle" && distanceToPlayer > enemy.detectRadius) return state;
  const mode = distanceToPlayer <= enemy.chaseRadius ? "chase" : "idle";
  if (mode === "idle") return { ...state, mode };

  const directionLength = Math.max(0.0001, distanceToPlayer);
  const step = enemy.moveSpeedPixelsPerSecond * deltaSeconds;
  const next = {
    x: state.position.x + ((playerPosition.x - state.position.x) / directionLength) * step,
    y: state.position.y + ((playerPosition.y - state.position.y) / directionLength) * step,
  };

  if (
    !walkMask.isWalkableAt(next.x, next.y, enemy.contactRadius) ||
    isStage2DPointInsideSafeArea(next, safeAreas)
  ) {
    return { ...state, mode };
  }

  return { ...state, mode, position: next };
};
