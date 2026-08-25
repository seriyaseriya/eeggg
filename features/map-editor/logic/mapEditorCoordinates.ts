import type { Stage2DPoint } from "@/features/stage-2d/logic/stage2DDefinition";

export type MapEditorViewportTransform = {
  offsetX: number;
  offsetY: number;
  scale: number;
};

export const getMapEditorViewportTransform = ({
  containerHeight,
  containerWidth,
  mapHeight,
  mapWidth,
}: {
  containerWidth: number;
  containerHeight: number;
  mapWidth: number;
  mapHeight: number;
}): MapEditorViewportTransform => {
  const scale = Math.min(containerWidth / mapWidth, containerHeight / mapHeight);
  const renderedWidth = mapWidth * scale;
  const renderedHeight = mapHeight * scale;
  return {
    offsetX: (containerWidth - renderedWidth) / 2,
    offsetY: (containerHeight - renderedHeight) / 2,
    scale,
  };
};

export const screenPointToMapPoint = ({
  clientX,
  clientY,
  containerRect,
  mapHeight,
  mapWidth,
  transform,
}: {
  clientX: number;
  clientY: number;
  containerRect: DOMRect;
  mapWidth: number;
  mapHeight: number;
  transform: MapEditorViewportTransform;
}): Stage2DPoint => ({
  x: Math.min(mapWidth, Math.max(0, (clientX - containerRect.left - transform.offsetX) / transform.scale)),
  y: Math.min(mapHeight, Math.max(0, (clientY - containerRect.top - transform.offsetY) / transform.scale)),
});
