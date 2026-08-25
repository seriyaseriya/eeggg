export type TitleSoundEffectId =
  | "title-open"
  | "page-open"
  | "cursor"
  | "confirm"
  | "cancel";

export type TitleSoundEffectDefinition = {
  id: TitleSoundEffectId;
  src: string;
  volume: number;
};

export const TITLE_SOUND_EFFECT_DEFINITIONS = [
  { id: "title-open", src: "/audio/se/title-open.mp3", volume: 0.55 },
  { id: "page-open", src: "/audio/se/page-open.mp3", volume: 0.55 },
  { id: "cursor", src: "/audio/se/cursor.mp3", volume: 0.42 },
  { id: "confirm", src: "/audio/se/confirm.mp3", volume: 0.5 },
  { id: "cancel", src: "/audio/se/cancel.mp3", volume: 0.45 },
] as const satisfies readonly TitleSoundEffectDefinition[];

export const getTitleSoundEffectDefinition = (effectId: TitleSoundEffectId) => {
  const definition = TITLE_SOUND_EFFECT_DEFINITIONS.find((candidate) => candidate.id === effectId);
  if (!definition) throw new RangeError(`Title sound effect not found: ${effectId}.`);
  return definition;
};
