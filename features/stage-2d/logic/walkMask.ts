import type { Stage2DWalkMaskDefinition } from "@/features/stage-2d/logic/stage2DDefinition";

export type Stage2DWalkMask = {
  width: number;
  height: number;
  isWalkableAt: (x: number, y: number, radius?: number) => boolean;
};

const createMaskSampler = (width: number, height: number, data: Uint8Array): Stage2DWalkMask => {
  const isPixelWalkable = (x: number, y: number) => {
    const pixelX = Math.round(x);
    const pixelY = Math.round(y);
    if (pixelX < 0 || pixelX >= width || pixelY < 0 || pixelY >= height) return false;
    return data[pixelY * width + pixelX] === 1;
  };

  return {
    width,
    height,
    isWalkableAt: (x, y, radius = 0) => {
      const sampleRadius = Math.max(0, radius);
      return (
        isPixelWalkable(x, y) &&
        isPixelWalkable(x - sampleRadius, y) &&
        isPixelWalkable(x + sampleRadius, y) &&
        isPixelWalkable(x, y - sampleRadius) &&
        isPixelWalkable(x, y + sampleRadius)
      );
    },
  };
};

export const createPrototypeStage2DWalkMask = (
  definition: Extract<Stage2DWalkMaskDefinition, { type: "prototype" }>,
): Stage2DWalkMask => {
  const data = new Uint8Array(definition.width * definition.height);
  for (const rect of definition.walkableRects) {
    const minX = Math.max(0, Math.floor(rect.x));
    const minY = Math.max(0, Math.floor(rect.y));
    const maxX = Math.min(definition.width, Math.ceil(rect.x + rect.width));
    const maxY = Math.min(definition.height, Math.ceil(rect.y + rect.height));
    for (let y = minY; y < maxY; y += 1) {
      for (let x = minX; x < maxX; x += 1) {
        data[y * definition.width + x] = 1;
      }
    }
  }

  return createMaskSampler(definition.width, definition.height, data);
};

export const loadImageStage2DWalkMask = async (
  definition: Extract<Stage2DWalkMaskDefinition, { type: "image" }>,
): Promise<Stage2DWalkMask> => {
  const image = new Image();
  image.decoding = "async";
  image.src = definition.src;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = definition.width;
  canvas.height = definition.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Failed to create WalkMask canvas context.");

  context.drawImage(image, 0, 0, definition.width, definition.height);
  const imageData = context.getImageData(0, 0, definition.width, definition.height).data;
  const data = new Uint8Array(definition.width * definition.height);

  for (let index = 0; index < data.length; index += 1) {
    const sourceIndex = index * 4;
    const red = imageData[sourceIndex];
    const green = imageData[sourceIndex + 1];
    const blue = imageData[sourceIndex + 2];
    const alpha = imageData[sourceIndex + 3];
    data[index] = alpha > 0 && (red + green + blue) / 3 >= 128 ? 1 : 0;
  }

  return createMaskSampler(definition.width, definition.height, data);
};

export const createStage2DWalkMask = async (definition: Stage2DWalkMaskDefinition): Promise<Stage2DWalkMask> => {
  if (definition.type === "prototype") return createPrototypeStage2DWalkMask(definition);
  return loadImageStage2DWalkMask(definition);
};
