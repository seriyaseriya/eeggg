import {
  getDialogueExplicitVoiceSrc,
  getDialogueGenericVoiceSrcs,
} from "@/features/audio/data/voiceCatalog";
const heroCharacterId = "hero-tamagou";
const narratorCharacterIds = new Set<string>(["narrator", "none", "system"]);

export const getDialogueGenericVoiceSetId = (
  speakerId: string | undefined,
): "tamagou" | "mob" | undefined => {
  if (!speakerId || narratorCharacterIds.has(speakerId)) return undefined;
  return speakerId === heroCharacterId ? "tamagou" : "mob";
};

export const getDialogueGenericVoiceSrcsForSpeaker = (
  speakerId: string | undefined,
): readonly string[] => {
  const setId = getDialogueGenericVoiceSetId(speakerId);
  return setId ? getDialogueGenericVoiceSrcs(setId) : [];
};

export const resolveDialogueVoiceSrc = ({
  random = Math.random,
  speakerId,
  voiceId,
}: {
  random?: () => number;
  speakerId: string | undefined;
  voiceId?: string;
}): string | undefined => {
  if (voiceId) {
    const explicitSrc = getDialogueExplicitVoiceSrc(voiceId);
    if (explicitSrc) return explicitSrc;
  }

  const genericSrcs = getDialogueGenericVoiceSrcsForSpeaker(speakerId);
  if (genericSrcs.length === 0) return undefined;
  return genericSrcs[Math.min(genericSrcs.length - 1, Math.floor(random() * genericSrcs.length))];
};
