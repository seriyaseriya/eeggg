export type CookingSoundEffectId = "start" | "reveal" | "success";

export type CookingSoundEffectDefinition = {
  id: CookingSoundEffectId;
  src: string;
  volume: number;
};

const createCookingSoundEffectDefinition = (
  id: CookingSoundEffectId,
  volume: number,
): CookingSoundEffectDefinition => ({
  id,
  src: `/audio/se/cooking/${id}.mp3`,
  volume,
});

export const cookingSoundEffectDefinitions = [
  createCookingSoundEffectDefinition("start", 0.45),
  createCookingSoundEffectDefinition("reveal", 0.5),
  createCookingSoundEffectDefinition("success", 0.48),
] as const satisfies readonly CookingSoundEffectDefinition[];

export const cookingSoundEffectDefinitionsById = new Map<CookingSoundEffectId, CookingSoundEffectDefinition>(
  cookingSoundEffectDefinitions.map((definition) => [definition.id, definition]),
);

export const getCookingSoundEffectDefinition = (id: CookingSoundEffectId) =>
  cookingSoundEffectDefinitionsById.get(id);
