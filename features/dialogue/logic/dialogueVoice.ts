export const DIALOGUE_VOICE_BASE_PATH = "/audio/voices";

export const createDialogueVoiceSrc = (voiceId: string) =>
  `${DIALOGUE_VOICE_BASE_PATH}/${encodeURIComponent(voiceId)}.mp3`;
